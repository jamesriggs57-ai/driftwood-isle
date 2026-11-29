/* =====================================================================
   RACES (rowboat race, bike race) and LEAKY ROWBOAT: the rules, with no THREE and no DOM, so node tests can
   import them. party-race.js draws the race islands, runs the lobby and talks to friends.

   Fair on phones and computers: the only inputs are Act (E, Enter, a click or tap, or the green button) and
   Swing (Space or the orange button). Steering is automatic. Every timing window is 300 ms or wider, and
   pressing faster never helps: the boat takes one stroke per sweep of its gauge, and the bike only pushes on a
   pulse (a press between pulses wobbles you). Taps are judged at the moment you press, not on the next frame.

   Rowboat race: a ring gauge sweeps round once every ROWR.PERIOD seconds. Press Act while the needle is in the
   green (ROWR.WIN either side of the top) for a full stroke; anywhere else is a weak stroke. One stroke per sweep.
   At each fork a sign comes up: Swing flips between the short route through the rapids and the long calm route.
   In the rapids a full stroke rides the current (bonus), but a weak or missed stroke bumps a rock and loses most
   of your speed. Current streaks on the main channel push everyone along. Swing next to another boat splashes it
   (it can't row for ROWR.SPLASH_T s) but costs you your own next stroke. Staying just behind a boat drafts.

   Bike race: a ring closes in on the target once per pulse. Press Act as it lands (BIKE.WIN either side) to push.
   Uphills slow the pulse down; downhills coast (no pulse, presses do nothing). A press between pulses wobbles the
   bike. Forks have a jump shortcut over a creek: hit the pulse on the ramp to clear it, miss and you splash
   through the creek. Swing next to a rider rings your bell and wobbles them, on a cooldown.

   Leaky Rowboat (co-op): one player rows with the stroke gauge, the other bails with the watering can. The boat
   leaks faster and faster (and faster still in choppy water). Water slows the boat; a full boat sinks. The can
   fills by itself; bail when it's full for the most water out (bailing early throws out less).
   ===================================================================== */
import { mulberry32, clamp, lerp, TAU, fbm } from './util.js';

const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/* ---------- tuning (all seconds, metres, metres per second) ---------- */
export const ROWR = {
  PERIOD: 1.15,       // one sweep of the stroke gauge
  WIN: 0.17,          // green arc: this many seconds either side of the top (0.34 s window)
  FULL: 3.1, WEAK: 1.7,   // speed added by a full or weak stroke
  DRAG: 0.45,         // water slows the boat by this fraction per second
  DRAFT: 0.88,        // drag multiplier while drafting (1.5 to 7 m behind a boat on the same route)
  RAPIDS_BONUS: 0.8,  // extra speed for a full stroke in the rapids
  BUMP: 0.42,         // speed kept after bumping a rock in the rapids (weak or missed stroke)
  CURRENT: 1.5,       // free push from a current streak
  SPLASH_T: 0.6, SPLASH_CD: 4, REACH: 3.2,   // splash: how long the target can't row, your cooldown, how close
  PROMPT: 42,         // a fork's sign shows this far before the split
};
export const BIKE = {
  PERIOD: 0.7, UPHILL: 1.35,   // seconds between pulses on the flat; uphill pulses are this much slower
  WIN: 0.16,          // 0.32 s window around each pulse
  PUSH: 3.0, DRAG: 0.42,
  UPG: 5.5,           // extra slowdown per unit of uphill slope
  UP: 0.035, DOWN: -0.035,     // slopes that count as uphill and downhill
  COASTV: 12.5, COASTK: 0.9,   // downhill: you roll toward this speed
  MINV: 1.4,          // the bike never quite stops
  WOBBLE_T: 0.5, WOBBLE_DRAG: 0.5,   // a press between pulses: drag for this long
  DRAFT: 0.9, BELL_T: 0.45, BELL_CD: 5, REACH: 3.0,
  JUMP_ZONE: 9, JUMP_GAP: 8, JUMP_BOOST: 1.06, CREEKV: 2.4,
  PROMPT: 42,
};
export const LEAK = {
  PERIOD: 1.15, WIN: 0.17, FULL: 2.4, WEAK: 1.2, DRAG: 0.5,
  SLOW: 0.55,         // a boat full of water rows this much slower (scaled by how full)
  BASE: 0.02, GROW: 0.0004,   // water per second at the start, and how much faster it leaks each second
  CHOP: 1.6,          // choppy water leaks this much faster
  FILL: 0.85,         // seconds for the can to fill
  BAIL: 0.07,        // water a full can throws out (the boat holds 1)
  EARLY: 0.75, MIN: 0.3,        // bailing a part-full can throws out less; under MIN full does nothing
  LIMIT: 150,         // the boat gives up and sinks after this long
  STARS: [72, 88],    // finish under these times for 3 or 2 stars
};
const RAPIDS_WIGGLE = 0.2;          // how far the rapids snake from side to side, as a share of the gap they cross
export const RACE_LIMIT = 200;        // a race ends this long after Go even if someone is still going
export const FINISH_WAIT = 25;        // after the first real player finishes, the rest have this long

