/* =====================================================================
   v1.151 GILL'S GUIDED FISHING TRIPS: the rules, with no THREE and no DOM, so node tests can import them.

   Once Gill has a boat of his own (the Dinghy, the Trawler or the Driftwood Queen) you can pay him to take you fishing.
   Around the island he sails out from his beach to a few spots on the open sea; out in Cay Bay he takes you round the
   reef patches that have come back. Each spot is loaded with fast-biting fish. "Next spot" and "Take me home" are real
   trips across the water: the boat finds its way round the land on a coarse map of the sea and sails there.
   This file has the numbers, the way-finding (A* on the map, then a straightened and rounded line) and the steering
   along a line. main.js builds the map, the boat and the fish.
   ===================================================================== */
export const GT_FEE = [1000, 2500, 5000];      // clams for one trip, by Gill's boat (Dinghy, Trawler, Driftwood Queen)
export const GT_SPOTS = [4, 5, 6];             // spots on one trip round the island, by boat
export const GT_BAY_SPOTS = [3, 4, 5];         // spots on one trip in Cay Bay (never more than the reef patches that have come back)
export const GT_FISH = [5, 7, 9];              // fish waiting at each spot, by boat
export const GT_PICK = [1, 2, 3];              // each fish is the best (by price) of this many rolls, by boat: a bigger boat finds better fish
export const GT_SPEED = [7, 8.5, 10];          // top speed under way, metres a second (rowing is 5.8)
export const GT_ACCEL = 2.4;                   // speeding up and slowing down, metres a second a second
export const GT_TURN = 1.6;                    // how fast the boat swings round, radians a second at most
export const GT_NEAR = 14, GT_FAR = 40;        // spots round the island: this far from the nearest dry land, in metres
export const GT_GAP = 20;                      // spots at least this far apart
export const GT_CLEAR = 4.5;                   // the boat keeps this far from land on its way
export const GT_SEE = 6;                       // a straight run is kept only if it stays this far from land
export const GT_BOX = 148;                     // spots and the way there stay inside this square (the main sheet of water ends at 160)
export const GT_RING = [3.5, 8];               // the fish at a spot swim this far from the boat
export const GT_LEFT = 2;                      // a spot with this few fish left counts as fished out once you've had a go at it

/* A way-finding map over a grid of cells: { x0, z0, step, nx, nz }. ok(k) says whether a cell can be sailed;
   cost(k) (1 or more) makes some cells slower, to keep away from the shore. */
export function makeNav({ x0, z0, step, nx, nz, ok, cost=()=>1 }){
  const N=nx*nz, pass=new Uint8Array(N), extra=new Float32Array(N);
  for (let k=0;k<N;k++){ pass[k]=ok(k) ? 1 : 0; extra[k]=pass[k] ? Math.max(1, cost(k)) : 1; }
  const cellOf=(x,z)=>{ const i=Math.round((x-x0)/step), j=Math.round((z-z0)/step); return (i<0||j<0||i>=nx||j>=nz) ? -1 : j*nx+i; };
  const at=k=>[x0+(k%nx)*step, z0+Math.floor(k/nx)*step];
  // the nearest open cell to (x,z), within R metres (or -1)
  const nearOpen=(x,z,R=12)=>{ const c=cellOf(x,z); if (c>=0 && pass[c]) return c;
    let best=-1, bd=Infinity; const r=Math.ceil(R/step), ci=Math.round((x-x0)/step), cj=Math.round((z-z0)/step);
    for (let j=cj-r;j<=cj+r;j++) for (let i=ci-r;i<=ci+r;i++){ if (i<0||j<0||i>=nx||j>=nz) continue; const k=j*nx+i; if (!pass[k]) continue; const [px,pz]=at(k), d=Math.hypot(px-x,pz-z); if (d<bd && d<=R){ bd=d; best=k; } }
    return best; };
  // every open cell joined to cell s (by 8-way steps that don't cut a corner)
  const reach=s=>{ const seen=new Uint8Array(N); if (s<0 || !pass[s]) return seen; const q=new Int32Array(N); let h=0, t=0; seen[s]=1; q[t++]=s;
    while (h<t){ const k=q[h++], i=k%nx, j=(k-i)/nx; for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++){ if (!a&&!b) continue; const ii=i+a, jj=j+b; if (ii<0||jj<0||ii>=nx||jj>=nz) continue; const n=jj*nx+ii;
        if (seen[n] || !pass[n] || (a && b && (!pass[j*nx+ii] || !pass[jj*nx+i]))) continue; seen[n]=1; q[t++]=n; } }
    return seen; };
  // A*: the cheapest way from cell s to cell g, as a list of cells, or null
  const astar=(s,g)=>{ if (s<0||g<0||!pass[s]||!pass[g]) return null; if (s===g) return [s];
    const gs=new Float64Array(N).fill(Infinity), from=new Int32Array(N).fill(-1), done=new Uint8Array(N), heap=[], hk=[];
    const [gx,gz]=at(g), hcost=k=>{ const [x,z]=at(k); return Math.hypot(x-gx,z-gz); };
    const push=(k,f)=>{ heap.push(k); hk.push(f); let i=heap.length-1; while (i>0){ const p=(i-1)>>1; if (hk[p]<=hk[i]) break; [heap[p],heap[i]]=[heap[i],heap[p]]; [hk[p],hk[i]]=[hk[i],hk[p]]; i=p; } };
    const pop=()=>{ const top=heap[0], lk=heap.pop(), lf=hk.pop(); if (heap.length){ heap[0]=lk; hk[0]=lf; let i=0; for (;;){ const l=2*i+1, r=l+1; let m=i; if (l<heap.length && hk[l]<hk[m]) m=l; if (r<heap.length && hk[r]<hk[m]) m=r; if (m===i) break; [heap[m],heap[i]]=[heap[i],heap[m]]; [hk[m],hk[i]]=[hk[i],hk[m]]; i=m; } } return top; };
    gs[s]=0; push(s, hcost(s));
    while (heap.length){ const k=pop(); if (done[k]) continue; done[k]=1; if (k===g) break; const i=k%nx, j=(k-i)/nx;
      for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++){ if (!a&&!b) continue; const ii=i+a, jj=j+b; if (ii<0||jj<0||ii>=nx||jj>=nz) continue; const n=jj*nx+ii;
        if (done[n] || !pass[n] || (a && b && (!pass[j*nx+ii] || !pass[jj*nx+i]))) continue;
        const c=gs[k]+step*(a&&b?Math.SQRT2:1)*(extra[k]+extra[n])/2; if (c<gs[n]){ gs[n]=c; from[n]=k; push(n, c+hcost(n)); } } }
    if (!done[g]) return null; const out=[]; for (let k=g; k>=0; k=from[k]) out.push(k); return out.reverse(); };
  return { x0, z0, step, nx, nz, pass, cellOf, at, nearOpen, reach, astar };
}

