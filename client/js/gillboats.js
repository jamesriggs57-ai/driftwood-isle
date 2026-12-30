/* =====================================================================
   v1.150 GILL'S BOATS: the Dinghy and the Trawler, the boats you fund for Gill (main.js INCOME.boat, tiers 0 and 1).
   Both hulls are swept from a cross-section along the boat, like the old rowboat in reef.js, and painted with one small
   texture: red below the waterline, a white boot stripe, the topsides colour, a stripe under the sheer and (on the
   dinghy) lapstrake plank lines that follow the sheer.
   Boat space: bow toward +x, waterline at y=0, the starboard side toward +z. main.js parks the boat with +z out to sea,
   so the port side (-z), with the fenders and the name, faces the beach.
   Everything small goes in a group marked userData.hiOnly: it is hidden on Low graphics (main.js applyGfx), so a phone
   draws only the boat's shape. The rest is merged by material, so a boat is a handful of draw calls.
   userData: bowEye (where the mooring line ties on), len, beam, anim(t) for the radar and the flag.
   ===================================================================== */
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';
import { M, mk, G, glowMat, addGlow } from './models.js';
import { tmat, mergeStatic } from './cottage.js';

const css = c => '#'+new THREE.Color(c).getHexString();
const shade = (c, l) => { const k=new THREE.Color(c); k.offsetHSL(0,0,l); return k.getHex(); };

/* ---------- the hull ---------- */
// o: L, B (beam at the sheer), F (sheer height above the waterline, midships), T (draft), bowRise, sternRise,
//    tw (transom width as a share of the beam), rake (how far the top of the stem leans forward), n (2 round, 3+ boxy)
function hullShape(o){
  const { L, B, F, T, bowRise=0, sternRise=0, tw=0.6, rake=0, trake=0, n=2.4 } = o, e=2/n;
  const hw = u => { const a = u<0.42 ? lerp(tw, 1, Math.pow(smooth(0,0.42,u),0.7)) : Math.pow(Math.max(0,Math.cos(Math.min(1,(u-0.42)/0.58)*Math.PI/2)), 0.8); return B/2*Math.max(0,a); };
  const top = u => F + sternRise*Math.pow(Math.max(0,(0.35-u)/0.35),2) + bowRise*Math.pow(Math.max(0,(u-0.35)/0.65),1.8);
  const bot = u => -T*(1-smooth(0.6,1.0,u)*0.9)*lerp(0.7,1,smooth(0,0.22,u));
  // a point on the hull: u along the boat (0 stern, 1 bow), a round the section (0 starboard sheer, PI/2 keel, PI port sheer)
  const at = (u, a) => { const c=Math.cos(a), s=Math.sin(a), w=hw(u), yt=top(u), yb=bot(u);
    const z=w*Math.sign(c)*Math.pow(Math.abs(c),e), h=Math.pow(Math.abs(s),e), y=yt-(yt-yb)*h, up=1-h;
    const x=-L/2+u*L + rake*up*smooth(0.55,1,u) - trake*up*(1-smooth(0,0.12,u));
    return [x, y, z]; };
  // the half width of the hull at height y (for decks and things fixed to the side)
  const zAt = (u, y) => { const yt=top(u), yb=bot(u), h=clamp((yt-y)/Math.max(1e-3,yt-yb),0,1), s=Math.pow(h, n/2), c=Math.sqrt(Math.max(0,1-s*s)); return hw(u)*Math.pow(c,e); };
  const xAt = (u, y) => { const yt=top(u), yb=bot(u), up=clamp((y-yb)/Math.max(1e-3,yt-yb),0,1); return -L/2+u*L + rake*up*smooth(0.55,1,u) - trake*up*(1-smooth(0,0.12,u)); };
  return { o, hw, top, bot, at, zAt, xAt, y0:-T-0.05, y1:F+bowRise+0.05 };
}
const TEX = new Map();
// the paint: across the texture is height (y0..y1), down it is depth below the sheer (0..dMax)
function paintMat(H, p, side){
  const key=JSON.stringify(p)+side; if (TEX.has(key)) return TEX.get(key);
  const W=128, Hh=128, cv=document.createElement('canvas'); cv.width=W; cv.height=Hh; const x=cv.getContext('2d');
  const yAt = i => lerp(H.y0, H.y1, (i+0.5)/W), col = i => Math.ceil((i-H.y0)/(H.y1-H.y0)*W);
  const wl=col(0), bt=col(p.boot||0.05);
  x.fillStyle=css(p.bottom); x.fillRect(0,0,wl,Hh); x.fillStyle=css(p.bootC||0xf4f0e6); x.fillRect(wl,0,bt-wl,Hh); x.fillStyle=css(p.side); x.fillRect(bt,0,W-bt,Hh);
  const row = d => Math.round(d/p.dMax*Hh);
  if (p.planks) for (let d=p.planks; d<p.dMax; d+=p.planks){ x.fillStyle=css(shade(p.side,-0.12)); x.fillRect(bt,row(d)-1,W-bt,2); x.fillStyle=css(shade(p.side,0.05)); x.fillRect(bt,row(d)+1,W-bt,2); }
  if (p.stripe){ x.fillStyle=css(p.stripeC); x.fillRect(bt,row(p.stripe[0]),W-bt,Math.max(1,row(p.stripe[1])-row(p.stripe[0]))); }
  x.fillStyle=css(shade(p.bottom,-0.06)); x.fillRect(0,0,wl,Hh*0.04);
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4;
  const m=new THREE.MeshStandardMaterial({ map:t, roughness:p.rough??0.6, side });
  TEX.set(key, m); return m; }
