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
/* v1.148 every list in the island part that the merge can double, by where it sits. id: the field that names an item.
   mint: the item has no name of its own (furniture, things on the ground), so it gets one in 'uid', worked out from its
   contents the first time it's seen, the same on every device (see mintIds). key: a name made from the item.
   Furniture's chest contents ('store') are merged by how many of each thing, not stack by stack. revive: when one side
   took an item away and the other changed it, the item normally stays gone; revive says when the changed one comes back
   instead (a chest picked up on one side, while on the other side things were put in it, comes back with them). */
/* what was put in a chest since base: null if nothing. The side that picked the chest up had emptied it first, so what
   base held is already in that player's bag; only what the other side put in comes back with the chest. */
const putIn = (b, x) => { if (!isObj(x) || !Array.isArray(x.store) || !x.store.length) return null; const B = countStacks(isObj(b) ? b.store : null), X = countStacks(x.store), add = [];
  for (const [k, n] of X) { const d = n - (B.get(k) || 0); if (d > 0) { const p = x.store.find(y => stackKey(y) === k); add.push({ ...p, n: d }); } }
  if (!add.length) return null; x.store.splice(0, x.store.length, ...mergeStacks([], [], add)); return x; };
export const RULES = {
  plants: { id: 'id' }, stumps: { id: 'key' }, gardens: { id: 'id' },
  placed: { id: 'uid', mint: true, revive: putIn }, ground: { id: 'uid', mint: true }, fences: { id: 'k' },
  'home.plan.rooms': { id: 'id' }, 'home.plan.up.rooms': { id: 'id' },
  'story.bath.vents': { key: v => (isObj(v) && typeof v.x === 'number' && typeof v.z === 'number') ? `${v.x},${v.z}` : null },
  'placed[].store': { stacks: true },
};
// how many of one thing fit a stack (main.js sets this from ITEMS; 30 if it doesn't know)
let stackOf = () => 30;
export function setStackSize(fn) { if (typeof fn === 'function') stackOf = fn; }

/* v1.148 a short name worked out from an item's contents (cyrb53), so two devices that name the same unnamed chair
   give it the same name. */
