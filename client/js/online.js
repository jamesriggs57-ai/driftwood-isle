/* =====================================================================
   ONLINE: cloud saves, friends and invites, mailbox, live visits, trades.
   Works alongside main.js through window.__game (S, net hooks) and window.__BOOT.
   ===================================================================== */
import { api, apiUrl, signUpScreen } from './boot.js';
import * as NETC from './net-core.js';

const SAVE_KEY = 'driftwood-isle-save-v1';
const PLAYER_KEYS = ['player','clams','inv','seen','rec','friend','pack','tools','toolEver','toolOffer','equip','stats','craft','craftHint','caught','settings','quests','potions','bike','cook','fed','rare','wardrobe','ach','look','contacts','letters','talk','woodLater','pet','petStray','petHint','petMet'];   // v1.67 pets go with you
const WORLD_KEYS = ['island','seed','placed','ground','plants','cut','home','shops','museum','nativeFruit','layout','house','fund','gen','terra','magic','fruitPicked','refLamps','stumps','town','mentor','gardens','fences','story','reef','pinesCut'];
const EMOTES = [['wave','Hi!'],['happy','Yay!'],['laugh','Haha!'],['heart','Love it!'],['surprised','Whoa!'],['sad','Aww...'],['thinking','Hmm...'],['sleepy','Zzz'],['thanks','Thanks!'],['bye','Bye!']];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const G = () => window.__game;
let B = null;

/* ---------- saving ---------- */
let ownVer = 0, hostVer = 0, timer = null, dueAt = 0, dirty = false, inflight = null, lastWorld = '', blocked = false;
// Last island copy we know the server has, per part. Used to merge when someone else changed the island meanwhile.
let base = {};
/* v1.103 the player part (bag, quests, clams, ...) as the server last had it. Only your own devices and tabs change it
   (residents only write the island part, and mail and trades are version-checked and reported back). So if the server's
   player part is neither this nor what this tab has now, another device played since this tab last synced: this tab is
   out of date, and saving it would undo that device's progress. It stops saving and reloads the newest copy instead. */
let pbase = '';
const psnap = d => J(pick(d || {}, PLAYER_KEYS));
const otherDevice = server => { const sp = psnap(server); return sp !== pbase && sp !== psnap(G().S); };
let staleShown = false;
function staleTab() {
  blocked = true; clearTimeout(timer); if (staleShown) return; staleShown = true;
  banner('You played on another device since this tab last saved. Loading your newest save...', 'Reload', () => location.reload(), true);
  setTimeout(() => location.reload(), 2500);
}
const snap = d => Object.fromEntries(WORLD_KEYS.map(k => [k, JSON.stringify(d[k] ?? null)]));
// Beach finds respawn every day on their own; when visiting they are your own copy and never sent back
const worldForPush = S => { const w = pick(S, WORLD_KEYS); if (B.mode === 'visit' && Array.isArray(w.ground)) w.ground = w.ground.filter(g => !g.beach).concat(JSON.parse(base.ground || '[]').filter(g => g.beach)); return w; };
/* v1.34: deep three-way merge of the island. For every part: if only one side changed it, that side's version is used;
   if both changed it, objects are merged key by key and lists item by item (our additions and removals are re-applied
   on top of theirs). Only when both changed the very same value does theirs win. Unchanged things keep the exact same
   objects, so furniture, plants and so on in the scene stay hooked up to them. */
const J = v => JSON.stringify(v ?? null);
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
function merge3(b, l, s) {
  const jl = J(l), js = J(s); if (jl === js) return l;
  if (js === J(b)) return l;                                   // only we changed it
  if (Array.isArray(l) && Array.isArray(s)) return mergeList(Array.isArray(b) ? b : [], l, s);
  if (isObj(l) && isObj(s)) { const bb = isObj(b) ? b : {};
    for (const k of new Set([...Object.keys(l), ...Object.keys(s)])) { const v = merge3(bb[k], l[k], s[k]); if (v === undefined) delete l[k]; else l[k] = v; }
    return l; }
  return s;                                                    // only they changed it, or both changed one value
}
function mergeList(b, l, s) {
  const count = a => { const m = new Map(); for (const x of a) { const k = J(x); m.set(k, (m.get(k) || 0) + 1); } return m; };
  const Bc = count(b), Lc = count(l), removed = new Map(), added = [], pool = new Map(), seen = new Map(), used = new Set();
  for (const [k, n] of Bc) { const d = n - (Lc.get(k) || 0); if (d > 0) removed.set(k, d); }
  for (const x of l) { const k = J(x), n = (seen.get(k) || 0) + 1; seen.set(k, n); if (n > (Bc.get(k) || 0)) added.push(x); (pool.get(k) || pool.set(k, []).get(k)).push(x); }
  const out = [];
  for (const x of s) { const k = J(x), r = removed.get(k) || 0; if (r > 0) { removed.set(k, r - 1); continue; }
    const p = pool.get(k), mine = p && p.length ? p.shift() : null; if (mine) used.add(mine); out.push(mine || x); }
  for (const x of added) if (!used.has(x)) out.push(x);        // ours, unless they made the identical change
  return out;
}
function mergeWorld(S, server) {
  const changed = [];
  for (const k of WORLD_KEYS) { if (server[k] === undefined) continue;
    const before = J(S[k]), v = merge3(base[k] !== undefined ? JSON.parse(base[k]) : null, S[k], server[k]);
    S[k] = v; if (J(v) !== before) changed.push(k); }
  base = snap(server); return { took: changed.length, changed };
}
const own = () => B.mode === 'visit' ? B.own : null;
// The friends list is reused for a minute (Friends tab and Portal Station), and dropped whenever you change it
let friendsCache = null;
async function friendsList() {
  if (friendsCache && Date.now() - friendsCache.at < 60000) return friendsCache.r;
  const r = await api('/api/friends'); if (r.ok) friendsCache = { at: Date.now(), r }; return r;
}
const dropFriends = () => { friendsCache = null; };