function hullGeo(H, NU, NV, dMax, flipInner){
  const pos=[], uv=[], idx=[];
  for (let i=0;i<=NU;i++){ const u=i/NU, yt=H.top(u);
    for (let j=0;j<=NV;j++){ const p=H.at(u, Math.PI*j/NV); pos.push(...p); uv.push((p[1]-H.y0)/(H.y1-H.y0), 1-clamp((yt-p[1])/dMax,0,1)); } }
  for (let i=0;i<NU;i++) for (let j=0;j<NV;j++){ const a=i*(NV+1)+j, b=a+NV+1; idx.push(a,a+1,b, b,a+1,b+1); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); geo.setIndex(idx); geo.computeVertexNormals();
  return geo; }
// the transom: the open stern end closed with a fan, facing aft
function transomGeo(H, NV, dMax){
  const pts=[]; for (let j=0;j<=NV;j++) pts.push(H.at(0, Math.PI*j/NV)); const yt=H.top(0), yb=H.bot(0), cx=pts.reduce((s,p)=>s+p[0],0)/pts.length, c=[cx,(yt+yb)/2,0];
  const pos=[...c], uv=[(c[1]-H.y0)/(H.y1-H.y0), 1-clamp((yt-c[1])/dMax,0,1)], idx=[];
  for (const p of pts){ pos.push(...p); uv.push((p[1]-H.y0)/(H.y1-H.y0), 1-clamp((yt-p[1])/dMax,0,1)); }
  for (let j=1;j<=NV;j++) idx.push(0, j+1, j); idx.push(0, 1, NV+1);
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo; }
// a rail along the sheer, dy below it and dz outside it
function sheerRail(H, dy, dz, r, mat, parent, u0=0, u1=1){
  const P=[]; for (let i=0;i<=40;i++){ const u=lerp(u0,u1,i/40), y=H.top(u)+dy; P.push([H.xAt(u,y), y, H.zAt(u,H.top(u))+dz]); }
  for (const s of [1,-1]) mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(p[0],p[1],s*p[2]))),48,r,5), mat, 0,0,0,parent);
}
// a deck or a bit of deck at height y between u0 and u1, its planks running fore and aft
function deckGeo(H, y, u0, u1, inset=0.02){
  const sh=new THREE.Shape(), N=30, up=[], dn=[];
  for (let i=0;i<=N;i++){ const u=lerp(u0,u1,i/N), z=Math.max(0, H.zAt(u,y)-inset); up.push([H.xAt(u,y), z]); }
  sh.moveTo(up[0][0], -up[0][1]); for (const [x,z] of up) sh.lineTo(x, z); for (let i=N;i>=0;i--) sh.lineTo(up[i][0], -up[i][1]);
  const geo=new THREE.ShapeGeometry(sh); geo.rotateX(-Math.PI/2); geo.translate(0,y,0);
  const p=geo.attributes.position, uv=geo.attributes.uv; for (let i=0;i<p.count;i++) uv.setXY(i, p.getZ(i)/1.0, p.getX(i)/1.6); uv.needsUpdate=true;
  return geo; }

/* ---------- small pieces ---------- */
// put a name board flat on the hull side at (u, y), both sides
function sideNames(g, H, text, u, y, w, h, color){ const du=0.03, L=H.xAt(1,0)-H.xAt(0,0)+1e-6;
  const x0=H.xAt(u-du,y), x1=H.xAt(u+du,y), z0=H.zAt(u-du,y), z1=H.zAt(u+du,y), ang=Math.atan2(-(z1-z0), x1-x0);
  for (const s of [1,-1]){ const nm=nameBoard(text, w, h, color); nm.position.set(H.xAt(u,y), y, s*(H.zAt(u,y)+0.025)); nm.rotation.y = s>0 ? ang : Math.PI-ang; g.add(nm); } }
function nameBoard(text, w, h, color='#1f3348', font='700 italic'){
  const cv=document.createElement('canvas'); cv.width=256; cv.height=64; const x=cv.getContext('2d'); x.clearRect(0,0,256,64);
  x.fillStyle=color; x.font=font+' 40px "Shantell Sans", sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(text,128,34);
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshStandardMaterial({ map:t, transparent:true, roughness:0.6, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2 })); m.castShadow=false; return m; }
const line = (a, b, r, mat, parent, sag=0) => { const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b);
  const pts = sag ? [A, A.clone().lerp(B,0.33).add(new THREE.Vector3(0,-sag*0.9,0)), A.clone().lerp(B,0.67).add(new THREE.Vector3(0,-sag*0.9,0)), B] : [A, B];
  const m=mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), sag?12:1, r, 4), mat, 0,0,0,parent); m.castShadow=false; return m; };