/* ---------- paths ---------- */
export class Path {
  constructor(pts, closed = false, h = null) {
    this.closed = closed; const P = closed ? [...pts, pts[0]] : pts.slice();
    this.p = P; this.c = [0]; for (let i = 1; i < P.length; i++) this.c.push(this.c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    this.len = this.c[this.c.length - 1]; this.h = h ? (closed ? [...h, h[0]] : h.slice()) : null; this._i = 0;
  }
  seg(d) {
    const c = this.c; let i = this._i; if (i >= c.length - 1 || c[i] > d || c[i + 1] < d) { let lo = 0, hi = c.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c[m] <= d) lo = m; else hi = m - 1; } i = lo; }
    this._i = i; return i; }
  wrap(d) { return this.closed ? ((d % this.len) + this.len) % this.len : clamp(d, 0, this.len); }
  at(d) {
    d = this.wrap(d); const i = this.seg(d), a = this.p[i], b = this.p[i + 1], L = (this.c[i + 1] - this.c[i]) || 1e-6, u = (d - this.c[i]) / L;
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, tx, tz, y: this.h ? this.h[i] + (this.h[i + 1] - this.h[i]) * u : 0 }; }
  slope(d) { if (!this.h) return 0; const a = this.at(d - 2).y, b = this.at(d + 2).y; return (b - a) / 4; }
}
// resample a polyline at an even spacing
function resample(pts, step, closed) {
  const P = closed ? [...pts, pts[0]] : pts, out = [[P[0][0], P[0][1]]]; let carry = 0;
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = step - carry;
    while (t <= L) { out.push([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]); t += step; } carry = L - (t - step); }
  if (closed) { const f = out[0], l = out[out.length - 1]; if (Math.hypot(f[0] - l[0], f[1] - l[1]) < step * 0.5) out.pop(); }
  else { const e = P[P.length - 1], l = out[out.length - 1]; if (Math.hypot(e[0] - l[0], e[1] - l[1]) > step * 0.3) out.push([e[0], e[1]]); }
  return out; }
const bez = (A, Cp, B, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * A[0] + 2 * u * t * Cp[0] + t * t * B[0], u * u * A[1] + 2 * u * t * Cp[1] + t * t * B[1]]); } return o; };
function smoothArr(a, k, closed) { const n = a.length, o = new Array(n); for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let j = -k; j <= k; j++) { let q = i + j; if (closed) q = (q + n) % n; else if (q < 0 || q >= n) continue; s += a[q]; w++; } o[i] = s / w; } return o; }

/* ---------- courses ---------- */
// A loop round an island, with a few capes (bulges) where the course forks: the main route goes round the cape,
// the shortcut cuts straight across its neck.
function loopCourse(seed, R, nForks, capeB, capeW) {
  const r = mulberry32(seed), p1 = r() * TAU, p2 = r() * TAU, a1 = 0.06 + r() * 0.04, a2 = 0.03 + r() * 0.03, rot = r() * TAU;
  const capes = []; for (let i = 0; i < nForks; i++) capes.push({ th: rot + (i + 0.5) / nForks * TAU + (r() - 0.5) * 0.4, w: capeW, b: capeB * (0.9 + r() * 0.2) });
  const base = th => R * (1 + a1 * Math.sin(2 * th + p1) + a2 * Math.sin(3 * th + p2));
  const bump = th => { let v = 0; for (const c of capes) { const d = angDiff(th, c.th); if (Math.abs(d) < c.w) v += c.b * 0.5 * (1 + Math.cos(Math.PI * d / c.w)); } return v; };
  const rad = th => base(th) + bump(th);
  const N = 900, raw = []; for (let i = 0; i < N; i++) { const th = i / N * TAU; raw.push([Math.cos(th) * rad(th), Math.sin(th) * rad(th)]); }
  const pts = resample(raw, 1, true);
  return { pts, base, bump, rad, capes, startTh: rot };
}
// the main-route distance nearest an angle round the centre
function distAtAngle(path, th) { let best = 0, bd = 1e9; for (let i = 0; i < path.p.length - 1; i += 2) { const p = path.p[i], d = Math.abs(angDiff(Math.atan2(p[1], p[0]), th)); if (d < bd) { bd = d; best = path.c[i]; } } return best; }

