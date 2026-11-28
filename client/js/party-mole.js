/* =====================================================================
   BONK-A-MOLE (v1.90): a party game in the party ring, two ways to play (an add-on game, see party-ext.js).
   Critters pop up out of 15 holes for a moment at a time. Face one and Swing to bonk it before it ducks back down.
   - Moles are 1 point. Golden moles are 3 but duck fast. Spiky urchins cost you 2 and bounce you off: leave them be.
   - Vs: 75 seconds, the most points wins.
   - Co-op: the whole team fills one meter before time runs out. Big helmet moles need two players to bonk them
     within 0.8 s of each other, and give each of them 3. Practice buddies count as the second player.
   - The last 15 seconds are a frenzy: critters pop up faster.
   The host decides every bonk, so two players can't both get the same mole.
   ===================================================================== */
import * as THREE from 'three';
import { M, mk, G } from './models.js';

const TIME = 75, FRENZY = 15, PAIR_WIN = 0.8, REACH = 1.75, RISE = 0.18;
const KINDS = {
  mole:   { pts: 1, up: 1.5 },
  gold:   { pts: 3, up: 0.95 },
  urchin: { pts: -2, up: 1.6 },
  big:    { pts: 3, up: 3.2 },   // co-op: 3 each for the two who bonk it together
};
export const coopTarget = n => 12 + 24 * n;     // the team meter for n players (buddies count): about half of what pops up in 75 s
function holeSpots() { const h = [[0, 0]]; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; h.push([Math.cos(a) * 2.6, Math.sin(a) * 2.6]); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; h.push([Math.cos(a) * 5, Math.sin(a) * 5]); } return h; }
const HOLES = holeSpots();

/* ---------- the look of things ---------- */
const fur = () => M(0x7a5a44, { roughness: 0.9 }), belly = () => M(0xc9a586, { roughness: 0.9 }), pink = () => M(0xf2a0a8, { roughness: 0.6 }), ink = () => M(0x2a2018, { roughness: 0.4 });
function buildCritter(kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  if (kind === 'urchin') {
    const shell = M(0x5a3a7a, { roughness: 0.5 }); mk(G.sph(0.34, 14, 10), shell, 0, 0.3, 0, body);
    for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 26 * 1.6, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; const d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      const sp = mk(G.cone(0.05, 0.3, 5), M(0x8a5aa8, { roughness: 0.5 }), d.x * 0.38, 0.3 + d.y * 0.38, d.z * 0.38, body); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); }
    for (const s of [-1, 1]) mk(G.sph(0.05, 8, 6), M(0xffffff, { roughness: 0.3 }), s * 0.11, 0.4, 0.3, body), mk(G.sph(0.025, 6, 5), ink(), s * 0.11, 0.4, 0.34, body);
  } else {
    const coat = kind === 'gold' ? M(0xf0c04a, { roughness: 0.3, metalness: 0.6, emissive: 0x6a4a00, emissiveIntensity: 0.3 }) : fur();
    mk(G.cap(0.27, 0.32, 6, 14), coat, 0, 0.36, 0, body); mk(G.sph(0.2, 12, 10), kind === 'gold' ? coat : belly(), 0, 0.3, 0.13, body).scale.set(1, 1.3, 0.6);
    mk(G.sph(0.08, 10, 8), pink(), 0, 0.52, 0.27, body);
    for (const s of [-1, 1]) { mk(G.sph(0.045, 8, 6), ink(), s * 0.1, 0.62, 0.22, body); mk(G.sph(0.07, 8, 6), pink(), s * 0.22, 0.28, 0.2, body); mk(G.sph(0.07, 8, 6), coat, s * 0.18, 0.72, 0.02, body); }
    mk(G.box(0.08, 0.06, 0.02), M(0xffffff, { roughness: 0.4 }), 0, 0.44, 0.27, body);
    if (kind === 'big') { const hat = M(0xf2c24a, { roughness: 0.4 }); mk(G.sph(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0, 0.7, 0, body); mk(G.cyl(0.36, 0.36, 0.04, 16), hat, 0, 0.7, 0.04, body); g.scale.setScalar(1.45); }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.userData.body = body; return g;
}

function build(P, A) {
  const C = A.C, grp = new THREE.Group(); C.scene.add(grp); P.moleRoot = grp; P.moles = []; P.moleObjs = new Map(); P.team = 0;
  const dirt = M(0x6a4a32, { roughness: 1 }), hole = new THREE.MeshBasicMaterial({ color: 0x1a120c });
  P.holes = HOLES.map(([ox, oz], i) => { const x = P.cx + ox, z = P.cz + oz, y = C.groundY(x, z);
    const mound = mk(G.cyl(0.5, 0.66, 0.14, 18), dirt, x, y + 0.04, z, grp); mound.castShadow = false;
    const pit = new THREE.Mesh(new THREE.CircleGeometry(0.38, 18).rotateX(-Math.PI / 2), hole); pit.position.set(x, y + 0.115, z); grp.add(pit);
    const glow = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, depthWrite: false })); glow.position.set(x, y + 0.13, z); grp.add(glow);
    return { i, x, z, y, glow }; });
  P.spawnT = 1; P.lastUsed = {}; P.mid = 0;
}
function clear(P, A) { if (P.moleRoot) { A.C.scene.remove(P.moleRoot); P.moleRoot.traverse(c => { if (c.geometry) c.geometry.dispose(); }); } P.moleRoot = null; P.moleObjs = new Map(); P.moles = []; }
function start(P, A) { P.moles = []; for (const o of P.moleObjs.values()) P.moleRoot.remove(o); P.moleObjs.clear(); P.team = 0; P.spawnT = 0.8; P.lastUsed = {}; }

