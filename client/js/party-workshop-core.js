/* =====================================================================
   WORKSHOP RUSH: the rules, with no drawing (party-workshop.js draws it).
   Islanders post orders for furniture. The team fetches wood, stone and reeds from three spots round the ring
   (Swing at a spot twice to get one), walks them to a workbench, hammers the finished piece together
   (Swing at the bench three times) and carries it to the delivery crate before the order runs out.
   Reach the team's target score before the 2:30 round ends to win.
   Positions here are relative to the ring's middle.
   ===================================================================== */
export const WK = {
  TIME: 150,          // seconds in a round
  R: 9,               // ring radius
  GATHER: 2,          // swings at a spot for one material
  HAMMER: 3,          // swings at a full bench to finish the piece
  REACH: 1.7,         // how close to a spot or bench a swing works
  TOUCH: 1.5,         // walking this close to a bench or the crate drops off / picks up
  LIFE2: 50,          // seconds an order lasts (two materials)
  LIFE3: 65,          // (three materials)
  PTS: 10,            // points per material in a delivered piece
  BONUS: 10,          // up to this many more for delivering fast
  THREE_AT: 35,       // three-material orders start showing up after this many seconds
  BOT_REST: 1.5,      // an islander buddy stops this long after dropping off or delivering (so you matter in practice)
};
export const MATS = { wood: 'Wood', stone: 'Stone', fiber: 'Reeds' };
export const RECIPES = {
  stool:    { name: 'Stool',     mats: ['wood', 'wood'] },
  planter:  { name: 'Planter',   mats: ['wood', 'stone'] },
  basket:   { name: 'Basket',    mats: ['fiber', 'fiber'] },
  lamp:     { name: 'Lamp',      mats: ['stone', 'fiber'] },
  chair:    { name: 'Chair',     mats: ['wood', 'wood', 'fiber'] },
  birdbath: { name: 'Birdbath',  mats: ['stone', 'stone', 'wood'] },
  rug:      { name: 'Rug',       mats: ['fiber', 'fiber', 'wood'] },
};
const TWO = ['stool', 'planter', 'basket', 'lamp'], THREE = ['chair', 'birdbath', 'rug'];
// team size: players count 1, islander buddies 0.6
export const wkTeam = (players, buddies) => Math.max(1, Math.min(4.5, players + 0.6 * buddies));
// how many orders can be open at once, and the gap between new ones
export const wkMaxOrders = n => n >= 2.5 ? 4 : 3;
export const wkGap = n => Math.max(5, 15 - 2.6 * n);
// the score the team needs to win
// (it levels off for big teams: two benches can only build so fast)
export const wkTarget = n => { const k = Math.min(n, 3.5) - 1; return Math.round((200 + 130 * k - 20 * k * k) / 10) * 10; };

/* ---------- the workshop layout ---------- */
export function wkLayout() {
  const R = WK.R;
  return {
    R,
    nodes: { wood: [-R + 2, -2.6], stone: [0, -R + 2], fiber: [R - 2, -2.6] },
    benches: [[-2.4, 1.0], [2.4, 1.0]],
    crate: [0, R - 1.8],
    spawns: [[-1.2, 4.2], [1.2, 4.2], [-3.6, 3.4], [3.6, 3.4]],
    solids: [[-2.4, 1.0, 0.7], [2.4, 1.0, 0.7], [0, R - 1.8, 0.55]],
  };
}
export const wkWalk = (L, x, z, rad = 0.3) => Math.hypot(x, z) < L.R - 0.5 && L.solids.every(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) > sr + rad);

/* ---------- the game state (the host owns it) ---------- */
export function wkNew(team, rnd = Math.random) {
  const st = { el: 0, team, score: 0, target: wkTarget(team), orders: [], oid: 1, gapT: 6, done: 0, missed: 0, hand: [],
    benches: [{ mats: [], ord: 0, item: null, hits: 0 }, { mats: [], ord: 0, item: null, hits: 0 }] };
  const a = Math.floor(rnd() * 4); wkOrder(st, rnd, TWO[a]); wkOrder(st, rnd, TWO[(a + 1 + Math.floor(rnd() * 3)) % 4]);
  return st; }