export function makeCourse(kind, seed) {
  seed = (seed >>> 0) || 1; const r = mulberry32(seed ^ 0x5eed);
  if (kind === 'leaky') return leakyCourse(seed, r);
  const row = kind === 'row', L = loopCourse(seed, row ? 66 : 74, 2, row ? 30 : 28, row ? 0.62 : 0.58);
  // start just past the gap between the two forks, so nobody starts in a fork
  const C = { kind, seed, forks: [], streaks: [], chop: [], laps: 1, lanes: 4, laneW: row ? 1.7 : 1.15, rad: L.rad, base: L.base, bump: L.bump, capes: L.capes };
  let pts = L.pts; { const th0 = (L.capes[0].th + L.capes[1].th) / 2 + (angDiff(L.capes[1].th, L.capes[0].th) > 0 ? Math.PI : 0); let k = 0, bd = 1e9; pts.forEach((p, i) => { const d = Math.abs(angDiff(Math.atan2(p[1], p[0]), th0)); if (d < bd) { bd = d; k = i; } }); pts = [...pts.slice(k), ...pts.slice(0, k)]; }
  let main = new Path(pts, true);
  if (!row) { // the bike race runs over hills: road heights from the land, smoothed so the road rolls instead of jolting
    const h = smoothArr(smoothArr(pts.map(p => bikeLand(C, p[0], p[1])), 9, true), 9, true); main = new Path(pts, true, h); }
  C.main = main; C.total = main.len * C.laps;
  for (const cp of L.capes) {
    const s0 = distAtAngle(main, cp.th - cp.w * 0.92), s1 = distAtAngle(main, cp.th + cp.w * 0.92), A = main.at(s0), B = main.at(s1);
    const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, ml = Math.hypot(mx, mz) || 1, chord = Math.hypot(B.x - A.x, B.z - A.z);
    const ctrl = [mx + mx / ml * chord * 0.06, mz + mz / ml * chord * 0.06];
    let raw = bez([A.x, A.z], ctrl, [B.x, B.z], 120);
    if (row) { // the rapids snake through a gorge, so the shortcut saves less than a straight line would
      const ux = (B.x - A.x) / chord, uz = (B.z - A.z) / chord, amp = chord * RAPIDS_WIGGLE;
      raw = raw.map(([x, z], i) => { const u = i / 120, o = amp * Math.sin(u * Math.PI * 3) * Math.sin(u * Math.PI); return [x - uz * o, z + ux * o]; }); }
    const apts = resample(raw, 1, false);
    let alt;
    if (row) alt = new Path(apts, false);
    else { const h0 = A.y, h1 = B.y; alt = new Path(apts, false, apts.map((_, i) => lerp(h0, h1, i / (apts.length - 1)))); }
    const f = { s0, s1, alt, kind: row ? 'rapids' : 'jump', th: cp.th };
    if (!row) { f.ramp = alt.len * 0.45; f.land = f.ramp + BIKE.JUMP_GAP; }
    C.forks.push(f);
  }
  C.forks.sort((a, b) => a.s0 - b.s0);
  if (row) { // three current streaks on stretches with no fork or sign
    const free = d => C.forks.every(f => d < f.s0 - ROWR.PROMPT - 8 || d > f.s1 + 6);
    for (let tries = 0; tries < 400 && C.streaks.length < 3; tries++) { const d = 30 + r() * (main.len - 80); if (!free(d) || !free(d + 26)) continue; if (C.streaks.some(s => Math.abs(s[0] - d) < 60)) continue; C.streaks.push([d, d + 26]); }
    C.streaks.sort((a, b) => a[0] - b[0]);
  }
  // little islands out to sea (row) or groves (bike), clear of the course
  C.islets = []; for (let tries = 0; tries < 200 && C.islets.length < 7; tries++) { const th = r() * TAU, rr = L.rad(th) + 24 + r() * 30, x = Math.cos(th) * rr, z = Math.sin(th) * rr, s = 6 + r() * 9;
    if (C.islets.some(q => Math.hypot(q.x - x, q.z - z) < q.s + s + 8)) continue; C.islets.push({ x, z, s }); }
  return C;
}
function leakyCourse(seed, r) {
  const raw = [], a = r() * TAU, w1 = 18 + r() * 10, w2 = 8 + r() * 6, p1 = r() * TAU, p2 = r() * TAU;
  for (let i = 0; i <= 160; i++) { const u = i / 160, x = -130 + u * 260; raw.push([x, w1 * Math.sin(u * 5.2 + p1) * smooth(0, 0.15, u) * smooth(1, 0.85, u) + w2 * Math.sin(u * 11 + p2) * 0.4]); }
  const pts = resample(raw, 1, false).map(([x, z]) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]);
  const main = new Path(pts, false);
  const C = { kind: 'leaky', seed, main, forks: [], streaks: [], chop: [], laps: 1, lanes: 1, laneW: 0, start: 12, total: main.len - 14 };
  for (let tries = 0; tries < 300 && C.chop.length < 3; tries++) { const d = 50 + r() * (main.len - 110); if (C.chop.some(c => Math.abs(c[0] - d) < 55)) continue; C.chop.push([d, d + 24]); }
  C.chop.sort((x, y) => x[0] - y[0]);
  C.islets = []; for (let tries = 0; tries < 300 && C.islets.length < 9; tries++) { const d = 30 + r() * (main.len - 60), p = main.at(d), side = r() < 0.5 ? -1 : 1, off = 18 + r() * 22, s = 4 + r() * 7;
    const x = p.x - p.tz * off * side, z = p.z + p.tx * off * side; if (C.islets.some(q => Math.hypot(q.x - x, q.z - z) < q.s + s + 6)) continue; C.islets.push({ x, z, s }); }
  return C;
}