export function setup(boot) {
  B = boot; B.flush = flush;   // the wizard's spells save and reload the island
  B.sendLive = m => send(m);   // main.js sends bonks through the live room
  B.liveLag = () => liveLag();   // about how old a friend's message is when it lands, in seconds
  B.livePeers = () => [...peers.values()].map(p => ({ id: p.id, name: p.name }));   // v1.34: who's here, for group trips
  ownVer = (B.mode === 'visit' || B.mode === 'trip') ? B.ownVersion : (B.version || 0); hostVer = B.hostVersion || 0;
  // v1.26 boat trips: your bag and clams save to your own island's save; the trip island lives in this tab only
  if (B.mode === 'trip') B.onSave = S => { try { sessionStorage.setItem('dw-trip-world', JSON.stringify({ ground: S.ground, cut: S.cut, stumps: S.stumps, plants: S.plants, day: S.day, placed: S.placed })); } catch {} keepPending(S); queue(); };
  if (B.mode === 'account') B.onSave = S => { keepPending(S); queue(); };
  if (B.mode === 'visit') { base = snap(B.save); lastWorld = JSON.stringify(worldForPush(B.save)); B.onSave = S => { keepPending(S); queue(); }; }
  // what the server has: normally the save we loaded, or the server's copy when boot.js picked up changes kept in this browser
  const server = B.serverCopy || (B.mode === 'account' ? B.save : B.own);
  if (B.mode === 'account' && B.save) { base = snap(server); lastAnnounced = J(pick(server, WORLD_KEYS)); }
  pbase = psnap(server);
  if (B.recovered) dirty = true;   // changes kept in this browser last time never reached the server: afterGame saves them
}
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
/* Fewer requests: the free Cloudflare plan allows 100,000 a day for all players together, and saving every couple of
   seconds used most of them. Alone, your island saves online at most once a minute (30 seconds on a visit or trip), and
   right away when you switch apps, close the tab, travel, trade or send mail. With anyone else in the room it saves
   2 seconds after a change, as before, so live island sync stays quick. Every change is also kept in this browser at
   once, so if the page is killed before it saves, boot.js picks it up next time (only if the server copy hasn't moved). */
const pendKey = () => 'driftwood-cloud-pending-' + B.user.id;
// your own save as it would be sent now: the whole island at home, or your own island plus your bag when away
function ownCopy(S) {
  if (B.mode === 'account') return S;
  const mine = { ...B.own, ...pick(S, PLAYER_KEYS) };
  if (B.mode === 'visit') mine.visits = { ...(B.own.visits || {}), [B.host.id]: { day: S.day } };
  return mine;
}
function keepPending(S) { if (!B.user || blocked) return; try { localStorage.setItem(pendKey(), JSON.stringify({ v: ownVer, d: ownCopy(S) })); } catch {} }
// saved: forget the copy kept in this browser, unless it was written on a newer version (another tab that saved since)
function dropPending() { if (!B.user) return; try { const p = JSON.parse(localStorage.getItem(pendKey()) || 'null'); if (p && (p.v | 0) <= ownVer) localStorage.removeItem(pendKey()); } catch {} }
function queue() {
  if (blocked) return; dirty = true;
  if (peers.size) { clearTimeout(timer); dueAt = Date.now() + 2000; timer = setTimeout(flush, 2000); return; }
  const delay = B.mode === 'account' ? 60000 : 30000, at = Date.now() + delay;
  if (timer && dueAt <= at) return;   // a save is already coming sooner
  clearTimeout(timer); dueAt = at; timer = setTimeout(flush, delay);
}
// save only if something changed since the last save (switching apps, closing the tab)
function flushIfDirty() { return dirty ? flush() : Promise.resolve(true); }