// is the straight run from a to b clear? see(x,z) is checked every half metre or so
export function lineClear(a, b, see){ const L=Math.hypot(b[0]-a[0], b[1]-a[1]), n=Math.max(1, Math.ceil(L/0.5));
  for (let i=0;i<=n;i++){ const s=i/n; if (!see(a[0]+(b[0]-a[0])*s, a[1]+(b[1]-a[1])*s)) return false; } return true; }

// a list of points straightened: drop every point the line can skip without leaving clear water
export function straighten(pts, see){ if (pts.length<3) return pts.slice(); const out=[pts[0]]; let i=0;
  while (i<pts.length-1){ let j=pts.length-1; while (j>i+1 && !lineClear(pts[i], pts[j], see)) j--; out.push(pts[j]); i=j; }
  return out; }

// round each corner off with a short curve (up to r metres before and after it), where the curve stays in clear water
export function roundCorners(pts, r, see){ if (pts.length<3) return pts.slice(); const out=[pts[0]];
  for (let i=1;i<pts.length-1;i++){ const p=pts[i-1], c=pts[i], n=pts[i+1], l1=Math.hypot(c[0]-p[0],c[1]-p[1]), l2=Math.hypot(n[0]-c[0],n[1]-c[1]), d=Math.min(r, l1*0.45, l2*0.45);
    if (d<0.5){ out.push(c); continue; }
    const a=[c[0]+(p[0]-c[0])/l1*d, c[1]+(p[1]-c[1])/l1*d], b=[c[0]+(n[0]-c[0])/l2*d, c[1]+(n[1]-c[1])/l2*d], arc=[];
    for (let s=0;s<=6;s++){ const t=s/6, u=1-t; arc.push([u*u*a[0]+2*u*t*c[0]+t*t*b[0], u*u*a[1]+2*u*t*c[1]+t*t*b[1]]); }   // a quadratic curve with the corner as its pull
    let good=true; for (let s=0;s<arc.length-1 && good;s++) if (!lineClear(arc[s], arc[s+1], see)) good=false;
    if (good) out.push(...arc); else out.push(c); }
  out.push(pts[pts.length-1]); return out; }