/* ---------- the land (for drawing, and for the bike's road heights) ---------- */
function bikeLand(C, x, z) { // the island under the bike course: low hills that roll the road up and down
  const th = Math.atan2(z, x), rr = Math.hypot(x, z), edge = C.rad(th) + 30;
  const hill = 6.5 * (fbm(x * 0.016 + 3.1, z * 0.016 - 1.7) - 0.35) + 2.2 * Math.sin(th * 3 + 0.7) + 2;
  return lerp(-3.2, Math.max(0.6, hill), smooth(edge + 6, edge - 6, rr)); }
// nearest point on any route, for carving channels and roads. Built once per course.
export function routeIndex(C) {
  if (C._ri) return C._ri; const cell = 8, H = new Map(), segs = [];
  const add = (path, route, half) => { for (let i = 0; i < path.p.length - 1; i += 2) { const j = Math.min(i + 2, path.p.length - 1), a = path.p[i], b = path.p[j];
    const s = { ax: a[0], az: a[1], bx: b[0], bz: b[1], route, half, ha: path.h ? path.h[i] : 0, hb: path.h ? path.h[j] : 0, da: path.c[i], db: path.c[j] }; segs.push(s);
    const k = Math.floor((a[0] + b[0]) / 2 / cell) + ',' + Math.floor((a[1] + b[1]) / 2 / cell); if (!H.has(k)) H.set(k, []); H.get(k).push(s); } };
  add(C.main, -1, C.kind === 'bike' ? 3.2 : C.kind === 'leaky' ? 7.5 : 6.8);
  C.forks.forEach((f, i) => add(f.alt, i, C.kind === 'bike' ? 2.4 : 4.4));
  const near = (x, z, R = 24) => { const i0 = Math.floor((x - R) / cell), i1 = Math.floor((x + R) / cell), j0 = Math.floor((z - R) / cell), j1 = Math.floor((z + R) / cell); let best = null, bd = R;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const L = H.get(i + ',' + j); if (!L) continue;
      for (const s of L) { const dx = s.bx - s.ax, dz = s.bz - s.az, t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) - s.half;
        if (d < bd) { bd = d; best = { d, s, t, h: lerp(s.ha, s.hb, t), along: lerp(s.da, s.db, t) }; } } }
    return best; };
  return C._ri = { near, segs };
}
// ground height (sea level is 0). Used to draw the island and to place trees and rocks.
export function landHeight(C, x, z) {
  const ri = routeIndex(C), n = ri.near(x, z);
  if (C.kind === 'bike') {
    let h = bikeLand(C, x, z);
    if (n) h = lerp(n.h + 0.02, h, smooth(0, 5, n.d));   // the road is level across, with banks easing into the hills
    for (const f of C.forks) { const p = f.alt.at((f.ramp + f.land) / 2), q = f.alt.at(f.ramp), ax = p.tx, az = p.tz, dx = x - p.x, dz = z - p.z, along = dx * ax + dz * az, across = -dx * az + dz * ax;   // the creek under the jump
      const k = smooth(1, 0, Math.hypot(along / (BIKE.JUMP_GAP * 0.5 + 1), across / 12)); if (k > 0) h = lerp(h, q.y - 2.6, k); }
    for (const q of C.islets) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.s * 1.5 && (!n || n.d > 3)) h += 1.2 * smooth(q.s * 1.5, 0, d); }
    return h; }
  let h;
  if (C.kind === 'row') { const th = Math.atan2(z, x), rr = Math.hypot(x, z), edge = C.base(th) - 14 + C.bump(th) * 0.92;
    const top = 1.0 + 4.5 * smooth(0, 30, edge - rr) + 2.2 * (fbm(x * 0.05, z * 0.05) - 0.4); h = lerp(-3.6, top, smooth(edge + 7, edge - 3, rr)); }
  else { h = -3.8; const s = C.main.at(0), e = C.main.at(C.main.len);   // leaky: an island at each end
    for (const p of [s, e]) { const d = Math.hypot(x - p.x + p.tx * (p === s ? 10 : -10), z - p.z + p.tz * (p === s ? 10 : -10)); h = Math.max(h, lerp(-3.8, 1.6 + 2 * fbm(x * 0.06, z * 0.06), smooth(30, 16, d))); } }
  for (const q of C.islets) { const d = Math.hypot(x - q.x, z - q.z); h = Math.max(h, lerp(-3.6, 0.9 + q.s * 0.25, smooth(q.s + 5, q.s - 2, d))); }
  if (n) { const depth = n.s.route >= 0 ? -1.1 : -2.5, half = 0; h = Math.min(h, lerp(depth, h, smooth(half, half + 6, n.d))); }
  if (C.kind === 'leaky') { const e = C.main.at(C.main.len), s = C.main.at(0); for (const p of [s, e]) if (Math.hypot(x - p.x, z - p.z) < 9) h = Math.min(h, -1.6); }
  return h;
}

