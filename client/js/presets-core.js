/* Wendell's ready-made landscapes for the island editor: ponds, rivers, bays, waterfalls and more, each small, medium or
   large, with round, natural edges (the editor's own tools work in 2.5 m squares). Plain logic only, with no three.js and no
   game state, so it can be tested on its own.

   A saved preset is { id, k: kind, s: 's' | 'm' | 'l', x, z: where its middle is, r: which way it faces (0 to 7, an eighth of a
   turn each), t: for the waterfall and the lookout, the terrace their flat top sits on }. compile() turns one into a shape the
   ground can be read from: fieldAt() says, for one spot, how the presets there change the ground. */

export const ROT = 8;           // eight ways to face
export const MAX_FEATS = 40;    // presets on one island
export const SIZES = ['s', 'm', 'l'];
export const SIZE_NAMES = { s: 'Small', m: 'Medium', l: 'Large' };

/* The kinds, with their sizes (small, medium, large), in metres. R: how far the main shape reaches from its middle, give or
   take the wobble of its edge. */
export const KINDS = {
  pond:  { name: 'Pond', water: 'pond', R: [3.6, 5.6, 8.2], asp: 1.25,
           desc: 'A rounded pond with sloping banks. Pond fish.' },
  river: { name: 'River', water: 'river', L: [16, 26, 36], A: [2.2, 3.4, 4.6], W: [1.4, 1.8, 2.3],
           desc: 'A winding stretch of river that narrows at both ends. River fish.' },
  bay:   { name: 'Beachy bay', water: 'sea', R: [5, 7.5, 10.5], B: [3.5, 5, 6.5], asp: 1.15,
           desc: 'A round bay of sea water with a wide sandy beach round it. Its mouth has to open onto the sea, and it turns to face the sea by itself. Sea fish.' },
  falls: { name: 'Scenic waterfall', water: 'pond', R: [4.2, 5.8, 7.6], H: [3, 4, 6], Rb: [2.8, 3.8, 5],
           desc: 'A rocky rise with a pool on top that spills over a sheer face into a pond below. Steps lead up the back and sides. Pond fish in the pond below, none in the pool up top.' },
  lake:  { name: 'Lake with islet', water: 'pond', R: [6, 8.5, 11.5], I: [2, 3, 4.2], asp: 1.2,
           desc: 'A wide lake with a little round island in the middle. Pond fish.' },
  hill:  { name: 'Rolling hill', R: [6, 9, 13], H: [1.5, 2.3, 3.3],
           desc: 'A round hill of gentle terraces you can walk up.' },
  mesa:  { name: 'Cliff lookout', R: [3.5, 5, 7], H: [3, 5, 7],
           desc: 'A flat-topped rock with sheer cliffs all round but one side, where steps lead up to the top.' },
};
export const ORDER = ['pond', 'river', 'bay', 'falls', 'lake', 'hill', 'mesa'];
export const RAISED = k => k === 'falls' || k === 'mesa';   // these two have a flat top on a terrace of their own (t)
/* v1.163 water sits where you put it: a pond, lake or river laid on high ground keeps its water up there, its surface just
   under the lowest ground round its edge (wl: that terrace), about a terrace deep, instead of cutting down to the sea's level */
export const WATERY = k => k === 'pond' || k === 'lake' || k === 'river';
export const SLOPE = 0.42;   // how steep the terraced sides of a rise are on average (metres up per metre across), gentle enough to climb

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
export function smooth(e0, e1, x){ const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }

export function valid(f){
  return !!f && typeof f === 'object' && !!KINDS[f.k] && SIZES.includes(f.s) && Number.isFinite(f.x) && Number.isFinite(f.z)
    && Number.isInteger(f.r) && f.r >= 0 && f.r < ROT && (!RAISED(f.k) || (Number.isInteger(f.t) && f.t >= 0 && f.t <= 40))
    && (f.wl === undefined || (WATERY(f.k) && Number.isInteger(f.wl) && f.wl >= 1 && f.wl <= 40)); }

