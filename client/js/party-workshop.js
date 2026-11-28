/* =====================================================================
   WORKSHOP RUSH (co-op party game): the workshop in a ring on open ground.
   Islanders post orders. Swing at the log pile, the rocks or the reeds to get wood, stone or reeds (2 swings),
   walk it to a workbench to drop it on, Swing at a full bench to hammer the piece together (3 swings),
   then walk to the bench to pick it up and walk it to the crate to deliver it. Swing with nothing nearby to drop
   what you carry. Beat the team's target score in 2:30 to win. Rules in party-workshop-core.js.
   ===================================================================== */
import * as THREE from 'three';
import { M, mk, G as GEO, textSprite } from './models.js';
import { createCoop, esc } from './party-coop.js';
import { WK, MATS, RECIPES, wkLayout, wkWalk, wkTeam, wkNew, wkHost, wkDrop, canDrop, benchFull, wkHammer, wkPick, wkToss, wkDeliver, wkResult, wkPlan, orderLeft } from './party-workshop-core.js';

const MAT_HEX = { wood: 0x9a6a3c, stone: 0x9aa0a8, fiber: 0x7aa84a }, MAT_CSS = { wood: '#9a6a3c', stone: '#8a9098', fiber: '#6a9a3a' };
const isMat = h => typeof h === 'string' && h in MATS, isItem = h => !!h && typeof h === 'object' && h.kind in RECIPES;

/* ---------- little models ---------- */
function matMesh(m) {
  const g = new THREE.Group();
  if (m === 'wood') { for (const [x, y] of [[-0.1, 0], [0.1, 0], [0, 0.15]]) { const c = mk(GEO.cyl(0.08, 0.08, 0.5, 7), M(0x9a6a3c), x, y, 0, g); c.rotation.z = Math.PI / 2; } }
  else if (m === 'stone') { mk(GEO.dod(0.18), M(0x9aa0a8, { flatShading: true }), 0, 0.05, 0, g); mk(GEO.dod(0.11), M(0x8a9098, { flatShading: true }), 0.15, -0.02, 0.05, g); }
  else { for (let k = 0; k < 7; k++) { const c = mk(GEO.cyl(0.018, 0.018, 0.55, 4), M(0x7aa84a), (k % 3 - 1) * 0.04, 0.05, (Math.floor(k / 3) - 1) * 0.04, g); c.rotation.z = (k - 3) * 0.06; }
    mk(GEO.tor(0.06, 0.015, 4, 10), M(0xc8a060), 0, 0.05, 0, g).rotation.x = Math.PI / 2; }
  return g; }
function itemMesh(kind) {
  const g = new THREE.Group(), w = M(0xb07a48), wd = M(0x8a5a34);
  const legs = (h, s) => { for (const [x, z] of [[-s, -s], [s, -s], [-s, s], [s, s]]) mk(GEO.cyl(0.025, 0.03, h, 5), wd, x, h / 2, z, g); };
  if (kind === 'stool') { legs(0.32, 0.12); mk(GEO.cyl(0.2, 0.2, 0.05, 12), w, 0, 0.34, 0, g); }
  else if (kind === 'chair') { legs(0.32, 0.14); mk(GEO.box(0.36, 0.05, 0.36), w, 0, 0.34, 0, g); mk(GEO.box(0.36, 0.34, 0.05), w, 0, 0.53, -0.16, g); }
  else if (kind === 'planter') { mk(GEO.box(0.38, 0.26, 0.26), w, 0, 0.13, 0, g); mk(GEO.ico(0.14, 0), M(0x5a9a4a, { flatShading: true }), 0, 0.32, 0, g); mk(GEO.ico(0.1, 0), M(0x6aaa4a, { flatShading: true }), 0.1, 0.3, 0.04, g); }
  else if (kind === 'basket') { mk(GEO.cyl(0.2, 0.15, 0.22, 12), M(0xc8a060), 0, 0.11, 0, g); mk(GEO.tor(0.16, 0.018, 4, 14, Math.PI), M(0xb08a50), 0, 0.22, 0, g); }
  else if (kind === 'lamp') { mk(GEO.cyl(0.13, 0.15, 0.06, 10), M(0x9aa0a8), 0, 0.03, 0, g); mk(GEO.cyl(0.03, 0.03, 0.42, 6), M(0x7aa84a), 0, 0.24, 0, g);
    mk(GEO.sph(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc860, emissiveIntensity: 0.9 }), 0, 0.5, 0, g); }
  else if (kind === 'birdbath') { mk(GEO.cyl(0.07, 0.12, 0.34, 8), M(0x9aa0a8), 0, 0.17, 0, g); mk(GEO.cyl(0.24, 0.12, 0.08, 12), M(0xa8aeb4), 0, 0.38, 0, g); mk(GEO.cyl(0.19, 0.19, 0.02, 12), M(0x5ab0d8), 0, 0.42, 0, g); }
  else if (kind === 'rug') { mk(GEO.box(0.62, 0.03, 0.42), M(0xd86a4a), 0, 0.02, 0, g); mk(GEO.box(0.48, 0.035, 0.28), M(0xf2c24a), 0, 0.022, 0, g); }
  return g; }