/* ---------- racers ---------- */
export function newRacer(id, slot, C) {
  return { id, slot, d: C.start || 0, lap: 0, fork: -1, a: 0, v: 0, pick: {}, ph: -0.35, tPh: 0, T: C.kind === 'bike' ? BIKE.PERIOD : ROWR.PERIOD, lastLap: -1, chk: -1, pulseUsed: -1,
    voidNext: false, splashT: 0, cd: 0, wob: 0, bumpT: 0, fin: 0, air: null, creek: false, jump: null, draft: false, cur: false, mode: 'flat', y: 0 };
}
export function progress(C, r) { if (r.fork >= 0) { const f = C.forks[r.fork]; return r.lap * C.main.len + f.s0 + (r.a / f.alt.len) * (f.s1 - f.s0); } return r.lap * C.main.len + r.d; }
// move along the course; takes the shortcut at a fork if picked
export function advance(C, r, ds) {
  if (ds <= 0) return;
  if (r.fork >= 0) { const f = C.forks[r.fork]; r.a += ds; if (r.a >= f.alt.len) { r.d = f.s1 + (r.a - f.alt.len); r.fork = -1; r.a = 0; r.air = null; r.creek = false; r.jump = null; } return; }
  let nd = r.d + ds;
  for (let i = 0; i < C.forks.length; i++) { const f = C.forks[i]; if (r.d < f.s0 && nd >= f.s0 && r.pick[i]) { r.fork = i; r.a = nd - f.s0; r.d = f.s0; return; } }
  if (C.main.closed && nd >= C.main.len) { nd -= C.main.len; r.lap++; r.pick = {}; }
  r.d = nd;
}
export function routePath(C, r) { return r.fork >= 0 ? C.forks[r.fork].alt : C.main; }
export function routeD(r) { return r.fork >= 0 ? r.a : r.d; }
// where a racer is: on its route, moved sideways to its lane
export function pose(C, r) {
  const P = routePath(C, r), p = P.at(routeD(r)), lw = C.laneW * (r.fork >= 0 ? 0.55 : 1), off = (r.slot - (C.lanes - 1) / 2) * lw;
  return { x: p.x - p.tz * off, z: p.z + p.tx * off, tx: p.tx, tz: p.tz, y: p.y }; }
