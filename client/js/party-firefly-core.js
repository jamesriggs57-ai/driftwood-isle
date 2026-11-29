/* =====================================================================
   FIREFLY LANTERN NIGHT: the rules, with no drawing (party-firefly.js draws it).
   A small night island with 8 lanterns. Lanterns slowly fade. Catch fireflies with a swing (any tool, or none),
   carry up to 3 in your jar, and walk up to a lantern to pour them in. The night lasts 3 minutes.
   At dawn, the team wins if at least 5 lanterns are still lit.
   Positions here are relative to the island's middle; the island is the same on every device (fixed seed).
   ===================================================================== */
import { mulberry32 } from './util.js';

const TAU = Math.PI * 2;
export const FF = {
  TIME: 180,        // seconds of night
  LANTERNS: 8,
  NEED: 5,          // lit at dawn to win
  JAR: 3,           // fireflies you can carry
  FEED: 0.34,       // light one firefly adds (3 fill a lantern)
  CATCH_R: 2.3,     // how far a swing reaches a firefly (any direction)
  FEED_R: 1.75,     // how close you walk to a lantern to pour your jar in
  SPAWN: 1.0,       // seconds between new fireflies for one person (divided by the team size)
  START_MIN: 0.75,  // lanterns start between this and full
  RB: 17,           // island radius
  DAWN: 25,         // the last seconds where the sky lightens
  BOT_REST: 2,      // an islander buddy stops to admire a lantern this long after pouring (so you matter in practice)
};
// team size: players count 1, islander buddies 0.6 (they're slower than you)
export const ffTeam = (players, buddies) => Math.max(1, Math.min(4.5, players + 0.6 * buddies));
// how fast a lantern fades (light per second) for a team of size n. A full lantern lasts about 23 s alone, 15 s with two.
export const ffDecay = n => 0.02 + 0.024 * n;
// how many fireflies can be out at once
export const ffMax = n => Math.round(6 + 5 * n);

/* ---------- the island ---------- */
export function ffIsland(seed = 7) {
  const r = mulberry32(seed), RB = FF.RB;
  const ph = [r() * TAU, r() * TAU, r() * TAU];
  const edge = a => RB * (1 + 0.1 * Math.sin(3 * a + ph[0]) + 0.06 * Math.sin(5 * a + ph[1]) + 0.04 * Math.sin(7 * a + ph[2]));
  const inside = (x, z, m = 0) => Math.hypot(x, z) < edge(Math.atan2(z, x)) - m;
  const pond = [RB * 0.32, -RB * 0.3, 2.4];
  const dock = { x: 0, z: edge(Math.PI / 2) - 0.4, w: 1.6, len: 4 };   // a small dock on the south shore, where you arrive
  const lanterns = [];
  for (let k = 0; k < FF.LANTERNS; k++) {
    const a = k / FF.LANTERNS * TAU + 0.35 + (r() - 0.5) * 0.35, f = k % 2 ? 0.42 : 0.7;
    let x = Math.cos(a) * edge(a) * f, z = Math.sin(a) * edge(a) * f;
    if (Math.hypot(x - pond[0], z - pond[1]) < pond[2] + 2) { x *= 0.6; z *= 0.6; }
    lanterns.push([+x.toFixed(2), +z.toFixed(2)]); }
  const trees = [], rocks = [];
  const clear = (x, z, d) => lanterns.every(([lx, lz]) => Math.hypot(x - lx, z - lz) > d) && Math.hypot(x - pond[0], z - pond[1]) > pond[2] + 1.2
    && Math.hypot(x - dock.x, z - (dock.z - 2.5)) > 4.5 && trees.every(t => Math.hypot(x - t[0], z - t[1]) > 2.6) && rocks.every(t => Math.hypot(x - t[0], z - t[1]) > 2);
  for (let n = 0, tries = 0; n < 15 && tries < 600; tries++) { const a = r() * TAU, d = Math.sqrt(r()) * RB; const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!inside(x, z, 1.6) || !clear(x, z, 3)) continue; trees.push([+x.toFixed(2), +z.toFixed(2), 0.5, Math.floor(r() * 3), r()]); n++; }
  for (let n = 0, tries = 0; n < 9 && tries < 400; tries++) { const a = r() * TAU, d = Math.sqrt(r()) * RB; const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!inside(x, z, 1) || !clear(x, z, 2.2)) continue; rocks.push([+x.toFixed(2), +z.toFixed(2), 0.35 + r() * 0.3]); n++; }
  const solids = [...trees.map(t => [t[0], t[1], t[2]]), ...rocks.map(t => [t[0], t[1], t[2]]), ...lanterns.map(([x, z]) => [x, z, 0.3])];
  const onDock = (x, z) => Math.abs(x - dock.x) < dock.w / 2 && z > dock.z - 1 && z < dock.z + dock.len;
  const walk = (x, z, rad = 0.3) => {
    if (onDock(x, z)) return true;
    if (!inside(x, z, 0.5)) return false;
    if (Math.hypot(x - pond[0], z - pond[1]) < pond[2] + 0.2) return false;
    for (const [sx, sz, sr] of solids) if (Math.hypot(x - sx, z - sz) < sr + rad) return false;
    return true; };
  // where everyone stands when the night begins: along the dock and the beach by it
  const spawns = [[-0.35, dock.z + 2.6], [0.35, dock.z + 1.6], [-1.6, dock.z - 1.2], [1.6, dock.z - 1.2]];
  return { seed, RB, edge, inside, pond, dock, lanterns, trees, rocks, solids, walk, spawns };
}