export function createWorkshop(C, H) {
  const L = wkLayout();
  let W = null, mine = { hold: null, until: 0 }, gathered = { at: '', n: 0 }, touchCD = 0, cheered = false;
  const nowS = () => performance.now() / 1000;
  const names = () => { try { const n = C.islanders ? C.islanders() : []; return n.length ? n : ['An islander']; } catch (e) { return ['An islander']; } };
  const W2 = (G, x, z) => new THREE.Vector3(G.cx + x, C.groundY(G.cx + x, G.cz + z), G.cz + z);
  const local = (G, p) => [p.x - G.cx, p.z - G.cz];

  /* ---------- building the workshop (each game) ---------- */
  function build(G) {
    const A = new THREE.Group(); A.position.set(G.cx, 0, G.cz); C.scene.add(A);
    const gy = (x, z) => C.groundY(G.cx + x, G.cz + z);
    const at = (o, x, z) => { o.position.set(x, gy(x, z), z); A.add(o); return o; };
    // the three supply spots
    const N = {};
    { const g = at(new THREE.Group(), ...L.nodes.wood); mk(GEO.cyl(0.42, 0.48, 0.5, 10), M(0x8a6040), 0, 0.25, 0, g); mk(GEO.cyl(0.38, 0.38, 0.02, 10), M(0xd8b888), 0, 0.51, 0, g);
      for (const [x, z, y] of [[0.9, 0.3, 0.15], [0.9, 0.62, 0.15], [0.9, 0.46, 0.42]]) { const c = mk(GEO.cyl(0.15, 0.15, 1.1, 8), M(0x9a6a3c), x, y, z, g); c.rotation.x = Math.PI / 2; } N.wood = g; }
    { const g = at(new THREE.Group(), ...L.nodes.stone); const rm = M(0x9aa0a8, { flatShading: true, roughness: 0.95 });
      for (const [x, z, r] of [[0, 0, 0.55], [0.6, 0.25, 0.35], [-0.5, 0.3, 0.3], [0.2, -0.5, 0.28]]) { const m = mk(GEO.dod(r), rm, x, r * 0.55, z, g); m.rotation.set(x, z * 3, r); } N.stone = g; }
    { const g = at(new THREE.Group(), ...L.nodes.fiber); mk(new THREE.CircleGeometry(0.85, 18).rotateX(-Math.PI / 2), M(0x4a8aa8, { roughness: 0.3 }), 0, 0.03, 0, g);
      for (let k = 0; k < 22; k++) { const a = k * 2.4, d = 0.3 + (k % 5) * 0.12; const c = mk(GEO.cyl(0.022, 0.03, 0.9 + (k % 4) * 0.18, 4), M(0x7aa84a), Math.cos(a) * d, 0.48, Math.sin(a) * d, g); c.rotation.set((k % 3 - 1) * 0.15, 0, (k % 4 - 1.5) * 0.1); } N.fiber = g; }
    for (const m of Object.keys(N)) { const t = textSprite(MATS[m], '#5b4336', 'rgba(255,248,234,.9)', 0.75); t.position.set(0, 1.75, 0); N[m].add(t); }
    // workbenches
    const benches = L.benches.map(([x, z], j) => {
      const g = at(new THREE.Group(), x, z), top = M(0xc89a62), leg = M(0x8a5a34);
      mk(GEO.box(1.5, 0.12, 0.9), top, 0, 0.78, 0, g); for (const [lx, lz] of [[-0.65, -0.35], [0.65, -0.35], [-0.65, 0.35], [0.65, 0.35]]) mk(GEO.box(0.1, 0.78, 0.1), leg, lx, 0.39, lz, g);
      const hammer = new THREE.Group(); hammer.position.set(0.55, 0.86, 0.25); hammer.rotation.y = 0.6; g.add(hammer); mk(GEO.cyl(0.02, 0.02, 0.32, 5), leg, 0, 0.02, 0, hammer).rotation.z = Math.PI / 2; mk(GEO.box(0.08, 0.08, 0.14), M(0x5a5e66, { metalness: 0.4 }), 0.15, 0.02, 0, hammer);
      const slots = [-0.42, 0, 0.42].map(sx => { const s = new THREE.Group(); s.position.set(sx, 0.92, -0.05); g.add(s); return s; });
      const pips = [0, 1, 2].map(k => mk(GEO.sph(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8d0c0 }), -0.2 + k * 0.2, 1.65, 0, g));
      pips.forEach(p => p.visible = false);
      const itemSpot = new THREE.Group(); itemSpot.position.set(0, 0.84, 0); g.add(itemSpot);
      return { g, slots, pips, itemSpot, key: '', label: null, x, z }; });
    // the delivery crate
    const crate = at(new THREE.Group(), ...L.crate);
    { const cw = M(0xb8894e), cd = M(0x8a5a34); mk(GEO.box(1.1, 0.06, 0.8), cd, 0, 0.03, 0, crate);
      for (const [sx, sz, w, d] of [[0, -0.4, 1.1, 0.06], [0, 0.4, 1.1, 0.06], [-0.55, 0, 0.06, 0.8], [0.55, 0, 0.06, 0.8]]) for (const y of [0.15, 0.4]) mk(GEO.box(w, 0.18, d), cw, sx, y, sz, crate);
      const sign = textSprite('Deliver here', '#5b4336', 'rgba(255,248,234,.92)', 0.85); sign.position.set(0, 1.45, 0); crate.add(sign); }
    // what people carry, keyed by id
    const carry = new Map();
    return { A, N, benches, crate, carry }; }

  /* ---------- the game ---------- */
  const def = {
    key: 'wk', name: 'Workshop Rush', blurb: 'Gather, build and deliver furniture orders before they run out.', ringR: WK.R, time: WK.TIME, buddies: 2, go: 'Doors open!', clockWord: 'left',
    winText: 'Workshop goal reached!', loseText: 'Not quite enough orders...',
    how: ['Islanders post furniture orders. Each order lists what it needs.', `Swing at the logs, rocks or reeds to get wood, stone or reeds (${WK.GATHER} swings). Walk it to a workbench to drop it on.`,
      `When a bench has everything, Swing at it to hammer the piece together (${WK.HAMMER} swings). Walk up to pick it up, then walk it to the crate.`, 'Swing with nothing nearby to drop what you carry. Reach the team goal before time runs out.'],
    setup(G) { if (W) teardownW(); W = build(G); mine = { hold: null, until: 0 }; gathered = { at: '', n: 0 }; cheered = false; },
    teardown() { teardownW(); },
    begin(G, client) {
      const humans = G.players.filter(p => !p.bot).length, team = wkTeam(humans, G.players.length - humans);
      if (client) G.data = { el: 0, team, score: 0, target: 0, orders: [], benches: [{ mats: [], ord: 0, item: null, hits: 0 }, { mats: [], ord: 0, item: null, hits: 0 }], hand: [], holds: {}, done: 0 };
      else { const st = wkNew(team); st.holds = {}; const nm = names(); for (const o of st.orders) o.name = nm[o.who % nm.length]; G.data = st; }
      mine = { hold: null, until: 0 }; gathered = { at: '', n: 0 }; cheered = false;
      for (const b of G.bots || []) b.wk = { job: '', hits: 0, wait: 0 }; },
    hostTick(G, dt) { const st = G.data, nm = names();
      for (const e of wkHost(st, dt)) { if (e.o && !e.o.name) e.o.name = nm[e.o.who % nm.length]; coop.ev(e.o ? { t: e.t, k: e.o.kind, n: e.o.name } : e); }
      if (!cheered && st.score >= st.target) { cheered = true; coop.ev({ t: 'goal' }); } },
    snap(G) { const st = G.data;
      return { o: st.orders.map(o => [o.id, o.kind, o.t0, o.life, o.name || '']), b: st.benches.map(b => [b.mats, b.ord, b.item, b.hits]), s: st.score, tg: st.target, d: st.done, h: Object.entries(st.holds), t: st.team }; },
    load(G, s) { const st = G.data; if (!st || !s) return;
      if (Array.isArray(s.o)) st.orders = s.o.slice(0, 6).filter(a => Array.isArray(a) && a[1] in RECIPES).map(a => ({ id: +a[0] | 0, kind: a[1], t0: +a[2] || 0, life: +a[3] || 50, name: String(a[4] || '').slice(0, 30) }));
      if (Array.isArray(s.b)) st.benches = [0, 1].map(j => { const a = s.b[j] || []; return { mats: (Array.isArray(a[0]) ? a[0] : []).filter(m => m in MATS).slice(0, 3), ord: +a[1] | 0, item: a[2] in RECIPES ? a[2] : null, hits: +a[3] | 0 }; });
      st.score = +s.s || 0; st.target = +s.tg || 0; st.done = +s.d || 0; if (s.t) st.team = +s.t;
      if (Array.isArray(s.h)) { st.holds = {}; for (const [id, h] of s.h) if (isMat(h) || isItem(h)) st.holds[String(id)] = h; }
      st.el = G.el; },
    act(G, from, a) { const st = G.data; if (!st || !Array.isArray(a) || !G.players.some(p => p.id === from)) return; doAct(G, st, from, a); },
    ev(G, e) { if (!e || !W) return; const inG = coop.inGame();
      const bp = j => W2(G, L.benches[j | 0][0], L.benches[j | 0][1]).add(new THREE.Vector3(0, 1.1, 0));
      if (e.t === 'new') { if (inG) { C.toast(`${e.n || 'An islander'} wants a ${RECIPES[e.k].name}!`); C.Snd.bell(); } }
      else if (e.t === 'miss') { if (inG) { C.toast(`The ${RECIPES[e.k].name} order for ${e.n || 'an islander'} ran out.`); C.Snd.fail(); } }
      else if (e.t === 'scrap') C.puff(bp(e.j), 0xd8c8a8, 8, 0.4, 1.2, 0.8, 0.6);
      else if (e.t === 'drop') { C.Snd.thunk(); }
      else if (e.t === 'hit') { C.sparkBurst(bp(e.j), 6, 2, 0xffe0a0); C.Snd.thunk(); }
      else if (e.t === 'done') { C.sparkBurst(bp(e.j), 18, 3, 0xfff0b0); C.Snd.magic(); C.floatText(`${RECIPES[e.k].name}!`, bp(e.j)); }
      else if (e.t === 'pick') C.Snd.pop();
      else if (e.t === 'del') { const p = W2(G, ...L.crate).add(new THREE.Vector3(0, 1.2, 0)); if (e.p > 0) { C.sparkBurst(p, 16, 3, 0xffd870); C.Snd.coin(); C.floatText(`+${e.p}`, p); } else { C.puff(p, 0xd8c8a8, 6, 0.4, 1, 0.8, 0.5); if (inG) C.toast('Nobody ordered that one.'); } }
      else if (e.t === 'goal') { if (inG) C.toast('Team goal reached! Keep going for a bigger score.'); C.Snd.fanfare(); } },
    swing(G) {
      const st = G.data; if (!st) return false;
      const [x, z] = local(G, C.player.pos), h = holdOf(G, coop.myId()), dist = p => Math.hypot(p[0] - x, p[1] - z);
      const node = Object.keys(L.nodes).map(m => [m, dist(L.nodes[m])]).filter(a => a[1] < WK.REACH + 0.3).sort((a, b) => a[1] - b[1])[0];
      const bench = [0, 1].map(j => [j, dist(L.benches[j])]).filter(a => a[1] < WK.REACH + 0.4).sort((a, b) => a[1] - b[1])[0];
      const face = p => C.swingAnim(Math.atan2(p[0] - x, p[1] - z));
      if (!h && bench && benchFull(st, st.benches[bench[0]])) { face(L.benches[bench[0]]); coop.act(['ham', bench[0]]); return true; }
      if (node && !h) { face(L.nodes[node[0]]); const m = node[0]; if (gathered.at !== m) gathered = { at: m, n: 0 }; gathered.n++;
        const p = W2(G, ...L.nodes[m]).add(new THREE.Vector3(0, 0.6, 0)); C.puff(p, MAT_HEX[m], 5, 0.3, 1.5, 0.7, 0.5); C.Snd[m === 'wood' ? 'chop' : m === 'stone' ? 'dig' : 'rustle']();
        if (gathered.n >= WK.GATHER) { gathered = { at: '', n: 0 }; doMine(G, ['got', m], m); C.floatText(MATS[m], p); }
        return true; }
      if (node && h) { C.swingAnim(C.player.face); C.toast('Your hands are full. Drop it at a bench, or Swing away from things to put it down.'); return true; }
      if (h) { C.swingAnim(C.player.face); doMine(G, ['toss'], null); C.puff(C.player.pos.clone().setY(C.player.pos.y + 1.2), 0xd8c8a8, 6, 0.4, 1.2, 0.8, 0.5); return true; }
      if (bench) { C.swingAnim(C.player.face); const b = st.benches[bench[0]]; C.toast(b.item ? 'Walk up to the bench to pick the piece up.' : 'This bench still needs materials.'); return true; }
      C.swingAnim(C.player.face); return true; },
    bot(G, b, dt, t) { botTurn(G, b, dt, t); },
    walk(G, x, z) { return wkWalk(L, x - G.cx, z - G.cz); },
    result(G) { const r = wkResult(G.data); return { win: r.win, line: `${r.score} points, the goal was ${r.target}. ${r.done} order${r.done === 1 ? '' : 's'} delivered.` }; },
    spot(G, slot) { const s = L.spawns[slot % L.spawns.length]; return [G.cx + s[0], G.cz + s[1], Math.PI]; },
    hudKey(G) { const st = G.data; if (!st) return ''; const h = holdOf(G, coop.myId());
      return [st.score, st.target, st.orders.map(o => o.id + ':' + Math.ceil(orderLeft(o, G.el) / 5)).join(','), isItem(h) ? h.kind : h || ''].join('|'); },
    hud(G) { const st = G.data; if (!st) return ''; const h = holdOf(G, coop.myId());
      const pct = st.target ? Math.min(100, Math.round(st.score / st.target * 100)) : 0;
      const ord = st.orders.slice().sort((a, b) => orderLeft(a, G.el) - orderLeft(b, G.el)).map(o => { const left = Math.max(0, orderLeft(o, G.el)), k = left / o.life;
        const mats = RECIPES[o.kind].mats.map(m => `<span style="color:${MAT_CSS[m]};font-weight:700">${MATS[m]}</span>`).join(', ');
        return `<div style="margin-top:3px"><b>${RECIPES[o.kind].name}</b> <span style="font-size:11px">for ${esc(o.name || 'an islander')}</span><br><span style="font-size:11px">${mats}</span>
          <div style="height:4px;border-radius:2px;background:#eadfca;margin-top:1px"><div style="height:4px;border-radius:2px;width:${Math.round(k * 100)}%;background:${k < 0.25 ? '#ef7a5a' : '#7ab85a'}"></div></div></div>`; }).join('');
      const carry = isItem(h) ? `a ${RECIPES[h.kind].name}` : isMat(h) ? MATS[h] : 'nothing';
      return `<div style="font-size:12px"><b>${st.score}</b> / ${st.target} points</div><div style="height:6px;border-radius:3px;background:#eadfca"><div style="height:6px;border-radius:3px;width:${pct}%;background:#e9b632"></div></div>${ord}<div style="font-size:12px;margin-top:4px">Carrying: <b>${carry}</b></div>`; },
    tick(G, dt, t) { tick(G, dt, t); },
  };
  const coop = createCoop(C, def, H);

  /* ---------- holding things ---------- */
  function holdOf(G, id) { if (id === coop.myId() && nowS() < mine.until) return mine.hold; const st = G.data; return st && st.holds ? (st.holds[id] ?? null) : null; }
  // do something with what I hold: the host applies it at once, others show it right away and tell the host
  function doMine(G, a, after) { if (G.isHost) { mine.until = 0; coop.act(a); } else { mine = { hold: after, until: nowS() + 0.9 }; coop.act(a); } }

  /* ---------- the host applies what someone did ---------- */
  function doAct(G, st, from, a) {
    const h = st.holds[from] ?? null;
    if (a[0] === 'got') { if (isMat(a[1]) && (h === null || from === coop.myId())) st.holds[from] = a[1]; }
    else if (a[0] === 'drop') { const j = a[1] | 0; if (isMat(h) && wkDrop(st, j, h)) { st.holds[from] = null; coop.ev({ t: 'drop', j }); } }
    else if (a[0] === 'ham') { const j = a[1] | 0, r = wkHammer(st, j); if (r === 'hit') coop.ev({ t: 'hit', j }); else if (r === 'done') coop.ev({ t: 'done', j, k: st.benches[j].item }); if (r) creditOf(G, from, 2); }
    else if (a[0] === 'pick') { const j = a[1] | 0; if (h === null) { const it = wkPick(st, j); if (it) { st.holds[from] = it; coop.ev({ t: 'pick', j }); } } }
    else if (a[0] === 'del') { if (isItem(h)) { const p = wkDeliver(st, h); st.holds[from] = null; coop.ev({ t: 'del', p }); if (p) creditOf(G, from, p); } }
    else if (a[0] === 'toss') { if (isItem(h)) wkToss(st, h); st.holds[from] = null; } }
  function creditOf(G, id, n) { const P = G.players.find(p => p.id === id); if (P) P.score += n; }

  /* ---------- islander buddies ---------- */
  function botTurn(G, b, dt, t) {
    const st = G.data, w = b.wk || (b.wk = { job: '', hits: 0, wait: 0 });
    if (w.wait > 0) { w.wait -= dt; coop.botWalk(b, b.pos.x, b.pos.z, dt, t); return; }
    const [x, z] = local(G, b.pos), hold = st.holds[b.id] ?? null;
    const busy = new Set((G.bots || []).filter(o => o !== b && o.wk && o.wk.job).map(o => o.wk.job));
    const p = wkPlan({ x, z, hold }, st, L, busy);
    if (p.job !== w.job) { w.job = p.job; w.hits = 0; w.wait = 0.6; return; }
    if (p.job === 'toss') { doAct(G, st, b.id, ['toss']); w.job = ''; return; }
    if (!p.job) { coop.botWalk(b, G.cx + p.go[0], G.cz + p.go[1], dt, t, 0.6); return; }
    const reach = p.job[0] === 'N' ? WK.REACH : WK.TOUCH, d = Math.hypot(p.go[0] - x, p.go[1] - z);
    if (d > reach - 0.2) { coop.botWalk(b, G.cx + p.go[0], G.cz + p.go[1], dt, t, 0.85); return; }
    coop.botWalk(b, b.pos.x, b.pos.z, dt, t);
    const [k, m] = p.job.split(':'), tgt = [G.cx + p.go[0], G.cz + p.go[1]];
    if (k === 'N') { if (b.cd <= 0) { coop.botSwing(b, ...tgt); b.cd = 0.45; w.hits++; if (coop.state && C.World.inside === null) C.puff(W2(G, ...L.nodes[m]).add(new THREE.Vector3(0, 0.6, 0)), MAT_HEX[m], 4, 0.3, 1.3, 0.6, 0.4);
        if (w.hits >= WK.GATHER) { st.holds[b.id] = m; w.job = ''; } } }
    else if (k === 'B') { const j = +m; if (isMat(hold)) { doAct(G, st, b.id, ['drop', j]); w.job = ''; w.wait = WK.BOT_REST; }
      else if (b.cd <= 0) { coop.botSwing(b, ...tgt); b.cd = 0.45; doAct(G, st, b.id, ['ham', j]); if (!benchFull(st, st.benches[j])) w.job = ''; } }
    else if (k === 'P') { doAct(G, st, b.id, ['pick', +m]); w.job = ''; }
    else if (k === 'C') { doAct(G, st, b.id, ['del']); w.job = ''; w.wait = WK.BOT_REST; } }

  /* ---------- every frame ---------- */
  function tick(G, dt, t) {
    if (!W || !G.data) return; const st = G.data;
    if (!G.isHost && G.ph === 'play') st.el = G.el;
    // benches
    W.benches.forEach((B, j) => { const b = st.benches[j], o = st.orders.find(q => q.id === b.ord);
      const key = b.mats.join(',') + '|' + (b.item || '') + '|' + (o ? o.kind : '');
      if (key !== B.key) { B.key = key;
        B.slots.forEach((s, i) => { s.clear(); if (b.mats[i]) s.add(matMesh(b.mats[i])); }); B.itemSpot.clear(); if (b.item) B.itemSpot.add(itemMesh(b.item));
        if (B.label) { B.g.remove(B.label); B.label.material.map && B.label.material.map.dispose(); B.label = null; }
        const txt = b.item ? `${RECIPES[b.item].name}: pick up` : o ? `${RECIPES[o.kind].name}` : '';
        if (txt) { B.label = textSprite(txt, '#5b4336', 'rgba(255,248,234,.92)', 0.7); B.label.position.set(0, 2.05, 0); B.g.add(B.label); } }
      const full = benchFull(st, b); B.pips.forEach((p, k) => { p.visible = full; p.material.color.setHex(k < b.hits ? 0xf2c24a : 0xd8d0c0); });
      if (b.item) B.itemSpot.rotation.y += dt * 1.2; });
    // what everyone carries
    const seen = new Set();
    for (const P of G.players) { const pos = coop.posOf(P.id), h = holdOf(G, P.id); if (!pos) continue; seen.add(P.id);
      let c = W.carry.get(P.id); const key = isItem(h) ? 'i' + h.kind : h || '';
      if (!c) { c = { g: new THREE.Group(), key: '' }; W.A.add(c.g); W.carry.set(P.id, c); }
      if (c.key !== key) { c.key = key; c.g.clear(); if (isMat(h)) c.g.add(matMesh(h)); else if (isItem(h)) c.g.add(itemMesh(h.kind)); }
      c.g.visible = !!key && G.ph !== 'lobby'; c.g.position.set(pos.x - G.cx, pos.y + 2.55 + Math.sin(t * 4) * 0.04, pos.z - G.cz); }
    for (const [id, c] of W.carry) if (!seen.has(id)) c.g.visible = false;
    // walking into a bench or the crate
    if (!coop.inGame() || G.ph !== 'play' || C.World.inside) return;
    touchCD -= dt; if (touchCD > 0) return;
    const [x, z] = local(G, C.player.pos), h = holdOf(G, coop.myId()), near = p => Math.hypot(p[0] - x, p[1] - z) < WK.TOUCH;
    for (let j = 0; j < 2; j++) { if (!near(L.benches[j])) continue;
      if (isMat(h) && canDrop(st, j, h)) { touchCD = 0.5; if (!G.isHost) { const b = st.benches[j]; if (!b.ord) b.ord = canDrop(st, j, h); b.mats.push(h); } doMine(G, ['drop', j], null); C.Snd.thunk(); return; }
      if (!h && st.benches[j].item) { touchCD = 0.5; const it = { kind: st.benches[j].item, ord: st.benches[j].ord }; if (!G.isHost) { st.benches[j].item = null; st.benches[j].ord = 0; } doMine(G, ['pick', j], it); C.Snd.pop(); return; } }
    if (isItem(h) && near(L.crate)) { touchCD = 0.5; doMine(G, ['del'], null); } }

  function teardownW() { if (!W) return; C.scene.remove(W.A); W.A.traverse(o => { if (o.geometry) o.geometry.dispose(); }); W = null; }

  return Object.assign(coop, { L, holdOf: G => holdOf(G || coop.state, coop.myId()) });
}