const inSpan = (d, L) => L.some(s => d >= s[0] && d < s[1]);
export const inRapids = (C, r) => C.kind === 'row' && r.fork >= 0;
export const inStreak = (C, r) => r.fork < 0 && inSpan(r.d, C.streaks);
export const inChop = (C, d) => inSpan(d, C.chop);
// the fork whose sign is up for this racer (or -1)
export function forkAhead(C, r) { if (r.fork >= 0) return -1; const P = C.kind === 'bike' ? BIKE.PROMPT : ROWR.PROMPT; for (let i = 0; i < C.forks.length; i++) { const f = C.forks[i]; if (r.d >= f.s0 - P && r.d < f.s0) return i; } return -1; }
// two racers close enough to splash or ring at: on the same route, within reach along it
export function within(C, a, b, reach) { if (a.fork !== b.fork || a.fin || b.fin) return false; return Math.abs(progress(C, a) - progress(C, b)) <= reach; }
function drafting(C, r, all) { const pr = progress(C, r); for (const o of all) { if (o === r || o.fork !== r.fork || o.fin) continue; const g = progress(C, o) - pr; if (g > 1.5 && g < 7) return true; } return false; }

/* ---------- rowing ---------- */
// a press of Act while rowing, judged at the moment it happened (t in seconds on the same clock as stepRow)
export function rowStroke(C, r, t, K = ROWR) {
  if (r.fin) return 'skip';
  const ph = r.ph + (t - r.tPh) / K.PERIOD, k = Math.round(ph); if (k <= r.lastLap || ph < -0.5) return 'skip';
  r.lastLap = k; const good = Math.abs(ph - k) * K.PERIOD <= K.WIN;
  if (r.splashT > 0) return 'splashed';
  if (r.voidNext) { r.voidNext = false; return 'void'; }
  if (inRapids(C, r)) { if (!good) { bump(r); return 'bump'; } r.v += K.FULL + ROWR.RAPIDS_BONUS; return 'full'; }
  r.v += good ? K.FULL : K.WEAK; return good ? 'full' : 'weak';
}
function bump(r) { r.v *= ROWR.BUMP; r.bumpT = 0.6; }
export function stepRow(C, r, dt, t, all = []) {
  r.ph += dt / ROWR.PERIOD; r.tPh = t; r.T = ROWR.PERIOD; let ev = null;
  const done = Math.floor(r.ph - 0.5); while (r.chk < done) { r.chk++; if (r.lastLap < r.chk && r.chk >= 0 && inRapids(C, r)) { bump(r); ev = 'bump'; } }
  r.draft = drafting(C, r, all); r.cur = inStreak(C, r);
  let k = ROWR.DRAG * (r.draft ? ROWR.DRAFT : 1); if (r.splashT > 0) { r.splashT -= dt; k += 2.2; }
  r.v *= Math.exp(-k * dt); r.cd = Math.max(0, r.cd - dt); r.bumpT = Math.max(0, r.bumpT - dt);
  advance(C, r, (r.v + (r.cur ? ROWR.CURRENT : 0)) * dt);   // after the finish the boat drifts on, so it doesn't stop dead
  return ev;
}