/* ---------- host: popping critters ---------- */
function teamSize(P) { return Math.max(1, P.players.length); }
function spawn(P, A) {
  const n = teamSize(P), coop = !!GAMESELF(P).coop, busy = new Set(P.moles.map(m => m.hole));
  const free = P.holes.filter(h => !busy.has(h.i) && A.now - (P.lastUsed[h.i] || -9) > 0.5); if (!free.length) return;
  const h = free[Math.floor(Math.random() * free.length)], r = Math.random();
  let kind = 'mole';
  if (coop && n >= 2 && r < 0.12 && !P.moles.some(m => m.kind === 'big')) kind = 'big';
  else if (r < (coop ? 0.22 : 0.12)) kind = 'gold';
  else if (r < (coop ? 0.32 : 0.25)) kind = 'urchin';
  const up = KINDS[kind].up * (coop && kind === 'mole' ? 1.15 : 1);
  P.moles.push({ id: ++P.mid, hole: h.i, kind, age: 0, up, hit: '', first: null });
}
function hostTick(P, dt, A) {
  if (P.ph !== 'play') return;
  for (const m of P.moles) m.age += dt;
  P.moles = P.moles.filter(m => { const gone = m.hit ? m.age > m.hitAt + 0.45 : m.age > m.up + RISE; if (gone) P.lastUsed[m.hole] = A.now; return !gone; });
  const n = teamSize(P), coop = !!GAMESELF(P).coop, frenzy = P.left < FRENZY;
  const maxUp = (coop ? 1 : 2) + n + (frenzy ? 1 : 0), gap = Math.max(0.42, Math.min(1.0, 1.1 - 0.12 * n)) * (frenzy ? 0.65 : 1);
  P.spawnT -= dt; if (P.spawnT <= 0 && P.moles.filter(m => !m.hit).length < maxUp) { spawn(P, A); P.spawnT = gap * (0.7 + Math.random() * 0.6); }
}
// someone bonked a critter (the host decides)
function resolveBonk(P, by, mid, A) {
  const m = P.moles.find(q => q.id === mid); if (!m || m.hit || m.age > m.up + 0.15 || P.ph !== 'play') return;
  const h = P.holes[m.hole], at = A.posOf(by); if (!at || Math.hypot(at.x - h.x, at.z - h.z) > REACH + 0.8) return;
  const coop = !!GAMESELF(P).coop;
  if (m.kind === 'big') {
    if (m.first && m.first.by !== by && A.now - m.first.t <= PAIR_WIN) { const a = m.first.by; m.hit = by; m.hitAt = m.age; A.addScore(a, 3); A.addScore(by, 3);
      A.send({ k: 'xmh', id: P.id, m: mid, by, by2: a, kind: m.kind, pts: 3 }); onHit(P, m, by, 3, A, a); }
    else { m.first = { by, t: A.now }; A.send({ k: 'xmh', id: P.id, m: mid, by, kind: 'half', pts: 0 }); onHit(P, m, by, 0, A, null, true); }
  } else {
    m.hit = by; m.hitAt = m.age; const pts = KINDS[m.kind].pts; A.addScore(by, pts);
    A.send({ k: 'xmh', id: P.id, m: mid, by, kind: m.kind, pts }); onHit(P, m, by, pts, A); }
  P.team = P.players.reduce((s, p) => s + p.score, 0);
  if (coop && P.team >= coopTarget(teamSize(P))) setTimeout(() => { if (A.P === P && P.isHost && P.ph === 'play') A.endGame(); }, 600);
  A.broadcast();
}
// what everyone sees when a critter gets bonked
function onHit(P, m, by, pts, A, by2, half) {
  const C = A.C, h = P.holes[m.hole]; if (!h) return; const at = new THREE.Vector3(h.x, h.y + 0.8, h.z);
  if (half) { if (by === A.myId() || (P.bots || []).some(b => b.id === by)) C.floatText('One more! Quick!', at.clone().setY(at.y + 0.4)); C.Snd.boing(); C.puff(at, 0xffe08a, 6, 0.5, 2, 0.6, 0.4); if (m) m.first = { by, t: A.now }; return; }
  if (m) { m.hit = by; m.hitAt = m.age; }
  if (m.kind === 'urchin') { C.Snd.thunk(); C.puff(at, 0xa98ad8, 8, 0.5, 2, 0.7, 0.5); C.floatText(by === A.myId() ? 'Ouch! -2' : 'Ouch!', at);
    const bt = A.botOf(by); if (bt && !bt.rag) { const dx = bt.pos.x - h.x, dz = bt.pos.z - h.z, L = Math.hypot(dx, dz) || 1; C.launchRag(bt, dx / L, dz / L, 0.55); } return; }
  C.Snd.boing(); C.puff(at, 0xffffff, 10, 0.6, 2.4, 0.7, 0.5); C.sparkBurst(at, m.kind === 'gold' || m.kind === 'big' ? 18 : 8, 3, m.kind === 'gold' ? 0xffd870 : 0xfff0b0);
  const mine = by === A.myId() || by2 === A.myId();
  C.floatText(m.kind === 'big' ? 'Teamwork! +3 each' : `${['Bonk!', 'Gotcha!', 'Whack!'][m.id % 3]}${mine ? ' +' + pts : ''}`, at);
}
const GAMESELF = P => ({ coop: P.game === 'molec' });