// Push the current state to the server now. Resolves once it's stored (or failed).
export function flush() {
  clearTimeout(timer); timer = null; if (blocked) return Promise.resolve(false); if (B.mode !== 'account' && B.mode !== 'visit' && B.mode !== 'trip') return Promise.resolve(true);
  // one push at a time, in order, so two pushes never race with the same version
  inflight = (inflight || Promise.resolve()).then(doFlush, doFlush);
  return inflight;
}
async function doFlush() {
  if (blocked) return false;
  dirty = false;   // anything changed from here on marks it again
  const ok = await pushNow();
  if (ok) { if (dirty) keepPending(G().S); else dropPending(); }   // changed while saving: keep it under the new version
  else if (!blocked) dirty = true;   // offline or a server hiccup: tried again on the next change or app switch; the copy in this browser stays
  return ok;
}
async function pushNow() {
  if (!G() || !G().S) return false;   // the game isn't running yet
  {
    const S = G().S;
    if (B.mode === 'account') {
      for (let tries = 0; tries < 3; tries++) {
        const sentW = snap(S), sentP = psnap(S);   // v1.110 what this push sends; the game keeps changing S while it is in flight
        const r = await api('/api/save', { method: 'PUT', body: { data: S, baseVersion: ownVer } });
        if (r.ok) { ownVer = r.version; base = sentW; pbase = sentP; announce(r.version); return true; }
        if (r.status !== 409) return false;
        // someone saved in between. A resident: merge the island and try again. You on another device: this tab is stale.
        const cur = await api('/api/save'); if (!cur.ok || !cur.data) return false;
        if (otherDevice(cur.data)) { staleTab(); return false; }
        const m = mergeWorld(S, cur.data); ownVer = cur.version; showWorld(m.changed);   // v1.34: shown live, no reload
      }
      conflict('Your island keeps changing somewhere else.'); return false;
    }
    if (B.mode === 'trip') {
      // v1.33: a resident (or you on another device) changing your island while you're away used to stop all saving here,
      // and everything gathered on the trip after that was lost. Now: fetch the newer island and save your bag on top of it.
      for (let tries = 0; tries < 3; tries++) {
        const mine = JSON.parse(J({ ...B.own, ...pick(S, PLAYER_KEYS) }));   // v1.110 a copy, frozen as sent
        const r = await api('/api/save', { method: 'PUT', body: { data: mine, baseVersion: ownVer } });
        if (r.ok) { ownVer = r.version; B.own = mine; pbase = psnap(mine); return true; }
        if (r.status !== 409 || !(await refreshOwn())) return false;
      }
      conflict('Your island keeps changing somewhere else.'); return false;
    }
    // visiting: your bag/clams go to your own save; island changes (residents only) go to the host
    let ok = false;
    for (let tries = 0; tries < 3; tries++) {   // v1.33: same retry as trips (your own island may change while you visit)
      const mine = JSON.parse(J({ ...B.own, ...pick(S, PLAYER_KEYS) })); mine.visits = { ...(B.own.visits || {}), [B.host.id]: { day: S.day } };   // v1.110 a copy, frozen as sent
      const r = await api('/api/save', { method: 'PUT', body: { data: mine, baseVersion: ownVer } });
      if (r.ok) { ownVer = r.version; B.own = mine; pbase = psnap(mine); ok = true; break; }
      if (r.status !== 409 || !(await refreshOwn())) break;
      if (tries === 2) conflict('Your own island keeps changing somewhere else.');
    }
    if (B.role === 'resident') {
      for (let tries = 0; tries < 3; tries++) {
        const w = worldForPush(S), ws = JSON.stringify(w);
        if (ws === lastWorld) break;
        const r2 = await api(`/api/visit/${B.host.id}/world`, { method: 'PUT', body: { pass: B.pass, world: w, baseVersion: hostVer } });
        if (r2.ok) { hostVer = r2.version; lastWorld = ws; base = snap(w); send({ t: 'world', v: hostVer }); break; }
        if (r2.status === 409 && r2.world) { const m = mergeWorld(S, r2.world); hostVer = r2.version; lastWorld = JSON.stringify(worldForPush(r2.world)); showWorld(m.changed); continue; }
        ok = false; if (r2.status === 403) G().net.toast(r2.error || 'Your visit has ended.'); break;
      }
    }
    return ok;
  }
}
// v1.33: while away (trip or visit), reload your own save's island part from the server. Your bag and other player
// things always come from this device, so nothing you gathered is lost; the island part is whatever the server has now.
async function refreshOwn() {
  const cur = await api('/api/save'); if (!cur.ok || !cur.data) return false;
  if (otherDevice(cur.data)) { staleTab(); return false; }   // v1.103 you played on another device meanwhile: don't save this tab's bag over it
  B.own = cur.data; ownVer = cur.version; return true;
}
/* v1.34 live island sync */
let lastAnnounced = '';
function announce(v) {   // owner: after a save that changed the island part, tell everyone in the live room
  const w = J(pick(G().S, WORLD_KEYS)); if (w === lastAnnounced) return; lastAnnounced = w; send({ t: 'world', v });
}
function showWorld(keys) { if (keys && keys.length) G().net.applyWorld(keys); }
async function doPull() {
  const S = G().S;
  if (B.mode === 'account') {
    const cur = await api('/api/save'); if (!cur.ok || !cur.data || cur.version <= ownVer) return;
    if (otherDevice(cur.data)) { staleTab(); return; }
    const m = mergeWorld(S, cur.data); ownVer = cur.version; lastAnnounced = J(pick(cur.data, WORLD_KEYS)); showWorld(m.changed);
    if (J(pick(S, WORLD_KEYS)) !== lastAnnounced) queue();   // we had unsaved island changes: save them on top
  } else if (B.mode === 'visit') {
    const r = await api(`/api/visit/${B.host.id}/world?pass=${encodeURIComponent(B.pass)}`); if (!r.ok || !r.world || r.version <= hostVer) return;
    const m = mergeWorld(S, r.world); hostVer = r.version; lastWorld = JSON.stringify(worldForPush(r.world)); showWorld(m.changed);
    if (B.role === 'resident' && JSON.stringify(worldForPush(S)) !== lastWorld) queue();
  }
}
// pulls go through the same queue as saves, so a pull and a save never race on the version number
function pullWorld() { if (blocked) return; inflight = (inflight || Promise.resolve()).then(doPull, doPull).catch(() => {}); }
function conflict(why) {
  blocked = true; clearTimeout(timer);
  banner(`${why} Reload to get the latest copy. (Your most recent changes here may be lost.)`, 'Reload', () => location.reload(), true);
}

