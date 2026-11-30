// v1.106 bathroom furniture: a pull-chain toilet, pedestal sink, washstand vanity, porcelain bathtub, glass shower, towel rack, bath mat,
// ladder shelf, wicker hamper, standing mirror and bath stool; the buy-only clawfoot tub and stained glass screen.
// Builders push per-frame callbacks into g.userData.anims (t, dt), like furn.js and decor3.js. Pieces face +z, backs at -z.
import * as THREE from 'three';
import { M, mk, G, glowMat, addGlow, FURN_BUILDERS } from './models.js';
import { woodMat, fabricMat, glassMat, brass, ceramic, shellMat } from './look.js';

const TAU=Math.PI*2, V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const CYL=(...a)=>new THREE.CylinderGeometry(...a);
const lathe=(pts,seg=28)=>new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),seg);
const tube=(pts,r,seg=24,rs=8)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V3(...p))),seg,r,rs,false);
const anim=(g,fn)=>{ (g.userData.anims ||= []).push(fn); };
const quiet=m=>{ m.castShadow=false; return m; };
const wisp=(op=0.3,c=0xffffff)=>new THREE.MeshBasicMaterial({ color:c, transparent:true, opacity:op, depthWrite:false });
const chrome=()=>shellMat(0xe4e8ec,{ metalness:0.95, roughness:0.15, clearcoat:0.8 });
const water=()=>new THREE.MeshPhysicalMaterial({ color:0x9ad8e8, transparent:true, opacity:0.55, roughness:0.05, clearcoat:1, depthWrite:false });
const PORC=0xfbf8f2;