/* ---------- my swing ---------- */
function target(P, A) {
  const pl = A.C.player; let best = null, bd = REACH;
  for (const m of P.moles || []) { if (m.hit || m.age < RISE * 0.5 || m.age > m.up + 0.1) continue; const h = P.holes[m.hole], dx = h.x - pl.pos.x, dz = h.z - pl.pos.z, d = Math.hypot(dx, dz);
    if (d >= bd) continue; let a = Math.atan2(dx, dz) - pl.face; a = Math.atan2(Math.sin(a), Math.cos(a)); if (d > 0.9 && Math.abs(a) > 1.3) continue; best = m; bd = d; }
  return best ? { m: best, d: bd } : null;
}
function targetD(P, A) { const t = target(P, A); return t ? t.d : 99; }
function swing(P, tg, A) {
  const t = target(P, A); if (!t) return false; if (tg && tg.d !== undefined && tg.d < t.d - 0.3) return false;
  const C = A.C, h = P.holes[t.m.hole], pl = C.player, mid = t.m.id, kind = t.m.kind;
  C.swingAnim(Math.atan2(h.x - pl.pos.x, h.z - pl.pos.z));
  setTimeout(() => { if (A.P !== P) return;
    if (kind === 'urchin' && !C.knockedDown()) { const dx = pl.pos.x - h.x, dz = pl.pos.z - h.z, L = Math.hypot(dx, dz) || 1; C.launchRag(C.meBody, dx / L, dz / L, 0.55); }
    if (P.isHost) resolveBonk(P, A.myId(), mid, A); else { A.send({ k: 'xmb', id: P.id, m: mid }); C.puff(new THREE.Vector3(h.x, h.y + 0.6, h.z), 0xffffff, 5, 0.4, 2, 0.6, 0.35); } }, 110);
  return true;
}