// a little random number from a spot (the same spot always gives the same edge)
function rnd(x, z, n){ const s = Math.sin(x * 12.9898 + z * 78.233 + n * 37.719) * 43758.5453; return s - Math.floor(s); }
// how far out the edge reaches in direction th, as a share of the plain radius (between about 0.85 and 1.15)
function wobble(W, th){ return 1 + W[0] * Math.sin(2 * th + W[1]) + W[2] * Math.sin(3 * th + W[3]) + W[4] * Math.sin(5 * th + W[5]); }
function makeWobble(x, z, n, amt = 1){ return [0.07 * amt, rnd(x, z, n) * TAU, 0.05 * amt, rnd(x, z, n + 1) * TAU, 0.025 * amt, rnd(x, z, n + 2) * TAU]; }
// distance from the middle as a share of the edge (1 on the edge), stretched asp times along the way it faces
function blobQ(W, u, v, R, asp = 1){ const uu = u / asp, d = Math.hypot(uu, v); if (d < 1e-6) return 0; return d / (R * wobble(W, Math.atan2(v, uu))); }

/* A shape ready to be read: where it is, which way it faces, its box, and what each kind needs. tier: the island's terraces
   { step, off } (a flat terrace k is at off + step * k). */
export function compile(f, tier){
  const K = KINDS[f.k], si = SIZES.indexOf(f.s), a = f.r * TAU / ROT;
  const F = { id: f.id, k: f.k, s: f.s, si, x: f.x, z: f.z, r: f.r, a, ca: Math.cos(a), sa: Math.sin(a), W: makeWobble(f.x, f.z, 1) };
  let reach = 10;
  if (f.k === 'pond'){ F.R = K.R[si]; F.asp = K.asp; reach = F.R * F.asp * 1.15 * 1.15 + 1; }
  else if (f.k === 'lake'){ F.R = K.R[si]; F.asp = K.asp; F.Ri = K.I[si]; F.WI = makeWobble(f.x, f.z, 7, 1.4); reach = F.R * F.asp * 1.15 * 1.15 + 1; }
  else if (f.k === 'bay'){ F.R = K.R[si]; F.asp = K.asp; F.B = K.B[si]; F.qo = 1 + F.B / F.R; reach = (F.R / BAY_MOUTH + F.B) * F.asp * 1.15 + 3; }
  else if (f.k === 'hill'){ F.R = K.R[si]; F.H = K.H[si]; reach = F.R * 1.15 * 1.35 + 1; }
  else if (f.k === 'river'){
    F.L = K.L[si]; F.A = K.A[si]; F.Wd = K.W[si]; const N = 32; F.pts = [];
    // one full S: across, curving left then right, a little uneven so no two look alike
    const ph = (rnd(f.x, f.z, 5) - 0.5) * 0.6, a2 = 0.25 + rnd(f.x, f.z, 6) * 0.2;
    for (let i = 0; i <= N; i++){ const s = i / N, u = (s - 0.5) * F.L, v = F.A * (Math.sin(TAU * s + ph) * (1 - a2) + Math.sin(TAU * 1.5 * s) * a2);
      F.pts.push([u, v, F.Wd * (0.45 + 0.55 * Math.sin(Math.PI * s))]); }
    reach = F.L / 2 + F.A + F.Wd + 2; }
  else if (RAISED(f.k)){
    F.R = K.R[si]; F.H = K.H[si]; F.t = f.t; F.T = tier.off + tier.step * (f.t + 0.4); F.top = tier.off + tier.step * f.t;
    F.Ws = Math.max(2.5, F.H * tier.step / SLOPE);   // the terraced sides
    if (f.k === 'falls'){
      F.Rb = K.Rb[si]; F.WB = makeWobble(f.x, f.z, 9, 0.8);
      F.ue = F.R * wobble(F.W, 0);                       // the lip, at the front of the top
      F.pc = F.R * 0.25; F.pu = F.R * 0.45; F.pv = F.R * 0.34;   // the pool up top
      F.cw = [0.55, 0.75, 0.95][si];                     // half the width of the channel to the lip
      F.bu = F.ue + F.Rb * 0.85;                         // the middle of the pond below
      F.poolY = F.top - 0.12; F.poolBed = F.poolY - 0.85;
      F.lip = [F.x + F.ca * F.ue, F.z + F.sa * F.ue]; }
    reach = Math.max(F.R * 1.15 + F.Ws + 1.5, f.k === 'falls' ? F.ue + F.Rb * 2.1 + 1 : 0); }
  if (WATERY(f.k) && f.wl >= 1){ F.wl = f.wl | 0; F.poolY = tier.off + tier.step * F.wl - 0.12; F.poolBed = F.poolY - 0.85; }   // v1.163 its water up high
  F.reach = reach; F.x0 = f.x - reach; F.x1 = f.x + reach; F.z0 = f.z - reach; F.z1 = f.z + reach;
  return F; }

