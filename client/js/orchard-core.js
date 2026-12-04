/* =====================================================================
   v1.130 RUSSET'S ROUNDS. Russet the orchard keeper picks your real fruit trees, on the main island and on Wendell's isles,
   walking from tree to tree through his working day. This file is the plain planning maths (no game state), so it can be
   tested on its own. main.js gives it the trees that have fruit, where he starts, and how the isles hang together.

   His day runs 7:00 to 19:00, your local time. Each tier has a day's worth of work (trees): picking a tree takes one unit,
   and walking costs one unit for every WALK_COST metres, so trees far apart (or out on the isles) mean fewer trees picked.
   He keeps a cut of every piece of fruit and puts the rest in your baskets.
   ===================================================================== */
export const ORCH = {
  start: 7*60, end: 19*60,   // his working day, in minutes after midnight
  walkCost: 60,              // metres of walking that cost him as much time as picking one tree
  speed: 1.3,                // metres a second when you see him walk
  perTree: 3,                // fruit on a full tree
  // keep: the share of each piece of fruit he keeps; trees: a full day's work
  tiers: [ { keep:0.6, trees:20 }, { keep:0.55, trees:26 }, { keep:0.5, trees:32 } ],
};

/* The way from a to b. Points are { x, z, r } with r the region: -1 the main island, otherwise an isle's index.
   up(r) gives [the region it hangs off, the bridge end on the isle, the bridge end on that region] or null.
   Goes up the bridges to the region both sides share, then down again. Returns [[x,z], ...] from a to b. */
export function legPoints(a, b, up){
  const chain = r => { const c=[r]; for (let i=0;i<12 && c[c.length-1]!==-1;i++){ const u=up(c[c.length-1]); if (!u) break; c.push(u[0]); } return c; };
  const pts=[[a.x, a.z]];
  if (a.r===b.r){ pts.push([b.x, b.z]); return pts; }
  const ca=chain(a.r), cb=chain(b.r), common=ca.find(r=>cb.includes(r));
  for (const r of ca){ if (r===common) break; const u=up(r); if (u) pts.push(u[1], u[2]); }
  const down=[]; for (const r of cb){ if (r===common) break; const u=up(r); if (u) down.unshift(u[2], u[1]); }
  pts.push(...down, [b.x, b.z]); return pts;
}
export const polyLen = P => { let d=0; for (let i=1;i<P.length;i++) d+=Math.hypot(P[i][0]-P[i-1][0], P[i][1]-P[i-1][1]); return d; };
// where you are d metres along P, and which way you're facing
export function pointAt(P, d){
  for (let i=1;i<P.length;i++){ const ax=P[i-1][0], az=P[i-1][1], bx=P[i][0], bz=P[i][1], L=Math.hypot(bx-ax, bz-az);
    if (d<=L || i===P.length-1){ const f=L>1e-6 ? Math.max(0, Math.min(1, d/L)) : 1; return [ax+(bx-ax)*f, az+(bz-az)*f, Math.atan2(bx-ax, bz-az)]; }
    d-=L; }
  return [P[0][0], P[0][1], 0];
}
export const legLen = (a, b, up) => a.r===b.r ? Math.hypot(b.x-a.x, b.z-a.z) : polyLen(legPoints(a, b, up));

/* Plan picks. trees: [{ k, x, z, r, f }] with fruit on them now. from: { x, z, r } where he sets off, at minute t0.
   budget: units of work left today; most: how many more trees his baskets have room for; slot: minutes in one unit.
   He always goes to the nearest tree next, and stops when the next one won't fit in his day.
   Returns { list:[{ k, x, z, r, f, s, a, e }], used } (s: sets off, a: arrives, e: done picking, all minutes). */
// opt (v1.132 Russet's improvements): walk, metres of walking per unit of work (Trail Map); isle, how much a leg that
// touches an isle counts (Saddlebags make it half)
export function planPicks(trees, from, t0, budget, most, slot, up, end=ORCH.end, opt={}){
  const walk=opt.walk||ORCH.walkCost, isle=opt.isle||1;
  const left=trees.slice(), list=[]; let at=from, t=t0, used=0;
  while (list.length<most && left.length){
    let bi=-1, bd=Infinity;
    for (let i=0;i<left.length;i++){ let d=legLen(at, left[i], up); if (isle!==1 && (at.r!==-1 || left[i].r!==-1)) d*=isle; if (d<bd){ bd=d; bi=i; } }
    const cost=1+bd/walk, e=t+cost*slot;
    if (used+cost>budget+1e-9 || e>end+1e-9) break;
    const T=left.splice(bi,1)[0], a=Math.min(e-slot*0.5, t+bd/ORCH.speed/60);
    list.push({ k:T.k, x:T.x, z:T.z, r:T.r, f:T.f, s:+t.toFixed(2), a:+a.toFixed(2), e:+e.toFixed(2) });
    used+=cost; t=e; at=T; }
  return { list, used:+used.toFixed(3) };
}
// the share of fruit you get, as fruit a day, at most (a tight orchard and room in the baskets)
export const tierMaxPerDay = T => T.trees*ORCH.perTree*(1-T.keep);
