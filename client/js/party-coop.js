/* =====================================================================
   CO-OP PARTY GAMES: the shared part of team games (Firefly Lantern Night, Workshop Rush).
   One player hosts: they run the clock and the rules and send the state to everyone ~10 times a second
   (`game` messages with k:'co'). Others press Join. Everyone sends what they do (catch, drop, hammer...)
   to the host as 'act' messages, and shows it right away on their own screen.
   Practice puts islander buddies on your team. Prizes only when 2 or more real players take part.
   A game module gives `def`: its name, how-to lines, time, and hooks:
     setup(G) / teardown(G)      build and remove its things (every device that sees the game)
     begin(G)                    host: fresh rules state when play starts
     hostTick(G, dt)             host: run the rules
     tick(G, dt, t)              everyone: animate, check what I'm touching
     snap(G) / load(G, s)        host packs its state / others unpack it
     act(G, from, a)             host: someone did something
     ev(G, e)                    everyone: a one-off event from the host (a sound, a burst)
     swing(G)                    my swing during play; true if the game used it
     bot(G, b, dt, t)            host: one islander buddy's turn
     result(G)                   host: { win, line }
     hud(G)                      html for the game's part of the box; hudKey(G) says when to redraw it
     spot(G, slot)               [x, z, face] where a player starts
     room                        optional: the id of a room (away from the island) the game happens in
     ringR                       optional: a fenced ring on open ground, like Bonk Ball
   ===================================================================== */
import * as THREE from 'three';
import { M, mk, G as GEO } from './models.js';

const TAU = Math.PI * 2;
export const COLS = [0xef7a5a, 0x4fb8c8, 0xf2c24a, 0xa98ad8], CSS = ['#ef7a5a', '#4fb8c8', '#e9b632', '#a98ad8'];
const SOFT = new Set(['tree', 'rock', 'stump', 'weed', 'dig', 'item', 'furn']);
const MAXP = 4, COUNT = 3, END_T = 8, LOBBY_MAX = 300, B_SPEED = 4.3;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// the lobby line while Start is waiting on people still reading the rules popup
export const readWait = (list, me) => { const n = list.map(p => p.id === me ? 'you' : esc(p.name)); if (!n.length) return 'Starting...';
  return `Starts once ${n.join(' and ')} ${n.length === 1 && n[0] !== 'you' ? 'clicks' : 'click'} through the rules`; };
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
export const fmtT = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

let UI = null;   // one box and one big caption, shared by every co-op game
function ensureUI() {
  if (UI) return UI;
  const st = document.createElement('style'); st.textContent = `
#coopBox{position:absolute;left:calc(env(safe-area-inset-left) + 10px);top:calc(env(safe-area-inset-top) + 150px);pointer-events:auto;max-width:min(290px,calc(100vw - 130px));display:none;flex-direction:column;align-items:flex-start;gap:5px;padding:7px 10px;font-size:13px;text-align:left;z-index:5}
#coopBox.show{display:flex}
#coopBox .pt{font-weight:700;font-size:14px;display:flex;align-items:center;gap:6px;width:100%}
#coopBox .pt small{font-weight:500;color:var(--brown2);flex:1}
#coopBox .chips{display:flex;flex-wrap:wrap;gap:4px}
#coopBox .chip{display:flex;align-items:center;gap:4px;background:#fff;border:2px solid var(--line);border-radius:12px;padding:1px 7px;font-weight:600;font-size:12px}
#coopBox .chip i{width:11px;height:11px;border-radius:50%;display:inline-block}
#coopBox .chip.me{border-color:var(--brown2)}
#coopBox .row2{display:flex;gap:6px;flex-wrap:wrap}
#coopBox .gx{width:100%}
#coopBox button{font-family:inherit;font-weight:700;font-size:14px;border-radius:14px;border:3px solid #fff;padding:6px 14px;cursor:pointer;background:radial-gradient(circle at 40% 35%,#9ee27a,#5fae43);color:#fff;box-shadow:0 3px 0 #3f8a2f}
#coopBox button.alt{background:var(--cream2);color:var(--brown);border-color:var(--line);box-shadow:0 3px 0 rgba(91,67,50,.2)}
#coopBox button.sm{padding:2px 9px;font-size:12px;border-width:2px}
#coopBox button:active{transform:translateY(2px);box-shadow:none}
#coopBig{position:fixed;left:0;right:0;top:42%;text-align:center;pointer-events:none;font-weight:700;font-size:clamp(34px,9vw,68px);color:#fff;-webkit-text-stroke:3px #5b4332;paint-order:stroke;text-shadow:0 5px 0 rgba(91,67,50,.35);opacity:0;transition:opacity .25s;z-index:6;padding:0 12px;line-height:1.1}
#coopBig.small{font-size:clamp(24px,6vw,44px)}
#coopBig.show{opacity:1;animation:cbig .35s ease-out}
@keyframes cbig{0%{transform:scale(.6)}70%{transform:scale(1.12)}100%{transform:scale(1)}}
@media (min-width:700px){#coopBox{max-width:360px}}
body.coopOn #swingBtn{display:block}
body.coopOn #hud.magic #swingBtn{display:none}`;
  document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'coopBox'; box.className = 'pill'; (document.querySelector('#hud') || document.body).appendChild(box);
  const big = document.createElement('div'); big.id = 'coopBig'; document.body.appendChild(big);
  box.addEventListener('pointerdown', e => e.stopPropagation()); box.addEventListener('click', e => e.stopPropagation());
  return UI = { box, big, bigT: 0 }; }