export const compileAll = (list, tier) => list.filter(valid).map(f => compile(f, tier));

// one spot, turned into the shape's own frame: u along the way it faces, v across
const local = (F, x, z) => { const dx = x - F.x, dz = z - F.z; return [dx * F.ca + dz * F.sa, -dx * F.sa + dz * F.ca]; };

// a hill, waterfall or lookout laid after other presets covers what they put under it: their water and beaches (the newest on top)
function cover(out, c){ if (c <= 0) return; const k = 1 - c; out.wet *= k; out.poolW *= k; out.ceilW *= k; out.sand *= k; }
// v1.163 a pond, lake or river laid up high: its water is raised water (like the waterfall's pool), with its own kind of fish
function waterAdd(out, w, F, kind){ if (!F.wl){ wetAdd(out, w, -1.25, kind); return; } if (w <= 0) return; out.any = true;
  if (w > out.poolW){ out.poolW = w; out.pool = F.wl; out.poolY = F.poolY; out.poolBed = F.poolBed; if (w > 0.25) out.poolKind = kind; } }
function wetAdd(out, w, bed, kind){ if (w <= 0) return; out.any = true; if (w > out.wet){ out.wet = w; if (w > 0.25) out.kind = kind; } out.bed = out.bedN ? Math.min(out.bed, bed) : bed; out.bedN = true; }

/* How the presets at x, z change the ground there. v: the ground as it would be (before it is cut into terraces).
   Fills out: { any, v: the ground before terracing, mask: how much it is terraced (0 to 1), floor/floorW: ground raised
   to at least floor, ceil/ceilW: ground cut down to at most ceil (a beach), wet/bed/kind: water down to bed at sea level,
   pool/poolW/poolBed: raised water (its terrace, how much, and its bed), sand: how sandy (0 to 1) }. */
export function fieldAt(list, x, z, v, out = {}){
  out.any = false; out.v = v; out.mask = 0; out.floor = -1e9; out.floorW = 0; out.ceil = 1e9; out.ceilW = 0;
  out.wet = 0; out.bed = 0; out.bedN = false; out.kind = null; out.pool = 0; out.poolW = 0; out.poolBed = 0; out.poolY = 0; out.poolKind = null; out.sand = 0;
  for (const F of list){ if (x < F.x0 || x > F.x1 || z < F.z0 || z > F.z1) continue; KIND_AT[F.k](F, x, z, out); }
  return out; }