/* ---------- live room ---------- */
let ws = null, wsTries = 0, lastPos = '', posTimer = null, peers = new Map(), trade = null;
const liveOwner = () => B.mode === 'visit' ? B.host.id : B.mode === 'account' ? B.user.id : null;
// v1.34: friends on a boat trip together share a room named after the trip
const tripRoom = () => B.mode === 'trip' && B.trip && /^[a-f0-9]{24}$/.test(B.trip.room || '') ? B.trip.room : null;
function connect() {
  const owner = liveOwner(), room = tripRoom(); if (!owner && !room) return;
  const u = apiUrl(room ? `api/live/trip/${room}` : `api/live/${owner}` + (B.mode === 'visit' ? `?pass=${encodeURIComponent(B.pass)}` : ''));
  u.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(u);
  ws.onopen = () => { wsTries = 0; lastPos = ''; lastLk = ''; sent = null; pingAt = 0; };
  ws.onmessage = ev => { if (ev.data === 'dw-pong') { pong(); return; } let m; try { m = JSON.parse(ev.data); } catch { return; } onLive(m); };
  ws.onclose = ev => { for (const id of peers.keys()) G().net.remoteLeave(id); peers.clear(); renderHere(); ws = null;
    if (ev.code === 4000) return;   // opened in another tab
    setTimeout(connect, Math.min(30000, 1000 * 2 ** wsTries++)); };
}
// game and island-changed notes only go to the others in the room, so with nobody else here they are not sent at all
const send = m => { if (!ws || ws.readyState !== 1) return; if (!peers.size && (m.t === 'game' || m.t === 'world')) return; ws.send(JSON.stringify(m)); };
function onLive(m) {
  const net = G().net;
  switch (m.t) {
    case 'hello': if (m.you) { myId = m.you; B.myId = m.you; } for (const p of m.peers) { peers.set(p.id, p); net.remoteUpsert(p.id, p.name, p.st); } if (peers.size && dirty) flush(); renderHere(); break;
    case 'join': peers.set(m.id, m); lastPos = ''; lastLk = ''; sent = null; if (dirty) flush();   // show the newcomer where we are and the latest island
      net.remoteUpsert(m.id, m.name); net.toast(`${m.name} ${m.id === liveOwner() ? 'is home' : 'arrived'}!`); renderHere(); break;
    case 'leave': { const p = peers.get(m.id); peers.delete(m.id); net.remoteLeave(m.id); if (p) net.toast(`${p.name} left.`); if (trade && trade.with === m.id) trade = null; renderHere(); break; }
    case 'pos': { const p = peers.get(m.id); if (p) { p.st = m.lk || !p.st ? m : { ...m, lk: p.st.lk }; net.remoteUpsert(m.id, p.name, m); } break; }
    case 'emote': net.remoteEmote(m.id === myId ? 'me' : m.id, m.e); break;
    case 'game': if (m.id !== myId && m.d) { if (m.d.trip) { if (net.trip) net.trip(m.id, peers.get(m.id)?.name || 'A friend', m.d); } else net.party(m.id, m.d); } break;   // party games (v1.14), group trips (v1.34)
    case 'bonk': if (m.id === myId) break; if (m.to === myId) net.bonked('me', m.id, +m.dx || 0, +m.dz || 0, +m.p || 1); else if (peers.has(m.to)) net.bonked(m.to, m.id, +m.dx || 0, +m.dz || 0); break;
    case 'world': pullWorld(); break;   // v1.34: someone changed the island: fetch and show it live
    case 'gift': openMail(true, m.name); break;
    case 'mail': if (m.to === myId) mailChanged(); break;   // a friend posted something to you while you're home
    case 'trade-ask': askTrade(m); break;
    case 'trade-open': trade = { id: m.trade, with: m.with, offer: {}, ok: {}, mine: [] }; openPanel('here'); break;
    case 'trade-state': if (trade && trade.id === m.trade) { trade.offer = m.offer; trade.ok = m.ok; if (panelTab === 'here') renderPanel(); } break;
    case 'trade-end': if (trade && trade.id === m.trade) {
        if (m.done) { applyServerBag(m); net.toast('Trade done!'); } else net.toast('Trade cancelled' + (m.by && m.by !== 'disconnect' ? ': ' + m.by : '.'));
        trade = null; if (panelTab === 'here') renderPanel(); } break;
  }
}
let myId = null;
function applyServerBag(r) {
  if (B.mode === 'visit') { B.own.inv = r.inv; if (r.seen) B.own.seen = r.seen; }
  ownVer = r.version; G().net.setInventory(r.inv, r.seen, r.equip);
  // the server changed only the bag, on top of the copy we last synced: keep the player base in step
  try { const pb = JSON.parse(pbase || '{}'); pb.inv = r.inv; if (r.seen) pb.seen = r.seen; if (r.equip !== undefined) { if (r.equip === null) delete pb.equip; else pb.equip = r.equip; } pbase = psnap(pb); } catch {}
}
/* Sending where you are, only while someone else is in the room. When a message is due, and how speed is worked out,
   is in net-core.js. Your look (up to 1500 characters) only goes out when it changes, when someone joins and
   when you connect. The round trip to the room is measured with 'dw-ping', which Cloudflare answers itself at no cost. */
const PING_EVERY = 2000;
let lastLk = '', sent = null, velS = null, rtt = null, pingAt = 0, pingT = 0;
// round trip to the room: Cloudflare answers 'dw-ping' itself (no cost); one at a time, given up on after 5 seconds
function ping() { const now = performance.now(); if (!ws || ws.readyState !== 1 || !peers.size || (pingAt && now - pingAt < 5000) || now - pingT < PING_EVERY) return;
  pingAt = pingT = now; try { ws.send('dw-ping'); } catch {} }
function pong() { if (!pingAt) return; const r = performance.now() - pingAt; pingAt = 0; if (r >= 0 && r < 5000) rtt = rtt == null ? r : rtt * 0.7 + r * 0.3; }
const liveLag = () => rtt == null ? 0.05 : Math.min(0.25, rtt / 2000);
function tickPos() {
  const g = G(); if (!g || !g.net.started || !ws || ws.readyState !== 1 || !peers.size) return;   // nobody to see it: send nothing
  ping();
  const st = g.net.playerState(), now = performance.now();
  velS = NETC.ownVel(velS, st, now);
  const lk = st.lk; delete st.lk; st.vx = velS.vx; st.vz = velS.vz;
  const k = JSON.stringify(st), lkDue = !!lk && lk !== lastLk;
  if (k === lastPos && !lkDue) return;
  if (!lkDue && !NETC.posDue(st, sent, now)) return;
  if (lkDue) { st.lk = lk; lastLk = lk; }
  lastPos = k; sent = { x: st.x, z: st.z, vx: st.vx, vz: st.vz, t: now, flags: NETC.posFlags(st) }; send({ t: 'pos', ...st });
}

/* ---------- banner + panel UI ---------- */
function banner(text, btn, fn, sticky) {
  let el = $('#netBanner'); if (!el) { el = document.createElement('div'); el.id = 'netBanner'; document.body.appendChild(el); }
  el.innerHTML = `<span>${esc(text)}</span>${btn ? `<button class="btn">${esc(btn)}</button>` : ''}${sticky ? '' : '<button class="x" aria-label="Close">x</button>'}`;
  el.style.display = 'flex'; if (btn) el.querySelector('.btn').onclick = fn; const x = el.querySelector('.x'); if (x) x.onclick = () => el.style.display = 'none';
}
let panelTab = 'island';
function openPanel(tab) { panelTab = tab || panelTab; $('#netPanel').classList.add('show'); renderPanel(); }
function closePanel() { $('#netPanel').classList.remove('show'); }
const online = () => B.online && (B.mode === 'account' || B.mode === 'visit');
const tabs = () => online() ? [['island', B.mode === 'visit' ? 'Visit' : 'Island'], ['friends', 'Friends'], ['here', 'Here now']] : [['island', 'Account']];