export function wkOrder(st, rnd = Math.random, kind) {
  if (!kind) { const pool = st.el >= WK.THREE_AT && rnd() < 0.45 ? THREE : TWO; kind = pool[Math.floor(rnd() * pool.length)]; }
  const life = RECIPES[kind].mats.length === 3 ? WK.LIFE3 : WK.LIFE2;
  st.orders.push({ id: st.oid++, kind, t0: +st.el.toFixed(2), life, who: Math.floor(rnd() * 1000) }); }
export const orderLeft = (o, el) => o.t0 + o.life - el;
// what a bench still needs for its order (a list of materials), or null if it has no order
export function benchNeeds(st, b) {
  const o = st.orders.find(q => q.id === b.ord); if (!o || b.item) return null;
  const need = RECIPES[o.kind].mats.slice(); for (const m of b.mats) { const i = need.indexOf(m); if (i >= 0) need.splice(i, 1); } return need; }
// can material m go onto bench j? Returns the order it would be for (0 if not)
export function canDrop(st, j, m) {
  const b = st.benches[j]; if (!b || b.item) return 0;
  if (b.ord) { const n = benchNeeds(st, b); return n && n.includes(m) ? b.ord : 0; }
  const other = st.benches[1 - j].ord;
  const o = st.orders.filter(q => q.id !== other && !st.hand.includes(q.id) && RECIPES[q.kind].mats.includes(m)).sort((a, c) => orderLeft(a, st.el) - orderLeft(c, st.el))[0];
  return o ? o.id : 0; }
export function wkDrop(st, j, m) { const id = canDrop(st, j, m); if (!id) return false; const b = st.benches[j]; b.ord = id; b.mats.push(m); return true; }
export const benchFull = (st, b) => { const n = benchNeeds(st, b); return !!n && n.length === 0; };
// one hammer swing; returns 'hit', 'done' or ''
export function wkHammer(st, j) { const b = st.benches[j]; if (!b || !benchFull(st, b)) return '';
  b.hits++; if (b.hits < WK.HAMMER) return 'hit';
  const o = st.orders.find(q => q.id === b.ord); b.item = o.kind; b.mats = []; b.hits = 0; return 'done'; }
// pick the finished piece up off bench j; returns { kind, ord } or null
export function wkPick(st, j) { const b = st.benches[j]; if (!b || !b.item) return null; const it = { kind: b.item, ord: b.ord }; b.item = null; b.ord = 0; b.hits = 0; if (it.ord) st.hand.push(it.ord); return it; }
// a carried piece was dropped: its order is free for a bench again
export function wkToss(st, it) { if (it && it.ord) st.hand = st.hand.filter(id => id !== it.ord); }
// deliver a piece; returns points (0 if nobody wanted it)
export function wkDeliver(st, it) {
  if (!it) return 0; wkToss(st, it); let o = st.orders.find(q => q.id === it.ord && q.kind === it.kind);
  if (!o) o = st.orders.filter(q => q.kind === it.kind && !st.benches.some(b => b.ord === q.id) && !st.hand.includes(q.id)).sort((a, c) => orderLeft(a, st.el) - orderLeft(c, st.el))[0];
  if (!o) return 0;
  const n = RECIPES[o.kind].mats.length, pts = WK.PTS * n + Math.round(WK.BONUS * Math.max(0, orderLeft(o, st.el)) / o.life);
  st.orders = st.orders.filter(q => q !== o); st.score += pts; st.done++; return pts; }
