/* =====================================================================
   MERGE CORE: the three-way merge of the island part of a save, and the clean-up of plants that an older merge saved
   twice. No THREE and no DOM, so node tests can import it (online.js merges, main.js cleans up on load).

   v1.34: when someone else changed the island meanwhile (a resident, or you in another tab), every part of it is merged:
   if only one side changed a part, that side's version is used; if both changed it, objects are merged key by key and
   lists item by item (our additions and removals are re-applied on top of theirs). Only when both changed the very same
   value does theirs win. Unchanged things keep the exact same objects, so furniture, plants and so on in the scene stay
   hooked up to them.

   v1.146 lists whose items carry their own name (plants by id, stumps by key, gardens by id) are merged by that name.
   Before, every item was matched by its whole content, so a plant both sides had touched (you watered it, a friend's
   game grew it, you moved it in the garden editor) didn't match anything: theirs was kept and yours was added again,
   and the island ended up with the same plant twice. Two fruit trees with one name share one lot of fruit, so shaking
   one dropped the fruit and left the other still hanging full, and a tree you'd felled could come back over its stump.
   ===================================================================== */
export const J = v => JSON.stringify(v ?? null);
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
// the lists merged by each item's own name, and the field that holds it
export const LIST_ID = { plants: 'id', stumps: 'key', gardens: 'id' };

export function merge3(b, l, s, idf) {
  const jl = J(l), js = J(s); if (jl === js) return l;
  if (js === J(b)) return l;                                   // only we changed it
  if (Array.isArray(l) && Array.isArray(s)) return idf ? mergeById(Array.isArray(b) ? b : [], l, s, idf) : mergeList(Array.isArray(b) ? b : [], l, s);
  if (isObj(l) && isObj(s)) { const bb = isObj(b) ? b : {};
    for (const k of new Set([...Object.keys(l), ...Object.keys(s)])) { const v = merge3(bb[k], l[k], s[k]); if (v === undefined) delete l[k]; else l[k] = v; }
    return l; }
  return s;                                                    // only they changed it, or both changed one value
}
// items matched by their whole content (furniture, things on the ground, fence pieces...)
export function mergeList(b, l, s) {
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
/* v1.146 items matched by their own name. One item per name comes out:
   - both sides still have it: the two are merged field by field (ours kept where only we changed a field), as our object
   - one side took it out (dug up, felled, harvested for good): it stays out, even if the other side changed it meanwhile
   - one side added it: it's added
   Their order is kept, with our additions after. A name that shows up twice in a list keeps only its first. Items
   without a name (none should be) are merged the old way among themselves. */
export function mergeById(b, l, s, idf) {
  const idOf = x => (isObj(x) && x[idf] !== undefined && x[idf] !== null) ? String(x[idf]) : null;
  const first = a => { const m = new Map(); for (const x of a) { const k = idOf(x); if (k !== null && !m.has(k)) m.set(k, x); } return m; };
  const Bm = first(b), Lm = first(l), Sm = first(s), done = new Set(), out = [];
  for (const x of s) { const k = idOf(x); if (k === null || done.has(k)) continue; done.add(k); if (Sm.get(k) !== x) continue;
    if (Lm.has(k)) out.push(merge3(Bm.has(k) ? Bm.get(k) : null, Lm.get(k), x));
    else if (!Bm.has(k)) out.push(x); }                        // theirs, new to us (gone from ours if we'd had it: we took it out)
  for (const x of l) { const k = idOf(x); if (k === null || done.has(k)) continue; done.add(k);
    if (!Bm.has(k)) out.push(x); }                             // ours, new to them (they took it out if they'd had it)
  const loose = a => a.filter(x => idOf(x) === null);
  return out.concat(mergeList(loose(b), loose(l), loose(s)));
}
export function mergeWorldParts(S, server, base, keys) {
  const changed = [];
  for (const k of keys) { if (server[k] === undefined) continue;
    const before = J(S[k]), v = merge3(base[k] !== undefined ? JSON.parse(base[k]) : null, S[k], server[k], LIST_ID[k]);
    S[k] = v; if (J(v) !== before) changed.push(k); }
  return changed;
}

/* v1.146 on load: plants an older merge saved twice. The same plant twice in one spot (or within half a metre) keeps the
   first copy. The same name in two different spots keeps both (you've been seeing both), and the second gets a name of
   its own, so each has its own fruit. A tree you planted that came back over its own stump (you felled it, then an older
   merge brought it back) keeps standing, and the stump under it goes. Returns what changed. */
export function fixTwinPlants(plants, stumps, isPlantedTree, newId) {
  const seen = new Map(), keep = [], res = { dropped: 0, renamed: 0, stumps: 0 };
  for (const p of plants) {
    if (!isObj(p) || p.id === undefined || p.id === null) { keep.push(p); continue; }
    const f = seen.get(String(p.id));
    if (!f) { seen.set(String(p.id), p); keep.push(p); continue; }
    if (f.sp === p.sp && Math.hypot((f.x || 0) - (p.x || 0), (f.z || 0) - (p.z || 0)) < 0.5) { res.dropped++; continue; }
    let id; do { id = newId(); } while (seen.has(id)); p.id = id; seen.set(id, p); keep.push(p); res.renamed++;
  }
  if (res.dropped || res.renamed) plants.splice(0, plants.length, ...keep);
  if (Array.isArray(stumps)) for (let i = stumps.length - 1; i >= 0; i--) { const st = stumps[i]; if (!isObj(st)) continue;
    const t = seen.get(String(st.key)); if (t && isPlantedTree(t) && Math.hypot(t.x - st.x, t.z - st.z) < 0.6) { stumps.splice(i, 1); res.stumps++; } }
  return res;
}