let GLOW=null; const glows = () => GLOW ||= { white:glowMat(0xfff2c8), red:glowMat(0xff3a2a), green:glowMat(0x38e05a), lamp:glowMat(0xffc874) };
function lantern(parent, x, y, z, s=1){ const iron=M(0x2e2e34,{ metalness:0.5, roughness:0.5 }), g=new THREE.Group(); g.position.set(x,y,z); g.scale.setScalar(s); parent.add(g);
  mk(G.cyl(0.07,0.08,0.03,8), iron, 0,0.015,0,g); mk(G.cyl(0.055,0.055,0.13,8), glows().lamp, 0,0.095,0,g); mk(G.cone(0.08,0.07,8), iron, 0,0.195,0,g); mk(G.tor(0.03,0.007,4,10), iron, 0,0.25,0,g); return g; }
function gull(parent, x, y, z, ry=0){ const g=new THREE.Group(), w=M(0xffffff), gr=M(0xa8aeb8); g.position.set(x,y,z); g.rotation.y=ry; parent.add(g);
  mk(G.sph(0.08,10,8), w, 0,0.09,0,g).scale.set(1.7,0.95,0.9); mk(G.sph(0.055,8,6), w, 0.12,0.16,0,g);
  mk(G.cone(0.018,0.07,5), M(0xf0c040), 0.19,0.155,0,g).rotation.z=-Math.PI/2;
  for (const s of [1,-1]){ const wg=mk(G.box(0.2,0.02,0.07), gr, -0.03,0.11,s*0.065,g); wg.rotation.set(s*0.2,0,0.15); mk(G.sph(0.008,4,4), M(0x1a1a1a), 0.15,0.175,s*0.03,g);
    mk(G.cyl(0.006,0.006,0.06,4), M(0xe8a040), 0,0.03,s*0.03,g); }
  mk(G.box(0.1,0.015,0.08), M(0x3a3a40), -0.15,0.1,0,g).rotation.z=0.3; return g; }
function fender(parent, x, yTop, z, r=0.06, h=0.26){ const g=new THREE.Group(); g.position.set(x,yTop,z); parent.add(g);
  line([0,0,0],[0,-0.12,0], 0.006, M(0xe6dcc4), g); mk(G.cap(r, h-2*r, 4, 10), M(0x22303a,{ roughness:0.5 }), 0,-0.12-h/2,0,g); mk(G.cyl(r*1.04,r*1.04,0.03,10), M(0xf4f0e6), 0,-0.12-h*0.25,0,g); return g; }
function lifeRing(parent, x, y, z, ry){ const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry; parent.add(g);
  mk(G.tor(0.12,0.035,6,16), M(0xe85a2a,{ roughness:0.6 }), 0,0,0,g);
  for (let i=0;i<4;i++){ const a=i*Math.PI/2+Math.PI/4, b=mk(G.box(0.05,0.08,0.08), M(0xf4f0e6), Math.cos(a)*0.12, Math.sin(a)*0.12, 0, g); b.rotation.z=a; } return g; }
function coil(parent, x, y, z, r=0.12, c=0xcbb38a){ mk(G.tor(r,0.022,4,12), M(c), x,y,z,parent).rotation.x=Math.PI/2; mk(G.tor(r*0.7,0.022,4,12), M(c), x,y+0.03,z,parent).rotation.x=Math.PI/2; }
function cleat(parent, x, y, z, rot=0){ const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=rot; parent.add(g); const m=M(0x9aa0a6,{ metalness:0.6, roughness:0.35 });
  mk(G.box(0.03,0.04,0.03), m, 0,0.02,0,g); mk(G.box(0.14,0.02,0.025), m, 0,0.045,0,g); }

