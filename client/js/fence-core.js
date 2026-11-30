/* =====================================================================
   v1.114 WOODEN FENCE placing, the parts with no 3D in them so they can be tested on their own.
   A placed fence is { x, z, rot }: a 1.0 long piece with a post at each end, along the axis (cos rot, -sin rot).
   Why: pieces could snap onto an end that already had two fences, fold back over the last piece at 45 degrees,
   or sit half a piece over another one or in a second line right beside it, because the only check was
   "no other fence centre within 0.3". That gave stacked pieces and doubled, staggered lines.
   ===================================================================== */
export const FENCE_LEN = 1.0;
export const fenceAxis = rot => [Math.cos(rot), -Math.sin(rot)];
export function fenceEnds(f){ const a=fenceAxis(f.rot||0), h=FENCE_LEN/2; return [[f.x-a[0]*h, f.z-a[1]*h], [f.x+a[0]*h, f.z+a[1]*h]]; }

const JOIN = 0.12;   // two ends this close share a post
const d2 = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
function ptSeg(p, a, b){ const dx=b[0]-a[0], dz=b[1]-a[1], L=dx*dx+dz*dz; const t=L ? Math.max(0, Math.min(1, ((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L)) : 0; return Math.hypot(p[0]-a[0]-dx*t, p[1]-a[1]-dz*t); }
function cross(a,b,c){ return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); }
function segDist(a,b,c,d){ const d1=cross(a,b,c), d2_=cross(a,b,d), d3=cross(c,d,a), d4=cross(c,d,b);
  if (((d1>0&&d2_<0)||(d1<0&&d2_>0)) && ((d3>0&&d4<0)||(d3<0&&d4>0))) return 0;
  return Math.min(ptSeg(a,c,d), ptSeg(b,c,d), ptSeg(c,a,b), ptSeg(d,a,b)); }
// a fence's line with its posts trimmed off, so pieces that only share a post don't count as touching
function inner(f, trim){ const [p,q]=fenceEnds(f), a=fenceAxis(f.rot||0); return [[p[0]+a[0]*trim, p[1]+a[1]*trim], [q[0]-a[0]*trim, q[1]-a[1]*trim]]; }
// angle between two fence lines, 0 to PI/2 (a fence has no front or back)
function angleBetween(r1, r2){ let d=Math.abs(((r1-r2)%Math.PI+Math.PI)%Math.PI); return Math.min(d, Math.PI-d); }

/* Does fence f run over, through or right alongside another one? Pieces joined end to end (a straight line or a corner) are fine.
   Nearly parallel pieces side by side closer than 0.7 are a doubled line; any other pieces closer than 0.15 cross or stack. */
export function fenceClash(f, others){
  const [fa,fb]=inner(f, JOIN);
  for (const o of others){ if (o===f) continue;
    if (Math.hypot(o.x-f.x, o.z-f.z) > FENCE_LEN+0.5) continue;
    if (angleBetween(f.rot||0, o.rot||0) < Math.PI/6){   // nearly parallel: a clash when they sit side by side, not when they follow on
      const a=fenceAxis(f.rot||0), dx=o.x-f.x, dz=o.z-f.z, along=Math.abs(dx*a[0]+dz*a[1]), side=Math.abs(dx*a[1]-dz*a[0]);
      if (side < 0.7 && along < FENCE_LEN-0.05) return true; continue; }
    const [oa,ob]=inner(o, JOIN); if (segDist(fa,fb,oa,ob) < 0.15) return true; }
  return false; }

// how many other fences have a post at this point
export function postCount(p, others, skip){ let n=0; for (const o of others){ if (o===skip) continue; for (const e of fenceEnds(o)) if (d2(e,p)<JOIN) n++; } return n; }

/* Where a new piece turned to rot should go so one of its ends meets a free end of a fence already placed.
   Only ends with a single fence on them count (a post shared by two pieces is full), and a spot that would clash is skipped,
   so the next best one is used. Returns [x,z] or null when nothing is within reach. */
export function snapFenceAt(p, rot, others, reach=0.65){
  const a=fenceAxis(rot), h=FENCE_LEN/2, cand=[];
  for (const o of others){ for (const e of fenceEnds(o)){ if (postCount(e, others, null)>1) continue;
    for (const s of [-1,1]){ const c={ x:e[0]-a[0]*h*s, z:e[1]-a[1]*h*s, rot }; const d=Math.hypot(c.x-p[0], c.z-p[1]); if (d<reach) cand.push([d,c]); } } }
  cand.sort((u,v)=>u[0]-v[0]);
  for (const [,c] of cand) if (!fenceClash(c, others)) return [c.x, c.z];
  return null; }
