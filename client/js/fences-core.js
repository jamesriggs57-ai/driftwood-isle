/* =====================================================================
   v1.116 ONE FENCE SYSTEM. Every fence, around a garden or anywhere else, is a piece on the garden grid.
   The parts with no 3D in them, so they can be tested on their own.

   Squares are 'i,j' (centre at i*CELL, j*CELL). A fence piece runs along one of:
     'i,j,E'  the side between squares (i,j) and (i+1,j)        (straight, along z)
     'i,j,S'  the side between squares (i,j) and (i,j+1)        (straight, along x)
     'i,j,D'  square (i,j) corner to corner, low x low z  -> high x high z   (45 degrees)
     'i,j,U'  square (i,j) corner to corner, low x high z -> high x low z    (45 degrees)
   Posts sit on square corners, so pieces that meet share a post.

   Nothing can overlap, by construction: a side or a diagonal holds one piece at most, a square holds one diagonal at most
   (two would cross in its middle), and straight sides and diagonals only ever meet at corners.
   Fences don't go through gardens: never on a side between two garden squares, never across a garden square.

   S.fences = [{ k:key, s:style }]  style: rustic | picket | stone | hedge
   ===================================================================== */
export const CELL = 0.9;
export const STYLES = ['rustic', 'picket', 'stone', 'hedge'];
const H = CELL/2;

export function parseKey(k){ const [a,b,d]=String(k).split(','); return { i:+a, j:+b, d }; }
export const isDiag = k => /,(D|U)$/.test(k);

/* the line a piece runs along: a, b = its two posts [x,z]; mid; rot = three.js rotation.y that lays local +x along it; len = its length on the ground */
export function segOf(k){ const { i, j, d }=parseKey(k), x=i*CELL, z=j*CELL;
  let a, b, rot;
  if (d==='E'){ a=[x+H, z-H]; b=[x+H, z+H]; rot=Math.PI/2; }
  else if (d==='S'){ a=[x-H, z+H]; b=[x+H, z+H]; rot=0; }
  else if (d==='D'){ a=[x-H, z-H]; b=[x+H, z+H]; rot=-Math.PI/4; }
  else if (d==='U'){ a=[x-H, z+H]; b=[x+H, z-H]; rot=Math.PI/4; }
  else return null;
  return { a, b, mid:[(a[0]+b[0])/2, (a[1]+b[1])/2], rot, len:Math.hypot(b[0]-a[0], b[1]-a[1]) }; }

// a corner of the grid as a key: corner (p,q) is at ((p-0.5)*CELL, (q-0.5)*CELL)
export const postKey = pt => Math.round(pt[0]/CELL+0.5)+','+Math.round(pt[1]/CELL+0.5);

/* Which way a piece turned to rot runs, in 45 degree steps: 0 along x, 1 = 45, 2 along z, 3 = 135 */
export function dirOf(rot){ const s=Math.round(rot/(Math.PI/4)); return ((s%4)+4)%4; }
export const rotOfDir = n => [0, Math.PI/4, Math.PI/2, -Math.PI/4][n];

/* the piece of that direction nearest to the point (x,z) */
export function keyAt(x, z, rot){ const n=dirOf(rot);
  if (n===0) return `${Math.round(x/CELL)},${Math.round(z/CELL-0.5)},S`;
  if (n===2) return `${Math.round(x/CELL-0.5)},${Math.round(z/CELL)},E`;
  return `${Math.round(x/CELL)},${Math.round(z/CELL)},${n===1?'U':'D'}`; }

/* the next piece in a straight line from k, on the side of k nearest to (x,z) (where the player is pointing it) */
export function nextKey(k, toward){ const s=segOf(k), dx=s.b[0]-s.a[0], dz=s.b[1]-s.a[1];
  const fwd = !toward || ((toward[0]-s.mid[0])*dx + (toward[1]-s.mid[1])*dz) >= 0 ? 1 : -1;
  return keyAt(s.mid[0]+dx*fwd, s.mid[1]+dz*fwd, s.rot); }

/* Can a piece go on key k? fences: Map key -> record (or a Set of keys); garden: (i,j) -> truthy when that square is a garden.
   Returns null when it can, or why not: 'taken' | 'garden' | 'cross'. */