/* ---------- the Dinghy (tier 0): a little lapstrake boat with an outboard ---------- */
export function buildDinghy(){
  const g=new THREE.Group(), hi=new THREE.Group(); hi.userData.hiOnly=true; g.add(hi);
  const H=hullShape({ L:2.8, B:1.22, F:0.36, T:0.2, bowRise:0.16, sternRise:0.04, tw:0.6, rake:0.18, trake:0.06, n:2.3 }), dMax=0.6;
  const paint={ bottom:0xa8402e, boot:0.05, side:0x2f6f9e, stripe:[0.015,0.045], stripeC:0xf2e8d2, planks:0.1, dMax };
  mk(hullGeo(H, 30, 16, dMax), paintMat(H, paint, THREE.FrontSide), 0,0,0,g);
  const inner=mk(hullGeo(H, 30, 16, dMax), M(0xb98a5a,{ side:THREE.BackSide, roughness:0.85 }), 0,0,0,g); inner.castShadow=false;
  mk(transomGeo(H, 16, dMax), paintMat(H, paint, THREE.FrontSide), 0,0,0,g); mk(transomGeo(H, 16, dMax), M(0xb98a5a,{ side:THREE.BackSide, roughness:0.85 }), 0,0,0,g);
  const wood=M(0x8a5e3a), varn=M(0xb47a44,{ roughness:0.5 }), cream=M(0xf2e8d2);
  sheerRail(H, 0.012, 0.01, 0.028, varn, g);   // gunwale cap
  sheerRail(H, -0.06, 0.022, 0.016, wood, g, 0.02, 0.96);   // rubbing strake
  // the stem: a curved post up the bow
  { const P=[]; for (let i=0;i<=10;i++){ const y=lerp(H.bot(0.985), H.top(1)+0.05, i/10); P.push(new THREE.Vector3(H.xAt(0.995,y)+0.015, y, 0)); } mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),12,0.03,6), varn, 0,0,0,g); }
  // a little foredeck (breasthook), seats, floorboards
  mk(deckGeo(H, H.top(0.9)-0.035, 0.84, 0.985, 0.01), tmat('board', 0xc49a68, 1, 1), 0,0,0,g);
  const seatY=0.22, seatW=(u,d)=>Math.min(H.zAt(u-d/5.6,seatY), H.zAt(u+d/5.6,seatY))*2-0.06; for (const [u,d] of [[0.62,0.18],[0.38,0.2]]) mk(G.box(d,0.04,seatW(u,d)), varn, -1.4+u*2.8,seatY,0,g);
  mk(G.box(0.36,0.04,seatW(0.1,0.36)), varn, -1.4+0.1*2.8,seatY,0,g);   // stern sheets
  mk(G.box(1.6,0.025,0.5), M(0xa8754a), -0.1,-0.04,0,g);
  sideNames(g, H, 'Minnow', 0.64, H.top(0.64)-0.12, 0.4, 0.1, '#f2e8d2');
  // the outboard on the transom: clamp, cowling, leg and tiller
  const ob=new THREE.Group(); ob.position.set(H.xAt(0,0.3)-0.1, 0.3, 0); g.add(ob);
  const red=M(0xd8402e,{ roughness:0.45 }), grey=M(0x4a5058,{ metalness:0.4, roughness:0.45 });
  mk(G.box(0.08,0.08,0.12), grey, 0.06,0.04,0,ob);
  const cow=mk(G.cap(0.1,0.12,4,10), red, -0.04,0.2,0,ob); cow.rotation.z=Math.PI/2; cow.scale.set(1,1,0.8);
  mk(G.box(0.24,0.03,0.17), cream, -0.04,0.13,0,ob); mk(G.box(0.07,0.04,0.12), grey, -0.04,0.33,0,ob);
  mk(G.cyl(0.03,0.03,0.5,6), grey, -0.02,-0.15,0,ob); mk(G.box(0.18,0.012,0.13), grey, -0.04,-0.32,0,ob);
  mk(G.sph(0.04,8,6), grey, -0.02,-0.4,0,ob).scale.set(1.6,1,1);
  const tl=new THREE.Group(); tl.position.set(0.05,0.18,0); tl.rotation.set(0,-0.35,0.15); ob.add(tl); mk(G.cyl(0.015,0.015,0.32,5), grey, 0.17,0,0,tl).rotation.z=Math.PI/2; mk(G.cyl(0.022,0.022,0.1,6), M(0x22262a), 0.36,0,0,tl).rotation.z=Math.PI/2;
  for (let i=0;i<3;i++){ const b=mk(G.box(0.02,0.1,0.03), grey, -0.1,-0.4,0,hi); b.position.add(ob.position); b.rotation.x=i*TAU3; }   // propeller
  // lantern on the foredeck (lit at night)
  const fdY=H.top(0.9)-0.035; lantern(g, 1.02, fdY, 0, 1.1); const sp=addGlow(g, 0, 1.3, 0xffc874); sp.removeFromParent(); hi.add(sp); sp.position.set(1.02, fdY+0.11, 0);
  // the painter line's eye on the stem
  const bowEye=[H.xAt(1,0.2)+0.02, 0.2, 0]; mk(G.tor(0.025,0.007,4,10), M(0x9aa0a6,{ metalness:0.6 }), ...bowEye, g).rotation.y=Math.PI/2;
  // details for High: oars shipped along the seats, a fuel can, a rod in its holder, a bucket, a landing net, a coil of line
  for (const s of [1,-1]){ const y=seatY+0.05, xa=-1.0, xb=0.75, za=s*(H.zAt((xa+1.4)/2.8,y)-0.09), zb=s*(H.zAt((xb+1.4)/2.8,y)-0.09), o=new THREE.Group();
    o.position.set((xa+xb)/2, y, (za+zb)/2); o.rotation.set(0, -Math.atan2(zb-za, xb-xa), 0.03); hi.add(o); const len=Math.hypot(xb-xa, zb-za);
    mk(G.cyl(0.022,0.022,len,6), M(0xc8955a), 0,0,0,o).rotation.z=Math.PI/2; mk(G.box(0.45,0.02,0.11), M(0xc8955a), -len/2+0.2,0,0,o); mk(G.cyl(0.026,0.026,0.18,6), wood, len/2-0.08,0,0,o).rotation.z=Math.PI/2; }
  mk(G.box(0.26,0.18,0.16), red, -0.78,0.06,-0.15,hi); mk(G.cyl(0.025,0.025,0.04,8), M(0x1a1a1a), -0.7,0.17,-0.18,hi);
  line([-0.7,0.17,-0.18],[ob.position.x+0.02, ob.position.y+0.12, ob.position.z-0.05], 0.007, M(0x1a1a1a), hi, 0.08);
  { const rod=new THREE.Group(); rod.position.set(-0.7, 0.3, 0.48); rod.rotation.set(-0.5,0,-0.55); hi.add(rod); mk(G.cyl(0.03,0.03,0.12,6), wood, 0,0,0,rod); const shaft=mk(G.cyl(0.006,0.014,1.6,5), M(0x2a2a30), 0,0.85,0,rod);
    mk(G.cyl(0.035,0.035,0.04,8), M(0xb0b4b8,{ metalness:0.6 }), 0,0.12,0.03,rod).rotation.x=Math.PI/2;
    rod.updateMatrix(); const tip=new THREE.Vector3(0,1.65,0).applyMatrix4(rod.matrix); line(tip.toArray(), [tip.x-0.2, -0.02, tip.z+0.6], 0.003, M(0xf4f0e6), hi, 0.25); }
  mk(G.cyl(0.1,0.08,0.16,10), M(0x4f8f7a), 0.55,0.04,-0.28,hi); mk(G.tor(0.09,0.008,4,10), M(0x9aa0a6), 0.55,0.12,-0.28,hi).rotation.x=Math.PI/2;
  { const nt=new THREE.Group(); nt.position.set(0.35,0.12,0.25); nt.rotation.set(0.25,0.6,-0.95); hi.add(nt); mk(G.cyl(0.012,0.012,0.9,5), wood, 0,0.45,0,nt); mk(G.tor(0.14,0.01,4,14), M(0x6a6a70), 0,0.98,0,nt).rotation.x=Math.PI/2;
    const bag=mk(G.cone(0.13,0.22,10,1,true), M(0x5a7a5a,{ transparent:true, opacity:0.75, side:THREE.DoubleSide }), 0,0.86,0,nt); bag.rotation.x=Math.PI; bag.castShadow=false; }
  coil(hi, 1.0, 0.05, 0.22, 0.09);
  mergeStatic(g, [hi]); mergeStatic(hi);
  g.userData.bowEye=bowEye; g.userData.len=2.8; g.userData.beam=1.22; g.userData.anim=()=>{};
  g.userData.seat=[0.34, seatY, 0]; g.userData.helm=[-1.12, seatY, 0]; g.userData.sitHelm=true;   // v1.151 guided trips: you on the middle seat, Gill on the stern sheets at the tiller
  return g; }
