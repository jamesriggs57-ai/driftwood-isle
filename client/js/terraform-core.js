/* Wendell's land editor: the parts that are plain logic, with no three.js and no game state, so they can be tested on
   their own. The island is cut into 2.5 m squares keyed "i,j". A saved square (S.terra.cells) holds
     d: terrace steps up (+) or down (-), w: dug water (1 pond, 2 river), L: 1 new land raised from the sea,
     b: 1 low ground (sunk one level under the lowest terrace, still dry),
     wl: for water dug on high ground, the terrace its surface sits at (water up there stays up there; none for water at sea level).
   A plan ("pend") holds, per square, what the spell will change: d is a change in steps, w, L and b are what they become
   (0 takes them away). */

export const BRUSHES = [1, 2, 3, 4, 5, 7];   // brush widths in squares: a brush w wide changes exactly w by w squares

// the squares under a brush of width w on square i,j: a plain w by w square (an even width reaches one more square right and down)
export function brushCells(i, j, w = 1){
  const a0 = -Math.floor((w - 1) / 2), out = [];
  for (let a = a0; a < a0 + w; a++) for (let b = a0; b < a0 + w; b++) out.push([i + a, j + b]);
  return out; }

// the squares a finger crossed going from one square to another, edge to edge (so a river drawn fast has no gaps)
export function lineCells(i0, j0, i1, j1){
  const out = [[i0, j0]], di = Math.sign(i1 - i0), dj = Math.sign(j1 - j0), ni = Math.abs(i1 - i0), nj = Math.abs(j1 - j0);
  let i = i0, j = j0, a = 0, b = 0;
  while (a < ni || b < nj){ if ((0.5 + a) / ni < (0.5 + b) / nj){ i += di; a++; } else { j += dj; b++; } out.push([i, j]); }
  return out; }

export const keyOf = (i, j) => i + ',' + j;
export const cellOf = k => k.split(',').map(Number);
export const snap = pend => JSON.parse(JSON.stringify(pend));
export const samePlan = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
function sorted(p){ const o = {}; for (const k of Object.keys(p).sort()){ const c = p[k], q = {}; for (const f of Object.keys(c).sort()) q[f] = c[f]; o[k] = q; } return o; }

// what a saved square becomes once its planned change is cast
export function applyCell(cur, p){
  const c = Object.assign({}, cur || {});
  if (p && p.d){ c.d = (c.d || 0) + p.d; }
  if (!c.d) delete c.d;
  if (p) for (const f of ['w', 'L', 'b', 'wl']) if (p[f] !== undefined){ if (p[f]) c[f] = p[f]; else delete c[f]; }
  return c; }

// the saved squares with the plan laid over them (a new object; the saved one is left alone)
export function mergeView(base, pend){
  const v = Object.assign({}, base);
  for (const k in pend){ const c = applyCell(base[k], pend[k]); if (Object.keys(c).length) v[k] = c; else delete v[k]; }
  return v; }

// write a plan into the saved squares (used when the spell is cast)
export function commit(base, pend){
  for (const k in pend){ const c = applyCell(base[k], pend[k]); if (Object.keys(c).length) base[k] = c; else delete base[k]; }
  return base; }

// a square's planned change, tidied: nothing left that changes nothing
export function tidyPlan(cur, p){
  const q = Object.assign({}, p); cur = cur || {};
  if (!q.d) delete q.d;
  for (const f of ['w', 'L', 'b', 'wl']) if (q[f] !== undefined && (q[f] || 0) === (cur[f] || 0)) delete q[f];
  return q; }

/* What the plan costs. C: { raise, lower, water, fill, land, sea } (clams per square, per terrace for raise and lower).
   Sinking a square to low ground costs one lower; bringing it back up costs one raise. Water that only changes kind
   (a pond that joins the sea and becomes river, say) is free. base: the saved squares. inland(k): true where land made
   from water is the island's own water (the old river, the pond), which costs a fill and not new land from the sea. */
export function planCost(pend, C, base = {}, inland = null){
  let s = 0;
  for (const [k, p] of Object.entries(pend)){
    s += Math.abs(p.d || 0) * (p.d > 0 ? C.raise : C.lower);
    if (p.b === 1) s += C.lower; if (p.b === 0) s += C.raise;
    if ((p.w === 1 || p.w === 2) && !(base[k] && base[k].w)) s += C.water; if (p.w === 0) s += C.fill;
    const own = inland && (p.L === 1 || p.L === 0) && inland(k);
    if (p.L === 1) s += own ? C.fill : C.land; if (p.L === 0) s += own ? C.water : C.sea; }
  return s; }

/* Water picks its own kind: a stretch of dug water (squares joined edge to edge) that touches the sea or a river is river,
   one that doesn't is a pond. natural(i,j): 2 for a square that is sea or river without any digging, 1 for the island's
   own pond, 0 for dry ground. Only stretches with a square in or next to `near` are looked at.
   Returns { key: kind } for the squares whose kind should change. */
export function waterKinds(view, natural, near){
  const seen = new Set(), out = {};
  const starts = new Set();
  for (const k of near){ const [i, j] = cellOf(k); starts.add(k); for (const [a, b] of N4) starts.add(keyOf(i + a, j + b)); }
  for (const k0 of starts){ const c0 = view[k0]; if (!c0 || !c0.w || seen.has(k0)) continue;
    const comp = [], q = [k0]; seen.add(k0); let river = false;
    while (q.length){ const k = q.pop(); comp.push(k); const [i, j] = cellOf(k);
      for (const [a, b] of N4){ const nk = keyOf(i + a, j + b), n = view[nk];
        if (n && n.w){ if (!seen.has(nk)){ seen.add(nk); q.push(nk); } }
        else if (natural(i + a, j + b) === 2) river = true; } }
    const kind = river ? 2 : 1;
    for (const k of comp) if (view[k].w !== kind) out[k] = kind; }
  return out; }