export const BAY_MOUTH = 0.5;
const KIND_AT = {
  pond(F, x, z, out){ const [u, v] = local(F, x, z), q = blobQ(F.W, u, v, F.R, F.asp); if (q > 1.13) return;
    waterAdd(out, smooth(1.12, 0.86, q), F, 'pond'); },
  lake(F, x, z, out){ const [u, v] = local(F, x, z), q = blobQ(F.W, u, v, F.R, F.asp); if (q > 1.13) return;
    const qi = blobQ(F.WI, u, v, F.Ri);
    if (qi < 1.0){ out.any = true; out.floor = Math.max(out.floor, F.wl ? F.poolY + 0.25 : 1.0); out.floorW = Math.max(out.floorW, smooth(1.0, 0.55, qi)); }   // the islet stands just over the water
    waterAdd(out, smooth(1.12, 0.86, q) * smooth(0.8, 1.2, qi), F, 'pond'); },
  bay(F, x, z, out){ const [u, v] = local(F, x, z), q = blobQ(F.W, u > 0 ? u * BAY_MOUTH : u, v, F.R, F.asp), qo = F.qo; if (q > qo + 0.5) return;   // it reaches twice as far the way it faces: its mouth, out to the sea
    out.any = true;
    // the beach: from the water's edge it rises gently, and back from it the ground eases down to meet it
    const ceil = lerp(0.12, 0.66, smooth(1.0, qo, q)), cw = smooth(qo + 0.45, qo, q);
    if (cw > 0){ out.ceil = Math.min(out.ceil, ceil); out.ceilW = Math.max(out.ceilW, cw); out.sand = Math.max(out.sand, smooth(qo + 0.25, qo - 0.05, q)); }
    if (q < 1.1) wetAdd(out, smooth(1.08, 0.8, q), lerp(-1.7, -0.35, smooth(0.25, 1.0, q)), 'sea'); },
  hill(F, x, z, out){ const [u, v] = local(F, x, z), q = blobQ(F.W, u, v, F.R); if (q > 1.35) return;
    out.any = true; cover(out, smooth(1.05, 0.8, q)); if (q < 1) out.v += F.H * (0.5 + 0.5 * Math.cos(Math.PI * q)); out.mask = Math.max(out.mask, smooth(1.35, 1.0, q)); },
  falls(F, x, z, out){ rise(F, x, z, out, 'front'); },
  mesa(F, x, z, out){ rise(F, x, z, out, 'back'); },
  river(F, x, z, out){ const [u, v] = local(F, x, z); if (Math.abs(u) > F.L / 2 + F.Wd + 1.5) return;
    let best = 1e9, wd = F.Wd; const P = F.pts;
    for (let i = 0; i < P.length - 1; i++){ const [ax, az, aw] = P[i], [bx, bz, bw] = P[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      const t = clamp(((u - ax) * dx + (v - az) * dz) / L2, 0, 1), d = Math.hypot(u - ax - dx * t, v - az - dz * t); if (d < best){ best = d; wd = lerp(aw, bw, t); } }
    if (best > wd + 1) return;
    waterAdd(out, smooth(wd + 0.9, wd - 0.35, best), F, 'river'); },
};

/* The waterfall's rise and the lookout: a flat top on terrace t, with sheer cliffs on one side (the waterfall's front, or all
   round the lookout but its back) and terraced sides elsewhere you can walk up. */
function rise(F, x, z, out, open){
  const [u, v] = local(F, x, z), d = Math.hypot(u, v), th = Math.atan2(v, u), edge = F.R * wobble(F.W, th), out0 = d - edge, c = Math.cos(th);
  const sheer = open === 'front' ? smooth(0.3, 0.7, c) : 1 - smooth(-0.55, -0.85, c);   // 1 where the side is a cliff
  const ramp = F.Ws * (1 - sheer) + 0.15 * sheer;
  let near = out0 < ramp + 1.2;
  if (near){ out.any = true; cover(out, smooth(0.6, 0, out0));
    const tgt = out0 <= 0 ? F.T : F.T - (F.T - out.v) * Math.min(1, out0 / ramp);
    if (tgt > out.v) out.v = tgt;
    out.mask = Math.max(out.mask, out0 < ramp ? 1 : smooth(ramp + 1.2, ramp, out0)); }
  if (F.k !== 'falls') return;
  // the pool on top, and its channel out to the lip
  if (out0 < 0.3){ const pq = Math.hypot((u - F.pc) / F.pu, v / F.pv); let w = smooth(1.1, 0.85, pq);
    if (u > F.pc && u < F.ue + 0.6) w = Math.max(w, smooth(F.cw + 0.3, F.cw - 0.1, Math.abs(v)));
    if (w > 0){ out.any = true; if (w > out.poolW){ out.poolW = w; out.pool = F.t; out.poolY = F.poolY; out.poolBed = F.poolBed; } } }
  // the pond below the falls (never cutting into the top, so the face drops straight into the water)
  const bq = blobQ(F.WB, u - F.bu, v, F.Rb);
  if (bq < 1.13){ out.any = true; const inTop = out0 < 0 ? smooth(-0.05, -0.35, out0) : 0; wetAdd(out, smooth(1.12, 0.86, bq) * (1 - inTop), -1.25, 'pond');
    if (out0 > 0) out.mask = Math.max(out.mask, 1); }
}

/* The 2.5 m squares a preset covers (for the editor's outline, prices and the spell's sparkles). sq: square size. Each comes
   with what happens there: 'w' water, 'p' raised water, 'u' raised ground, 's' beach. */
export function footprint(F, sq, groundAt){
  const out = new Map(), o = {}, r = F.reach, i0 = Math.floor((F.x - r) / sq), i1 = Math.floor((F.x + r) / sq), j0 = Math.floor((F.z - r) / sq), j1 = Math.floor((F.z + r) / sq);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++){
    let wet = 0, pool = 0, up = 0, sand = 0, n = 0;
    for (const a of [0.25, 0.75]) for (const b of [0.25, 0.75]){ const x = (i + a) * sq, z = (j + b) * sq, g = groundAt ? groundAt(x, z) : 1;
      fieldAt([F], x, z, g, o); if (!o.any) continue; n++;
      if (o.poolW > 0.5) pool++; else if (o.wet > 0.5) wet++; else if (o.v > g + 0.3) up++; else if (o.ceilW > 0.5 && o.ceil < g - 0.15) sand++; }
    if (!n) continue;
    const kind = pool >= 2 ? 'p' : wet >= 2 ? 'w' : up >= 2 ? 'u' : sand >= 2 ? 's' : (wet + pool) ? 'e' : null;
    if (kind) out.set(i + ',' + j, kind); }
  return out; }