// one host step. Returns events: { t:'new', o } / { t:'miss', o } / { t:'scrap', j }
export function wkHost(st, dt, rnd = Math.random) {
  st.el += dt; const ev = [];
  for (const o of st.orders.slice()) if (orderLeft(o, st.el) <= 0) { st.orders = st.orders.filter(q => q !== o); st.missed++; ev.push({ t: 'miss', o });
    st.benches.forEach((b, j) => { if (b.ord === o.id) { if (!b.item && b.mats.length) ev.push({ t: 'scrap', j }); if (!b.item) { b.mats = []; b.hits = 0; } b.ord = 0; } }); }
  st.hand = st.hand.filter(id => st.orders.some(q => q.id === id));
  // a bench whose order is gone (delivered from elsewhere, or missed) lets its loose materials go
  st.benches.forEach((b, j) => { if (b.ord && !b.item && !st.orders.some(q => q.id === b.ord)) { if (b.mats.length) ev.push({ t: 'scrap', j }); b.mats = []; b.hits = 0; b.ord = 0; } });
  st.gapT -= dt;
  const max = wkMaxOrders(st.team);
  if (st.orders.length < max && (st.gapT <= 0 || st.orders.length === 0) && st.el < WK.TIME - 12) { wkOrder(st, rnd); st.gapT = wkGap(st.team); ev.push({ t: 'new', o: st.orders[st.orders.length - 1] }); }
  return ev; }
export const wkResult = st => ({ win: st.score >= st.target, score: st.score, target: st.target, done: st.done });

/* ---------- islander buddies (and the balance sim) ---------- */
// a: { id, x, z, hold: null | 'wood'... | { kind, ord }, job }. busy: jobs others already have. Returns { go:[x,z], job } where job is
//   'N:<mat>:<bench>' fetch a material for a bench, 'B:<bench>' drop off or hammer, 'P:<bench>' pick up, 'C' deliver
export function wkPlan(a, st, L, busy) {
  const B = st.benches;
  if (a.hold && typeof a.hold === 'object') return { go: L.crate, job: 'C' };
  if (typeof a.hold === 'string') {
    let best = -1, bd = 1e9; for (let j = 0; j < 2; j++) { if (!canDrop(st, j, a.hold)) continue; const d = Math.hypot(L.benches[j][0] - a.x, L.benches[j][1] - a.z) - (B[j].ord ? 3 : 0); if (d < bd) { bd = d; best = j; } }
    if (best >= 0) return { go: L.benches[best], job: 'B:' + best };
    return { go: [a.x, a.z], job: 'toss' }; }
  for (let j = 0; j < 2; j++) if (B[j].item && !busy.has('P:' + j)) return { go: L.benches[j], job: 'P:' + j };
  for (let j = 0; j < 2; j++) if (benchFull(st, B[j]) && !busy.has('B:' + j)) return { go: L.benches[j], job: 'B:' + j };
  // fetch something a bench needs that nobody is already bringing
  const want = [];
  for (let j = 0; j < 2; j++) { const n = B[j].ord ? benchNeeds(st, B[j]) : null;
    if (n) { const left = n.slice(); for (const k of busy) { const [t, m, bj] = k.split(':'); if (t === 'N' && +bj === j) { const i = left.indexOf(m); if (i >= 0) left.splice(i, 1); } } for (const m of left) want.push([m, j]); } }
  if (!want.length) {   // start a free bench on the most urgent order nobody has
    const used = new Set(B.map(b => b.ord)); const o = st.orders.filter(q => !used.has(q.id)).sort((p, q) => orderLeft(p, st.el) - orderLeft(q, st.el))[0];
    const j = B.findIndex(b => !b.ord && !b.item);
    if (o && j >= 0) { const taken = new Set([...busy].filter(k => k.startsWith('N:') && k.endsWith(':' + j)).map(k => k.split(':')[1]));
      const m = RECIPES[o.kind].mats.find(q => !taken.has(q)) || RECIPES[o.kind].mats[0]; if (![...busy].some(k => k.endsWith(':' + j))) want.push([m, j]); } }
  if (want.length) { let best = want[0], bd = 1e9; for (const w of want) { const p = L.nodes[w[0]], d = Math.hypot(p[0] - a.x, p[1] - a.z); if (d < bd) { bd = d; best = w; } }
    return { go: L.nodes[best[0]], job: `N:${best[0]}:${best[1]}` }; }
  return { go: [a.x * 0.9, a.z * 0.9], job: '' }; }