// how many squares the plan changes, by kind (for the editor's summary line)
export function planCounts(pend){
  const n = { up: 0, down: 0, pond: 0, river: 0, fill: 0, land: 0, sea: 0, squares: 0 };
  for (const p of Object.values(pend)){ n.squares++;
    if ((p.d || 0) > 0 || p.b === 0) n.up++; if ((p.d || 0) < 0 || p.b === 1) n.down++;
    if (p.w === 1) n.pond++; if (p.w === 2) n.river++; if (p.w === 0) n.fill++; if (p.L === 1) n.land++; if (p.L === 0) n.sea++; }
  return n; }

/* Undo and redo. Each stroke of the finger (or tap, or Clear all) is one step. */
export function makeHistory(limit = 100){ return { undo: [], redo: [], limit }; }
export function record(H, before){ H.undo.push(snap(before)); if (H.undo.length > H.limit) H.undo.shift(); H.redo.length = 0; }
export function undo(H, cur){ if (!H.undo.length) return null; H.redo.push(snap(cur)); return H.undo.pop(); }
export function redo(H, cur){ if (!H.redo.length) return null; H.undo.push(snap(cur)); return H.redo.pop(); }

// the squares where two plans differ (to redraw only what changed)
export function diffKeys(a, b){
  const out = new Set();
  for (const k in a) if (!b[k] || JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.add(k);
  for (const k in b) if (!a[k]) out.add(k);
  return [...out]; }

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/* Rivers run somewhere: every river (river squares joined edge to edge) has to touch other water, either the sea, the
   island's own river or pond (isWater(i,j) for a square that is water without any digging) or a dug pond.
   Returns the rivers that don't, each as a list of square keys. Only rivers with a square in `only` are checked
   (so a river saved long ago is left alone). */
export function strandedRivers(view, isWater, only){
  const seen = new Set(), bad = [];
  for (const k in view){ const c = view[k]; if (!c || c.w !== 2 || seen.has(k)) continue;
    const comp = [], q = [k]; seen.add(k); let ok = false;
    while (q.length){ const kk = q.pop(); comp.push(kk); const [i, j] = cellOf(kk);
      for (const [a, b] of N4){ const nk = keyOf(i + a, j + b), n = view[nk];
        if (n && n.w === 2){ if (!seen.has(nk)){ seen.add(nk); q.push(nk); } }
        else if ((n && n.w === 1) || isWater(i + a, j + b)) ok = true; } }
    if (!ok && (!only || comp.some(x => only.has(x)))) bad.push(comp); }
  return bad; }

// flow: for each river square, the neighbour it runs into (toward the nearest water it touches), as [di,dj]
export function riverFlow(view, isWater){
  const dist = new Map(), q = [];
  for (const k in view){ const c = view[k]; if (!c || c.w !== 2) continue; const [i, j] = cellOf(k);
    if (N4.some(([a, b]) => { const n = view[keyOf(i + a, j + b)]; return (n && n.w === 1) || (!(n && n.w === 2) && isWater(i + a, j + b)); })){ dist.set(k, 0); q.push(k); } }
  for (let h = 0; h < q.length; h++){ const k = q[h], [i, j] = cellOf(k), d = dist.get(k);
    for (const [a, b] of N4){ const nk = keyOf(i + a, j + b), n = view[nk]; if (n && n.w === 2 && !dist.has(nk)){ dist.set(nk, d + 1); q.push(nk); } } }
  const out = new Map();
  for (const [k, d] of dist){ const [i, j] = cellOf(k);
    if (d === 0){ const w = N4.find(([a, b]) => { const n = view[keyOf(i + a, j + b)]; return (n && n.w === 1) || (!(n && n.w === 2) && isWater(i + a, j + b)); }); out.set(k, w); continue; }
    const w = N4.find(([a, b]) => dist.get(keyOf(i + a, j + b)) === d - 1); out.set(k, w); }
  return out; }

// flood fill over a grid: which cells can be reached from the starts, moving edge to edge through cells that pass
export function flood(nx, nz, pass, starts, edge){   // edge(from, to): may you step between two neighbours (flat indices)
  const seen = new Uint8Array(nx * nz), q = [];
  for (const [i, j] of starts){ if (i >= 0 && j >= 0 && i < nx && j < nz && !seen[j * nx + i] && pass(i, j)){ seen[j * nx + i] = 1; q.push(j * nx + i); } }
  while (q.length){ const k = q.pop(), i = k % nx, j = (k - i) / nx;
    for (const [a, b] of N4){ const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; const kk = jj * nx + ii; if (seen[kk] || !pass(ii, jj) || (edge && !edge(k, kk))) continue; seen[kk] = 1; q.push(kk); } }
  return seen; }

// the bounding box (in metres) of a set of square keys, grown by pad metres
export function boundsOf(keys, size, pad = 0){
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const k of keys){ const [i, j] = cellOf(k); x0 = Math.min(x0, i * size); x1 = Math.max(x1, (i + 1) * size); z0 = Math.min(z0, j * size); z1 = Math.max(z1, (j + 1) * size); }
  if (x0 > x1) return null;
  return { x0: x0 - pad, x1: x1 + pad, z0: z0 - pad, z1: z1 + pad }; }
export const unionBox = (a, b) => !a ? b : !b ? a : { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1) };