async function renderPanel() {
  const body = $('#netBody'), S = G().S;
  $('#netTabs').innerHTML = tabs().map(([k, n]) => `<button class="tab${k === panelTab ? ' on' : ''}" data-k="${k}">${n}</button>`).join('');
  $('#netTabs').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { panelTab = b.dataset.k; renderPanel(); });
  if (panelTab === 'island') {
    if (B.mode === 'guest') {
      body.innerHTML = `<div class="notice warn"><b>Guest island</b><br>Your island is saved only in this browser. Clearing browser data, private browsing, or switching phones will lose it, and some phone browsers delete data from sites you haven't visited in a while.</div>
        <div class="notice">Guest limits: wallet up to 10,000 clams, common and uncommon finds only, house up to 12 floor squares, fewer house styles.</div>
        ${B.online ? '<button class="btn" id="mkAcct">Make an account and keep this island</button>' : '<div class="muted">Accounts are not available on this copy of the game.</div>'}`;
      const b = $('#mkAcct'); if (b) b.onclick = async () => { closePanel(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(G().S)); } catch {} const ok = await signUpScreen({ sub: 'Your guest island moves to your account after you sign in. We email you a 6-digit code, no password needed.' }); if (ok) { location.reload(); return; } const el = $('#bootUI'); if (el) el.remove(); };
    } else if (B.mode === 'trip') {
      body.innerHTML = `<div class="notice">On a boat trip to <b>${esc((B.trip && B.trip.name) || 'a little island')}</b>.<br><span class="muted">Your bag and clams are saved to your account as you go. Talk to Skipper Wick on the dock to sail home.</span></div>`;
    } else if (B.mode === 'visit') {
      body.innerHTML = `<div class="notice">Visiting <b>${esc(B.host.name)}</b>'s island${B.host.island ? ', ' + esc(B.host.island) : ''}, as a <b>${B.role}</b>.<br><span class="muted">${B.role === 'resident' ? 'You can change things here like the owner can.' : 'You can look around, pick fruit, dig fossils and shop. Your bag and clams are your own.'}</span></div>
        <button class="btn" id="giftHost">Leave a gift for ${esc(B.host.name)}</button> <button class="btn alt" id="goHome">Go home</button>`;
      $('#giftHost').onclick = () => pickGift(B.host.id, B.host.name, false);
      $('#goHome').onclick = async () => { await flush(); travelNote('home'); location.href = location.pathname; };
    } else {
      body.innerHTML = `<div class="notice">Signed in as <b>${esc(B.user.displayName)}</b> <span class="muted">(${esc(B.user.email)})</span><br><span class="muted">Your island is saved online.</span></div>
        <button class="btn alt" id="logout">Sign out</button>
        <div style="margin-top:18px"><button class="btn sm alt" id="delAcct">Delete my account</button></div>`;
      $('#delAcct').onclick = async () => { const t = window.prompt ? window.prompt('This deletes your island, friends and mail for good. Type DELETE to confirm.') : null; if (t !== 'DELETE') return;
        const r = await api('/api/me', { method: 'DELETE', body: { confirm: 'DELETE' } }); if (r.ok) { blocked = true; try { localStorage.removeItem(pendKey()); } catch {} location.href = location.pathname; } else G().net.toast(r.error || 'Could not delete.'); };
      $('#logout').onclick = async () => { await flush(); await api('/api/auth/logout', { method: 'POST' }); try { localStorage.removeItem('dw-signedin'); } catch {} location.href = location.pathname; };
    }
  }
  if (panelTab === 'friends') {
    body.innerHTML = '<div class="muted">Loading...</div>';
    const f = await friendsList(); if (panelTab !== 'friends') return;
    const canInvite = B.mode === 'account';
    const inv = f.invitable || [];   // v1.55: friends who can't come over right now
    body.innerHTML = `${canInvite ? `<div class="notice"><b>Invite a friend</b><br><span class="muted">Only your friends and people you send a link to can visit. There's no way for strangers to find your island.</span>
        <label class="f">They can <select id="invRole"><option value="visitor">Visit (look, pick fruit, shop)</option><option value="resident">Live here (change anything, like you)</option></select></label>
        <label class="f">For <select id="invStand"><option value="0">One visit</option><option value="1">Any time (standing invite)</option></select></label>
        <div id="resWarn" class="notice warn" style="display:none">Residents can cut trees, move things and change your island just like you. Only invite people you know in real life and trust.</div>
        ${inv.length ? `<b style="display:block;margin-top:8px">Invite a friend over</b><span class="muted">No link needed. They get a letter saying they can come.</span>${inv.map(v => `<div class="row"><span><b>${esc(v.name)}</b><br><span class="muted">${v.visitUsed ? 'Their visit was used' : 'Can\'t visit you yet'}</span></span><span><button class="btn sm" data-inv="${v.friendId}" data-name="${esc(v.name)}">Invite</button></span></div>`).join('')}
        <b style="display:block;margin-top:8px">Someone new</b>` : ''}
        <div class="muted" style="margin-top:6px">Know their name in the game? Type it exactly. They get a letter and decide whether to accept.</div>
        <div class="copyRow" style="margin-top:4px"><input id="invName" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Their name, exactly"><button class="btn sm" id="invByName">Send invite</button></div>
        <div style="margin-top:8px"><span class="muted">Or send a link:</span> <button class="btn" id="mkInv">Make invite link</button></div><div id="invOut"></div></div>` : ''}
      <b>Islands you can visit</b>${(f.canVisit || []).length ? f.canVisit.map(v => `<div class="row"><span><b>${esc(v.name)}</b>${v.island ? ' · ' + esc(v.island) : ''}<br><span class="muted">${v.role}${v.standing ? ', any time' : ', ' + v.visitsLeft + ' visit left'}</span></span>
        <span><button class="btn sm" data-visit="${v.ownerId}" data-name="${esc(v.name)}" ${!v.standing && v.visitsLeft <= 0 ? 'disabled' : ''}>Visit</button> <button class="btn sm alt" data-gift="${v.ownerId}" data-name="${esc(v.name)}">Gift</button> <button class="btn sm alt" data-leave="${v.ownerId}">Remove</button></span></div>`).join('') : '<div class="muted">None yet. Ask a friend for an invite link.</div>'}
      ${canInvite ? `<b style="display:block;margin-top:12px">Who can visit you</b>${(f.visitors || []).length ? f.visitors.map(v => `<div class="row"><span><b>${esc(v.name)}</b><br><span class="muted">${v.role}${v.standing ? ', any time' : v.visitsLeft > 0 ? ', ' + v.visitsLeft + ' visit left' : ', visit used'}</span></span>
        <span><button class="btn sm alt" data-role="${v.friendId}" data-r="${v.role}" data-s="${v.standing ? 1 : 0}">${v.role === 'resident' ? 'Make visitor' : 'Make resident'}</button> <button class="btn sm alt" data-gift="${v.friendId}" data-name="${esc(v.name)}">Gift</button> <button class="btn sm alt" data-revoke="${v.friendId}">Remove</button></span></div>`).join('') : '<div class="muted">Nobody yet.</div>'}` : ''}`;
    const role = $('#invRole'); if (role) role.onchange = () => $('#resWarn').style.display = role.value === 'resident' ? '' : 'none';
    // invite by exact name: no search and no suggestions, so nobody can browse for players
    const bn = $('#invByName'); if (bn) bn.onclick = async () => { const nm = ($('#invName').value || '').trim(); if (!nm) { $('#invName').focus(); return; }
      if (role.value === 'resident' && !confirmBox(`Residents can change or ruin your island. Only invite people you know in real life and trust. Invite ${nm} to live here?`)) return;
      bn.disabled = true; const r = await api('/api/invites/byname', { method: 'POST', body: { name: nm, role: role.value, standing: $('#invStand').value === '1' } }); bn.disabled = false;
      if (!r.ok) { $('#invOut').innerHTML = `<div class="muted" style="margin-top:6px;color:#c0503a">${esc(r.error || 'Could not send the invite. Try again.')}</div>`; return; }
      dropFriends(); $('#invName').value = ''; $('#invOut').innerHTML = `<div class="muted" style="margin-top:6px">Invite sent to ${esc(nm)}. Once they accept it in their mailbox, they'll show up here.</div>`; };
    const mk = $('#mkInv'); if (mk) mk.onclick = async () => {
      if (role.value === 'resident' && !confirmBox('Residents can change or ruin your island. Only invite people you know in real life and trust. Make a resident invite?')) return;
      const r = await api('/api/invites', { method: 'POST', body: { role: role.value, standing: $('#invStand').value === '1' } });
      if (!r.ok) { $('#invOut').textContent = r.error || 'Could not make an invite. Try again.'; return; }
      $('#invOut').innerHTML = `<div class="copyRow"><input readonly value="${esc(r.url)}"><button class="btn sm" id="cp">Copy</button></div><div class="muted">Works once, for one person, for 14 days.</div>`;
      $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(r.url); $('#cp').textContent = 'Copied'; } catch { $('#invOut input').select(); } };
    };
    // v1.55: invite a friend over with the role and one-visit/standing picked above
    body.querySelectorAll('[data-inv]').forEach(b => b.onclick = async () => {
      if (role.value === 'resident' && !confirmBox(`Residents can change or ruin your island. Only invite people you know in real life and trust. Invite ${b.dataset.name} to live here?`)) return;
      b.disabled = true;
      const r = await api(`/api/friends/${b.dataset.inv}/invite`, { method: 'POST', body: { role: role.value, standing: $('#invStand').value === '1' } });
      if (!r.ok) { G().net.toast(r.error || 'Could not invite. Try again.'); b.disabled = false; return; }
      dropFriends(); G().net.toast(`Invited ${b.dataset.name}.${r.letter ? ' A letter is on its way to them.' : ''}`); renderPanel();
    });
    body.querySelectorAll('[data-visit]').forEach(b => b.onclick = async () => { await flush(); sessionStorage.setItem('dw-visit', b.dataset.visit); travelNote('visit', b.dataset.name); location.reload(); });
    body.querySelectorAll('[data-gift]').forEach(b => b.onclick = () => pickGift(b.dataset.gift, b.dataset.name, false));
    body.querySelectorAll('[data-leave]').forEach(b => b.onclick = async () => { if (!confirmBox('Remove this island from your list? You would need a new invite to visit again.')) return; await api(`/api/links/${b.dataset.leave}/${B.user.id}`, { method: 'DELETE' }); dropFriends(); renderPanel(); });
    body.querySelectorAll('[data-revoke]').forEach(b => b.onclick = async () => { if (!confirmBox('Stop this friend from visiting your island?')) return; await api(`/api/links/${B.user.id}/${b.dataset.revoke}`, { method: 'DELETE' }); dropFriends(); renderPanel(); });
    body.querySelectorAll('[data-role]').forEach(b => b.onclick = async () => { const to = b.dataset.r === 'resident' ? 'visitor' : 'resident';
      if (to === 'resident' && !confirmBox('Residents can change or ruin your island. Only do this for people you know in real life and trust.')) return;
      await api(`/api/links/${B.user.id}/${b.dataset.role}`, { method: 'PATCH', body: { role: to, standing: b.dataset.s === '1' } }); dropFriends(); renderPanel(); });
  }
  if (panelTab === 'here') renderHere();
}