const TAU3 = Math.PI*2/3;

/* ---------- the Trawler (tier 1): a little wooden fishing boat with a wheelhouse, a mast, outriggers and a net drum ---------- */
export function buildTrawler(){
  const g=new THREE.Group(), hi=new THREE.Group(); hi.userData.hiOnly=true; g.add(hi);
  const L=4.3, H=hullShape({ L, B:1.76, F:0.62, T:0.42, bowRise:0.36, sternRise:0.1, tw:0.72, rake:0.42, trake:0.08, n:3.2 }), dMax=1.2;
  const blue=0x2c5f8a, paint={ bottom:0xb0382c, boot:0.07, bootC:0xf4f0e6, side:blue, stripe:[0.02,0.1], stripeC:0xf0e6cc, dMax, rough:0.55 };
  mk(hullGeo(H, 36, 18, dMax), paintMat(H, paint, THREE.FrontSide), 0,0,0,g);
  const bulw=mk(hullGeo(H, 36, 18, dMax), M(0xece4d2,{ side:THREE.BackSide, roughness:0.8 }), 0,0,0,g); bulw.castShadow=false;
  mk(transomGeo(H, 18, dMax), paintMat(H, paint, THREE.FrontSide), 0,0,0,g); mk(transomGeo(H, 18, dMax), M(0xece4d2,{ side:THREE.BackSide }), 0,0,0,g);
  const deckY=0.3, varn=M(0xa8703e,{ roughness:0.5 }), white=M(0xf4f0e6), cream=M(0xf0e8d6), dark=M(0x2a3640), iron=M(0x3e444c,{ metalness:0.5, roughness:0.45 }), wood=M(0x8a5e3a);
  mk(deckGeo(H, deckY, 0.01, 0.985, 0.03), tmat('board', 0xc49a68, 1, 1), 0,0,0,g);
  sheerRail(H, 0.012, 0.006, 0.035, varn, g);   // cap rail
  sheerRail(H, -0.16, 0.018, 0.022, M(0x1e3548), g, 0.0, 0.97);   // rubbing strake
  { const P=[]; for (let i=0;i<=12;i++){ const y=lerp(H.bot(0.98), H.top(1)+0.06, i/12); P.push(new THREE.Vector3(H.xAt(0.997,y)+0.02, y, 0)); } mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),14,0.035,6), M(0x1e3548), 0,0,0,g); }
  // names on both bows and on the transom
  sideNames(g, H, 'Second Wind', 0.63, H.top(0.63)-0.22, 0.7, 0.17, '#f4f0e6');
  { const nm=nameBoard('Second Wind', 0.7, 0.17, '#f4f0e6'), y=0.4, tilt=Math.atan2(H.xAt(0,0.6)-H.xAt(0,0.2), 0.4); nm.position.set(H.xAt(0,y)-0.07, y, 0); nm.rotation.set(0,-Math.PI/2,0); nm.rotateX(tilt); g.add(nm); }
  // the wheelhouse, aft of midships
  const wh=new THREE.Group(), WX=-0.6, WL=0.95, WW=1.08, WH=0.9; wh.position.set(WX, deckY, 0); g.add(wh);
  mk(G.box(WL, WH, WW), cream, 0, WH/2, 0, wh); mk(G.box(WL+0.02, 0.12, WW+0.02), M(blue), 0, 0.06, 0, wh);
  mk(G.box(WL+0.24, 0.07, WW+0.16), M(0x2f6a5a), 0.04, WH+0.035, 0, wh); mk(G.box(WL+0.26, 0.03, WW+0.18), white, 0.04, WH+0.0, 0, wh);
  const win=(x,y,z,w,h,ry)=>{ const f=mk(G.box(w+0.05,h+0.05,0.03), white, x,y,z,wh); f.rotation.y=ry; const p=mk(G.box(w,h,0.04), WINDOW(), x,y,z,wh); p.rotation.y=ry; p.castShadow=false; };
  for (const z of [-0.33,0,0.33]) win(WL/2+0.005, 0.6, z, 0.26, 0.26, Math.PI/2);
  for (const s of [1,-1]){ win(0.18, 0.6, s*(WW/2+0.005), 0.3, 0.24, 0); win(-0.22, 0.6, s*(WW/2+0.005), 0.22, 0.24, 0); }
  mk(G.box(0.04,0.62,0.4), M(0x2f6a5a), -WL/2-0.005, 0.36, 0, wh); mk(G.sph(0.018,6,4), M(0xc9a050,{ metalness:0.7 }), -WL/2-0.03, 0.38, 0.14, wh);
  // side lights: red to port (-z), green to starboard
  for (const [s,c] of [[1,'green'],[-1,'red']]){ mk(G.box(0.12,0.08,0.04), dark, WL/2-0.08, WH-0.1, s*(WW/2+0.03), wh); mk(G.box(0.08,0.05,0.02), glows()[c], WL/2-0.08, WH-0.1, s*(WW/2+0.055), wh); }
  // stovepipe
  mk(G.cyl(0.04,0.04,0.3,8), dark, -0.3, WH+0.2, -0.3, wh); mk(G.cyl(0.07,0.05,0.05,8), dark, -0.3, WH+0.37, -0.3, wh);
  // the mast forward, with crosstrees, a masthead light and a cargo boom
  const MX=0.62, mt=2.85; mk(G.cyl(0.045,0.065,mt-deckY,8), varn, MX, (mt+deckY)/2, 0, g); mk(G.box(0.06,0.05,0.55), varn, MX, 2.15, 0, g);
  mk(G.cyl(0.05,0.05,0.06,8), dark, MX, mt+0.02, 0, g); mk(G.cyl(0.03,0.03,0.07,8), glows().white, MX, mt+0.08, 0, g);
  { const b=new THREE.Group(); b.position.set(MX, 0.95, 0); b.rotation.z=Math.PI/2+0.55; g.add(b); mk(G.cyl(0.03,0.035,1.3,6), varn, 0,0.65,0,b); }
  // outriggers raised in a V from the mast
  const rig=[]; for (const s of [1,-1]){ const base=[MX, 0.85, s*0.12], tip=[MX-0.25, 3.15, s*1.35]; const d=new THREE.Vector3(tip[0]-base[0],tip[1]-base[1],tip[2]-base[2]), len=d.length();
    const p=mk(G.cyl(0.03,0.04,len,6), varn, (base[0]+tip[0])/2, (base[1]+tip[1])/2, (base[2]+tip[2])/2, g); p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize()); rig.push(tip); }
  // the hatch and the fish hold, a net drum on a gantry at the stern
  mk(G.box(0.62,0.14,0.68), M(0x6a4a30), 0.05, deckY+0.07, 0, g); mk(G.box(0.66,0.05,0.72), M(0x3a7aa0,{ roughness:0.9 }), 0.05, deckY+0.16, 0, g);
  const DX=-1.55; for (const s of [1,-1]) mk(G.box(0.12,0.34,0.06), iron, DX, deckY+0.17, s*0.42, g);
  { const dr=mk(G.cyl(0.16,0.16,0.76,12), M(0x3f7a52,{ roughness:0.95 }), DX, deckY+0.34, 0, g); dr.rotation.x=Math.PI/2;
    for (const s of [1,-1]){ const fl=mk(G.cyl(0.24,0.24,0.03,14), M(0xb0382c), DX, deckY+0.34, s*0.38, g); fl.rotation.x=Math.PI/2; } }
  for (const s of [1,-1]){ const a=[DX-0.18, H.top(0.04), s*0.62], b=[DX-0.05, 1.55, s*0.4]; const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]), len=d.length();
    const p=mk(G.cyl(0.04,0.045,len,6), M(0xe8a838,{ metalness:0.2, roughness:0.5 }), (a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2, g); p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize()); }
  mk(G.box(0.07,0.07,0.86), M(0xe8a838,{ metalness:0.2, roughness:0.5 }), DX-0.05, 1.56, 0, g);
  // bow: a bollard pair and the eye for the mooring line
  for (const s of [1,-1]){ mk(G.cyl(0.035,0.035,0.12,8), iron, 1.55, H.top(0.86)-0.02, s*0.16, g); }
  const bowEye=[H.xAt(1,0.55)+0.03, 0.55, 0]; mk(G.tor(0.035,0.01,4,10), M(0x9aa0a6,{ metalness:0.6 }), ...bowEye, g).rotation.y=Math.PI/2;
  // ---- High only ----
  // the radar that turns, a searchlight, a horn, an aerial, the life ring, and a gull on the roof
  const radar=new THREE.Group(); radar.position.set(WX-0.15, deckY+WH+0.1, 0.18); hi.add(radar); mk(G.cyl(0.03,0.04,0.1,8), white, 0,0,0,radar);
  const bar=new THREE.Group(); bar.position.y=0.07; radar.add(bar); mk(G.box(0.07,0.05,0.5), white, 0,0,0,bar); mk(G.box(0.02,0.035,0.48), dark, 0.035,0,0,bar);
  mk(G.cyl(0.05,0.06,0.08,10), M(0xd8dce0,{ metalness:0.6, roughness:0.3 }), WX+WL/2-0.12, deckY+WH+0.1, -0.3, hi).rotation.z=Math.PI/2;
  mk(G.cyl(0.044,0.044,0.01,10), glows().white, WX+WL/2-0.07, deckY+WH+0.1, -0.3, hi).rotation.z=Math.PI/2;
  mk(G.cone(0.04,0.14,8,1,true), M(0xd8dce0,{ metalness:0.6, roughness:0.3 }), WX+WL/2-0.1, deckY+WH+0.1, 0.36, hi).rotation.z=-Math.PI/2;
  mk(G.cyl(0.008,0.008,0.9,4), dark, WX-0.4, deckY+WH+0.5, -0.42, hi);
  lifeRing(hi, WX+0.05, deckY+0.55, -(WW/2+0.05), Math.PI);
  gull(hi, WX-0.1, deckY+WH+0.07, -0.15, 2.4);
  // flag at the masthead
  const flag=new THREE.Group(); flag.position.set(MX, mt+0.15, 0); hi.add(flag); mk(G.cyl(0.006,0.006,0.3,4), dark, 0,0.05,0,flag);
  { const sh=new THREE.Shape(); sh.moveTo(0,0); sh.lineTo(-0.36,-0.06); sh.lineTo(0,-0.13); sh.lineTo(0,0); const f=mk(new THREE.ShapeGeometry(sh), M(0xd84a3a,{ side:THREE.DoubleSide }), 0,0.19,0,flag); f.castShadow=false; flag.userData.f=f; }
  // stays and rigging lines
  const rope=M(0xd8cdb0), wire=M(0x5a5e64);
  line([MX, mt-0.05, 0], [H.xAt(1,H.top(1))+0.02, H.top(1)+0.04, 0], 0.007, wire, hi);
  line([MX, mt-0.1, 0], [WX+0.1, deckY+WH+0.07, 0], 0.007, wire, hi);
  for (const t of rig){ line([MX, 2.15, 0], t, 0.006, wire, hi); line(t, [t[0]+0.1, H.top(0.6)+0.02, Math.sign(t[2])*H.zAt(0.6,H.top(0.6))], 0.006, wire, hi);
    // a net bundled up hanging from each outrigger
    line(t, [t[0], 1.95, t[2]*0.97], 0.006, rope, hi); const nb=mk(G.sph(0.15,10,8), M(0x3f7a52,{ roughness:0.95 }), t[0], 1.68, t[2]*0.97, hi); nb.scale.set(0.9,2.0,0.9); mk(G.sph(0.1,8,6), M(0x3f7a52,{ roughness:0.95 }), t[0]+0.04, 1.42, t[2]*0.97, hi).scale.set(1,1.3,1);
    for (let k=0;k<3;k++) mk(G.sph(0.045,8,6), M(0xf08a2a,{ roughness:0.5 }), t[0]+0.04*(k-1), 1.86-k*0.12, t[2]*0.97+(k%2?0.08:-0.08)*Math.sign(t[2]), hi); }
  line([MX, 2.15, 0], [MX-0.95, 1.6, 0], 0.006, wire, hi);
  // fenders over the side facing the beach, buoys on the rail, crates of fish, the net on the drum, coils of rope, an anchor
  for (const u of [0.2,0.34,0.48]){ const y=H.top(u), z=H.zAt(u,y)+0.06; fender(hi, -L/2+u*L, y, -z); }
  for (const u of [0.3,0.58]){ const y=H.top(u), z=H.zAt(u,y); for (const s of [1]) mk(G.sph(0.07,10,8), M(0xf08a2a,{ roughness:0.5 }), -L/2+u*L, y+0.04, s*(z+0.04), hi); }
  const crate=(x,y,z,c,ry=0)=>{ const b=new THREE.Group(); b.position.set(x,y,z); b.rotation.y=ry; hi.add(b); mk(G.box(0.34,0.14,0.24), M(c,{ roughness:0.6 }), 0,0.07,0,b); mk(G.box(0.3,0.02,0.2), M(0x9ac0d0,{ roughness:0.3 }), 0,0.13,0,b); };
  crate(0.5, deckY+0.0, 0.5, 0x3a7ab8, 0.1); crate(0.48, deckY+0.14, 0.52, 0xe8762a, -0.05); crate(0.52, deckY+0.0, -0.52, 0xe8762a, 0.2);
  { const n=mk(G.sph(0.18,10,8), M(0x3f7a52,{ roughness:0.95 }), -1.05, deckY+0.05, 0.5, hi); n.scale.set(1.6,0.45,1); }
  coil(hi, 1.25, deckY+0.02, -0.3, 0.12); coil(hi, -1.85, deckY+0.02, -0.45, 0.1, 0xb8a078);
  { const an=new THREE.Group(); an.position.set(1.62, H.top(0.86)+0.0, 0.3); an.rotation.set(0.2,0,-1.25); hi.add(an); mk(G.cyl(0.018,0.018,0.42,5), iron, 0,0,0,an); mk(G.tor(0.1,0.02,4,10,Math.PI), iron, 0,-0.21,0,an).rotation.z=Math.PI; mk(G.tor(0.035,0.01,4,8), iron, 0,0.23,0,an); }
  for (const u of [0.15,0.82]) for (const s of [1,-1]) cleat(hi, -L/2+u*L, deckY, s*(H.zAt(u,deckY)-0.12));
  const lsp=addGlow(g, 0, 1.6, 0xfff2c8); lsp.removeFromParent(); lsp.position.set(MX, mt+0.08, 0); hi.add(lsp);
  for (const [s,c] of [[1,0x48ff70],[-1,0xff5040]]){ const sp=addGlow(g, 0, 0.7, c); sp.removeFromParent(); sp.position.set(WX+WL/2-0.08, deckY+WH-0.1, s*(WW/2+0.1)); hi.add(sp); }
  mergeStatic(g, [hi, radar, flag]); mergeStatic(hi, [radar, flag]);
  g.userData.bowEye=bowEye; g.userData.len=L; g.userData.beam=1.76;
  g.userData.seat=[0.05, 0.49, 0]; g.userData.helm=[-1.15, deckY, 0];   // v1.151 guided trips: you on the fish hatch, Gill standing aft of the wheelhouse
  g.userData.anim = t => { bar.rotation.y = t*1.6; const f=flag.userData.f; f.rotation.y = Math.sin(t*3.1)*0.35; f.rotation.x = Math.sin(t*5.3)*0.12; };
  return g; }
