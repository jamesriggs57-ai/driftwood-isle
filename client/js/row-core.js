/* =====================================================================
   v1.83 ROWING ROUND THE HOME ISLAND: the rules, with no THREE and no DOM, so node tests can import them.

   Gill's old rowboat can go anywhere on the open sea round the home island and the isles you've raised, as long as
   it stays within ROW_MAX metres of dry land. When you first get in, the game makes a coarse map of the sea
   (ROW_STEP metre cells) covering the island, the isles and ROW_MAX metres past them. Each cell knows:
   - how far it is from the nearest dry land (any ground above sea level, on the island or any isle), and
   - whether it is open sea joined to the edge of the map. Water you can only reach past the dock, a low bridge or
     dry land (the pond, the river beyond its first bridge, raised pools) is not, so the boat stays out of it.
   The boat itself checks the real ground under its bow, middle and stern as it moves; the map only rules out
   closed-in water and gives the distance from shore.
   ===================================================================== */
export const ROW_MAX = 100;      // metres from the nearest dry land the boat may go
export const ROW_SOFT = 88;      // past this a gentle current starts nudging the boat back toward land
export const ROW_STEP = 2;       // size of a cell in the sea map
export const ROW_LAND = 0;       // ground higher than this is dry land
export const ROW_WET = -0.3;     // the boat needs ground at least this deep under it
export const ROW_BRIDGE = 1.7;   // the boat fits under a bridge whose deck is at least this high
export const ROW_SPEED = 5.8;    // top speed (walking is 5.4), the same as out in Cay Bay
export const ROW_EXIT = 3.0;     // how far from the boat you can step out onto land
export const ROW_MOOR = 5.0;     // this close to the dock spot, getting out ties the boat up there again

/* Make the sea map. height(x,z) is the ground height; keepOut(x,z) is true where the boat can't go even over water
   (the dock, a low bridge). Bounds are in metres. */