// the whole way from (ax,az) to (bx,bz): A* on the map, then straightened and rounded. see(x,z) is the stricter test
// for a straight run; ok(x,z) the looser one every point must pass. Returns a list of [x,z] points, or null.
export function findWay(nav, ax, az, bx, bz, see, ok=see){
  const s=nav.nearOpen(ax,az), g=nav.nearOpen(bx,bz); const cells=nav.astar(s,g); if (!cells) return null;
  const pts=[[ax,az], ...cells.map(k=>nav.at(k)), [bx,bz]];
  // the ends may sit off the map's open cells (right by the shore): keep them only if the run to the next point is fine
  if (pts.length>2 && !lineClear(pts[0], pts[1], ok)) pts[0]=pts[1];
  if (pts.length>2 && !lineClear(pts[pts.length-2], pts[pts.length-1], ok)) pts[pts.length-1]=pts[pts.length-2];
  const dedup=pts.filter((p,i)=>i===0 || Math.hypot(p[0]-pts[i-1][0], p[1]-pts[i-1][1])>1e-6);
  const st=straighten(dedup, see);
  return roundCorners(st, 4, ok); }

// a way to follow: the points with how far along each one is
export function wayOf(pts){ const cum=[0]; for (let i=1;i<pts.length;i++) cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1])); return { pts, cum, len:cum[cum.length-1] }; }
// the point s metres along a way
export function wayAt(W, s){ const { pts, cum }=W; if (s<=0) return pts[0].slice(); if (s>=W.len) return pts[pts.length-1].slice();
  let lo=0, hi=cum.length-1; while (hi-lo>1){ const m=(lo+hi)>>1; if (cum[m]<=s) lo=m; else hi=m; }
  const t=(s-cum[lo])/Math.max(1e-9, cum[hi]-cum[lo]); return [pts[lo][0]+(pts[hi][0]-pts[lo][0])*t, pts[lo][1]+(pts[hi][1]-pts[lo][1])*t]; }

/* Sail along a way. B: { s, v, head, x, z } (s metres along it, v the speed, head the boat's heading: its bow points
   along (cos head, -sin head), as everywhere else in the game). Speeds up to vmax, slows to a stop at the end, and turns
   the bow toward a point a little ahead. Returns true once it has arrived. */
export function sail(B, W, vmax, dt){
  const left=W.len-B.s, stop=Math.sqrt(Math.max(0, 2*GT_ACCEL*left));
  B.v=Math.min(vmax, B.v+GT_ACCEL*dt, stop+0.3);
  // swinging hard round: ease off so the turn stays tight
  const ahead=wayAt(W, Math.min(W.len, B.s+Math.max(3, B.v*0.8))), here=wayAt(W, B.s), dx=ahead[0]-here[0], dz=ahead[1]-here[1];
  if (Math.hypot(dx,dz)>0.05){ const want=Math.atan2(-dz, dx); let d=want-B.head; d=Math.atan2(Math.sin(d), Math.cos(d)); const m=GT_TURN*dt; B.head+=Math.max(-m, Math.min(m, d));
    if (Math.abs(d)>0.9) B.v=Math.max(Math.min(B.v, 2.5), B.v-GT_ACCEL*2*dt); }
  B.s=Math.min(W.len, B.s+B.v*dt); const p=wayAt(W, B.s); B.x=p[0]; B.z=p[1];
  if (B.s>=W.len-1e-3){ B.v=0; return true; } return false; }

/* Pick n spots from candidate points (each [x,z]), at least gap metres apart and from start, spread out:
   the first is a random one, then each next the one furthest from all picked so far. rnd() is 0..1. */
export function pickSpots(cands, n, gap, rnd, start){
  const out=[], far=(p,q)=>Math.hypot(p[0]-q[0], p[1]-q[1]);
  let pool=cands.filter(p=>!start || far(p,start)>=gap); if (!pool.length) return out;
  out.push(pool[Math.floor(rnd()*pool.length)]);
  while (out.length<n){ let best=null, bd=-1; for (const p of pool){ let d=Infinity; for (const q of out) d=Math.min(d, far(p,q)); if (d>=gap && d>bd){ bd=d; best=p; } } if (!best) break; out.push(best); }
  return out; }
// visit them in a sensible order: always the nearest one not yet visited, starting from (sx,sz)
export function tourOrder(spots, sx, sz){ const left=spots.slice(), out=[]; let x=sx, z=sz;
  while (left.length){ let bi=0, bd=Infinity; left.forEach((p,i)=>{ const d=Math.hypot(p[0]-x,p[1]-z); if (d<bd){ bd=d; bi=i; } }); const p=left.splice(bi,1)[0]; out.push(p); x=p[0]; z=p[1]; }
  return out; }

// the best of k rolls (by val, highest wins)
export function bestOf(k, roll, val){ let best=null, bv=-Infinity; for (let i=0;i<Math.max(1,k);i++){ const x=roll(); if (!x) continue; const v=val(x); if (v>bv){ bv=v; best=x; } } return best; }

// the clamped tier index (0 Dinghy, 1 Trawler, 2 Driftwood Queen)
export const gtTier = t => Math.max(0, Math.min(2, t|0));