/* ---------- biking ---------- */
export function bikeMode(C, r) { const s = routePath(C, r).slope(routeD(r)); return s < BIKE.DOWN ? 'coast' : s > BIKE.UP ? 'up' : 'flat'; }
export function bikeTap(C, r, t) {
  if (r.fin) return 'skip';
  if (r.mode === 'coast' || r.air) return 'coast';
  const ph = r.ph + (t - r.tPh) / r.T, k = Math.round(ph); if (ph < -0.5) return 'skip';
  if (Math.abs(ph - k) * r.T <= BIKE.WIN) {
    if (k <= r.pulseUsed) return 'skip'; r.pulseUsed = k;
    r.v += r.wob > 0 ? BIKE.PUSH * 0.5 : BIKE.PUSH;
    if (r.jump && !r.jump.ok && !r.jump.fail && r.jump.pulse === k) { r.jump.ok = true; launch(C, r); return 'jump'; }
    return 'good'; }
  if (r.wob <= 0) r.wob = BIKE.WOBBLE_T; return 'wobble';
}
function launch(C, r) { const f = C.forks[r.fork]; r.v *= BIKE.JUMP_BOOST; r.air = { a0: r.a, a1: f.land + 0.5 }; }
export function stepBike(C, r, dt, t, all = []) {
  r.mode = r.fin ? 'flat' : bikeMode(C, r); r.T = r.mode === 'up' ? BIKE.PERIOD * BIKE.UPHILL : BIKE.PERIOD;
  r.ph += dt / r.T; r.tPh = t; let ev = null;
  r.draft = drafting(C, r, all);
  const s = routePath(C, r).slope(routeD(r));
  if (r.mode === 'coast' && !r.air) { if (r.v < BIKE.COASTV) r.v += (BIKE.COASTV - r.v) * (1 - Math.exp(-dt * BIKE.COASTK)); else r.v *= Math.exp(-BIKE.DRAG * 0.5 * dt); }
  else { r.v *= Math.exp(-BIKE.DRAG * (r.draft ? BIKE.DRAFT : 1) * dt); if (r.mode === 'up' && !r.air) r.v -= BIKE.UPG * s * dt; }
  if (r.wob > 0) { r.wob -= dt; r.v *= Math.exp(-BIKE.WOBBLE_DRAG * dt); }
  r.cd = Math.max(0, r.cd - dt);
  // the jump shortcut
  if (r.fork >= 0 && C.forks[r.fork].kind === 'jump') { const f = C.forks[r.fork];
    if (!r.jump && r.a >= f.ramp - BIKE.JUMP_ZONE && r.a < f.ramp) { let k = Math.ceil(r.ph - BIKE.WIN / r.T); if (k <= r.pulseUsed) k = r.pulseUsed + 1; r.jump = { pulse: k, ok: false, fail: false }; ev = 'ramp'; }
    if (r.jump && !r.jump.ok && !r.jump.fail && r.ph > r.jump.pulse + BIKE.WIN / r.T) r.jump.fail = true;
    if (!r.air && !r.creek && r.a >= f.ramp && !(r.jump && r.jump.ok)) { r.creek = true; ev = 'creek'; }
    if (r.creek) { if (r.a < f.land + 1.5) r.v = Math.min(r.v, BIKE.CREEKV); else r.creek = false; }
    if (r.air && r.a >= r.air.a1) { r.air = null; ev = 'land'; } }
  r.v = Math.max(r.v, r.creek ? 1.2 : r.fin ? 0 : BIKE.MINV);
  if (r.fin) r.v *= Math.exp(-1.2 * dt);   // rolling to a stop after the finish
  advance(C, r, r.v * dt);
  return ev;
}
// how high a jumping bike is off the road
export function airHeight(r) { if (!r.air) return 0; const u = clamp((r.a - r.air.a0) / Math.max(1, r.air.a1 - r.air.a0), 0, 1); return 4 * 1.6 * u * (1 - u); }

/* ---------- splash and bell ---------- */
export function hitBy(C, r, kind) { if (r.fin) return; if (kind === 'splash') r.splashT = ROWR.SPLASH_T; else r.wob = Math.max(r.wob, BIKE.BELL_T); }
// Swing in a race: flips the route at a fork, else splashes or rings at the nearest racer in reach. Returns what happened.
export function raceSwing(C, me, all) {
  const f = forkAhead(C, me); if (f >= 0) { me.pick[f] = !me.pick[f]; return { kind: 'fork', fork: f, alt: me.pick[f] }; }
  if (me.cd > 0 || me.fin) return { kind: 'wait' };
  const reach = C.kind === 'bike' ? BIKE.REACH : ROWR.REACH; let best = null, bd = 1e9; const pm = progress(C, me);
  for (const o of all) { if (o === me || !within(C, me, o, reach)) continue; const d = Math.abs(progress(C, o) - pm); if (d < bd) { bd = d; best = o; } }
  if (!best) return { kind: 'none' };
  if (C.kind === 'bike') me.cd = BIKE.BELL_CD; else { me.cd = ROWR.SPLASH_CD; me.voidNext = true; }
  return { kind: C.kind === 'bike' ? 'bell' : 'splash', target: best };
}