function renderHere() {
  if (!$('#netPanel')?.classList.contains('show') || panelTab !== 'here') return;
  const body = $('#netBody'), S = G().S, ITEMS = G().ITEMS;
  if (trade) {
    const other = peers.get(trade.with)?.name || 'Friend';
    const theirs = (trade.offer[trade.with] || []), mine = new Set((trade.offer[myId] || []).map(i => i.slot));
    body.innerHTML = `<div class="notice"><b>Trading with ${esc(other)}</b><br><span class="muted">Items only. Both of you tap Ready to swap. Changing an offer un-readies both.</span></div>
      <b>They offer</b><div class="grid">${theirs.length ? theirs.map(i => `<div class="slot"><img src="${G().itemThumb(i.id)}"><span>${esc(ITEMS[i.id]?.name || i.id)}</span></div>`).join('') : '<span class="muted">Nothing yet</span>'}</div>
      <b>Tap your items to offer (up to 8)</b><div class="grid">${S.inv.map((e, i) => `<div class="slot${mine.has(i) ? ' on' : ''}" data-s="${i}"><img src="${G().itemThumb(e.id)}"><span>${esc(ITEMS[e.id]?.name || e.id)}${e.n > 1 ? ' x' + e.n : ''}</span></div>`).join('')}</div>
      <div style="margin-top:10px"><button class="btn" id="tOk" ${trade.ok[myId] ? 'disabled' : ''}>${trade.ok[myId] ? 'Ready, waiting...' : 'Ready'}</button> <button class="btn alt" id="tNo">Cancel</button> ${trade.ok[trade.with] ? '<span class="muted">' + esc(other) + ' is ready</span>' : ''}</div>`;
    body.querySelectorAll('[data-s]').forEach(el => el.onclick = () => { const i = +el.dataset.s; const cur = (trade.offer[myId] || []).filter(x => x.slot !== i);
      if (cur.length === (trade.offer[myId] || []).length) { if (cur.length >= 8) return; if (ITEMS[S.inv[i].id]?.noGift) { G().net.toast('That one stays with you.'); return; } cur.push({ slot: i, id: S.inv[i].id }); }
      send({ t: 'trade-offer', trade: trade.id, items: cur }); });
    $('#tOk').onclick = async () => { await flush(); send({ t: 'trade-ok', trade: trade.id, version: ownVer }); };
    $('#tNo').onclick = () => { send({ t: 'trade-cancel', trade: trade.id }); };
    return;
  }
  const list = [...peers.values()];
  body.innerHTML = `<button class="btn" id="partyGo" style="margin-bottom:10px">Party games</button><br><b>Say something</b><div class="emotes">${EMOTES.map(([k, t]) => `<button class="btn sm alt" data-e="${k}">${t}</button>`).join('')}</div>
    <b style="display:block;margin-top:10px">On this island now</b>${list.length ? list.map(p => `<div class="row"><span><b>${esc(p.name)}</b><br><span class="muted">${p.role === 'owner' ? 'lives here' : p.role}</span></span><span><button class="btn sm" data-give="${p.id}" data-name="${esc(p.name)}">Give</button> <button class="btn sm alt" data-trade="${p.id}">Trade</button></span></div>`).join('') : `<div class="muted">Nobody else is here right now.${B.mode === 'account' ? ' Friends you invite show up here when they visit.' : ''}</div>`}`;
  body.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { send({ t: 'emote', e: b.dataset.e }); });
  $('#partyGo').onclick = () => { closePanel(); G().party.open(); };
  body.querySelectorAll('[data-give]').forEach(b => b.onclick = () => pickGift(b.dataset.give, b.dataset.name, true));
  body.querySelectorAll('[data-trade]').forEach(b => b.onclick = () => { send({ t: 'trade-ask', to: b.dataset.trade }); G().net.toast('Asked to trade...'); });
}
function askTrade(m) {
  banner(`${m.name} wants to trade items.`, 'Trade', () => { $('#netBanner').style.display = 'none'; send({ t: 'trade-accept', trade: m.trade }); });
}
function confirmBox(text) { return window.confirm ? window.confirm(text) : true; }