let WIN=null; const WINDOW = () => WIN ||= new THREE.MeshStandardMaterial({ color:0x3d5f72, emissive:0xffc865, emissiveIntensity:0.05, roughness:0.12, metalness:0.3 });
export const windowGlow = night => { if (WIN) WIN.emissiveIntensity = 0.05 + night*1.15; };

/* v1.151 the Driftwood Queen: still the simple model she always had (a long hull, a mast and sail, a cabin), moved here
   so the mooring and the guided trips build the same one. Bow along +x. */
export function buildQueen(){
  const B=new THREE.Group(), wood=M(0x8a5e3a), cloth=M(0xf4e6c8), red=M(0xd8604d), h=new THREE.Group(), L=5, W=2.1, Hh=0.9, c=0x3a6a8a;
  mk(G.box(L,Hh,W), M(c), 0,Hh/2,0,h); mk(G.box(L*0.3,Hh*0.9,W*0.7), M(c), L*0.55,Hh*0.55,0,h).rotation.y=Math.PI/4; mk(G.box(L*0.98,0.06,W+0.04), wood, 0,Hh,0,h);
  h.position.y=-0.35; B.add(h);
  mk(G.cyl(0.06,0.07,3.2,6), wood, 0,1.9,0,B); const sail=mk(G.box(0.04,2.2,1.4), cloth, 0,2.1,0.75,B); sail.castShadow=true;
  mk(G.box(1.4,1.0,1.4), M(0xf4f0e8), -1.1,0.8,0,B); mk(G.box(1.6,0.12,1.6), red, -1.1,1.36,0,B);
  B.userData.len=5.5; B.userData.beam=W; B.userData.seat=[1.3, 0.62, 0]; B.userData.helm=[-2.1, 0.58, 0]; B.userData.queen=true;
  return B; }