/* ---------- the game state (the host owns it; everyone else gets copies) ---------- */
export function ffNew(team, isl, rnd = Math.random) {
  const st = { el: 0, team, lv: isl.lanterns.map(() => +(FF.START_MIN + rnd() * (1 - FF.START_MIN)).toFixed(3)), ff: [], nid: 1, spawnT: 0, fed: 0 };
  for (let i = 0; i < Math.round(5 + 2 * team); i++) ffSpawn(st, isl, rnd);
  return st; }
export function ffSpawn(st, isl, rnd = Math.random) {
  for (let tries = 0; tries < 40; tries++) {
    const a = rnd() * TAU, d = Math.sqrt(rnd()) * (isl.RB - 3); const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!isl.inside(x, z, 3) || !isl.walk(x, z, 0.6)) continue;
    if (isl.lanterns.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < 2)) continue;   // never right on top of a lantern
    st.ff.push([st.nid++, +x.toFixed(2), +z.toFixed(2), Math.floor(rnd() * 1000), +st.el.toFixed(2)]); return true; }
  return false; }
// where a firefly is now: it loops lazily around its home spot
export function ffPos(f, el) { const s = f[3] * 0.0137, t = el - f[4];
  return [f[1] + Math.sin(t * 0.47 + s * 5) * 1.3 + Math.sin(t * 1.21 + s * 11) * 0.5,
          0.85 + Math.sin(t * 2.1 + s * 3) * 0.3 + Math.sin(t * 0.7 + s) * 0.15,
          f[2] + Math.cos(t * 0.39 + s * 7) * 1.3 + Math.sin(t * 1.05 + s * 13) * 0.5]; }
// one host step. Returns the lanterns that just went out.
export function ffHost(st, dt, isl, rnd = Math.random) {
  st.el += dt; const out = [], dec = ffDecay(st.team) * dt;
  for (let j = 0; j < st.lv.length; j++) { if (st.lv[j] <= 0) continue; st.lv[j] = Math.max(0, st.lv[j] - dec); if (st.lv[j] <= 0) out.push(j); }
  st.spawnT -= dt; if (st.spawnT <= 0 && st.ff.length < ffMax(st.team)) { st.spawnT = FF.SPAWN / st.team; ffSpawn(st, isl, rnd); }
  return out; }
export function ffCatch(st, id) { const i = st.ff.findIndex(f => f[0] === id); if (i < 0) return false; st.ff.splice(i, 1); return true; }
// pour n fireflies into lantern j; returns how many it took
export function ffFeed(st, j, n) { if (!(j >= 0 && j < st.lv.length) || !(n > 0)) return 0;
  const need = Math.max(1, Math.ceil((1 - st.lv[j]) / FF.FEED - 0.05)), k = Math.min(n | 0, need, FF.JAR);
  st.lv[j] = Math.min(1, st.lv[j] + k * FF.FEED); st.fed += k; return k; }
// how many a lantern would take right now
export const ffWants = (lv) => lv >= 0.97 ? 0 : Math.max(1, Math.ceil((1 - lv) / FF.FEED - 0.05));
export const ffLit = st => st.lv.filter(v => v > 0).length;
export function ffResult(st) { const lit = ffLit(st); return { win: lit >= FF.NEED, lit }; }
// nearest firefly within reach of (x, z)
export function ffNearest(st, x, z, reach = FF.CATCH_R) { let best = null, bd = reach;
  for (const f of st.ff) { const p = ffPos(f, st.el), d = Math.hypot(p[0] - x, p[2] - z); if (d < bd) { bd = d; best = f; } } return best; }

/* ---------- islander buddies ---------- */
// b: { id, x, z, jar, tgt }. claims: things other buddies are already going for. Returns where to walk.
export function ffBotThink(b, st, isl, claims) {
  const lowest = () => { let best = -1, bs = 1e9; for (let j = 0; j < st.lv.length; j++) { if (ffWants(st.lv[j]) === 0) continue; if (claims.has('L' + j) && b.tgt !== 'L' + j) continue;
      const [lx, lz] = isl.lanterns[j], s = st.lv[j] * 22 + Math.hypot(lx - b.x, lz - b.z) * 0.6 - (st.lv[j] <= 0 ? 4 : 0); if (s < bs) { bs = s; best = j; } } return best; };
  const urgent = st.lv.some(v => v > 0 && v < 0.3);
  if (b.jar >= FF.JAR || (b.jar > 0 && (urgent || !st.ff.length))) { const j = lowest(); if (j >= 0) { b.tgt = 'L' + j; return isl.lanterns[j]; } }
  // otherwise go for the nearest firefly nobody else is after
  let best = null, bd = 1e9; for (const f of st.ff) { if (claims.has('F' + f[0]) && b.tgt !== 'F' + f[0]) continue; const p = ffPos(f, st.el), d = Math.hypot(p[0] - b.x, p[2] - b.z); if (d < bd) { bd = d; best = f; } }
  if (best) { b.tgt = 'F' + best[0]; const p = ffPos(best, st.el); return [p[0], p[2]]; }
  if (b.jar > 0) { const j = lowest(); if (j >= 0) { b.tgt = 'L' + j; return isl.lanterns[j]; } }
  b.tgt = null; return [b.x, b.z]; }