// Choose an item from your bag to send. direct=true: they're here, it goes straight into their bag.
function pickGift(toId, toName, direct) {
  openPanel(panelTab); const body = $('#netBody'), S = G().S, ITEMS = G().ITEMS;
  body.innerHTML = `<div class="notice">Pick an item to ${direct ? 'give to' : 'mail to'} <b>${esc(toName)}</b>. One at a time. Clams can't be sent.</div>
    <div class="grid">${S.inv.map((e, i) => `<div class="slot" data-s="${i}"><img src="${G().itemThumb(e.id)}"><span>${esc(ITEMS[e.id]?.name || e.id)}${e.n > 1 ? ' x' + e.n : ''}</span></div>`).join('') || '<span class="muted">Your bag is empty.</span>'}</div>
    <button class="btn alt" id="gBack" style="margin-top:8px">Back</button>`;
  $('#gBack').onclick = () => renderPanel();
  body.querySelectorAll('[data-s]').forEach(el => el.onclick = async () => {
    const i = +el.dataset.s, it = S.inv[i]; if (!it) return;
    if (ITEMS[it.id]?.noGift) { G().net.toast('That one stays with you.'); return; }   // v1.38 relics and story parts
    await flush();
    const r = await api('/api/mail', { method: 'POST', body: { to: toId, slot: i, id: it.id, direct, baseVersion: ownVer } });
    if (!r.ok) { G().net.toast(r.error === 'conflict' ? 'Your bag changed. Try again.' : (r.error || 'Could not send.')); return; }
    applyServerBag(r); G().net.toast(direct ? `Gave ${ITEMS[it.id].name} to ${toName}.` : `Sent ${ITEMS[it.id].name} to ${toName}. It'll be waiting on their doorstep.`); if (direct) send({ t: 'gift', to: toId }); renderPanel();
  });
}
async function claim(id) {
  await flush();
  const r = await api(`/api/mail/${id}/claim`, { method: 'POST', body: { baseVersion: ownVer } });
  if (!r.ok) { G().net.toast(r.error === 'full' ? 'Your bag is full. Make room first.' : r.error === 'conflict' ? 'Your bag changed. Try again.' : (r.error || 'Could not open it.')); return false; }
  if (r.inv) applyServerBag(r);   // v1.103 a plain letter leaves the save alone; its version may be newer than this tab's, so don't adopt it
  if (r.item && r.item.id) G().net.toast(`You got ${G().ITEMS[r.item.id]?.name || 'a gift'}!`);
  mailChanged();
  return true;
}
// the mailbox and the doorstep package in the game (main.js) refresh from the server when mail changes
const mailChanged = () => { try { G().mailbox && G().mailbox.refresh(); } catch {} };
// Someone handed us something in person: take it right away if there's room
async function openMail(directOnly, fromName) {
  const r = await api('/api/mail'); const list = (r.mail || []).filter(m => !directOnly || m.direct);
  for (const m of list) { const ok = await claim(m.id); if (!ok) { G().net.toast(`${fromName || 'A friend'} sent you something. It's waiting on your doorstep.`); mailChanged(); break; } }
}