export function blockedWhy(k, fences, garden){ const has = q => fences.has(q);
  if (has(k)) return 'taken';
  const { i, j, d }=parseKey(k);
  if (d==='E') return garden(i,j) && garden(i+1,j) ? 'garden' : null;
  if (d==='S') return garden(i,j) && garden(i,j+1) ? 'garden' : null;
  if (garden(i,j)) return 'garden';
  return has(`${i},${j},${d==='D'?'U':'D'}`) ? 'cross' : null; }

/* Keep the list tidy (after a sync merge, garden growth, loading): one piece per key (the first stays), known styles only,
   nothing through a garden, no crossed diagonals. Returns { list, removed } with removed = the records taken out. */
export function tidyFences(list, garden){ const keep=new Map(), removed=[];
  for (const f of (list||[])){ if (!f || !segOf(f.k) || !STYLES.includes(f.s)){ if (f) removed.push(f); continue; }
    if (blockedWhy(f.k, keep, garden)) { removed.push(f); continue; } keep.set(f.k, f); }
  return { list:[...keep.values()], removed }; }

/* every post: postKey -> { x, z, n, s } (n = pieces meeting there, s = style of one of them) */
export function postsOf(list){ const m=new Map();
  for (const f of list){ const s=segOf(f.k); if (!s) continue; for (const p of [s.a, s.b]){ const k=postKey(p), o=m.get(k); if (o) o.n++; else m.set(k, { x:p[0], z:p[1], n:1, s:f.s }); } }
  return m; }

/* the pieces joined to k through shared posts, same style (a whole run of fence) */
export function runOf(k, list){ const byPost=new Map(), byKey=new Map(list.map(f=>[f.k,f])), start=byKey.get(k); if (!start) return [];
  for (const f of list){ const s=segOf(f.k); for (const p of [s.a,s.b]){ const pk=postKey(p); (byPost.get(pk)||byPost.set(pk,[]).get(pk)).push(f); } }
  const seen=new Set([k]), q=[start];
  while (q.length){ const f=q.pop(), s=segOf(f.k); for (const p of [s.a,s.b]) for (const o of byPost.get(postKey(p))||[]) if (!seen.has(o.k) && o.s===start.s){ seen.add(o.k); q.push(o); } }
  return list.filter(f=>seen.has(f.k)); }

/* v1.116 moving old saves over.
   - A garden's own fence (g.fence style + g.fenced sides) becomes pieces of that style on the same sides.
   - Placed Wooden Fence furniture (1.0 long, any angle) goes to the nearest grid piece of the nearest 45 degree direction,
     as a rustic piece. Two that land on the same piece, or one that would go through a garden, can't stay: they're listed
     in back (put them in the bag). Returns { changed, back:[records from S.placed] }. Changes S in place. */
export function migrateFences(S, ITEMS_FENCE='fence'){ let changed=false; const back=[];
  if (!Array.isArray(S.fences)){ S.fences=[]; changed=true; }
  const garden=gardenTest(S.gardens), have=new Map(S.fences.map(f=>[f.k,f]));
  for (const g of (S.gardens||[])){
    if (g.fence && Array.isArray(g.fenced)) for (const k of g.fenced){ if (k===g.gate || blockedWhy(k, have, garden)) continue; const f={ k, s:STYLES.includes(g.fence)?g.fence:'rustic' }; S.fences.push(f); have.set(k,f); }
    if ('fence' in g || 'fenced' in g){ delete g.fence; delete g.fenced; changed=true; } }
  if (Array.isArray(S.placed)){ const out=[];
    for (const r of S.placed){ if (!r || r.id!==ITEMS_FENCE){ out.push(r); continue; } changed=true;
      const k=keyAt(r.x, r.z, r.rot||0); if (blockedWhy(k, have, garden)){ back.push(r); continue; } const f={ k, s:'rustic' }; S.fences.push(f); have.set(k,f); }
    if (out.length!==S.placed.length) S.placed.splice(0, S.placed.length, ...out); }
  return { changed, back }; }

export function gardenTest(gardens){ const set=new Set(); for (const g of (gardens||[])) for (const k of (g.cells||[])) set.add(k); return (i,j)=>set.has(i+','+j); }