export function hashStr(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
/* v1.148 gives every item in a list that has no name yet (field f) one made from its contents. A second item with
   exactly the same contents gets the same name with .2 on the end, and so on, so names in one list never repeat.
   Items that already have a name keep it. Returns how many were named. */
export function mintIds(list, f = 'uid') {
  if (!Array.isArray(list)) return 0;
  const used = new Set(); let n = 0;
  for (const x of list) if (isObj(x) && x[f] != null) used.add(String(x[f]));
  for (const x of list) { if (!isObj(x) || x[f] != null) continue;
    const base = 'u' + hashStr(J(x)); let id = base, k = 1; while (used.has(id)) id = base + '.' + (++k);
    x[f] = id; used.add(id); n++; }
  return n;
}
// names every unnamed furniture piece and thing on the ground in a save (or a world part). Returns how many.
export function mintAll(S) { if (!isObj(S)) return 0; let n = 0; for (const [k, r] of Object.entries(RULES)) if (r.mint) n += mintIds(S[k], r.id); return n; }

export function merge3(b, l, s, idf, path) {
  const jl = J(l), js = J(s); if (jl === js) return l;
  if (js === J(b)) return l;                                   // only we changed it
  const rule = path !== undefined ? RULES[path] : (idf ? { id: idf } : null);
  if (Array.isArray(l) && Array.isArray(s)) { const bb = Array.isArray(b) ? b : [];
    if (rule && rule.stacks) return mergeStacks(bb, l, s);
    if (rule && (rule.id || rule.key)) { if (rule.mint) { mintIds(bb, rule.id); mintIds(l, rule.id); mintIds(s, rule.id); }
      return mergeById(bb, l, s, rule.id || rule.key, path, rule.revive); }
    return mergeList(bb, l, s); }
  if (isObj(l) && isObj(s)) { const bb = isObj(b) ? b : {};
    for (const k of new Set([...Object.keys(l), ...Object.keys(s)])) { const v = merge3(bb[k], l[k], s[k], undefined, path === undefined ? undefined : path + '.' + k); if (v === undefined) delete l[k]; else l[k] = v; }
    return l; }
  return s;                                                    // only they changed it, or both changed one value
}
// items matched by their whole content (lists of plain values, and lists with no rule)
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
   without a name (none should be) are merged the old way among themselves.
   v1.148 idf can also be a function that makes the name from the item; path says where the list sits, so lists inside
   the items (a chest's contents) get their own rule. */
export function mergeById(b, l, s, idf, path, revive) {
  const idOf = typeof idf === 'function' ? (x => { const v = idf(x); return v === null || v === undefined ? null : String(v); })
    : (x => (isObj(x) && x[idf] !== undefined && x[idf] !== null) ? String(x[idf]) : null);
  const first = a => { const m = new Map(); for (const x of a) { const k = idOf(x); if (k !== null && !m.has(k)) m.set(k, x); } return m; };
  const Bm = first(b), Lm = first(l), Sm = first(s), done = new Set(), out = [], ip = path === undefined ? undefined : path + '[]';
  for (const x of s) { const k = idOf(x); if (k === null || done.has(k)) continue; done.add(k); if (Sm.get(k) !== x) continue;
    if (Lm.has(k)) out.push(merge3(Bm.has(k) ? Bm.get(k) : null, Lm.get(k), x, undefined, ip));
    else if (!Bm.has(k) || (revive && revive(Bm.get(k), x))) out.push(x); }   // theirs, new to us (gone from ours if we'd had it: we took it out)
  for (const x of l) { const k = idOf(x); if (k === null || done.has(k)) continue; done.add(k);
    if (!Bm.has(k) || (revive && revive(Bm.get(k), x))) out.push(x); }        // ours, new to them (they took it out if they'd had it)
  const loose = a => a.filter(x => idOf(x) === null);
  return out.concat(mergeList(loose(b), loose(l), loose(s)));
}
/* v1.148 a chest's contents, merged by how many of each thing there are rather than stack by stack. If you took 10
   wood out of a stack of 30 and someone else put 5 wood in the same stack, there are 25, not a stack of 20 and a stack
   of 25. Things with their own details (a tool with wear or enchantments, field m) count as their own kind. Our stacks
   are kept and topped up or emptied from the end; new kinds come in their stacks after ours. */
export const stackKey = x => isObj(x) ? (x.m !== undefined ? J({ id: x.id, m: x.m }) : String(x.id)) : J(x);
export function countStacks(a) { const m = new Map(); for (const x of a || []) { if (!isObj(x)) continue; const k = stackKey(x); m.set(k, (m.get(k) || 0) + (x.n | 0)); } return m; }
export function mergeStacks(b, l, s) {
  const B = countStacks(b), L = countStacks(l), Sc = countStacks(s), want = new Map(), out = l.filter(x => isObj(x)), proto = new Map();
  for (const a of [l, s, b]) for (const x of a) if (isObj(x) && !proto.has(stackKey(x))) proto.set(stackKey(x), x);
  for (const k of new Set([...B.keys(), ...L.keys(), ...Sc.keys()])) want.set(k, Math.max(0, (L.get(k) || 0) + (Sc.get(k) || 0) - (B.get(k) || 0)));
  for (const [k, w] of want) { let have = L.get(k) || 0;
    if (have > w) { for (let i = out.length - 1; i >= 0 && have > w; i--) { const x = out[i]; if (stackKey(x) !== k) continue;
        const t = Math.min(x.n | 0, have - w); x.n -= t; have -= t; if (x.n <= 0) out.splice(i, 1); } }
    else if (have < w) { const p = proto.get(k), st = p.m !== undefined ? Infinity : Math.max(1, (stackOf(p.id) | 0) || 30);
      for (const x of out) { if (have >= w) break; if (stackKey(x) === k && x.m === undefined && x.n < st) { const t = Math.min(st - x.n, w - have); x.n += t; have += t; } }
      while (have < w) { const t = Math.min(st, w - have), y = { ...p, n: t }; out.push(y); have += t; } } }
  return out;
}
export function mergeWorldParts(S, server, base, keys) {
  const changed = [];
  for (const k of keys) { if (server[k] === undefined) continue;
    const before = J(S[k]), v = merge3(base[k] !== undefined ? JSON.parse(base[k]) : null, S[k], server[k], undefined, k);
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

/* v1.148 on load: furniture an older merge saved twice. Furniture had no name of its own before v1.148, so a piece that
   both sides changed (moved on one, rotated or a chest filled on the other) came out twice. Twins are the same kind of
   thing standing within half a metre of each other; two solid pieces can't be placed that close on purpose. Rugs and
   other flat things can overlap, so for those the twin must also face the same way. A twin goes only if nothing is
   lost with it: a chest twin's contents are combined into the one that stays (the most of each thing either copy
   holds, so whichever copy was the real one, nothing it held is gone); if they wouldn't fit in one chest, both stay.
   Also two pieces with the same name: the second gets a name of its own. Returns what changed. */
export function fixTwinFurniture(placed, isFlat = () => false, slots = 40) {
  const res = { dropped: 0, chests: 0, kept: 0, renamed: 0 };
  if (!Array.isArray(placed)) return res;
  const keep = [], gone = new Set();
  for (const p of placed) {
    if (!isObj(p)) { keep.push(p); continue; }
    const flat = !!isFlat(p.id), twin = keep.find(q => isObj(q) && !gone.has(q) && q.id === p.id && (q.x > 500) === (p.x > 500)
      && Math.hypot((q.x || 0) - (p.x || 0), (q.z || 0) - (p.z || 0)) < 0.5 && (!flat || Math.abs((q.rot || 0) - (p.rot || 0)) < 0.01));
    if (!twin) { keep.push(p); continue; }
    const qs = Array.isArray(twin.store) ? twin.store : [], ps = Array.isArray(p.store) ? p.store : [];
    if (!ps.length || J(qs) === J(ps)) { res.dropped++; continue; }
    const Q = countStacks(qs), P = countStacks(ps);
    const covers = (A, Bm) => [...Bm].every(([k, n]) => (A.get(k) || 0) >= n);
    if (covers(Q, P)) { res.dropped++; continue; }
    if (covers(P, Q)) { twin.store = ps; res.dropped++; res.chests++; continue; }
    const union = qs.map(x => ({ ...x })), U = countStacks(union);
    // the most of each thing either copy holds: top up the one that stays from the other's stacks
    const extra = []; for (const [k, n] of P) { const d = n - (U.get(k) || 0); if (d > 0) { const pr = ps.find(x => stackKey(x) === k); extra.push({ ...pr, n: d }); } }
    const out = mergeStacks([], union, extra);
    if (out.length > slots) { keep.push(p); res.kept++; continue; }
    twin.store = out; res.dropped++; res.chests++;
  }
  if (res.dropped) placed.splice(0, placed.length, ...keep);
  const seen = new Set();
  for (const p of placed) { if (!isObj(p) || p.uid == null) continue; if (seen.has(String(p.uid))) { delete p.uid; res.renamed++; } else seen.add(String(p.uid)); }
  if (res.renamed) mintIds(placed, 'uid');
  return res;
}
/* v1.148 on load: things lying on the ground saved twice: the same thing in exactly the same spot (to the centimetre).
   Dropped and washed-up things land at random spots, so two real ones never sit on the very same centimetre. */
export function fixTwinGround(ground) {
  const res = { dropped: 0 }; if (!Array.isArray(ground)) return res;
  const seen = new Set(), keep = [];
  for (const g of ground) { if (!isObj(g)) { keep.push(g); continue; }
    const k = `${g.id}|${Math.round((g.x || 0) * 100)}|${Math.round((g.z || 0) * 100)}`;
    if (seen.has(k)) { res.dropped++; continue; } seen.add(k); keep.push(g); }
  if (res.dropped) ground.splice(0, ground.length, ...keep);
  return res;
}
