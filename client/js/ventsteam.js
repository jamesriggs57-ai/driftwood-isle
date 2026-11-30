/* v1.105 steam rising out of the ground for Tobin's hot spring story: soft puffs that climb and spread, a low cushion of
   mist at the base, bubbles popping in the crack and rings rippling out from it. Big enough to spot from the usual camera
   on a phone. buildSteam() returns a group; call group.userData.tick(dt, t, night) each frame while it's in view. */
import * as THREE from 'three';

let _tex=null;
// a lumpy, cloud-like puff: a few soft blobs on top of each other, so it reads as steam and not a ball
function puffTex(){ if (_tex) return _tex; const cv=document.createElement('canvas'); cv.width=cv.height=128; const x=cv.getContext('2d');
  const blob=(cx,cy,r,a)=>{ const g=x.createRadialGradient(cx,cy,0,cx,cy,r); g.addColorStop(0,`rgba(255,255,255,${a})`); g.addColorStop(0.55,`rgba(255,255,255,${a*0.45})`); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,128,128); };
  blob(64,64,60,0.85); blob(46,58,34,0.5); blob(82,54,32,0.5); blob(62,80,30,0.4);
  _tex=new THREE.CanvasTexture(cv); _tex.colorSpace=THREE.SRGBColorSpace; return _tex; }
const noPick = o => { o.raycast=()=>{}; return o; };   // taps go through the steam, and sprites can't throw without a camera
const DAY=new THREE.Color(0xffffff), NIGHT=new THREE.Color(0xaab8c8);

// n: puffs in the plume. h: how high they climb (m). s0/s1: puff size at the bottom and top (m). op: puff opacity.
// spread: how far they wander sideways as they rise. bubbles/ripples: in the crack. pool: a patch of hot water at the base.
export function buildSteam({ n=10, h=2.6, s0=0.5, s1=1.7, op=0.75, spread=0.5, speed=0.3, bubbles=3, ripples=2, pool=0, crack=0.35, seed=1 }={}){
  const g=new THREE.Group(), tex=puffTex(), rnd=mulberry(seed), col=new THREE.Color(0xffffff);
  const puffs=[]; for (let i=0;i<n;i++){ const sp=noPick(new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, color:0xffffff, transparent:true, opacity:0, depthWrite:false })));
    sp.renderOrder=2; g.add(sp); puffs.push({ sp, off:(i+rnd()*0.5)/n, a:rnd()*Math.PI*2, w:0.6+rnd()*0.8, sp2:0.85+rnd()*0.3 }); }
  // a low cushion of mist hugging the ground, gently breathing
  const base=noPick(new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, color:0xffffff, transparent:true, opacity:0, depthWrite:false }))); base.renderOrder=2; g.add(base);
  const water = pool ? noPick(new THREE.Mesh(new THREE.CircleGeometry(pool, 24), new THREE.MeshStandardMaterial({ color:0x6a9aa0, roughness:0.15, metalness:0.1, transparent:true, opacity:0.92 }))) : null;
  if (water){ water.rotation.x=-Math.PI/2; water.position.y=0.03; g.add(water); }
  const ringGeo=new THREE.RingGeometry(0.82, 1, 32), rings=[]; for (let i=0;i<ripples;i++){ const m=noPick(new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color:0xf4fbff, transparent:true, opacity:0, depthWrite:false })));
    m.rotation.x=-Math.PI/2; m.position.y=0.04; g.add(m); rings.push({ m, off:i/Math.max(1,ripples) }); }
  const bubGeo=new THREE.SphereGeometry(0.07, 10, 8), bubs=[]; for (let i=0;i<bubbles;i++){ const m=noPick(new THREE.Mesh(bubGeo, new THREE.MeshStandardMaterial({ color:0xeaf6fa, roughness:0.1, transparent:true, opacity:0.9 })));
    g.add(m); bubs.push({ m, off:rnd(), sp:0.9+rnd()*0.7, x:(rnd()-0.5)*crack*2, z:(rnd()-0.5)*crack }); }
  const maxR=crack+(pool||0)*0.6+0.5;
  g.userData.tick=(dt, t, night=0)=>{
    col.copy(DAY).lerp(NIGHT, Math.min(1, Math.max(0, night)));
    for (const p of puffs){ const k=(t*speed*p.sp2+p.off)%1, rise=1-Math.pow(1-k, 1.5);
      const sway=Math.sin(t*0.9+p.a)*0.25*k, out=spread*k*p.w;
      p.sp.position.set(Math.cos(p.a)*out+sway+k*0.35, 0.2+rise*h, Math.sin(p.a)*out*0.7);
      p.sp.scale.setScalar(s0+(s1-s0)*k);
      p.sp.material.opacity=op*Math.min(1, k/0.1)*Math.pow(1-k, 1.1); p.sp.material.color.copy(col); }
    const br=0.5+0.5*Math.sin(t*1.3); base.position.set(0, 0.25, 0); base.scale.set(maxR*2.4+br*0.3, maxR*0.8+br*0.1, 1); base.material.opacity=op*(0.32+br*0.12); base.material.color.copy(col);
    for (const r of rings){ const k=(t*0.55+r.off)%1, s=0.15+k*maxR; r.m.scale.setScalar(s); r.m.material.opacity=0.7*(1-k)*Math.min(1, k/0.08); }
    for (const b of bubs){ const k=(t*b.sp+b.off)%1; b.m.position.set(b.x, 0.03+Math.min(k,0.75)*0.12, b.z);
      b.m.scale.setScalar(k<0.75 ? 0.4+k : 1.15+(k-0.75)*5); b.m.material.opacity= k<0.75 ? 0.9 : 0.9*(1-(k-0.75)/0.25); }
    if (water) water.position.y=0.03+Math.sin(t*3)*0.006; };
  g.userData.tick(0, 0, 0); return g; }

function mulberry(a){ return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