export function buildGillBoat(tier){ return tier===0 ? buildDinghy() : tier===1 ? buildTrawler() : buildQueen(); }

// the mooring line from the bow to a stake on the beach. stake: [x,y,z] in the parent's space (y its ground), seaY the
// sea's height there. The line dips into the water between them.
export function mooring(parent, B, stake, seaY){
  B.updateMatrix(); const eye=new THREE.Vector3(...B.userData.bowEye).applyMatrix4(B.matrix);
  const top=[stake[0], stake[1]+0.5, stake[2]], wood=M(0x7a5232), rope=M(0xd8c49a);
  mk(G.cyl(0.05,0.06,0.75,7), wood, stake[0], stake[1]+0.3, stake[2], parent); mk(G.tor(0.065,0.018,4,10), rope, top[0], top[1]-0.02, top[2], parent).rotation.x=Math.PI/2;
  const mid=new THREE.Vector3().addVectors(eye, new THREE.Vector3(...top)).multiplyScalar(0.5); mid.y=Math.min(mid.y, seaY+0.02);
  const c=new THREE.CatmullRomCurve3([eye, new THREE.Vector3().lerpVectors(eye, mid, 0.6).setY(lerp(eye.y, mid.y, 0.85)), mid, new THREE.Vector3(...top)]);
  const m=mk(new THREE.TubeGeometry(c, 20, 0.014, 4), rope, 0,0,0,parent); m.castShadow=false; return m; }