export function seaGrid({ x0, z0, x1, z1, step=ROW_STEP, height, keepOut=()=>false }){
  const nx=Math.max(2, Math.ceil((x1-x0)/step)+1), nz=Math.max(2, Math.ceil((z1-z0)/step)+1), N=nx*nz;
  const dist=new Float32Array(N), wet=new Uint8Array(N), sea=new Uint8Array(N);
  for (let j=0;j<nz;j++) for (let i=0;i<nx;i++){ const k=j*nx+i, x=x0+i*step, z=z0+j*step, h=height(x,z);
    dist[k] = h>ROW_LAND ? 0 : 1e9; wet[k] = h<ROW_WET && !keepOut(x,z) ? 1 : 0; }
  // distance from dry land: an exact distance transform (one pass along each row, then one down each column)
  const f=new Float64Array(Math.max(nx,nz)), dd=new Float64Array(Math.max(nx,nz)), v=new Int32Array(Math.max(nx,nz)), zz=new Float64Array(Math.max(nx,nz)+1);
  const edt1=n=>{ let k=0; v[0]=0; zz[0]=-Infinity; zz[1]=Infinity;
    const cut=(q,p)=>((f[q]+q*q)-(f[p]+p*p))/(2*q-2*p);
    for (let q=1;q<n;q++){ let s=cut(q,v[k]); while (s<=zz[k]){ k--; s=cut(q,v[k]); } k++; v[k]=q; zz[k]=s; zz[k+1]=Infinity; }
    k=0; for (let q=0;q<n;q++){ while (zz[k+1]<q) k++; const p=v[k]; dd[q]=(q-p)*(q-p)+f[p]; } };
  const BIG=1e12;
  for (let k=0;k<N;k++) dist[k]=dist[k]===0 ? 0 : BIG;
  for (let j=0;j<nz;j++){ for (let i=0;i<nx;i++) f[i]=dist[j*nx+i]; edt1(nx); for (let i=0;i<nx;i++) dist[j*nx+i]=dd[i]; }
  for (let i=0;i<nx;i++){ for (let j=0;j<nz;j++) f[j]=dist[j*nx+i]; edt1(nz); for (let j=0;j<nz;j++) dist[j*nx+i]=dd[j]>=BIG/2 ? 1e9 : Math.sqrt(dd[j])*step; }
  // open sea: wet cells joined to the edge of the map
  const q=new Int32Array(N); let qh=0, qt=0;
  const seed=k=>{ if (wet[k] && !sea[k]){ sea[k]=1; q[qt++]=k; } };
  for (let i=0;i<nx;i++){ seed(i); seed((nz-1)*nx+i); } for (let j=0;j<nz;j++){ seed(j*nx); seed(j*nx+nx-1); }
  while (qh<qt){ const k=q[qh++], i=k%nx, j=(k-i)/nx; if (i>0) seed(k-1); if (i<nx-1) seed(k+1); if (j>0) seed(k-nx); if (j<nz-1) seed(k+nx); }
  const cell=(x,z)=>{ const fx=(x-x0)/step, fz=(z-z0)/step; if (fx<0||fz<0||fx>nx-1||fz>nz-1) return null; return [fx,fz]; };
  // how far (x,z) is from dry land, smoothly between cells. Off the map: Infinity.
  const distAt=(x,z)=>{ const c=cell(x,z); if (!c) return Infinity; const i=Math.min(nx-2,Math.floor(c[0])), j=Math.min(nz-2,Math.floor(c[1])), u=c[0]-i, v=c[1]-j, k=j*nx+i;
    return (dist[k]*(1-u)+dist[k+1]*u)*(1-v) + (dist[k+nx]*(1-u)+dist[k+nx+1]*u)*v; };
  // open sea at (x,z)? The nearest cell or any cell touching it will do (the coast is finer than the map).
  const seaNear=(x,z)=>{ const c=cell(x,z); if (!c) return false; const i=Math.round(c[0]), j=Math.round(c[1]);
    for (let b=-1;b<=1;b++) for (let a=-1;a<=1;a++){ const ii=i+a, jj=j+b; if (ii<0||jj<0||ii>=nx||jj>=nz) continue; if (sea[jj*nx+ii]) return true; } return false; };
  // which way is further from land (a unit vector), for the current at the edge
  const outward=(x,z)=>{ const e=step, gx=distAt(x+e,z)-distAt(x-e,z), gz=distAt(x,z+e)-distAt(x,z-e), L=Math.hypot(gx,gz); return Number.isFinite(L) && L>1e-6 ? [gx/L, gz/L] : [0,0]; };
  return { x0, z0, step, nx, nz, dist, sea, distAt, seaNear, outward };
}

/* Steering, the same feel as Cay Bay: the stick or keys point where you want to go, the boat turns toward it and glides.
   B: { head, vx, vz, row }. inX, inZ: the wanted direction in world x,z (length 0 to 1). Changes B; returns how hard you rowed. */
export function rowSteer(B, inX, inZ, dt){
  const im=Math.min(1, Math.hypot(inX, inZ));
  if (im>0.05){ const want=Math.atan2(-inZ, inX); let d=want-B.head; d=Math.atan2(Math.sin(d), Math.cos(d)); B.head+=d*Math.min(1, dt*3.2);
    const thrust=im*Math.max(0.2, Math.cos(d))*5.2; B.vx+=Math.cos(B.head)*thrust*dt*1.6; B.vz+=-Math.sin(B.head)*thrust*dt*1.6; B.row+=dt*im*5.5; }
  const sp=Math.hypot(B.vx, B.vz); if (sp>ROW_SPEED){ B.vx*=ROW_SPEED/sp; B.vz*=ROW_SPEED/sp; }
  const k=Math.exp(-dt*1.4); B.vx*=k; B.vz*=k;
  return im>0.05 ? im : 0; }

/* Out near the limit: a current that grows from ROW_SOFT to ROW_MAX pushes the boat back toward land. */
export function rowCurrent(B, d, out, dt){
  if (!(d>ROW_SOFT)) return 0; const f=Math.min(1, (d-ROW_SOFT)/(ROW_MAX-ROW_SOFT));
  const vo=B.vx*out[0]+B.vz*out[1]; if (vo>0){ B.vx-=out[0]*vo*f*Math.min(1,dt*3); B.vz-=out[1]*vo*f*Math.min(1,dt*3); }   // rowing outward gets you less far
  B.vx-=out[0]*f*2.2*dt; B.vz-=out[1]*f*2.2*dt; return f; }