/* ---------- everyone: drawing ---------- */
function tick(P, dt, t, A) {
  if (!P.moleRoot) return;
  if (!P.isHost && P.ph === 'play') for (const m of P.moles) m.age += dt;
  const seen = new Set();
  for (const m of P.moles) { seen.add(m.id); let o = P.moleObjs.get(m.id); const h = P.holes[m.hole]; if (!h) continue;
    if (!o) { o = buildCritter(m.kind); o.position.set(h.x, h.y - 0.9, h.z); P.moleRoot.add(o); P.moleObjs.set(m.id, o); }
    // pop up, wobble, duck back down (or get squished)
    let k; if (m.hit) { const s = Math.min(1, (m.age - (m.hitAt ?? m.age)) / 0.4); k = 1 - s; o.userData.body.scale.set(1 + 0.4 * (1 - k), Math.max(0.2, k), 1 + 0.4 * (1 - k)); }
    else k = Math.min(1, m.age / RISE, Math.max(0, (m.up + RISE - m.age) / RISE));
    o.position.y = h.y - 0.85 + k * 0.9; o.visible = k > 0.02;
    const pl = A.C.player; o.rotation.y = Math.atan2(pl.pos.x - h.x, pl.pos.z - h.z) + Math.sin(t * 6 + m.id) * 0.2;
    h.glow.material.opacity = m.kind === 'big' && !m.hit ? (m.first && A.now - m.first.t < PAIR_WIN ? 0.95 : 0.4 + Math.abs(Math.sin(t * 5)) * 0.4) : 0; }
  for (const [id, o] of P.moleObjs) if (!seen.has(id)) { P.moleRoot.remove(o); o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); P.moleObjs.delete(id); }
  for (const h of P.holes) if (!P.moles.some(m => m.hole === h.i && m.kind === 'big' && !m.hit)) h.glow.material.opacity = 0;
}
function state(P) { return { ms: P.moles.map(m => [m.id, m.hole, m.kind, +m.age.toFixed(2), +m.up.toFixed(2), m.hit || '', m.first ? m.first.by : '']), tm: P.team || 0 }; }
function applyState(P, s, A) {
  if (!Array.isArray(s.ms)) return; const n = (v, d = 0) => Number.isFinite(+v) ? +v : d;
  const list = s.ms.slice(0, 30).filter(a => Array.isArray(a) && KINDS[a[2]] && P.holes[n(a[1], -1)]);
  P.moles = list.map(a => { const old = P.moles.find(m => m.id === n(a[0])), hit = String(a[5] || '');
    const m = old || { id: n(a[0]), hole: n(a[1]) | 0, kind: a[2], age: n(a[3]), up: n(a[4]), hit: '', first: null };
    if (Math.abs(m.age - n(a[3])) > 0.25) m.age = n(a[3]); m.up = n(a[4]);
    if (hit && !m.hit) { m.hit = hit; m.hitAt = m.age; }
    if (a[6] && !m.first) m.first = { by: String(a[6]), t: A.now }; return m; });
  P.team = n(s.tm);
}
function net(P, from, d, A, isHost) {
  if (d.k === 'xmb' && isHost) resolveBonk(P, from, +d.m, A);
  else if (d.k === 'xmh' && !isHost && from === P.host) { const m = P.moles.find(q => q.id === +d.m); if (!m) return;
    if (d.kind === 'half') onHit(P, m, String(d.by || ''), 0, A, null, true);
    else if (!m.hit) onHit(P, m, String(d.by || ''), +d.pts || 0, A, d.by2 ? String(d.by2) : null); }
}