/* ---------- Leaky Rowboat ---------- */
export function newBoat(C) { return { d: C.start, v: 0, W: 0, t: 0, ph: -0.35, tPh: 0, lastLap: -1, chk: -1, sunk: false, done: false, fin: 0, lap: 0, fork: -1, a: 0, pick: {}, splashT: 0, voidNext: false, slot: 0, T: LEAK.PERIOD }; }
export const leakRate = (C, b) => (LEAK.BASE + LEAK.GROW * b.t) * (inChop(C, b.d) ? LEAK.CHOP : 1);
export function stepLeaky(C, b, dt, t) {
  b.ph += dt / LEAK.PERIOD; b.tPh = t; if (b.sunk || b.done) { b.v *= Math.exp(-3 * dt); return null; }
  b.t += dt; b.W += leakRate(C, b) * dt;
  if (b.W >= 1 || b.t >= LEAK.LIMIT) { b.W = Math.min(1, b.W); b.sunk = true; return 'sunk'; }
  b.v *= Math.exp(-LEAK.DRAG * dt); b.d += b.v * dt;
  if (b.d >= C.total) { b.d = C.total; b.done = true; b.fin = b.t; return 'done'; }
  return null; }
// a stroke from the rower: judged on the rower's own gauge (good = in the green)
export function leakRow(b, good) { if (b.sunk || b.done) return; b.v += (good ? LEAK.FULL : LEAK.WEAK) * (1 - LEAK.SLOW * b.W); }
// judge a press on the rower's gauge; returns 'full', 'weak' or 'skip'
export function leakJudge(g, t) { const ph = g.ph + (t - g.tPh) / LEAK.PERIOD, k = Math.round(ph); if (k <= g.lastLap || ph < -0.5) return 'skip'; g.lastLap = k; return Math.abs(ph - k) * LEAK.PERIOD <= LEAK.WIN ? 'full' : 'weak'; }
// a bail: fill is how full the can was (0..1). Returns the water thrown out.
export function leakBail(b, fill) { if (b.sunk || b.done || fill < LEAK.MIN) return 0; const amt = LEAK.BAIL * (fill >= 1 ? 1 : fill * LEAK.EARLY); const out = Math.min(b.W, amt); b.W -= out; return out; }
export function leakStars(b) { if (!b.done) return 0; return b.fin < LEAK.STARS[0] ? 3 : b.fin < LEAK.STARS[1] ? 2 : 1; }

/* ---------- islander buddies ---------- */
// skill 0..1: how often a buddy lands the green or the pulse
export function botPlan(r, skill, rnd) { r.skill = skill; r.rnd = rnd; r.plan = null; }
// rowing buddy: one stroke per sweep, sometimes off the green, now and then none at all
export function botRow(C, r, t, all, act = rowStroke) {
  const k = Math.round(r.ph); if (r.plan === null || r.plan.k < k) { if (r.plan && r.plan.k === k) return null;
    const good = r.rnd() < r.skill, skip = r.rnd() < 0.03, side = r.rnd() < 0.5 ? -1 : 1;
    const err = good ? (r.rnd() - 0.5) * 2 * ROWR.WIN * 0.8 : side * (ROWR.WIN + 0.04 + r.rnd() * 0.3);
    r.plan = { k: k + (r.ph > k ? 1 : 0), at: 0, skip, err }; r.plan.at = r.plan.k + err / ROWR.PERIOD; }
  if (r.plan.done || r.ph < r.plan.at) return null; r.plan.done = true; if (r.plan.skip) return null;
  return act(C, r, t - (r.ph - r.plan.at) * ROWR.PERIOD); }
export function botBike(C, r, t) {
  if (r.mode === 'coast' || r.air) return null;
  if (r.plan === null || r.ph > r.plan.at + 0.5) { const k = Math.floor(r.ph) + 1, good = r.rnd() < r.skill, err = good ? (r.rnd() - 0.5) * 2 * BIKE.WIN * 0.8 : (r.rnd() < 0.5 ? -1 : 1) * (BIKE.WIN + 0.05 + r.rnd() * 0.12);
    r.plan = { k, at: k + err / r.T, skip: r.rnd() < 0.04 }; }
  if (r.plan.done || r.ph < r.plan.at) return null; r.plan.done = true; if (r.plan.skip) return null;
  return bikeTap(C, r, t - (r.ph - r.plan.at) * r.T); }
// at a fork's sign: braver buddies take the shortcut
export function botFork(C, r) { const f = forkAhead(C, r); if (f < 0 || r.pick['b' + f]) return; r.pick['b' + f] = true; r.pick[f] = r.rnd() < (r.skill - 0.62) * 2.6; }