export function bigText(s, dur = 1.2, small) { const u = ensureUI(); u.big.textContent = s; u.big.classList.toggle('small', !!small || s.length > 8); u.big.classList.remove('show'); void u.big.offsetWidth; u.big.classList.add('show'); u.bigT = dur; }

export function createCoop(C, def, H) {
  /* C: the party's helpers from main.js. H: { busy() another party game is on, findArena(R) } */
  const { scene, player, remotes } = C;
  const myId = () => C.BOOT.myId || 'me';
  const myName = () => (C.BOOT.user && C.BOOT.user.displayName) || C.S.player || 'You';
  const online = () => !!C.BOOT.sendLive && !!C.BOOT.myId;
  let G = null, dismissed = null, snapT = 0, now = 0, rendered = '', hudKey = '';
  // the how-to-play popup: the round never starts while anyone taking part still has it open
  let readFor = null, howPending = false;
  function showHow(lines) { if (!G) return; readFor = G.id; howPending = false; C.dialog(def.name, 560, lines, null); }
  function readersLeft() { return G && G.reading ? G.players.filter(p => G.reading.has(p.id)) : []; }
  function doneReading(id) { if (!G || !G.isHost || !G.reading || !G.reading.has(id)) return; G.reading.delete(id); if (G.wantStart && G.ph === 'lobby' && !readersLeft().length) startGame(); else { render(); broadcast(); } }
  const send = d => { if (C.BOOT.sendLive && G && !G.practice) C.BOOT.sendLive({ t: 'game', d: Object.assign({ k: 'co', g: def.key, id: G.id }, d) }); };

  /* ---------- where people are ---------- */
  const botOf = id => (G && G.bots || []).find(b => b.id === id);
  function posOf(id) {
    const b = botOf(id); if (b) return b.pos;
    if (id === myId()) return (def.room ? C.World.inside === def.room : !C.World.inside) ? player.pos : null;
    const r = remotes.get(id); if (!r || !r.seen) return null; if (def.room && (r.in || null) !== def.room) return null; return r.pos; }
  function peersHere() { let n = 0; for (const r of remotes.values()) if (r.seen) n++; return n; }
  const inGame = () => !!G && !!G.joined;
  const me = () => G && G.players.find(p => p.id === myId());

  /* ---------- the ring (for games on open ground) ---------- */
  const drift = M(0xb9a68c, { roughness: 0.95 }), driftD = M(0x9a876c, { roughness: 0.95 }), rope = M(0xd8c49a, { roughness: 1 });
  function buildRing() {
    const A = new THREE.Group(), cy = C.groundY(G.cx, G.cz); A.position.set(G.cx, cy, G.cz); scene.add(A); G.cy = cy; G.ring = A;
    const n = 30, tops = [], UP = new THREE.Vector3(0, 1, 0), R = def.ringR;
    for (let k = 0; k < n; k++) { const a = k / n * TAU, x = Math.cos(a) * R, z = Math.sin(a) * R, y = C.groundY(G.cx + x, G.cz + z) - cy;
      tops.push(new THREE.Vector3(x, y + 0.6, z)); const post = mk(GEO.cyl(0.07, 0.1, 0.75, 6), k % 3 ? drift : driftD, x, y + 0.36, z, A); post.rotation.set((k % 5 - 2) * 0.04, k, (k % 3 - 1) * 0.05); }
    for (let k = 0; k < n; k++) { const a = tops[k], b = tops[(k + 1) % n], mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= 0.05; const dir = b.clone().sub(a), L = dir.length();
      const r = mk(GEO.cyl(0.022, 0.022, L, 4), rope, mid.x, mid.y, mid.z, A); r.quaternion.setFromUnitVectors(UP, dir.normalize()); r.castShadow = false;
      const pen = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.13, 0, 0), new THREE.Vector3(0.13, 0, 0), new THREE.Vector3(0, -0.28, 0)]), new THREE.MeshStandardMaterial({ color: COLS[k % 4], side: THREE.DoubleSide, roughness: 0.8 }));
      pen.position.copy(mid); pen.rotation.y = Math.atan2(-mid.x, -mid.z); A.add(pen); }
    G.rise = 0; A.scale.y = 0.01;
    // trees, rocks and the like inside the ring poof away for the game (only on screen) and come back after
    G.hidden = [];
    for (const e of C.ents) { if (e.removed || !SOFT.has(e.kind) || e.pos.x > 500 || !e.obj || !e.obj.parent) continue; if (Math.hypot(e.pos.x - G.cx, e.pos.z - G.cz) > R + 1.2) continue;
      G.hidden.push({ e, solid: e.solid, parent: e.obj.parent }); e.solid = false; e.obj.parent.remove(e.obj); e.partyHidden = true; C.puff(e.pos.clone().setY(e.pos.y + 1), 0xffffff, 6, 0.6, 1.5, 0.9, 0.5); } }
  function keepHidden() { for (const h of G.hidden || []) if (h.e.obj && h.e.obj.parent) { h.parent = h.e.obj.parent; h.e.obj.parent.remove(h.e.obj); } }
  function showClutter(Q) { for (const h of Q.hidden || []) { const e = h.e; delete e.partyHidden; if (e.removed) continue; e.solid = h.solid; if (e.obj && !e.obj.parent) h.parent.add(e.obj); } Q.hidden = []; }
  function fence() {
    const R = def.ringR, pen = (o, inside) => { const dx = o.pos.x - G.cx, dz = o.pos.z - G.cz, d = Math.hypot(dx, dz) || 1e-6, lim = inside ? R - 0.45 : R + 0.45;
      if (inside ? d > lim : d < lim) { o.pos.x = G.cx + dx / d * lim; o.pos.z = G.cz + dz / d * lim; if (o.obj) { o.obj.position.x = o.pos.x; o.obj.position.z = o.pos.z; } } };
    if (!C.World.inside) { const d = Math.hypot(player.pos.x - G.cx, player.pos.z - G.cz);
      if (inGame() && G.ph !== 'end') { if (d < R + 1.5) pen({ pos: player.pos, obj: player.obj }, true); }
      else if (G.fenceOut) pen({ pos: player.pos, obj: player.obj }, false);
      G.fenceOut = Math.hypot(player.pos.x - G.cx, player.pos.z - G.cz) > R + 0.3; }
    for (const b of G.bots || []) pen(b, true); }

  /* ---------- islander buddies ---------- */
  function addBots(n) {
    G.bots = (C.buddies ? C.buddies(n) : []).map((b, i) => { b.away(); b.pos = new THREE.Vector3(); b.face = 0; b.jel = {}; b.solid = false; b.cd = 0.5; b.think = 0;
      const tag = C.nameTag(b.name); tag.position.y = 2.45; b.obj.add(tag);
      G.players.push({ id: b.id, name: b.name, slot: i + 1, bot: true, score: 0 }); return b; });
    for (const b of G.bots) { if (def.room) { const R = C.ROOMS && C.ROOMS[def.room]; if (R) R.group.add(b.obj); else scene.add(b.obj); } else scene.add(b.obj); } }
  function removeBots(Q) { for (const b of Q.bots || []) { if (b.obj.parent) b.obj.parent.remove(b.obj); b.back(); } Q.bots = []; }
  function placeBots() { for (const b of G.bots || []) { const p = G.players.find(q => q.id === b.id), sp = def.spot(G, p ? p.slot : 1);
      b.pos.set(sp[0], C.groundY(sp[0], sp[1]), sp[1]); b.face = sp[2]; b.obj.rotation.set(0, b.face, 0); b.obj.position.copy(b.pos); b.cd = 0.6 + Math.random() * 0.6; } }
  // walk a buddy toward a point, stepping round trees and posts; returns the distance left
  function botWalk(b, tx, tz, dt, t, sp = 1) {
    const dx = tx - b.pos.x, dz = tz - b.pos.z, d = Math.hypot(dx, dz), u = b.obj.userData; let moving = false;
    if (d > 0.15) { const step = Math.min(d, B_SPEED * sp * dt), a0 = Math.atan2(dx, dz);
      for (const da of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6]) { const a = a0 + da * (b.side || 1), nx = b.pos.x + Math.sin(a) * step, nz = b.pos.z + Math.cos(a) * step;
        if (C.walkable(nx, nz) && (!def.walk || def.walk(G, nx, nz))) { b.pos.x = nx; b.pos.z = nz; moving = true; b.face = a; if (da) b.stuckT = (b.stuckT || 0) + dt; else b.stuckT = 0; break; } }
      if (!moving) { b.side = -(b.side || 1); b.face = a0; }
      if ((b.stuckT || 0) > 1.5) { b.side = -(b.side || 1); b.stuckT = 0; } }
    b.pos.y = C.groundY(b.pos.x, b.pos.z); b.obj.position.copy(b.pos);
    let a = b.face - b.obj.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); b.obj.rotation.y += a * Math.min(1, dt * 10);
    C.jelly(b.obj, b.jel, dt, moving, t, sp);
    const ph = t * 11 * sp, k = moving ? 1 : 0; if (u.legs) { u.legs[0].rotation.x = Math.sin(ph) * 0.7 * k; u.legs[1].rotation.x = -Math.sin(ph) * 0.7 * k; }
    if (u.arms) { u.arms[0].rotation.x = -Math.sin(ph) * 0.6 * k; if (!(b.swingT > 0)) u.arms[1].rotation.x = Math.sin(ph) * 0.6 * k; }
    return Math.hypot(tx - b.pos.x, tz - b.pos.z); }
  function botSwing(b, tx, tz) { b.face = Math.atan2(tx - b.pos.x, tz - b.pos.z); b.swingT = 0.35; }
  function botsTick(dt, t) { for (const b of G.bots || []) { b.keep(); b.cd -= dt;
      const u = b.obj.userData; if (b.swingT > 0) { b.swingT -= dt; if (u.arms) u.arms[1].rotation.x = -Math.sin(Math.max(0, b.swingT) / 0.35 * Math.PI) * 1.6; }
      if (G.ph === 'play') def.bot(G, b, dt, t); else botWalk(b, b.pos.x, b.pos.z, dt, t); } }

  /* ---------- host ---------- */
  function open(practice) {
    if (H.busy && H.busy()) { C.toast('Finish the party game that\'s on first.'); return; }
    if (C.World.inside) { C.toast('Head outside first to start a party game.'); C.Snd.fail(); return; }
    if (C.knockedDown && C.knockedDown()) return;
    let at = [+player.pos.x.toFixed(2), +player.pos.z.toFixed(2)];
    if (def.ringR) { at = H.findArena(def.ringR); if (!at) { C.dialog('Party games', 560, ['There\'s no open, flat spot big enough nearby.', 'Try a wide meadow or the beach, away from trees and buildings.']); return; } }
    if (G) close(null);
    G = { id: Math.random().toString(36).slice(2, 9), host: myId(), hostName: myName(), cx: at[0], cz: at[1], ph: 'lobby', left: LOBBY_MAX, el: 0,
          players: [{ id: myId(), name: myName(), slot: 0, score: 0 }], isHost: true, joined: true, practice: !!practice, bots: [] };
    if (def.ringR) buildRing();
    def.setup(G);
    if (practice) { addBots(def.buddies || 2); if (!G.bots.length) { teardown(G); G = null; C.toast('No islanders are free to play right now.'); return; } }
    G.reading = new Set([myId()]);
    setMode(true); render();
    const lines = [...def.how];
    if (practice) { lines.push(`${G.bots.map(b => b.name).join(' and ')} ${G.bots.length > 1 ? 'are' : 'is'} on your team. No prizes, just for fun.`);
      showHow(lines); G.wantStart = true; render(); if (def.ringR) { placeBots(); goToSpot(true); } return; }
    lines.push(peersHere() ? 'Friends here can join now. Press Start when everyone is in.' : 'Nobody else is here. Friends who arrive can join before you press Start, or pick Practice for islanders to help.');
    showHow(lines); if (def.ringR) goToSpot(true);
    broadcast(); }
  function startGame() {
    if (!G || !G.isHost || G.ph !== 'lobby') return;
    if (readersLeft().length) { G.wantStart = true; render(); broadcast(); return; }   // starts by itself once everyone has clicked through the rules
    G.wantStart = false;
    G.ph = 'count'; G.left = COUNT; G.el = 0; G.result = null; G.prized = false; G.players.forEach(p => p.score = 0);
    G.prize = !G.practice && G.players.filter(p => !p.bot).length >= 2;
    def.begin(G); placeBots(); onPhase(); broadcast(); }
  function broadcast() {
    if (!G || !G.isHost || G.practice) return;
    const d = { op: 'st', h: G.host, hn: G.hostName, c: [G.cx, G.cz], ph: G.ph, left: +G.left.toFixed(1), el: +G.el.toFixed(2), pl: G.players.map(p => [p.id, p.name, p.slot, Math.round(p.score)]) };
    if (G.ph === 'lobby') { d.rd = readersLeft().map(p => p.id); d.ws = G.wantStart ? 1 : 0; }
    if (G.data) d.s = def.snap(G); if (G.result) d.r = [G.result.win ? 1 : 0, G.result.line, G.prize ? 1 : 0];
    send(d); }
  function hostTick(dt) {
    G.left -= dt;
    if (G.practice && G.ph === 'lobby') G.left = LOBBY_MAX;
    if (G.ph === 'lobby' && G.wantStart) G.left = Math.max(G.left, 30);   // Start was pressed: don't put it away while someone finishes reading
    if (G.ph === 'lobby' && G.left <= 0) { close('The game was never started, so it was put away.'); return; }
    if (G.ph === 'count' && G.left <= 0) { G.ph = 'play'; G.left = def.time; G.el = 0; onPhase(); }
    else if (G.ph === 'play') { G.el += dt; def.hostTick(G, dt); if (G.left <= 0 || (def.over && def.over(G))) endGame(); }
    else if (G.ph === 'end' && G.left <= 0) { close(null); return; }
    if (G && G.bots) botsTick(dt, now);
    snapT -= dt; if (snapT <= 0) { snapT = G.ph === 'play' ? 0.1 : 0.4; broadcast(); } }
  function endGame() { if (!G || G.ph === 'end') return; G.result = def.result(G); G.ph = 'end'; G.left = G.practice ? 60 : END_T; onPhase(); broadcast(); }
  function close(why) {
    if (!G) return; const Q = G; if (Q.isHost) send({ op: 'close' }); if (why) C.toast(why);
    teardown(Q); G = null; setMode(false); render(); }
  function teardown(Q) {
    if (Q.torn) return; Q.torn = true;
    removeBots(Q); try { def.teardown(Q); } catch (e) { console.warn('coop teardown', e); }
    if (Q.ring) { scene.remove(Q.ring); Q.ring.traverse(c => { if (c.geometry) c.geometry.dispose(); }); C.sparkBurst(new THREE.Vector3(Q.cx, Q.cy + 1, Q.cz), 20, 5, 0xfff0b0); }
    showClutter(Q);
    if (def.room && C.World.inside === def.room) C.exitRoom();
    if (UI) { UI.big.classList.remove('show'); UI.bigT = 0; } }

  /* ---------- what everyone does ---------- */
  // send something I did to the host (or do it, if I'm the host)
  function act(a) { if (!G) return; if (G.isHost) def.act(G, myId(), a); else send({ op: 'act', a }); }
  // a one-off event from the host
  function ev(e) { if (!G || !G.isHost) return; send({ op: 'ev', e }); if (def.ev) def.ev(G, e); }
  function onPhase() {
    if (!G) return;
    if (G.ph === 'count') { if (inGame()) goToSpot(false); bigText('3', 0.9); setTimeout(() => G && G.ph === 'count' && bigText('2', 0.9), 1000); setTimeout(() => G && G.ph === 'count' && bigText('1', 0.9), 2000); setTimeout(() => G && (G.ph === 'play' || G.ph === 'count') && bigText(def.go || 'Go!', 1, true), 3000); C.Snd.click(); }
    if (G.ph === 'play' && def.onPlay) def.onPlay(G);
    if (G.ph === 'end') finish();
    render(); }
  function finish() {
    const R = G.result || { win: false, line: '' };
    bigText(R.win ? (def.winText || 'You did it!') : (def.loseText || 'So close!'), 3.5, true);
    if (R.win) C.Snd.fanfare(); else C.Snd.fail();
    if (R.line) setTimeout(() => C.toast(R.line), 1200);
    if (def.onEnd) def.onEnd(G, R);
    if (!inGame() || G.prized) return; G.prized = true;
    if (!G.prize) { setTimeout(() => C.toast(G.practice ? 'Practice round. Play with friends to win clams.' : 'Play with a friend to win clams.'), 3200); return; }
    const amt = R.win ? (def.winClams || 400) : (def.tryClams || 150);
    setTimeout(() => { C.addClams(amt); C.toast(R.win ? `+${amt} clams each for the team!` : `+${amt} clams for playing!`); }, 3200); }
  // put me at my starting spot (on the ring, or into the game's room)
  function goToSpot(join) {
    const m = me(); if (!m) return; const [x, z, face] = def.spot(G, m.slot);
    if (def.room) { const R = C.ROOMS[def.room]; if (!R) return;
      if (C.World.inside === def.room) { place(x, z, face); return; }
      if (!C.World.inside) R.exit = [player.pos.x, player.pos.z]; else { const cur = C.ROOMS[C.World.inside]; if (cur && cur.exit) R.exit = cur.exit.slice(); }
      R.entry = [x, z]; C.prep(); C.enterRoom(def.room); setTimeout(() => { if (G && C.World.inside === def.room) place(x, z, face, true); }, 380); return; }
    if (join && Math.hypot(player.pos.x - G.cx, player.pos.z - G.cz) < def.ringR - 0.5) return;
    const go = () => { if (C.meBody.rag) C.endRag(C.meBody); C.prep(); C.puff(player.pos.clone().setY(player.pos.y + 0.8), 0xffffff, 10, 0.6, 2, 0.8, 0.5); place(x, z, face); C.snapCam();
      C.sparkBurst(player.pos.clone().setY(player.pos.y + 1), 14, 3.5, COLS[m.slot % 4]); };
    if (C.World.inside) { C.exitRoom(); setTimeout(() => { if (G && inGame()) go(); }, 450); } else go(); }
  function place(x, z, face, quiet) { player.pos.set(x, C.groundY(x, z), z); player.face = face; player.obj.rotation.set(0, face, 0); player.obj.position.copy(player.pos); if (!quiet) C.snapCam(); else C.snapCam(); }
  function setMode(on) { document.body.classList.toggle('coopOn', !!on); }

  /* ---------- network ---------- */
  function onNet(from, d) {
    if (!d || d.k !== 'co' || d.g !== def.key || typeof d.op !== 'string') return;
    const nm = id => (remotes.get(id) || {}).name || 'Friend';
    if (G && G.isHost && d.id === G.id) {
      if (d.op === 'join') { if (G.ph !== 'lobby') { send({ op: 'full', to: from, why: 'started' }); return; } if (G.players.some(p => p.id === from)) { broadcast(); return; }
        if (G.players.length >= MAXP) { send({ op: 'full', to: from, why: 'full' }); return; }
        const used = new Set(G.players.map(p => p.slot)); let s = 0; while (used.has(s)) s++;
        G.players.push({ id: from, name: nm(from), slot: s, score: 0 }); if (G.reading) G.reading.add(from); C.toast(`${nm(from)} joined ${def.name}!`); C.Snd.pop(); render(); broadcast(); }
      else if (d.op === 'leave') dropPlayer(from);
      else if (d.op === 'rd') doneReading(from);
      else if (d.op === 'act' && G.ph === 'play' && G.players.some(p => p.id === from)) def.act(G, from, d.a);
      return; }
    if (d.op === 'st') {
      if (typeof d.id !== 'string' || !Array.isArray(d.pl) || !Array.isArray(d.c)) return;
      if (G && G.id !== d.id) { if (G.isHost || G.joined) return; teardown(G); G = null; }
      if (from !== d.h) return;
      const fresh = !G;
      if (fresh) { if (dismissed === d.id && d.ph !== 'lobby') return;
        if (H.busy && H.busy()) return;
        G = { id: d.id, host: d.h, hostName: nm(d.h), cx: num(d.c[0]), cz: num(d.c[1]), ph: d.ph, left: num(d.left), el: 0, players: [], isHost: false, joined: false, bots: [] };
        if (def.ringR) buildRing(); def.setup(G); if (d.ph === 'lobby' && dismissed !== d.id) C.Snd.jingle(); }
      const prev = G.ph;
      G.players = d.pl.slice(0, MAXP + 3).map(a => ({ id: String(a[0]), name: String(a[1] || 'Friend').slice(0, 30), slot: num(a[2]) | 0, score: num(a[3]) }));
      G.ph = ['lobby', 'count', 'play', 'end'].includes(d.ph) ? d.ph : 'lobby'; G.left = num(d.left);
      if (G.ph === 'play' && (prev !== 'play' || Math.abs(G.el - num(d.el)) > 0.6)) G.el = num(d.el);
      G.joined = G.players.some(p => p.id === myId());
      if (d.s && G.ph !== 'lobby') { if (!G.data && def.begin) def.begin(G, true); def.load(G, d.s); }
      if (Array.isArray(d.r)) { G.result = { win: !!d.r[0], line: String(d.r[1] || '').slice(0, 200) }; G.prize = !!d.r[2]; }
      G.reading = new Set(Array.isArray(d.rd) ? d.rd.map(String) : []); G.wantStart = !!d.ws;
      // the host still thinks I'm reading but my popup is gone (or never opened): tell it again
      if (G.joined && G.ph === 'lobby' && G.reading.has(myId()) && readFor !== G.id && !howPending) send({ op: 'rd' });
      if (prev !== G.ph && !fresh) onPhase();
      setMode(G.joined); render(); return; }
    if (!G || d.id !== G.id) return;
    if (d.op === 'ev' && from === G.host && def.ev) def.ev(G, d.e);
    else if (d.op === 'close' && from === G.host) { const was = G.joined && G.ph !== 'end'; teardown(G); G = null; setMode(false); render(); if (was) C.toast('The game was put away.'); }
    else if (d.op === 'full' && d.to === myId()) C.toast(d.why === 'started' ? 'That game already started. Catch the next one!' : 'That game is full (4 players).'); }
  function dropPlayer(id) { if (!G || !G.isHost) return; const p = G.players.find(q => q.id === id); if (!p || id === G.host) return;
    G.players = G.players.filter(q => q.id !== id); C.toast(`${p.name} left the game.`); if (def.dropped) def.dropped(G, id);
    if (G.reading && G.reading.delete(id) && G.wantStart && G.ph === 'lobby' && !readersLeft().length) { startGame(); return; }
    render(); broadcast(); }
  function onLeave(id) { if (!G) return; if (G.isHost) { dropPlayer(id); return; } if (id === G.host) { const was = G.joined; teardown(G); G = null; setMode(false); render(); if (was) C.toast('The host left, so the game ended.'); } }
  function join() { if (!G || G.joined || G.ph !== 'lobby') return; send({ op: 'join' }); C.Snd.click(); G.wantJoin = true; howPending = true; render();
    const id = G.id, wait = setInterval(() => { if (!G || G.id !== id || G.ph !== 'lobby') { clearInterval(wait); howPending = false; return; } if (G.joined) { clearInterval(wait); if (def.ringR) goToSpot(true); showHow(def.how); } }, 150);
    setTimeout(() => { clearInterval(wait); howPending = false; }, 6000); }
  function leave() {
    if (!G) return;
    if (G.isHost) { close(G.practice ? null : 'You put the game away.'); return; }
    if (G.joined) send({ op: 'leave' });
    dismissed = G.id; G.joined = false; G.wantJoin = false; setMode(false);
    if (def.room && C.World.inside === def.room) C.exitRoom();
    if (G.ph !== 'lobby') { teardown(G); G = null; }
    render(); }

  /* ---------- every frame ---------- */
  function update(dt, t) {
    now = t;
    if (UI && UI.bigT > 0) { UI.bigT -= dt; if (UI.bigT <= 0) UI.big.classList.remove('show'); }
    if (!G) { readFor = null; return; }
    if (readFor && (readFor !== G.id || !C.dialogOpen())) { const was = readFor; readFor = null;
      if (was === G.id) { if (G.isHost) doneReading(myId()); else if (G.joined) send({ op: 'rd' }); } }
    if (!G) return;
    if (G.isHost) hostTick(dt);
    else { G.left -= dt; if (G.ph === 'play') G.el += dt; if (G.ph === 'end' && G.left < -6) { teardown(G); G = null; setMode(false); render(); return; } }
    if (!G) return;
    if (G.ring) { keepHidden(); fence(); if (G.rise < 1) { G.rise = Math.min(1, G.rise + dt * 1.5); const k = G.rise, e = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.3 : 1; G.ring.scale.y = Math.max(0.01, k * e); } }
    def.tick(G, dt, t);
    // a joined player who walked out of the game's room (or the game ended there) is out of it
    tickUI(); }
  function trySwing() { if (!G || !inGame() || G.ph !== 'play') return false; if (def.room && C.World.inside !== def.room) return false; if (!def.room && C.World.inside) return false; return !!def.swing(G); }

  /* ---------- the box ---------- */
  function render() {
    const u = ensureUI(), b = u.box;
    b.classList.toggle('mgMine', !!(G && G.joined));   // v1.96 scoreboard to the top while you play
    if (!G) { b.classList.remove('show'); rendered = ''; return; }
    const mine = myId();
    if (!G.joined && (dismissed === G.id || G.ph !== 'lobby')) {
      if (G.ph === 'lobby' && dismissed === G.id) { b.innerHTML = `<div class="row2"><button class="alt" data-a="join">Join ${esc(def.name)}</button></div>`; b.classList.add('show'); bind(); return; }
      b.innerHTML = `<div class="pt">${esc(def.name)} <small>${G.ph === 'end' ? 'finished' : 'in progress'}</small></div>`; b.classList.add('show'); return; }
    const chips = G.players.slice().sort((a, c) => a.slot - c.slot).map(p => `<span class="chip${p.id === mine ? ' me' : ''}"><i style="background:${CSS[p.slot % 4]}"></i>${esc(p.id === mine ? 'You' : p.name)}</span>`).join('');
    let sub = '', btns = '';
    const stop = `<button class="alt sm" data-a="${G.isHost ? 'cancel' : 'leave'}">${G.practice ? 'Stop' : G.isHost ? 'End game' : 'Leave'}</button>`;
    if (G.ph === 'lobby') {
      if (G.isHost) { sub = G.practice ? 'Practice' : G.players.length > 1 ? 'Ready when you are' : (peersHere() ? 'Waiting for friends to join' : 'Waiting'); btns = `<button data-a="start">Start</button><button class="alt" data-a="cancel">Put away</button>`; }
      else if (G.joined) { sub = `Waiting for ${esc(G.hostName)} to start`; btns = `<button class="alt" data-a="leave">Leave</button>`; }
      else { sub = `${esc(G.hostName)} set up a game`; btns = G.wantJoin ? '<span class="muted">Joining...</span>' : `<button data-a="join">Join</button><button class="alt" data-a="no">No thanks</button>`; } }
    else if (G.ph === 'count') { sub = 'Get ready'; btns = stop; }
    else if (G.ph === 'play') { sub = `<span data-t>${fmtT(G.left)}</span> ${esc(def.clockWord || 'left')}`; btns = stop; }
    else { sub = G.result ? (G.result.win ? 'You did it!' : 'Not this time') : 'Game over'; if (G.practice) btns = `<button data-a="again">Play again</button><button class="alt" data-a="cancel">Done</button>`; }
    if (G.ph === 'lobby' && G.joined && G.wantStart) { sub = readWait(readersLeft(), mine); if (G.isHost) btns = `<button class="alt" data-a="cancel">Put away</button>`; }
    const inline = (G.ph === 'play' || G.ph === 'count') && btns;
    const gx = (G.ph === 'play' || G.ph === 'count' || G.ph === 'end') && G.data && def.hud ? `<div class="gx" data-gx>${def.hud(G)}</div>` : '';
    const rl = G.ph === 'end' && G.result && G.result.line ? `<div class="gx">${esc(G.result.line)}</div>` : '';
    b.innerHTML = `<div class="pt">${esc(def.name)} <small>${sub}</small>${inline ? btns : ''}</div>${gx}${rl}${G.ph === 'lobby' && !G.joined ? '' : `<div class="chips">${chips}</div>`}${btns && !inline ? `<div class="row2">${btns}</div>` : ''}`;
    b.classList.add('show'); bind(); rendered = G.ph; hudKey = def.hudKey ? def.hudKey(G) : ''; }
  function bind() { UI.box.querySelectorAll('[data-a]').forEach(el => el.onclick = () => { const a = el.dataset.a;
    if (a === 'start') startGame(); else if (a === 'again') { if (G) { G.ph = 'lobby'; startGame(); } }
    else if (a === 'cancel') { if (G && G.ph === 'play' && !G.practice && !(window.confirm ? window.confirm('End the game for everyone?') : true)) return; leave(); }
    else if (a === 'leave') leave(); else if (a === 'join') { dismissed = null; join(); } else if (a === 'no') { if (G) dismissed = G.id; render(); } }); }
  function tickUI() {
    if (!UI || !G || !UI.box.classList.contains('show')) return;
    const t = UI.box.querySelector('[data-t]'); if (t) { const v = fmtT(G.left); if (t.textContent !== v) t.textContent = v; }
    if (def.hud && def.hudKey && G.data) { const k = def.hudKey(G); if (k !== hudKey) { hudKey = k; const gx = UI.box.querySelector('[data-gx]'); if (gx) gx.innerHTML = def.hud(G); else render(); } } }

  return { key: def.key, name: def.name, blurb: def.blurb || def.how[0], open, update, trySwing, onNet, onLeave, startGame, join, leave, act, ev, botWalk, botSwing, posOf, inGame, render,
    myId, get active() { return !!G; }, get mine() { return !!G && (G.isHost || G.joined); }, get state() { return G; } };
}