/* What a preset costs, square by square, at the editor's own prices: water like dug water, raised ground like raising that
   many terraces (worked out from how far up it goes there), and a beach like lowering ground. hAt(x, z): the ground now
   (before the preset), up(x, z): how many terraces it rises there. */
export function cost(fp, P, upAt){
  let s = 0; for (const [k, kind] of fp){
    if (kind === 'w' || kind === 'p' || kind === 'e') s += kind === 'e' ? Math.round(P.water / 2) : P.water;
    else if (kind === 'u') s += P.raise * Math.max(1, upAt ? upAt(k) : 1);
    else if (kind === 's') s += P.lower; }
  return s; }

// tidy for saving: rounded numbers, nothing extra
export function tidy(f){ const o = { id: String(f.id), k: f.k, s: f.s, x: +f.x.toFixed(2), z: +f.z.toFixed(2), r: f.r | 0 }; if (RAISED(f.k)) o.t = f.t | 0; if (WATERY(f.k) && f.wl >= 1) o.wl = f.wl | 0; return o; }
export const newId = () => Math.random().toString(36).slice(2, 9);

/* The outline of a preset on the ground, as line pieces [x0, z0, x1, z1, ...]: where it starts to change the ground. Traced on
   a grid step metres apart (marching squares), so it follows round edges, the river's bends and the waterfall's pond alike. */
export function outline(F, step = 0.8){
  const o = {}, r = F.reach, n = Math.ceil(2 * r / step) + 1, x0 = F.x - r, z0 = F.z - r, g = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const x = x0 + i * step, z = z0 + j * step;
    fieldAt([F], x, z, 1, o); g[j * n + i] = o.any ? Math.max(o.wet, o.poolW, o.mask, o.ceilW, o.floorW) - 0.5 : -0.5; }
  const out = [], P = (i, j, a, b, va, vb) => { const t = va / (va - vb); return [x0 + (i + a[0] + (b[0] - a[0]) * t) * step, z0 + (j + a[1] + (b[1] - a[1]) * t) * step]; };
  const C = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++){
    const v = [g[j * n + i], g[j * n + i + 1], g[(j + 1) * n + i + 1], g[(j + 1) * n + i]], pts = [];
    for (let e = 0; e < 4; e++){ const a = e, b = (e + 1) % 4; if ((v[a] > 0) !== (v[b] > 0)) pts.push(P(i, j, C[a], C[b], v[a], v[b])); }
    for (let q = 0; q + 1 < pts.length; q += 2) out.push(pts[q][0], pts[q][1], pts[q + 1][0], pts[q + 1][1]); }
  return out; }