/* ---------- practice buddies ---------- */
function bot(P, b, dt, t, A) {
  const coop = !!GAMESELF(P).coop, C = A.C;
  let m = b.goal && P.moles.find(q => q.id === b.goal && !q.hit && q.age < q.up - 0.1);
  if (!m) { b.goal = 0; b.wait = 0;
    let best = null, bs = 1e9; const taken = new Set((P.bots || []).filter(o => o !== b && o.goal).map(o => o.goal));
    for (const q of P.moles) { if (q.hit || q.age > q.up - 0.35) continue; if (q.kind === 'urchin' && Math.random() > 0.02) continue;
      const h = P.holes[q.hole], d = Math.hypot(h.x - b.pos.x, h.z - b.pos.z); let s = d;
      if (taken.has(q.id) && !(coop && q.kind === 'big')) s += 6;
      if (coop && q.kind === 'big') s -= q.first ? 8 : 3;   // in co-op, buddies come running for the big ones
      if (q.kind === 'gold') s -= 1.5;
      if (s < bs) { bs = s; best = q; } }
    if (best) { b.goal = best.id; m = best; } }
  if (!m) { A.botWalk(b, (b.pos.x * 3 + P.cx) / 4, (b.pos.z * 3 + P.cz) / 4, dt, t, 0.3); return; }
  const h = P.holes[m.hole], dx = b.pos.x - h.x, dz = b.pos.z - h.z, L = Math.hypot(dx, dz) || 1, stand = 0.95;
  const d = A.botWalk(b, h.x + dx / L * stand, h.z + dz / L * stand, dt, t, coop ? 0.9 : 1.05);   // co-op buddies leave you some to do
  if (d > 0.3) { b.wait = 0; return; }
  b.face = Math.atan2(h.x - b.pos.x, h.z - b.pos.z);
  b.wait = (b.wait || 0) + dt; if (!b.react) b.react = coop ? 0.35 + Math.random() * 0.4 : 0.25 + Math.random() * 0.35;
  if (b.wait < b.react || b.cd > 0) return;
  b.swingT = 0.35; b.cd = 0.45; b.react = 0; b.wait = 0; C.Snd.swoosh();
  if (Math.random() < (coop ? 0.2 : 0.15) && m.kind !== 'big') { b.goal = 0; return; }   // missed
  const mid = m.id; setTimeout(() => { if (A.P === P && !b.rag) resolveBonk(P, b.id, mid, A); }, 110);
  if (m.kind !== 'big') b.goal = 0;
}

function sub(P) { const coop = !!GAMESELF(P).coop; return coop ? `Team ${Math.floor(P.team || 0)} / ${coopTarget(teamSize(P))}` : 'most points wins'; }
// party.js add-on api -> the helper kit these functions use
function kit(api) { const C = api.C; return { C, send: api.send, myId: api.myId, COLS: api.COLS, conform: api.conform, bigText: api.bigText,
  get P() { return api.P; }, get now() { return api.now(); }, inGame: api.inGame, posOf: api.posOf, botWalk: api.botWalk, endGame: api.endGame, broadcast: api.broadcast,
  botOf: id => ((api.P && api.P.bots) || []).find(b => b.id === id), near: (p, r) => Math.hypot(p.x - C.player.pos.x, p.z - C.player.pos.z) < r,
  addScore: (id, n) => { const p = api.scoreOf(id); if (p) p.score = Math.max(0, p.score + n); return p; } }; }
function result(P) { if (!GAMESELF(P).coop) return {}; const tgt = coopTarget(teamSize(P)), tm = Math.floor(P.team || 0); return { win: tm >= tgt, text: `Your team bonked ${tm} of ${tgt}.` }; }
function make(api) { const P = api.P, A = kit(api);
  return { build: () => build(P, A), start: () => start(P, A), host: dt => hostTick(P, dt, A), bot: (b, dt, t) => bot(P, b, dt, t, A), update: (dt, t) => tick(P, dt, t, A),
    pack: () => state(P), unpack: x => { if (x && typeof x === 'object') applyState(P, x, A); }, net: (from, d, asHost) => net(P, from, d, A, asHost),
    swing: tg => swing(P, tg, A), sub: () => sub(P), result: () => result(P), teardown: () => clear(P, A) }; }
export const MOLE_VS = { name: 'Bonk-a-mole', blurb: 'Bonk critters as they pop up. Most points wins.', R: 7, time: TIME, win: 999, prize: 'molecup', go: 'Bonk!',
  how: ['Critters pop out of the holes for a moment. Face one and Swing to bonk it.', 'Moles are 1 point, golden ones 3 (they\'re quick). Spiky urchins cost you 2 and bounce you, so leave them be. Most points after 75 seconds wins.'],
  practice: [{ label: 'Practice', n: 2 }] };
export const MOLE_COOP = { name: 'Bonk-a-mole', coop: true, bots: 2, blurb: 'Fill the team meter together. Big helmet moles need two.', R: 7, time: TIME, go: 'Bonk!', winText: 'Team did it!', loseText: 'So close!',
  how: ['Everyone works together to fill the team meter before 75 seconds are up. Face a critter and Swing to bonk it.',
        'Big helmet moles need two of you to bonk them within a moment of each other. Golden moles are 3, spiky urchins take 2 off the team.'],
  practice: [{ label: 'Practice', n: 2 }] };
export const moleVs = { key: 'mole', def: MOLE_VS, make };
export const moleCoop = { key: 'molec', def: MOLE_COOP, make };
export const _test = { HOLES, KINDS, coopTarget, resolveBonk, spawn };