// v1.100 tells the next page's loading screen where you're going ("Sailing back / Home", "Sailing to Sam's island")
function travelNote(kind, name) { try { sessionStorage.setItem('dw-travel', kind); if (name) sessionStorage.setItem('dw-travel-name', String(name).slice(0, 40)); } catch {} }

/* ---------- after the game has loaded ---------- */
export function afterGame() {
  // panel markup
  const p = document.createElement('div'); p.id = 'netPanel';
  p.innerHTML = `<div class="sheet"><div class="head"><div id="netTabs"></div><button class="x" id="netX" aria-label="Close">x</button></div><div id="netBody"></div></div>`;
  document.body.appendChild(p); $('#netX').onclick = closePanel; p.onclick = e => { if (e.target === p) closePanel(); };
  // HUD button
  const bar = $('#bar'), menu = $('#bMenu');
  const btn = document.createElement('button'); btn.className = 'rbtn'; btn.id = 'bNet';
  btn.innerHTML = `<svg viewBox="0 0 32 32"><circle cx="11" cy="12" r="4.5" fill="#f2c6a8" stroke="#8b6b50" stroke-width="2"/><circle cx="22" cy="13" r="4" fill="#bfe0d8" stroke="#3f7f78" stroke-width="2"/><path d="M3 26c1-5 4-7 8-7s7 2 8 7z" fill="#e9b77d" stroke="#8b6b50" stroke-width="2"/><path d="M16 26c1-4 3-6 6-6s5 2 6 6z" fill="#9ad3c9" stroke="#3f7f78" stroke-width="2"/></svg><span>${B.mode === 'guest' ? 'Account' : 'Friends'}</span>`;
  if (menu && menu.parentNode === bar) bar.insertBefore(btn, menu); else bar.appendChild(btn); btn.onclick = () => openPanel(B.mode === 'guest' ? 'island' : (peers.size ? 'here' : panelTab));
  // start screen text
  if (B.startMsg) { const m = $('#backMsg'); if (m) m.textContent = B.startMsg; }
  if (B.prefillName) { const n = $('#inName'); if (n) n.value = B.prefillName; }
  // guest warning once per session
  if (B.mode === 'guest' && !sessionStorage.getItem('dw-guest-warned')) { sessionStorage.setItem('dw-guest-warned', '1');
    setTimeout(() => banner('Guest island: saved in this browser only, and it can be lost.' + (B.online ? ' Make an account to keep it safe.' : ''), B.online ? 'Make account' : null, () => { $('#netBanner').style.display = 'none'; openPanel('island'); }), 4000); }
  // the Portal Station (main.js) uses these to list islands, travel, and open the invite panel
  B.portal = { online: online(),
    list: () => friendsList(),
    visit: async id => { await flush(); sessionStorage.setItem('dw-visit', id); location.reload(); },
    home: async () => { await flush(); travelNote('home'); location.href = location.pathname; },
    invite: () => openPanel('friends'), friends: () => openPanel('friends'), account: () => openPanel('island'),
    // v1.27: a template letter (and maybe a gift from the bag) to a friend's mailbox
    letter: async (to, letter, slot) => { await flush(); const S = G().S, it = slot !== null && slot !== undefined ? S.inv[slot] : null;
      const r = await api('/api/mail', { method: 'POST', body: { to, letter, ...(it ? { slot, id: it.id } : {}), baseVersion: ownVer } });
      if (r.ok) applyServerBag(r); return r; },
    // the mailbox by your house and the package on your doorstep (main.js) read and open mail through these
    mail: {
      list: async () => { const r = await api('/api/mail'); return r.ok ? (r.mail || []) : null; },
      // open one: a gift goes into the bag (server-checked), a letter just gets marked read. Returns the server's answer.
      open: async id => { await flush(); const r = await api(`/api/mail/${id}/claim`, { method: 'POST', body: { baseVersion: ownVer } });
        if (r.ok && r.inv) applyServerBag(r); return r; },
      // a friend invite sent by name: accept links you, either way the letter is cleared
      accept: async (id, code) => { const a = await api(`/api/invites/${code}/accept`, { method: 'POST' }); dropFriends();
        if (!a.ok && a.status !== 410) return a;
        await api(`/api/mail/${id}/claim`, { method: 'POST', body: { baseVersion: ownVer } }); return a; },
      decline: id => api(`/api/mail/${id}/claim`, { method: 'POST', body: { baseVersion: ownVer } }),
      friends: () => openPanel('friends'),
    },
    // visiting: leave something in the host's mailbox (it shows up on their doorstep)
    giftHost: B.mode === 'visit' && B.host ? () => pickGift(B.host.id, B.host.name, false) : null };
  if (online() || tripRoom()) {
    if (B.user) { myId = B.user.id; B.myId = myId; }   // known from startup, no extra request
    connect(); posTimer = setInterval(tickPos, NETC.POS_POLL);
    // mail check
    setTimeout(mailChanged, 4000);
  }
  // saving online (home, visits and every boat trip, with or without friends along)
  if (B.mode === 'account' || B.mode === 'visit' || B.mode === 'trip') {
    if (B.recovered) setTimeout(() => flush(), 3000);   // the game is up: save what boot.js picked up from this browser
    addEventListener('pagehide', () => { flushIfDirty(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) flushIfDirty(); else if (B.mode === 'account') { pullWorld(); mailChanged(); } });   // v1.103 coming back to a tab: check for a newer save first
  }
}
// let the game send emotes from elsewhere later
export const emote = e => send({ t: 'emote', e });