const TEX=new Map(); const once=(k,f)=>{ if (!TEX.has(k)) TEX.set(k,f()); return TEX.get(k); };
function canvasTex(w,h,draw,rep=[1,1]){ const cv=document.createElement('canvas'); cv.width=w; cv.height=h; draw(cv.getContext('2d'),w,h); const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const hx=c=>'#'+new THREE.Color(c).getHexString();
// small square bathroom tiles with pale grout
const tileMat=(c=0xbfe0e0, rep=[3,3])=>once('btile'+c+rep, ()=>new THREE.MeshPhysicalMaterial({ roughness:0.2, clearcoat:0.8, map:canvasTex(128,128,(x,W,H)=>{
  x.fillStyle='#eef0ec'; x.fillRect(0,0,W,H); const b=new THREE.Color(c);
  for (let j=0;j<4;j++) for (let i=0;i<4;i++){ x.fillStyle=hx(b.clone().offsetHSL(0,0,((i*7+j*3)%5-2)*0.012)); x.fillRect(i*32+2,j*32+2,28,28); x.fillStyle='rgba(255,255,255,.35)'; x.fillRect(i*32+4,j*32+4,10,3); } }, rep) }));
// black and white penny tiles for a shower floor
const pennyMat=()=>once('penny', ()=>new THREE.MeshPhysicalMaterial({ roughness:0.3, clearcoat:0.6, map:canvasTex(128,128,(x,W,H)=>{
  x.fillStyle='#c8ccc8'; x.fillRect(0,0,W,H); for (let j=0;j<8;j++) for (let i=0;i<8;i++){ x.fillStyle=(i*5+j*3)%9===0?'#2a2e34':'#f6f6f2'; x.beginPath(); x.arc(i*16+8+(j%2)*4,j*16+8,6.5,0,TAU); x.fill(); } }, [2,2]) }));
const rattanMat=(c=0xd8b07a)=>once('rattan'+c, ()=>new THREE.MeshStandardMaterial({ roughness:0.85, side:THREE.DoubleSide, map:canvasTex(128,128,(x,W,H)=>{
  const b=new THREE.Color(c); x.fillStyle=hx(b.clone().offsetHSL(0,0,-0.18)); x.fillRect(0,0,W,H);
  for (let j=0;j<8;j++) for (let i=0;i<8;i++){ const o=(i+j)%2; x.fillStyle=hx(b.clone().offsetHSL(0,0,o?0.05:-0.03)); x.beginPath(); x.ellipse(i*16+8,j*16+8,o?7:4,o?4:7,0,0,TAU); x.fill(); } }, [5,2]) }));
// a towel: soft terry with a stripe near each end
const towelMat=(c,c2)=>once('towel'+c+c2, ()=>new THREE.MeshPhysicalMaterial({ roughness:1, sheen:1, sheenRoughness:0.6, sheenColor:new THREE.Color(c).lerp(new THREE.Color(0xffffff),0.5), side:THREE.DoubleSide, map:canvasTex(64,128,(x,W,H)=>{
  x.fillStyle=hx(c); x.fillRect(0,0,W,H); x.fillStyle=hx(c2); for (const y of [12,H-20]) x.fillRect(0,y,W,8);
  for (let i=0;i<500;i++){ x.fillStyle=`rgba(255,255,255,${0.04+Math.random()*0.05})`; x.fillRect(Math.random()*W,Math.random()*H,1,1); } }) }));
// a mirror: pale blue gradient with two bright streaks
const mirrorMat=()=>once('mirror', ()=>new THREE.MeshStandardMaterial({ roughness:0.12, metalness:0.3, map:canvasTex(128,160,(x,w,h)=>{
  const gr=x.createLinearGradient(0,0,w,h); gr.addColorStop(0,'#f0f8fc'); gr.addColorStop(0.5,'#c4dae6'); gr.addColorStop(1,'#9cb8c8'); x.fillStyle=gr; x.fillRect(0,0,w,h);
  x.fillStyle='rgba(255,255,255,.55)'; x.beginPath(); x.moveTo(18,h); x.lineTo(48,h); x.lineTo(110,0); x.lineTo(80,0); x.fill();
  x.fillStyle='rgba(255,255,255,.3)'; x.beginPath(); x.moveTo(62,h); x.lineTo(72,h); x.lineTo(128,24); x.lineTo(128,8); x.fill(); }) }));

// a soft rounded block
const RB=new Map();
function rbox(w,h,d,r=0.06){ const key=[w,h,d,r].join(','); if (RB.has(key)) return RB.get(key);
  r=Math.min(r, w/2-0.005, h/2-0.005, d/2-0.005); const iw=w-2*r, ih=h-2*r, c=Math.min(r*0.9, iw/2-0.001, ih/2-0.001), s=new THREE.Shape(), x=-iw/2, y=-ih/2;
  s.moveTo(x+c,y); s.lineTo(x+iw-c,y); s.quadraticCurveTo(x+iw,y,x+iw,y+c); s.lineTo(x+iw,y+ih-c); s.quadraticCurveTo(x+iw,y+ih,x+iw-c,y+ih); s.lineTo(x+c,y+ih); s.quadraticCurveTo(x,y+ih,x,y+ih-c); s.lineTo(x,y+c); s.quadraticCurveTo(x,y,x+c,y);
  const geo=new THREE.ExtrudeGeometry(s,{ depth:Math.max(0.001,d-2*r), bevelEnabled:true, bevelThickness:r, bevelSize:r, bevelSegments:4, curveSegments:6 }); geo.center(); RB.set(key,geo); return geo; }
const pad=(g,w,h,d,mat,x,y,z,r=0.07)=>mk(rbox(w,h,d,r), mat, x,y,z,g);

function bottle(g,x,y,z,c,h=0.14,r=0.035){ mk(lathe([[0,0],[r,0],[r*1.05,h*0.65],[r*0.45,h*0.85],[r*0.35,h],[0,h]],16), glassMat(c,0.6), x,y,z,g); mk(CYL(r*0.42,r*0.42,0.03,10), brass(), x,y+h+0.012,z,g); }
function soap(g,x,y,z,c=0xf2c8d8){ const s=mk(rbox(0.09,0.03,0.055,0.012), shellMat(c,{ roughness:0.4, clearcoat:0.3 }), x,y+0.015,z,g); return s; }
function duck(g,x,y,z,s=1){ const d=new THREE.Group(); d.position.set(x,y,z); d.scale.setScalar(s); g.add(d); const Y=shellMat(0xf8d030,{ roughness:0.35 });
  const b=mk(G.sph(0.06,16,12), Y, 0,0.03,0,d); b.scale.set(1.25,0.8,1); mk(G.sph(0.038,14,10), Y, 0.05,0.085,0,d);
  const bk=mk(G.cone(0.016,0.04,10), shellMat(0xf07a2a,{ roughness:0.4 }), 0.095,0.08,0,d); bk.rotation.z=-Math.PI/2;
  for (const s2 of [-1,1]) mk(G.sph(0.007,6,6), M(0x1a1a1a), 0.075,0.098,s2*0.02,d);
  const tl=mk(G.cone(0.025,0.05,10), Y, -0.075,0.06,0,d); tl.rotation.z=0.9; return d; }
function plant(g,x,y,z,pot=0xe8d8c4,n=7,s=1){ mk(lathe([[0,0],[0.05*s,0],[0.065*s,0.1*s],[0.07*s,0.11*s],[0,0.11*s]],16), ceramic(pot), x,y,z,g);
  for (let i=0;i<n;i++){ const a=i/n*TAU, l=mk(G.sph(0.05*s,8,6), M(0x5fae43), x+Math.cos(a)*0.035*s,y+0.15*s+(i%3)*0.03*s,z+Math.sin(a)*0.035*s,g); l.scale.set(0.45,1.4,0.25); l.rotation.set(Math.sin(a)*0.5,a,Math.cos(a)*0.6); } }
// a towel folded over a rail at height y, hanging length h
function drape(g,x,y,z,w,h,mat,d=0.05){ mk(G.box(w,0.03,d+0.02), mat, x,y+0.01,z,g); for (const s of [-1,1]) mk(G.box(w,h,0.018), mat, x,y-h/2,z+s*(d/2+0.012),g); }
function rolled(g,x,y,z,mat,r=0.06,l=0.3,ry=0){ const t=mk(CYL(r,r,l,16), mat, x,y,z,g); t.rotation.set(0,ry,Math.PI/2); mk(G.tor(r*0.55,r*0.42,6,14), mat, x+Math.cos(ry)*l/2,y,z-Math.sin(ry)*l/2,g).rotation.y=Math.PI/2+ry; return t; }
function bubbles(g, pts, base){ const bs=pts.map(([x,y,z,r],i)=>{ const b=quiet(mk(G.sph(r,12,10), shellMat(0xffffff,{ roughness:0.2, transparent:true, opacity:0.92, iridescence:0.8 }), x,y,z,g)); b.scale.y=0.7; return { b, y, i }; });
  anim(g,t=>{ for (const q of bs){ q.b.position.y=q.y+Math.sin(t*1.6+q.i*1.7)*0.008; const k=1+Math.sin(t*2.1+q.i)*0.04; q.b.scale.set(k,0.7*k,k); } }); void base; }

Object.assign(FURN_BUILDERS, {
  btoilet(g){ const P=ceramic(PORC), W=woodMat(0x9a6a42), Wl=woodMat(0xb88a5a), B=brass();
    mk(lathe([[0,0],[0.15,0],[0.12,0.08],[0.11,0.2],[0.17,0.34],[0.2,0.4],[0,0.4]],28), P, 0,0,0.04,g).scale.z=1.25;   // pedestal and bowl
    const seat=mk(G.tor(0.15,0.035,10,32), W, 0,0.43,0.06,g); seat.rotation.x=Math.PI/2; seat.scale.y=1.25;
    quiet(mk(CYL(0.13,0.13,0.01,24), water(), 0,0.36,0.06,g)).scale.z=1.2;
    const lid=mk(CYL(0.17,0.17,0.025,32), Wl, 0,0.63,-0.17,g); lid.rotation.x=Math.PI/2-0.12; lid.scale.set(0.92,1,1.12);   // seat lid leaning back on the board
    mk(G.box(0.46,1.5,0.04), W, 0,0.85,-0.25,g);                                     // back board
    for (const y of [0.3,1.0,1.55]) mk(G.box(0.48,0.04,0.05), Wl, 0,y,-0.24,g);
    mk(CYL(0.025,0.025,1.2,10), B, 0.12,1.04,-0.2,g); mk(tube([[0.12,0.44,-0.2],[0.12,0.36,-0.16],[0.06,0.33,-0.1]],0.025,12,8), B, 0,0,0,g);
    pad(g, 0.44,0.24,0.2, W, 0,1.72,-0.14, 0.03); mk(G.box(0.48,0.03,0.24), Wl, 0,1.855,-0.14,g);   // high tank
    for (const s of [-1,1]) mk(G.box(0.03,0.18,0.12), B, s*0.16,1.52,-0.2,g);
    const ch=new THREE.Group(); ch.position.set(-0.16,1.62,-0.04); g.add(ch); for (let i=0;i<14;i++) mk(G.tor(0.009,0.003,4,8), B, 0,-i*0.035,0,ch).rotation.y=i%2*Math.PI/2;
    mk(lathe([[0,0],[0.02,0.01],[0.024,0.06],[0.015,0.1],[0,0.1]],12), Wl, 0,-0.6,0,ch);
    mk(CYL(0.01,0.01,0.2,6), chrome(), 0.2,0.65,-0.18,g).rotation.z=Math.PI/2; rolled(g, 0.2,0.65,-0.14, towelMat(0xfaf4ea,0xd8a050), 0.05,0.1, 0);
    anim(g,t=>{ ch.rotation.z=Math.sin(t*1.3)*0.06; ch.rotation.x=Math.sin(t*0.9)*0.04; }); },

  pedsink(g){ const P=ceramic(PORC), C=chrome();
    mk(lathe([[0,0],[0.16,0],[0.15,0.04],[0.08,0.12],[0.07,0.5],[0.1,0.7],[0.14,0.76],[0,0.76]],28), P, 0,0,-0.02,g);
    const basin=mk(lathe([[0,0.7],[0.18,0.72],[0.3,0.8],[0.33,0.86],[0.3,0.87],[0.26,0.84],[0.12,0.78],[0,0.77]],36), P, 0,0,0,g); basin.scale.z=0.82;
    mk(G.box(0.62,0.05,0.18), P, 0,0.88,-0.18,g);
    quiet(mk(CYL(0.22,0.22,0.008,28), water(), 0,0.795,0.0,g)).scale.z=0.75;
    for (const s of [-1,1]){ mk(CYL(0.02,0.022,0.05,10), C, s*0.15,0.93,-0.19,g); for (let k=0;k<4;k++) mk(G.box(0.07,0.012,0.012), C, s*0.15,0.96,-0.19,g).rotation.y=k*Math.PI/4; }
    mk(CYL(0.022,0.026,0.07,10), C, 0,0.94,-0.19,g); mk(tube([[0,0.97,-0.19],[0,1.03,-0.14],[0,0.97,-0.08]],0.016,12,8), C, 0,0,0,g);
    soap(g, 0.22,0.905,-0.16); bottle(g, -0.24,0.905,-0.17, 0x8ad0c0, 0.12, 0.03);
    const drip=quiet(mk(G.sph(0.01,8,6), glassMat(0xbfe8f8,0.8), 0,0.95,-0.08,g)); drip.scale.y=1.5;
    anim(g,t=>{ const k=(t*0.55)%1; drip.position.y=0.95-k*k*0.16; drip.visible=k<0.9; }); },

  bvanity(g){ const W=woodMat(0x6a8aa0), Wd=woodMat(0x587690), Mb=ceramic(0xf4f2ec), C=chrome(), B=brass();
    mk(G.box(1.0,0.74,0.5), W, 0,0.08+0.37,-0.02,g); mk(G.box(0.94,0.08,0.44), Wd, 0,0.04,-0.04,g);
    for (const s of [-1,1]){ mk(G.box(0.44,0.52,0.03), W, s*0.24,0.4,0.235,g); mk(G.box(0.34,0.42,0.012), Wd, s*0.24,0.4,0.255,g); mk(G.sph(0.02,8,6), B, s*0.05,0.55,0.26,g); }
    mk(G.box(0.92,0.12,0.03), W, 0,0.74,0.235,g); mk(G.box(0.14,0.02,0.02), B, 0,0.74,0.255,g);
    mk(G.box(1.06,0.05,0.56), Mb, 0,0.845,0,g); mk(G.box(1.06,0.12,0.03), Mb, 0,0.93,-0.265,g);
    const bs=mk(lathe([[0,0],[0.14,0.01],[0.2,0.08],[0.21,0.12],[0.19,0.12],[0.12,0.04],[0,0.03]],32), P2(), 0,0.86,0.03,g); bs.scale.z=0.8;
    quiet(mk(CYL(0.15,0.15,0.008,24), water(), 0,0.93,0.03,g)).scale.z=0.75;
    mk(CYL(0.022,0.026,0.1,10), C, 0,0.92,-0.2,g); mk(tube([[0,0.97,-0.2],[0,1.03,-0.13],[0,0.98,-0.06]],0.016,12,8), C, 0,0,0,g);
    // mirror with a carved frame
    const mir=new THREE.Group(); mir.position.set(0,1.42,-0.25); g.add(mir); mk(G.box(0.74,0.86,0.04), W, 0,0,0,mir); mk(G.box(0.62,0.74,0.01), mirrorMat(), 0,0,0.025,mir);
    const cr=mk(CYL(0.37,0.37,0.04,24,1,false,Math.PI/2,Math.PI), W, 0,0.43,0,mir); cr.rotation.set(Math.PI/2,0,0); cr.scale.set(1,1,0.4);
    for (const s of [-1,1]){ mk(CYL(0.012,0.012,0.12,8), B, s*0.44,1.5,-0.2,g); const sh=mk(lathe([[0,0],[0.05,0],[0.06,0.06],[0.03,0.1],[0,0.1]],14), glassMat(0xfff4d8,0.5), s*0.44,1.42,-0.18,g); void sh; }
    bottle(g, 0.36,0.87,-0.15, 0xe8a0c0); bottle(g, 0.43,0.87,-0.08, 0x9ad0e8, 0.11); soap(g, -0.3,0.87,0.12, 0xa8e0c0);
    mk(CYL(0.035,0.03,0.09,12), ceramic(0xe8d0b0), -0.4,0.915,-0.16,g); for (let i=0;i<2;i++){ const br=mk(CYL(0.006,0.006,0.16,6), M([0x4a8ad8,0xe86a8a][i]), -0.4+(i-0.5)*0.02,1.0,-0.16,g); br.rotation.z=(i-0.5)*0.4; } },

  bathtub(g){ const P=ceramic(PORC), C=chrome(), T=tileMat(0x9ad0d8,[4,1]);
    pad(g, 1.7,0.12,0.84, P, 0,0.11,0, 0.04);                                         // floor and walls (hollow, so the water shows)
    for (const s of [-1,1]){ pad(g, 1.7,0.4,0.11, P, 0,0.35,s*0.365, 0.05); pad(g, 0.11,0.4,0.84, P, s*0.795,0.35,0, 0.05); }
    mk(G.box(1.5,0.01,0.64), ceramic(0xeef6f8), 0,0.175,0,g);
    mk(G.box(1.62,0.42,0.02), T, 0,0.27,0.425,g); mk(G.box(1.72,0.06,0.04), P, 0,0.05,0.43,g);
    quiet(mk(rbox(1.5,0.02,0.64,0.008), water(), 0,0.47,0,g));
    const pts=[]; for (let i=0;i<22;i++){ const a=i*2.4, rr=0.18+(i%5)*0.05; pts.push([0.2+Math.cos(a)*rr*1.6, 0.52, Math.sin(a)*rr*0.9, 0.04+(i%3)*0.015]); } bubbles(g, pts.filter(p=>Math.abs(p[0])<0.68 && Math.abs(p[2])<0.27));
    const dk=duck(g, -0.25,0.49,0.08, 1.1);
    for (const s of [-1,1]){ mk(CYL(0.025,0.028,0.06,10), C, -0.72,0.58,s*0.14,g); for (let k=0;k<4;k++) mk(G.box(0.07,0.012,0.012), C, -0.72,0.61,s*0.14,g).rotation.y=k*Math.PI/4; }
    mk(tube([[-0.8,0.57,0],[-0.8,0.68,0],[-0.72,0.7,0],[-0.66,0.62,0]],0.022,14,8), C, 0,0,0,g);
    rolled(g, 0.62,0.62,-0.27, towelMat(0xf2c8d0,0xfaf4ea), 0.06,0.26, 0.3); soap(g, 0.66,0.56,0.32, 0xf8e8a0);
    anim(g,t=>{ dk.position.x=-0.25+Math.sin(t*0.35)*0.18; dk.position.z=0.08+Math.sin(t*0.5)*0.06; dk.position.y=0.49+Math.sin(t*2)*0.006; dk.rotation.y=Math.sin(t*0.35)*0.9; }); },

  shower(g){ const T=tileMat(0xd8e8e0,[2,4]), C=chrome(), Gl=glassMat(0xd8f0ff,0.22), S=0.95, H=2.0;
    mk(G.box(S,0.1,S), ceramic(0xf6f6f2), 0,0.05,0,g); mk(G.box(S-0.1,0.01,S-0.1), pennyMat(), 0,0.105,0,g);
    mk(G.box(S,H,0.05), T, 0,H/2+0.1,-S/2+0.025,g);                                  // tiled back wall
    for (const s of [-1,1]){ quiet(mk(G.box(0.012,H-0.1,S-0.06), Gl, s*(S/2-0.01),H/2+0.12,0.02,g)); mk(G.box(0.025,H-0.08,0.025), C, s*(S/2-0.01),H/2+0.12,S/2-0.01,g); }
    const door=new THREE.Group(); door.position.set(S/2-0.03,0.12,S/2-0.01); g.add(door); quiet(mk(G.box(S-0.1,H-0.12,0.012), Gl, -(S-0.1)/2,(H-0.12)/2,0,door)); mk(CYL(0.012,0.012,0.3,8), C, -(S-0.1)+0.06,1.0,0.04,door);
    for (const y of [0.12,H+0.08]) mk(G.box(S,0.025,0.025), C, 0,y,S/2-0.01,g);
    for (const s of [-1,1]) mk(G.box(0.025,0.025,S), C, s*(S/2-0.01),H+0.08,0,g);
    mk(CYL(0.016,0.016,0.4,8), C, 0,H-0.1,-S/2+0.06,g); mk(tube([[0,H+0.08,-S/2+0.06],[0,H+0.16,-S/2+0.12],[0,H+0.12,-0.1]],0.016,12,8), C, 0,0,0,g);
    mk(CYL(0.12,0.08,0.03,24), C, 0,H+0.1,-0.1,g);
    for (const s of [-1,1]){ const k=mk(CYL(0.03,0.03,0.04,12), C, s*0.1,1.1,-S/2+0.07,g); k.rotation.x=Math.PI/2; }
    mk(G.box(0.3,0.02,0.1), C, 0.22,1.3,-S/2+0.1,g); bottle(g, 0.16,1.31,-S/2+0.1, 0xe89ac8, 0.12); bottle(g, 0.26,1.31,-S/2+0.1, 0x8ad0a8, 0.1); soap(g, 0.32,1.31,-S/2+0.1, 0xf8f0d0);
    mk(CYL(0.008,0.008,0.08,6), C, -0.3,1.4,-S/2+0.07,g).rotation.x=Math.PI/2; drape(g, -0.3,1.4,-S/2+0.1, 0.2,0.38, towelMat(0x6ab0c8,0xfaf4ea), 0.02);
    const drops=[]; for (let i=0;i<16;i++){ const a=i*2.39, rr=(i%4)*0.025+0.02; const d=quiet(mk(G.sph(0.008,6,4), glassMat(0xbfe8f8,0.7), Math.cos(a)*rr,H,-0.1+Math.sin(a)*rr,g)); d.scale.y=4; drops.push({ d, off:i/16, x:Math.cos(a)*rr, z:-0.1+Math.sin(a)*rr }); }
    const st=[]; for (let i=0;i<4;i++){ const p=quiet(mk(G.sph(0.12,10,8), wisp(0.12), 0,0.6,0,g)); st.push({ p, off:i/4 }); }
    anim(g,t=>{ for (const q of drops){ const k=(t*1.2+q.off)%1; q.d.position.set(q.x*(1+k*0.6), H+0.06-k*(H-0.05), q.z); }
      for (const q of st){ const k=(t*0.12+q.off)%1; q.p.position.set(Math.sin(k*6+q.off*5)*0.15, 0.4+k*1.6, -0.1+Math.cos(k*5)*0.1); q.p.scale.setScalar(0.7+k*1.4); q.p.material.opacity=0.14*Math.sin(k*Math.PI); } }); },

  towelrack(g){ const W=woodMat(0xc99a6a), Wd=woodMat(0xa8754a);
    for (const s of [-1,1]){ mk(G.box(0.05,1.05,0.05), W, s*0.3,0.55,0,g); mk(G.box(0.07,0.04,0.36), Wd, s*0.3,0.02,0,g); mk(G.sph(0.035,10,8), Wd, s*0.3,1.1,0,g); }
    for (const [y,z] of [[1.0,0],[0.66,0.07],[0.34,-0.07]]) mk(CYL(0.016,0.016,0.6,10), Wd, 0,y,z,g).rotation.z=Math.PI/2;
    drape(g, 0,1.0,0, 0.44,0.52, towelMat(0x7ab8a0,0xfaf4ea), 0.03);
    drape(g, -0.06,0.66,0.07, 0.36,0.3, towelMat(0xf2e2c4,0xd8805a), 0.03);
    drape(g, 0.08,0.34,-0.07, 0.3,0.2, towelMat(0xe8a0a0,0xfaf4ea), 0.03); },

  bathmat(g){ const c=0x9ad0c8, F=new THREE.MeshPhysicalMaterial({ color:c, roughness:1, sheen:1, sheenRoughness:0.5, sheenColor:new THREE.Color(c).lerp(new THREE.Color(0xffffff),0.6) });
    const base=mk(rbox(1.0,0.03,0.62,0.012), F, 0,0.015,0,g); base.receiveShadow=true;
    for (let i=0;i<14;i++){ const a=i/14*TAU; const b=mk(G.sph(0.06,10,6), F, Math.cos(a)*0.5,0.018,Math.sin(a)*0.31,g); b.scale.set(1,0.25,1); }   // scalloped edge
    for (let j=0;j<4;j++) for (let i=0;i<7;i++){ const t=mk(G.sph(0.045,8,6), F, -0.39+i*0.13+(j%2)*0.065,0.03,-0.2+j*0.13,g); t.scale.set(1,0.35,1); }
    const st=mk(G.tor(0.16,0.012,6,28), shellMat(0xfaf4ea,{ roughness:0.9, clearcoat:0 }), 0,0.04,0,g); st.rotation.x=Math.PI/2; st.scale.y=0.7; },

  bathshelf(g){ const W=woodMat(0xe8dcc8), Wd=woodMat(0xc8b8a0), lean=0.16;
    for (const s of [-1,1]){ const r=mk(G.box(0.04,1.6,0.05), W, s*0.26,0.79,-0.1,g); r.rotation.x=-lean; }
    const sh=[[0.2,0.36],[0.55,0.3],[0.9,0.24],[1.25,0.18]];
    sh.forEach(([y,d],i)=>{ const z=-0.1+Math.sin(lean)*(0.79-y)+0.02; mk(G.box(0.54,0.025,d), Wd, 0,y,z,g); sh[i].push(z); });
    const T=[towelMat(0xfaf4ea,0x6ab0c8), towelMat(0x8ac0b0,0xfaf4ea), towelMat(0xf2c8b0,0xfaf4ea)];
    for (let i=0;i<3;i++) rolled(g, -0.12+i*0.12,0.28,sh[0][2]+0.04, T[i], 0.055,0.24, Math.PI/2);
    for (let i=0;i<2;i++) mk(rbox(0.22,0.06,0.2,0.02), T[i+1], 0.08,0.6+i*0.06,sh[1][2],g);
    bottle(g, -0.16,0.575,sh[1][2], 0xc8a0e8, 0.13); plant(g, 0.12,0.915,sh[2][2], 0xd8c8e8, 6, 0.9);
    mk(CYL(0.035,0.035,0.08,14), shellMat(0xf8f0e0,{ roughness:0.6 }), -0.12,0.955,sh[2][2],g); const fl=mk(G.sph(0.012,8,6), glowMat(0xffc860), -0.12,1.01,sh[2][2],g); fl.scale.y=1.6;
    for (let i=0;i<3;i++){ const s2=mk(G.sph(0.03,10,8), shellMat([0xf8e0e8,0xfaf4ea,0xe8d0b0][i],{ roughness:0.35 }), -0.1+i*0.08,1.29,sh[3][2],g); s2.scale.y=0.6; }
    anim(g,t=>{ fl.scale.set(1+Math.sin(t*9)*0.12,1.6+Math.sin(t*7)*0.2,1); }); },

  hamper(g){ const R=rattanMat(0xd8b07a);
    mk(lathe([[0,0],[0.2,0],[0.22,0.05],[0.24,0.55],[0.25,0.6],[0,0.6]],28), R, 0,0,0,g);
    for (const y of [0.05,0.32,0.58]) mk(G.tor(0.235+y*0.02,0.012,6,32), rattanMat(0xb88a52), 0,y,0,g).rotation.x=Math.PI/2;
    const lid=new THREE.Group(); lid.position.set(0,0.62,-0.24); lid.rotation.x=-0.45; g.add(lid); mk(CYL(0.26,0.26,0.035,28), R, 0,0,0.24,lid); mk(G.sph(0.035,10,8), rattanMat(0xb88a52), 0,0.03,0.24,lid);
    const tw=mk(G.box(0.2,0.25,0.02), towelMat(0xe8a0b0,0xfaf4ea), 0.08,0.6,0.2,g); tw.rotation.set(0.5,0.3,0.2);
    const sk=mk(tube([[-0.1,0.62,0.06],[-0.16,0.7,0.2],[-0.2,0.55,0.26]],0.03,12,8), fabricMat(0x4a7ac8,'check',0xfaf4ea), 0,0,0,g); void sk;
    for (const s of [-1,1]) mk(G.tor(0.04,0.01,6,12,Math.PI), rattanMat(0xb88a52), s*0.25,0.45,0,g).rotation.set(0,Math.PI/2,0); },

  bmirror(g){ const W=woodMat(0x7a4a2e), Wl=woodMat(0x9a6a42), B=brass();
    for (const s of [-1,1]){ mk(G.box(0.06,1.5,0.06), W, s*0.36,0.75,0,g); mk(G.box(0.08,0.05,0.5), Wl, s*0.36,0.03,0,g); mk(G.sph(0.04,10,8), Wl, s*0.36,1.53,0,g); mk(CYL(0.03,0.03,0.05,10), B, s*0.31,0.95,0,g).rotation.z=Math.PI/2; }
    mk(CYL(0.02,0.02,0.72,8), W, 0,0.18,0,g).rotation.z=Math.PI/2;
    const mir=new THREE.Group(); mir.position.set(0,0.95,0); mir.rotation.x=-0.08; g.add(mir);
    const fr=mk(G.tor(0.28,0.03,10,40), Wl, 0,0,0,mir); fr.scale.y=2.1; const gl=mk(new THREE.CircleGeometry(0.27,40), mirrorMat(), 0,0,0.012,mir); gl.scale.y=2.1;
    const bk=mk(new THREE.CircleGeometry(0.28,40), W, 0,0,-0.012,mir); bk.scale.y=2.1; bk.rotation.y=Math.PI;
    const sc=mk(tube([[-0.36,1.48,0.04],[-0.3,1.3,0.08],[-0.34,1.05,0.06],[-0.38,0.9,0.05]],0.025,14,8), fabricMat(0xe86a8a,'flower',0xfaf4ea), 0,0,0,g);
    anim(g,t=>{ sc.rotation.z=Math.sin(t*0.8)*0.02; }); },

  bathstool(g){ const W=woodMat(0xd8b080), Wd=woodMat(0xb08a5a);
    mk(CYL(0.19,0.18,0.04,24), W, 0,0.38,0,g); mk(G.tor(0.185,0.01,6,24), Wd, 0,0.38,0,g).rotation.x=Math.PI/2;
    for (let i=0;i<3;i++){ const a=i/3*TAU, l=mk(CYL(0.025,0.02,0.4,8), Wd, Math.cos(a)*0.12,0.19,Math.sin(a)*0.12,g); l.rotation.set(Math.sin(a)*0.18,0,-Math.cos(a)*0.18); }
    mk(G.tor(0.11,0.01,6,20), Wd, 0,0.14,0,g).rotation.x=Math.PI/2;
    soap(g, 0.05,0.4,0.06, 0xf8c8a8); const br=new THREE.Group(); br.position.set(-0.06,0.41,-0.04); br.rotation.y=0.6; g.add(br);
    mk(rbox(0.18,0.03,0.06,0.012), W, 0,0.015,0,br); for (let i=0;i<10;i++) mk(CYL(0.004,0.004,0.025,4), M(0xe8d8b0), -0.07+(i%5)*0.035,-0.01,(i<5?-1:1)*0.012,br);
    duck(g, 0.1,0.4,-0.08, 0.7).rotation.y=-0.8; },

  /* ---------- buy-only ---------- */
  clawtub(g){ const Out=ceramic(0xe8f0e8).clone(), In=ceramic(PORC).clone(), B=brass(); Out.side=THREE.DoubleSide;
    const Y=0.58, shell=mk(G.sph(0.5,40,24,0,TAU,Math.PI/2,Math.PI/2), Out, 0,Y,0,g); shell.scale.set(1.75,0.9,0.85);
    const rim=mk(G.tor(0.5,0.035,12,48), In, 0,Y,0,g); rim.rotation.x=Math.PI/2; rim.scale.set(1.75,0.85,1);
    const InB=In.clone(); InB.side=THREE.BackSide; const inner=mk(G.sph(0.47,36,20,0,TAU,Math.PI/2,Math.PI/2), InB, 0,Y,0,g); inner.scale.set(1.72,0.82,0.82);
    const wt=quiet(mk(new THREE.CircleGeometry(0.47,40), water(), 0,Y-0.08,0,g)); wt.rotation.x=-Math.PI/2; wt.scale.set(1.62,0.74,1);
    const bp=[]; for (let i=0;i<26;i++){ const a=i*2.4, rr=0.1+(i%6)*0.045; bp.push([Math.cos(a)*rr*1.7, Y-0.06, Math.sin(a)*rr*0.75, 0.035+(i%3)*0.015]); } bubbles(g, bp.filter(p=>Math.hypot(p[0]/0.75,p[2]/0.34)<1));
    for (const [x,z] of [[0.55,0.22],[-0.55,0.22],[0.55,-0.22],[-0.55,-0.22]]){ const f=new THREE.Group(); f.position.set(x,0,z); f.rotation.y=Math.atan2(x,z); g.add(f);
      mk(lathe([[0,0.36],[0.045,0.33],[0.05,0.2],[0.035,0.1],[0.05,0.04],[0,0.04]],14), B, 0,0,0,f);
      for (let k=-1;k<=1;k++){ const c=mk(G.cone(0.016,0.07,8), B, k*0.025,0.03,0.04,f); c.rotation.x=Math.PI/2+0.4; } mk(G.sph(0.05,12,8), B, 0,0.03,0,f).scale.y=0.6; }
    mk(CYL(0.025,0.025,0.95,12), B, -0.98,0.48,0,g); mk(tube([[-0.98,0.95,0],[-0.98,1.08,0],[-0.88,1.12,0],[-0.8,1.02,0]],0.025,16,8), B, 0,0,0,g);
    for (const s of [-1,1]) mk(G.sph(0.035,10,8), ceramic(0xfaf4ea), -0.98,0.92,s*0.07,g);
    mk(G.box(0.16,0.02,0.84), woodMat(0x8b5e3a), 0.25,Y+0.06,0,g);   // bath tray across the top
    mk(CYL(0.035,0.035,0.08,14), shellMat(0xf8f0e0,{ roughness:0.6 }), 0.25,Y+0.11,-0.22,g); const fl=mk(G.sph(0.012,8,6), glowMat(0xffc860), 0.25,Y+0.165,-0.22,g); fl.scale.y=1.6;
    const bk=mk(G.box(0.12,0.03,0.16), shellMat(0x3a6a4a,{ roughness:0.5 }), 0.25,Y+0.085,0.12,g); bk.rotation.y=0.2; mk(G.box(0.11,0.024,0.15), M(0xfaf4e4), 0.255,Y+0.087,0.12,g).rotation.y=0.2;
    rolled(g, 0.0,0.06,0.55, towelMat(0xfaf4ea,0xc8a050), 0.06,0.3, 0); mk(rbox(0.9,0.02,0.5,0.01), new THREE.MeshPhysicalMaterial({ color:0xc8e0d8, roughness:1, sheen:1 }), 0,0.01,0.62,g).receiveShadow=true;
    anim(g,t=>{ fl.scale.set(1+Math.sin(t*9)*0.12,1.6+Math.sin(t*7)*0.2,1); }); },

  bathscreen(g){ const W=woodMat(0x4a2e1e), Wl=woodMat(0x6a4430);
    const glassTex=i=>once('sglass'+i, ()=>canvasTex(64,128,(x,w,h)=>{ const pal=[['#e8504a','#f8c040','#4a8ae8','#5ac08a','#a85ad8'],['#4ab0c8','#f8d060','#e86a8a','#7ad070','#f0f0e8'],['#f8a040','#5a7ae8','#e8504a','#f8e8a0','#4ac0a0']][i];
      x.fillStyle='#2a2420'; x.fillRect(0,0,w,h);
      for (let j=0;j<8;j++) for (let k=0;k<4;k++){ x.fillStyle=pal[(j*3+k*2+i)%5]; x.fillRect(k*16+1.5,j*16+1.5,13,13); }
      x.strokeStyle='#2a2420'; x.lineWidth=3; x.beginPath(); x.arc(32,40,22,0,TAU); x.stroke(); x.fillStyle=pal[(i+2)%5]; x.beginPath(); x.arc(32,40,12,0,TAU); x.fill();
      for (let k=0;k<8;k++){ const a=k/8*TAU; x.beginPath(); x.moveTo(32,40); x.lineTo(32+Math.cos(a)*22,40+Math.sin(a)*22); x.stroke(); }
      x.fillStyle=pal[(i+4)%5]; x.beginPath(); x.moveTo(32,74); x.lineTo(48,98); x.lineTo(32,122); x.lineTo(16,98); x.fill(); x.stroke(); }));
    const panes=[]; [[-0.48,0.45],[0,0],[0.48,-0.45]].forEach(([x,ry],i)=>{ const p=new THREE.Group(); p.position.set(x*0.94,0,Math.abs(ry)*-0.18); p.rotation.y=ry; g.add(p);
      for (const s of [-1,1]) mk(G.box(0.05,1.7,0.05), W, s*0.22,0.87,0,p);
      for (const y of [0.1,1.0,1.68]) mk(G.box(0.48,0.05,0.05), Wl, 0,y,0,p);
      const top=mk(CYL(0.24,0.24,0.05,20,1,false,Math.PI/2,Math.PI), Wl, 0,1.7,0,p); top.rotation.set(Math.PI/2,0,0); top.scale.set(1,1,0.35);
      const tx=glassTex(i), mat=new THREE.MeshStandardMaterial({ map:tx, emissiveMap:tx, emissive:0xffffff, emissiveIntensity:0.35, transparent:true, opacity:0.85, side:THREE.DoubleSide, roughness:0.2 });
      quiet(mk(new THREE.PlaneGeometry(0.4,0.64), mat, 0,1.34,0,p)); panes.push(mat);
      mk(G.box(0.4,0.84,0.02), fabricMat([0xf2e2c8,0xe8d0c0,0xf2e2c8][i],'plain'), 0,0.55,0,p);
    });
    const robe=mk(tube([[0.5,1.72,0.05],[0.56,1.4,0.1],[0.52,1.0,0.12],[0.58,0.6,0.1]],0.06,16,10), fabricMat(0xf4f0f8,'plain'), 0,0,0,g); void robe;
    addGlow(g, 1.3, 2.2, 0xffd8a0);
    anim(g,t=>{ for (let i=0;i<panes.length;i++) panes[i].emissiveIntensity=0.32+Math.sin(t*0.6+i*1.3)*0.06; }); },
});
function P2(){ return ceramic(PORC); }
