// v1.97 kitchen and living room furniture: counters, sinks, ranges, a bread oven, an icebox, pantry, hutch and pot rack;
// sofas, a chesterfield, recliner, wingback, club chair, chaise, daybed, loungers, beanbag, pouf and a coffee table.
// Builders push per-frame callbacks into g.userData.anims (t, dt), like furn.js and decor2.js. Pieces face +z, backs at -z.
import * as THREE from 'three';
import { M, mk, G, glowMat, addGlow, FURN_BUILDERS } from './models.js';
import { woodMat, fabricMat, glassMat, brass, ceramic, knit, shellMat } from './look.js';

const TAU=Math.PI*2, V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const CYL=(...a)=>new THREE.CylinderGeometry(...a);
const lathe=(pts,seg=28)=>new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),seg);
const tube=(pts,r,seg=24,rs=8)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V3(...p))),seg,r,rs,false);
const anim=(g,fn)=>{ (g.userData.anims ||= []).push(fn); };
const quiet=m=>{ m.castShadow=false; return m; };
const wisp=(op=0.3,c=0xffffff)=>new THREE.MeshBasicMaterial({ color:c, transparent:true, opacity:op, depthWrite:false });
const EM=new Map();
const emis=(c,k=1)=>{ const key=c+':'+k; if (!EM.has(key)) EM.set(key, new THREE.MeshStandardMaterial({ color:c, emissive:c, emissiveIntensity:k, roughness:0.4 })); return EM.get(key); };
const chrome=()=>shellMat(0xe4e8ec,{ metalness:0.95, roughness:0.15, clearcoat:0.8 });
const copper=()=>shellMat(0xc8744a,{ metalness:0.85, roughness:0.3, clearcoat:0.5 });
const iron=()=>shellMat(0x3a3836,{ metalness:0.6, roughness:0.45, clearcoat:0.3 });
const leather=c=>shellMat(c,{ roughness:0.5, clearcoat:0.45, clearcoatRoughness:0.35 });
const velvet=c=>new THREE.MeshPhysicalMaterial({ color:c, roughness:0.85, sheen:1, sheenRoughness:0.35, sheenColor:new THREE.Color(c).lerp(new THREE.Color(0xffffff),0.5) });

const TEX=new Map(); const once=(k,f)=>{ if (!TEX.has(k)) TEX.set(k,f()); return TEX.get(k); };
function canvasTex(w,h,draw,rep=[1,1]){ const cv=document.createElement('canvas'); cv.width=w; cv.height=h; draw(cv.getContext('2d'),w,h); const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const hx=c=>'#'+new THREE.Color(c).getHexString();
// square tiles with grout, every so often a painted one
const tileMat=(c=0xf4f0e6, c2=0x3a6ab0, rep=[3,2])=>once('tile'+c+c2+rep, ()=>new THREE.MeshPhysicalMaterial({ roughness:0.2, clearcoat:0.8, map:canvasTex(128,128,(x,W,H)=>{
  x.fillStyle='#d8d0c0'; x.fillRect(0,0,W,H);
  for (let j=0;j<4;j++) for (let i=0;i<4;i++){ const px=i*32+2, py=j*32+2; x.fillStyle=hx(c); x.fillRect(px,py,28,28);
    if ((i+j)%2===0){ x.strokeStyle=hx(c2); x.lineWidth=2.5; x.beginPath(); x.arc(px+14,py+14,8,0,TAU); x.stroke(); for (let k=0;k<4;k++){ const a=k/4*TAU+0.78; x.beginPath(); x.arc(px+14+Math.cos(a)*11,py+14+Math.sin(a)*11,2.5,0,TAU); x.fillStyle=hx(c2); x.fill(); } } } }, rep) }));
const brickMat=()=>once('brick', ()=>new THREE.MeshStandardMaterial({ roughness:0.95, map:canvasTex(128,128,(x,W,H)=>{
  x.fillStyle='#c8b8a0'; x.fillRect(0,0,W,H); const cs=['#b8603e','#a8543a','#c8704a','#9a4a34','#c06848'];
  for (let j=0;j<8;j++) for (let i=-1;i<5;i++){ x.fillStyle=cs[(i*3+j*7+20)%5]; x.fillRect(i*32+(j%2)*16+2, j*16+2, 28, 12); } }, [3,2]) }));
const rattanMat=(c=0xd8b07a)=>once('rattan'+c, ()=>new THREE.MeshStandardMaterial({ roughness:0.85, side:THREE.DoubleSide, map:canvasTex(128,128,(x,W,H)=>{
  const b=new THREE.Color(c); x.fillStyle=hx(b.clone().offsetHSL(0,0,-0.18)); x.fillRect(0,0,W,H);
  for (let j=0;j<8;j++) for (let i=0;i<8;i++){ const o=(i+j)%2; x.fillStyle=hx(b.clone().offsetHSL(0,0,o?0.05:-0.03)); x.beginPath(); x.ellipse(i*16+8,j*16+8,o?7:4,o?4:7,0,0,TAU); x.fill(); } }, [4,4]) }));
const cordMat=c=>once('cord'+c, ()=>new THREE.MeshPhysicalMaterial({ roughness:1, sheen:0.8, sheenRoughness:0.6, sheenColor:new THREE.Color(c).lerp(new THREE.Color(0xffffff),0.35), map:canvasTex(64,64,(x,W,H)=>{
  const b=new THREE.Color(c); x.fillStyle=hx(b); x.fillRect(0,0,W,H); for (let i=0;i<8;i++){ x.fillStyle=hx(b.clone().offsetHSL(0,0,-0.08)); x.fillRect(i*8,0,3,H); } }, [6,6]) }));
const stripeMat=(c,c2,n=6)=>once('stripe'+c+c2+n, ()=>new THREE.MeshPhysicalMaterial({ roughness:0.85, sheen:0.5, side:THREE.DoubleSide, map:canvasTex(128,128,(x,W,H)=>{ for (let i=0;i<n;i++){ x.fillStyle=hx(i%2?c2:c); x.fillRect(i*W/n,0,W/n,H); } }) }));
const plaidMat=(c,c2,c3)=>once('plaid'+c+c2+c3, ()=>new THREE.MeshPhysicalMaterial({ roughness:0.9, sheen:0.6, sheenRoughness:0.7, map:canvasTex(128,128,(x,W,H)=>{
  x.fillStyle=hx(c); x.fillRect(0,0,W,H); x.globalAlpha=0.55; x.fillStyle=hx(c2); for (let i=0;i<4;i++){ x.fillRect(i*32,0,12,H); x.fillRect(0,i*32,W,12); } x.globalAlpha=0.8; x.fillStyle=hx(c3); for (let i=0;i<4;i++){ x.fillRect(i*32+20,0,2,H); x.fillRect(0,i*32+20,W,2); } }, [2,2]) }));
const blockMat=()=>once('block', ()=>new THREE.MeshStandardMaterial({ roughness:0.6, map:canvasTex(128,64,(x,W,H)=>{ const cs=['#c89a62','#b8885a','#d4a870','#a87a4a','#c49060'];
  for (let i=0;i<10;i++){ x.fillStyle=cs[(i*3)%5]; x.fillRect(i*W/10,0,W/10,H); x.fillStyle='rgba(60,30,10,.25)'; x.fillRect(i*W/10,0,1,H); } }, [1,1]) }));

// a soft rounded block, for cushions, fridges and arms
const RB=new Map();
function rbox(w,h,d,r=0.06){ const key=[w,h,d,r].join(','); if (RB.has(key)) return RB.get(key);
  r=Math.min(r, w/2-0.005, h/2-0.005, d/2-0.005); const iw=w-2*r, ih=h-2*r, c=Math.min(r*0.9, iw/2-0.001, ih/2-0.001), s=new THREE.Shape(), x=-iw/2, y=-ih/2;
  s.moveTo(x+c,y); s.lineTo(x+iw-c,y); s.quadraticCurveTo(x+iw,y,x+iw,y+c); s.lineTo(x+iw,y+ih-c); s.quadraticCurveTo(x+iw,y+ih,x+iw-c,y+ih); s.lineTo(x+c,y+ih); s.quadraticCurveTo(x,y+ih,x,y+ih-c); s.lineTo(x,y+c); s.quadraticCurveTo(x,y,x+c,y);
  const geo=new THREE.ExtrudeGeometry(s,{ depth:Math.max(0.001,d-2*r), bevelEnabled:true, bevelThickness:r, bevelSize:r, bevelSegments:4, curveSegments:6 }); geo.center(); RB.set(key,geo); return geo; }
const pad=(g,w,h,d,mat,x,y,z,r=0.07)=>mk(rbox(w,h,d,r), mat, x,y,z,g);

function legs(g, pts, h, mat, r=0.035, taper=0.7){ for (const [x,z] of pts) mk(CYL(r,r*taper,h,10), mat, x,h/2,z,g); }
function turned(g, x,z, h, mat, r=0.04){ mk(lathe([[0,0],[r*0.8,0],[r*0.9,h*0.1],[r*0.6,h*0.22],[r*1.2,h*0.4],[r*0.7,h*0.6],[r*1.0,h*0.82],[r*1.1,h],[0,h]],14), mat, x,0,z,g); }
function knob(g,x,y,z,mat=brass()){ mk(G.sph(0.022,10,8), mat, x,y,z,g); }
// a cabinet run: carcass, plinth, doors and a drawer row, top left for the caller
function cabinet(g, W, D, H, paint, { drawers=true, doors=2 }={}){
  const P=woodMat(paint), Pd=woodMat(new THREE.Color(paint).offsetHSL(0,0,-0.08).getHex());
  mk(G.box(W,H-0.08,D-0.04), P, 0,0.08+(H-0.08)/2,-0.02,g); mk(G.box(W-0.06,0.08,D-0.1), Pd, 0,0.04,-0.04,g);
  const dh=drawers?0.16:0, dw=(W-0.08)/doors;
  for (let i=0;i<doors;i++){ const x=-W/2+0.04+dw*(i+0.5);
    if (drawers){ mk(G.box(dw-0.04,dh-0.03,0.03), Pd, x,H-0.03-dh/2,D/2-0.02,g); mk(G.box(0.12,0.018,0.02), brass(), x,H-0.03-dh/2,D/2+0.005,g); }
    const top=H-0.05-dh, bot=0.12, hh=top-bot; mk(G.box(dw-0.04,hh,0.03), P, x,bot+hh/2,D/2-0.02,g); mk(G.box(dw-0.14,hh-0.12,0.012), Pd, x,bot+hh/2,D/2,g);
    knob(g, x+(i%2?-1:1)*(dw/2-0.07), bot+hh*0.8, D/2+0.01); } }
function steam(g, n, x,y,z, { r=0.05, h=0.6, speed=0.28, op=0.28 }={}){ const ps=[]; for (let i=0;i<n;i++){ const p=quiet(mk(G.sph(r,10,8), wisp(op), x,y,z,g)); ps.push({ p, off:i/n, m:p.material }); }
  anim(g,t=>{ for (const q of ps){ const k=(t*speed+q.off)%1; q.p.position.set(x+Math.sin(k*8+q.off*9)*0.04*k*2, y+k*h, z); q.p.scale.setScalar(0.5+k*1.6); q.m.opacity=op*Math.sin(k*Math.PI); } }); }
function jar(g,x,y,z,c,h=0.14,r=0.045,lid=0xc8a070){ mk(CYL(r,r,h,14), glassMat(0xe8f4f0,0.35), x,y+h/2,z,g); quiet(mk(CYL(r*0.9,r*0.9,h*0.75,14), ceramic(c), x,y+h*0.38,z,g)); mk(CYL(r*1.05,r*1.05,0.025,14), woodMat(lid), x,y+h+0.012,z,g); }
function plate(g,x,y,z,c,c2,r=0.11,rx=0){ const p=mk(CYL(r,r*0.8,0.016,24), ceramic(c), x,y,z,g); p.rotation.x=rx; const rim=mk(G.tor(r*0.82,0.008,4,24), ceramic(c2), x,y,z,g); rim.rotation.x=rx+Math.PI/2; return p; }
function pillow(g,x,y,z,mat,s=0.34,ry=0,rx=-0.25){ const p=mk(G.sph(s/2,18,12), mat, x,y,z,g); p.scale.set(1,0.95,0.42); p.rotation.set(rx,ry,0); return p; }

Object.assign(FURN_BUILDERS, {
  /* ---------------- Kitchen ---------------- */
  kcounter(g){ cabinet(g, 1.2, 0.62, 0.86, 0x8fae94);
    mk(G.box(1.26,0.07,0.66), blockMat(), 0,0.895,0,g);
    const bd=mk(G.box(0.42,0.03,0.28), woodMat(0xd8a870), -0.2,0.945,0.05,g); bd.rotation.y=0.15;
    const loaf=mk(G.sph(0.11,18,12), woodMat(0xc8843a), -0.22,1.0,0.05,g); loaf.scale.set(1.5,0.7,0.85); loaf.rotation.y=0.15;
    for (let i=0;i<3;i++){ const s=mk(G.box(0.012,0.02,0.12), woodMat(0xf0d8a8), -0.3+i*0.08,1.06,0.05,g); s.rotation.set(0,0.15,0.5); }
    mk(lathe([[0,0],[0.07,0],[0.08,0.04],[0.075,0.16],[0.085,0.18],[0,0.18]],18), ceramic(0xe8dcc4), 0.38,0.93,-0.12,g);
    for (let i=0;i<3;i++){ const sp=new THREE.Group(); sp.position.set(0.38+(i-1)*0.025,1.08,-0.12); sp.rotation.z=(i-1)*0.25; g.add(sp); mk(CYL(0.008,0.008,0.26,6), woodMat(0xc99a6a), 0,0.05,0,sp); mk(G.sph(0.024,8,6), woodMat(0xc99a6a), 0,0.19,0,sp).scale.set(1,1.4,0.4); }
    const tw=mk(G.box(0.18,0.32,0.01), fabricMat(0xf8f0e4,'check',0xd85a4a), 0.3,0.62,0.325,g); tw.rotation.x=0.05; },
  kcabinet(g){ cabinet(g, 1.2, 0.62, 0.86, 0xf2e8d4, { doors:2 });
    mk(G.box(1.24,0.05,0.66), tileMat(), 0,0.885,0,g); mk(G.box(1.26,0.03,0.04), woodMat(0xa8754a), 0,0.875,0.33,g);
    mk(lathe([[0,0],[0.06,0],[0.16,0.04],[0.19,0.1],[0.19,0.11]],24), ceramic(0x6a9ac8), -0.25,0.91,0,g);
    for (const [x,z,c] of [[-0.29,0.02,0xf8d040],[-0.21,-0.03,0xf8d040],[-0.24,0.06,0xe8a040],[-0.2,0.04,0x9ac850]]){ const f=mk(G.sph(0.05,12,10), ceramic(c), x,1.0,z,g); f.scale.set(1.15,1,1); }
    jar(g, 0.22,0.91,-0.12, 0xf4ecd8, 0.2, 0.06); jar(g, 0.36,0.91,-0.12, 0x8a5a3a, 0.15, 0.05); },
  ksink(g){ const W=1.3, D=0.64, H=0.86; cabinet(g, W, D, H, 0xb8cce0, { drawers:false, doors:2 });
    const C=ceramic(0xfbf8f2), bw=0.66, bd=0.44, bh=0.26, by=H+0.06-bh/2, Tp=woodMat(0xc99a6a), bz0=0.04-bd/2;   // apron basin set into the top
    for (const s of [-1,1]) mk(G.box((W+0.04-bw)/2,0.06,D+0.04), Tp, s*(bw/2+(W+0.04-bw)/4),H+0.03,0,g);
    mk(G.box(bw,0.06,bz0+D/2+0.02), Tp, 0,H+0.03,(bz0-D/2-0.02)/2,g);
    mk(G.box(bw,0.03,bd), C, 0,by-bh/2+0.015,0.04,g); mk(G.box(bw,bh,0.04), C, 0,by,0.04+bd/2-0.02,g); mk(G.box(bw,bh,0.04), C, 0,by,0.04-bd/2+0.02,g);
    for (const s of [-1,1]) mk(G.box(0.04,bh,bd), C, s*(bw/2-0.02),by,0.04,g);
    mk(G.box(bw+0.02,bh,0.03), C, 0,by,D/2+0.02,g);
    const wtr=quiet(mk(G.box(bw-0.08,0.01,bd-0.08), new THREE.MeshPhysicalMaterial({ color:0x9ad8e8, transparent:true, opacity:0.55, roughness:0.05, clearcoat:1, depthWrite:false }), 0,by-bh/2+0.06,0.04,g));
    for (let i=0;i<3;i++){ const b=quiet(mk(G.sph(0.03,10,8), glassMat(0xffffff,0.7), -0.15+i*0.07,by-bh/2+0.07,0.02+i*0.04,g)); b.scale.y=0.6; }
    plate(g, 0.12,by-bh/2+0.09,0.02, 0xfaf4ea, 0x6a9ac8, 0.1, 1.0);
    const B=brass(); mk(CYL(0.03,0.04,0.06,12), B, 0,H+0.09,-0.22,g); mk(tube([[0,H+0.1,-0.22],[0,H+0.4,-0.22],[0,H+0.46,-0.12],[0,H+0.36,-0.02]],0.018,24,8), B, 0,0,0,g);
    for (const s of [-1,1]){ mk(CYL(0.02,0.02,0.05,8), B, s*0.11,H+0.09,-0.22,g); mk(G.box(0.07,0.015,0.015), ceramic(0xfbf8f2), s*0.11,H+0.12,-0.22,g); }
    const drip=quiet(mk(G.sph(0.012,8,6), glassMat(0xbfe8f8,0.8), 0,H+0.34,-0.02,g)); drip.scale.y=1.5;
    mk(CYL(0.035,0.04,0.16,12), shellMat(0x6ac08a,{ roughness:0.2, transmission:0 }), 0.48,H+0.14,-0.18,g); mk(CYL(0.008,0.008,0.05,6), chrome(), 0.48,H+0.24,-0.18,g);
    mk(G.box(0.1,0.04,0.06), M(0xf8d040,{roughness:0.9}), 0.48,H+0.08,0.0,g);
    mk(lathe([[0,0],[0.06,0],[0.07,0.1],[0.05,0.12],[0,0.12]],16), ceramic(0xc8704a), -0.5,H+0.06,-0.18,g);
    for (let i=0;i<5;i++){ const l=mk(G.sph(0.04,8,6), M(0x5fae43), -0.5+Math.cos(i*1.3)*0.04,H+0.22+i*0.02,-0.18+Math.sin(i*1.3)*0.04,g); l.scale.set(0.5,1.3,0.3); l.rotation.z=Math.cos(i*1.3)*0.6; }
    anim(g,(t)=>{ const k=(t*0.7)%1; drip.position.y=H+0.34-k*k*0.5; drip.visible=k<0.92; wtr.scale.set(1+(k>0.9?0.02:0),1,1); }); },
  pumpsink(g){ const W=woodMat(0x8b5e3a), Wl=woodMat(0xa8754a), Cu=copper(), I=iron();
    mk(G.box(1.1,0.06,0.6), Wl, 0,0.82,0,g); mk(G.box(1.04,0.06,0.54), W, 0,0.2,0,g);
    for (const [x,z] of [[0.5,0.25],[-0.5,0.25],[0.5,-0.25],[-0.5,-0.25]]) mk(G.box(0.07,0.85,0.07), W, x,0.425,z,g);
    for (let i=0;i<3;i++) mk(G.box(0.3,0.08,0.03), Wl, -0.34+i*0.34,0.32,0.27,g);
    for (let i=0;i<3;i++){ const b=mk(G.cyl(0.08,0.07,0.16,14), rattanMat(0xc89a5a), -0.32+i*0.3,0.31,0,g); void b; }
    mk(lathe([[0,0],[0.14,0],[0.24,0.06],[0.3,0.16],[0.31,0.17],[0.29,0.17],[0.22,0.07],[0,0.03]],32), Cu, -0.12,0.85,0.02,g);
    quiet(mk(CYL(0.24,0.24,0.01,28), new THREE.MeshPhysicalMaterial({ color:0x9ad8e8, transparent:true, opacity:0.5, roughness:0.05, clearcoat:1, depthWrite:false }), -0.12,0.94,0.02,g));
    mk(CYL(0.06,0.07,0.6,14), I, 0.32,1.15,-0.12,g); mk(CYL(0.08,0.06,0.06,14), I, 0.32,1.47,-0.12,g); mk(CYL(0.09,0.09,0.03,14), I, 0.32,0.86,-0.12,g);
    const sp=mk(tube([[0.32,1.32,-0.08],[0.24,1.3,0.0],[0.14,1.22,0.04]],0.025,12,8), I, 0,0,0,g); void sp;
    const hd=new THREE.Group(); hd.position.set(0.32,1.48,-0.12); g.add(hd); mk(tube([[0,0,0],[0.12,0.06,0],[0.32,0.02,0],[0.4,-0.08,0]],0.018,16,8), I, 0,0,0,hd); mk(G.sph(0.03,10,8), woodMat(0x6a4a3a), 0.4,-0.08,0,hd);
    const st=quiet(mk(CYL(0.014,0.02,0.28,8), glassMat(0xbfe8f8,0.6), 0.13,1.06,0.05,g));
    mk(G.box(0.12,0.05,0.08), M(0xf2e2b8,{roughness:0.9}), 0.4,0.875,0.15,g);
    anim(g,(t)=>{ const ph=(t*0.25)%1, on=ph<0.4, k=on?Math.sin(ph/0.4*Math.PI*4):0; hd.rotation.z=-0.15+k*0.28; st.visible=on && ph>0.05; st.scale.set(1,0.7+Math.abs(k)*0.3,1); }); },
  range(g){ const E=ceramic(0xf2ead6), Ed=ceramic(0x5a8a7a), Cr=chrome(), I=iron();
    pad(g, 1.0,0.78,0.64, E, 0,0.47,0, 0.05); mk(G.box(0.96,0.06,0.6), Ed, 0,0.05,0,g);
    for (const x of [-0.42,0.42]) for (const z of [-0.25,0.25]) mk(CYL(0.03,0.025,0.08,8), Cr, x,0.02,z,g);
    mk(G.box(1.0,0.03,0.64), Cr, 0,0.875,0,g);
    const door=pad(g, 0.62,0.42,0.04, E, -0.1,0.4,0.32, 0.02); void door; mk(G.box(0.62,0.03,0.03), Cr, -0.1,0.64,0.35,g); mk(CYL(0.016,0.016,0.5,8), Cr, -0.1,0.66,0.37,g).rotation.z=Math.PI/2;
    const win=mk(G.box(0.38,0.18,0.01), new THREE.MeshStandardMaterial({ color:0x3a2018, emissive:0xff9040, emissiveIntensity:0.5, roughness:0.2 }), -0.1,0.42,0.345,g);
    mk(G.box(0.2,0.42,0.03), Ed, 0.38,0.4,0.32,g); mk(G.box(0.05,0.08,0.03), Cr, 0.38,0.4,0.34,g);
    for (let i=0;i<5;i++){ const kb=mk(CYL(0.028,0.03,0.04,12), Ed, -0.38+i*0.17,0.76,0.33,g); kb.rotation.x=Math.PI/2; mk(G.box(0.008,0.04,0.01), Cr, -0.38+i*0.17,0.76,0.355,g); }
    for (const [x,z] of [[-0.24,-0.12],[0.24,-0.12],[-0.24,0.14],[0.24,0.14]]){ mk(G.tor(0.1,0.012,6,24), I, x,0.9,z,g).rotation.x=Math.PI/2; mk(G.tor(0.05,0.01,6,18), I, x,0.9,z,g).rotation.x=Math.PI/2; }
    mk(G.box(1.0,0.34,0.06), E, 0,1.06,-0.29,g); mk(G.box(1.02,0.03,0.08), Cr, 0,1.24,-0.29,g);
    mk(CYL(0.08,0.08,0.02,24), Cr, 0,1.08,-0.255,g).rotation.x=Math.PI/2; mk(CYL(0.07,0.07,0.01,24), ceramic(0xfffcf4), 0,1.08,-0.245,g).rotation.x=Math.PI/2;
    const hands=new THREE.Group(); hands.position.set(0,1.08,-0.238); g.add(hands); const hh=mk(G.box(0.006,0.04,0.004), M(0x2a2a2a), 0,0.02,0,hands); const mh=new THREE.Group(); hands.add(mh); mk(G.box(0.004,0.06,0.004), M(0x2a2a2a), 0,0.03,0,mh); void hh;
    mk(lathe([[0,0],[0.12,0],[0.13,0.14],[0.125,0.15],[0,0.15]],24), Ed, -0.24,0.91,-0.12,g); for (const s of [-1,1]) mk(G.box(0.05,0.02,0.02), Ed, -0.24+s*0.15,1.02,-0.12,g);
    const lid=new THREE.Group(); lid.position.set(-0.24,1.06,-0.12); g.add(lid); mk(G.sph(0.125,20,10,0,TAU,0,Math.PI/2), Ed, 0,0,0,lid).scale.y=0.3; mk(G.sph(0.02,8,6), Cr, 0,0.045,0,lid);
    const ke=new THREE.Group(); ke.position.set(0.24,0.91,0.14); g.add(ke); const kcu=copper(); mk(lathe([[0,0],[0.1,0],[0.12,0.06],[0.1,0.14],[0.04,0.17],[0,0.18]],24), kcu, 0,0,0,ke);
    mk(tube([[0.08,0.05,0],[0.16,0.1,0],[0.19,0.16,0]],0.014,10,6), kcu, 0,0,0,ke); mk(tube([[-0.06,0.15,0],[0,0.27,0],[0.06,0.15,0]],0.012,14,6), woodMat(0x3a2e26), 0,0,0,ke);
    steam(g, 5, -0.24,1.1,-0.12, { r:0.04, h:0.55 }); steam(g, 3, 0.43,1.08,0.14, { r:0.025, h:0.35, speed:0.5, op:0.22 });
    addGlow(g, 0.42, 1.2, 0xffa060);
    anim(g,(t)=>{ lid.rotation.z=Math.sin(t*14)*0.02*(Math.sin(t*0.7)>0.3?1:0); lid.position.y=1.06+Math.max(0,Math.sin(t*14))*0.006*(Math.sin(t*0.7)>0.3?1:0); win.material.emissiveIntensity=0.45+Math.sin(t*3)*0.08+Math.sin(t*7.7)*0.05; mh.rotation.z=-t*0.5; hands.rotation.z=-t*0.04; }); },
  breadoven(g){ const Bk=brickMat(), St=shellMat(0x9a948a,{ roughness:0.9, clearcoat:0 }), W=woodMat(0x8b5e3a);
    mk(G.box(1.3,0.62,1.1), St, 0,0.31,-0.05,g); mk(G.box(1.36,0.06,1.16), shellMat(0xb8b2a6,{roughness:0.85,clearcoat:0}), 0,0.65,-0.05,g);
    mk(G.box(0.9,0.42,0.02), M(0x2a2420), 0,0.29,0.505,g);
    for (let r=0;r<4;r++) for (let i=0;i<4-(r%2);i++){ const l=mk(CYL(0.06,0.06,0.42,10), woodMat([0x8b5e3a,0xa8754a,0x7a5232][(i+r)%3]), -0.3+i*0.2+(r%2)*0.1,0.13+r*0.1,0.32,g); l.rotation.x=Math.PI/2; mk(CYL(0.05,0.05,0.01,10), woodMat(0xe8c99a), l.position.x,l.position.y,0.535,g).rotation.x=Math.PI/2; }
    const dome=mk(G.sph(0.6,32,20,0,TAU,0,Math.PI/2), Bk, 0,0.68,-0.1,g); dome.scale.set(1,0.9,0.95);
    const mouth=new THREE.Group(); mouth.position.set(0,0.68,0.42); g.add(mouth);
    mk(CYL(0.24,0.24,0.18,24,1,false,-Math.PI/2,Math.PI), Bk, 0,0,0,mouth).rotation.x=Math.PI/2;
    mk(G.box(0.48,0.04,0.18), Bk, 0,0.02,0,mouth);
    for (let i=0;i<9;i++){ const a=i/8*Math.PI; mk(G.box(0.07,0.05,0.2), shellMat(0xb05a3a,{roughness:0.9,clearcoat:0}), Math.cos(a)*0.27,Math.sin(a)*0.27,0.01,mouth).rotation.z=a-Math.PI/2; }
    mk(CYL(0.21,0.21,0.02,24,1,false,-Math.PI/2,Math.PI), M(0x1a1210), 0,0.005,0.08,mouth).rotation.x=Math.PI/2;
    const fl=[]; for (let i=0;i<5;i++){ const f=quiet(mk(G.cone(0.05,0.16,8), emis(i%2?0xff8a30:0xffc040,1.6), -0.1+i*0.05,0.1,0.02,mouth)); fl.push(f); }
    for (let i=0;i<3;i++) mk(CYL(0.025,0.025,0.22,8), woodMat(0x3a2a20), -0.06+i*0.06,0.04,0.0,mouth).rotation.set(0,i-1,Math.PI/2);
    for (let i=0;i<3;i++){ const lf=mk(G.sph(0.06,14,10), woodMat(0xc8843a), -0.12+i*0.12,0.73,-0.2,g); lf.scale.set(1.4,0.6,0.9); lf.visible=false; }
    mk(CYL(0.1,0.12,0.5,14), Bk, 0.18,1.38,-0.25,g); mk(CYL(0.13,0.13,0.04,14), St, 0.18,1.64,-0.25,g);
    const peel=new THREE.Group(); peel.position.set(0.62,0.0,0.45); peel.rotation.set(0,-0.3,-0.18); g.add(peel); mk(CYL(0.018,0.018,1.3,8), W, 0,0.65,0,peel); mk(G.box(0.24,0.26,0.015), woodMat(0xc99a6a), 0,1.38,0,peel);
    steam(g, 4, 0.18,1.68,-0.25, { r:0.06, h:0.8, speed:0.18, op:0.22 });
    addGlow(g, 0.76, 1.6, 0xffa050);
    anim(g,(t)=>fl.forEach((f,i)=>{ const k=1+Math.sin(t*11+i*1.7)*0.2+Math.sin(t*5.3+i)*0.1; f.scale.set(1,k,1); f.rotation.z=Math.sin(t*4+i)*0.1; })); },
  icebox(g){ const E=ceramic(0xb8e0d0), Cr=chrome();
    pad(g, 0.78,1.6,0.7, E, 0,0.86,0, 0.16); mk(G.box(0.7,0.06,0.62), M(0x7a9a8a), 0,0.04,0,g);
    mk(G.box(0.8,0.012,0.02), M(0x8ab8a8), 0,1.12,0.355,g);
    for (const [y,h] of [[1.38,0.22],[0.72,0.36]]){ mk(G.box(0.04,h,0.04), Cr, 0.3,y,0.38,g); for (const s of [-1,1]) mk(G.box(0.04,0.03,0.06), Cr, 0.3,y+s*h/2,0.36,g); }
    mk(CYL(0.1,0.1,0.02,24), Cr, 0,1.5,0.35,g).rotation.x=Math.PI/2; mk(CYL(0.085,0.085,0.01,24), ceramic(0xe8f4f0), 0,1.5,0.36,g).rotation.x=Math.PI/2;
    for (const [x,y,c,r] of [[-0.18,0.92,0xf8d040,0],[-0.06,0.74,0xf87a8a,0.2],[-0.2,0.6,0xa8d0f8,-0.15]]){ const n=mk(G.box(0.14,0.14,0.005), M(0xfffaf0,{roughness:0.9}), x,y,0.352,g); n.rotation.z=r; mk(G.sph(0.022,10,8), ceramic(c), x,y+0.06,0.36,g); }
    for (let i=0;i<3;i++) mk(G.sph(0.03,10,8), ceramic([0xe86a5a,0x6aae5a,0xf8a040][i]), -0.18+i*0.08,1.25,0.355,g).scale.z=0.4; },
  pantry(g){ const W=woodMat(0xa8754a), Wd=woodMat(0x8b5e3a);
    for (const x of [-0.5,0.5]) mk(G.box(0.05,1.9,0.42), W, x,0.95,0,g); mk(G.box(1.06,0.08,0.46), Wd, 0,1.92,0,g); mk(G.box(1.0,1.86,0.02), Wd, 0,0.95,-0.2,g);
    for (let i=0;i<4;i++) mk(G.box(1.0,0.035,0.4), W, 0,0.06+i*0.5,0,g); mk(G.box(0.96,0.04,0.02), woodMat(0xc99a6a), 0,1.86,0.21,g);
    const cs=[0xd83a3a,0xe8a030,0x8a3a6a,0x4a8a3a,0xf0d050,0xd86a3a,0x6a3a2a];
    for (let i=0;i<6;i++) jar(g, -0.38+i*0.15, 1.58, 0.02, cs[i%7], 0.18+(i%2)*0.04, 0.055, [0xf8f0e4,0xd85a4a][i%2]);
    for (let i=0;i<5;i++) jar(g, -0.36+i*0.18, 1.08, 0.04, cs[(i+3)%7], 0.14, 0.06);
    const sack=mk(G.sph(0.2,16,12), fabricMat(0xf2e2c0,'plain'), -0.24,0.3,0.02,g); sack.scale.set(0.9,1.2,0.8); mk(G.cyl(0.05,0.08,0.08,10), fabricMat(0xf2e2c0), -0.24,0.56,0.02,g); mk(G.tor(0.055,0.012,6,14), M(0x8a6a3a), -0.24,0.55,0.02,g).rotation.x=Math.PI/2;
    mk(G.cyl(0.18,0.15,0.18,16), rattanMat(), 0.24,0.17,0.02,g); for (let i=0;i<6;i++){ const o=mk(G.sph(0.05,10,8), ceramic(i%2?0xc89060:0xb06a4a), 0.18+(i%3)*0.06,0.29,-0.04+Math.floor(i/3)*0.08,g); o.scale.y=0.85; }
    const gar=new THREE.Group(); gar.position.set(0.44,1.82,0.18); g.add(gar); mk(CYL(0.004,0.004,0.4,4), M(0x8a6a3a), 0,-0.2,0,gar); for (let i=0;i<5;i++){ const b=mk(G.sph(0.035,10,8), ceramic(0xf4ecdc), (i%2?0.02:-0.02),-0.1-i*0.065,0,gar); b.scale.y=0.85; }
    anim(g,(t)=>{ gar.rotation.z=Math.sin(t*0.9)*0.05; }); },
  hutch(g){ cabinet(g, 1.2, 0.5, 0.82, 0x6a8ac0);
    const P=woodMat(0x6a8ac0), Pl=woodMat(0xf4ecd8);
    mk(G.box(1.24,0.05,0.52), woodMat(0xc99a6a), 0,0.845,0,g);
    for (const x of [-0.58,0.58]) mk(G.box(0.05,1.1,0.26), P, x,1.42,-0.12,g); mk(G.box(1.2,1.1,0.02), Pl, 0,1.42,-0.24,g);
    const cr=mk(G.box(1.3,0.1,0.3), P, 0,2.0,-0.11,g); void cr; mk(G.box(1.26,0.04,0.04), woodMat(0xc99a6a), 0,1.94,0.04,g);
    for (let s=0;s<2;s++){ const y=1.1+s*0.42; mk(G.box(1.12,0.03,0.24), P, 0,y,-0.12,g); mk(G.box(1.12,0.015,0.015), P, 0,y+0.05,-0.02,g);
      for (let i=0;i<5;i++) plate(g, -0.44+i*0.22, y+0.125, -0.17, 0xfaf6ee, [0x3a6ab0,0xd85a6a,0x4a9a6a][(i+s)%3], 0.11, Math.PI/2-0.22); }
    for (let i=0;i<5;i++){ mk(G.tor(0.012,0.004,4,8,Math.PI), brass(), -0.44+i*0.22,1.47,-0.02,g).rotation.z=Math.PI;
      const cup=new THREE.Group(); cup.position.set(-0.44+i*0.22,1.4,-0.02); g.add(cup); mk(lathe([[0,0],[0.03,0],[0.045,0.05],[0.048,0.06]],14), ceramic([0xfaf6ee,0xf8c8c8,0xc8e0f8][i%3]), 0,-0.04,0,cup); mk(G.tor(0.016,0.005,4,10), ceramic(0xfaf6ee), 0.045,-0.015,0,cup); }
    mk(lathe([[0,0],[0.06,0],[0.09,0.08],[0.06,0.18],[0.05,0.22],[0.07,0.24]],20), ceramic(0xf8f0e4), -0.4,0.87,0.04,g); for (let i=0;i<5;i++){ const st=new THREE.Group(); st.position.set(-0.4,1.1,0.04); st.rotation.set(Math.cos(i*1.3)*0.3,0,Math.sin(i*1.3)*0.3); g.add(st); mk(CYL(0.005,0.005,0.2,4), M(0x4f8a3a), 0,0.05,0,st); mk(G.sph(0.03,10,8), ceramic([0xf8f8f8,0xf8d040,0xf890b0][i%3]), 0,0.16,0,st); }
    mk(G.box(0.26,0.12,0.16), woodMat(0xd8a870), 0.34,0.93,0.02,g); },
  potrack(g){ const W=woodMat(0x7a5232), Cu=copper();
    for (const x of [-0.6,0.6]){ mk(G.box(0.07,1.9,0.07), W, x,0.95,0,g); mk(G.box(0.07,0.06,0.5), W, x,0.03,0,g); }
    mk(G.box(1.3,0.07,0.08), W, 0,1.86,0,g); mk(CYL(0.016,0.016,1.16,8), iron(), 0,1.72,0,g).rotation.z=Math.PI/2;
    const hang=[]; const mkHook=(x,l)=>{ const h=new THREE.Group(); h.position.set(x,1.72,0); g.add(h); mk(G.tor(0.025,0.006,4,10), iron(), 0,-0.03,0,h); mk(CYL(0.005,0.005,l,4), iron(), 0,-0.06-l/2,0,h); hang.push({ h, ph:x*5 }); return h; };
    const pan=(x,r,l)=>{ const h=mkHook(x,l); const p=new THREE.Group(); p.position.y=-0.08-l; h.add(p); mk(G.tor(0.025,0.007,4,10), Cu, 0,-0.01,0,p); mk(G.box(0.03,0.24,0.012), Cu, 0,-0.15,0,p); const d=mk(CYL(r,r*0.85,0.05,24), Cu, 0,-0.27-r,0.0,p); d.rotation.x=Math.PI/2; const f=mk(CYL(r*0.84,r*0.84,0.006,24), shellMat(0x3a3836,{metalness:0.5,roughness:0.5}), 0,-0.27-r,0.026,p); f.rotation.x=Math.PI/2; };
    const pot=(x,r,l)=>{ const h=mkHook(x,l); const p=new THREE.Group(); p.position.y=-0.1-l; h.add(p); mk(G.tor(0.03,0.007,4,10), Cu, 0,0,0,p); const b=mk(lathe([[0,0],[r,0],[r*1.05,r*0.9],[r*1.12,r*0.95]],24), Cu, 0,-0.04-r*0.95,0,p); b.material=Cu.clone(); b.material.side=THREE.DoubleSide; for (const s of [-1,1]) mk(G.tor(0.025,0.007,4,10), Cu, s*r*1.1,-0.08,0,p).rotation.y=Math.PI/2; };
    pan(-0.42,0.13,0.12); pot(-0.14,0.11,0.2); pan(0.14,0.1,0.08); pot(0.42,0.13,0.14);
    for (const x of [-0.28,0.28]){ const h=mkHook(x,0.02); const b=new THREE.Group(); b.position.y=-0.1; h.add(b); for (let i=0;i<7;i++){ const s=mk(CYL(0.004,0.002,0.3,4), M(0x6a8a3a), Math.sin(i)*0.03,-0.15,Math.cos(i)*0.03,b); s.rotation.z=(i-3)*0.08; mk(G.sph(0.03,8,6), M(i%2?0x7a9a4a:0x8aaa5a,{roughness:1}), Math.sin(i)*0.03+(i-3)*0.012,-0.26,Math.cos(i)*0.03,b).scale.set(0.6,1.4,0.6); } mk(G.cyl(0.02,0.02,0.03,8), M(0xd85a4a), 0,-0.02,0,b); }
    const shelf=mk(G.box(1.16,0.04,0.36), woodMat(0xa8754a), 0,0.55,0,g); void shelf;
    for (let i=0;i<3;i++){ const b=mk(G.cyl(0.12,0.1,0.18,14), rattanMat(), -0.34+i*0.34,0.66,0,g); void b; }
    for (let i=0;i<4;i++) mk(G.sph(0.05,10,8), ceramic([0xe86a3a,0xf8d040,0xc83a3a,0x9ac850][i]), -0.4+i*0.04,0.78,0.02*(i%2),g);
    anim(g,(t)=>{ for (const q of hang) q.h.rotation.z=Math.sin(t*1.1+q.ph)*0.05; }); },
  spicerack(g){ const W=woodMat(0xa8754a), Wd=woodMat(0x8b5e3a);
    mk(G.box(0.7,0.06,0.36), Wd, 0,0.03,0,g); for (const x of [-0.34,0.34]) mk(G.box(0.03,0.82,0.32), W, x,0.44,-0.02,g);
    for (let s=0;s<3;s++){ const y=0.08+s*0.26, z=0.08-s*0.08; mk(G.box(0.66,0.025,0.16), W, 0,y,z,g); mk(G.box(0.66,0.05,0.012), W, 0,y+0.03,z+0.08,g);
      for (let i=0;i<5;i++) jar(g, -0.26+i*0.13, y+0.013, z, [0xc83a2a,0xe8a030,0x7a9a3a,0x8a5a3a,0xf0d040,0xd8703a,0x5a3a2a][(i+s*2)%7], 0.1, 0.035, [0xc8a070,0x3a2e26][i%2]); }
    mk(G.box(0.7,0.04,0.04), Wd, 0,0.86,-0.16,g);
    mk(lathe([[0,0],[0.07,0],[0.09,0.04],[0.085,0.1],[0.07,0.1],[0.06,0.03],[0,0.03]],20), shellMat(0x9a948a,{roughness:0.9,clearcoat:0}), 0.22,0.06,0.13,g);
    const ps=mk(G.cap(0.018,0.12,4,8), shellMat(0x9a948a,{roughness:0.9,clearcoat:0}), 0.25,0.18,0.13,g); ps.rotation.z=-0.5; },
  kisland(g){ const P=woodMat(0x8a6a4a), Pl=woodMat(0xc99a6a);
    for (const x of [-0.72,0.72]) for (const z of [-0.3,0.18]) turned(g, x,z, 0.86, P, 0.045);
    mk(G.box(1.5,0.12,0.56), P, 0,0.8,-0.06,g); mk(G.box(1.46,0.04,0.52), Pl, 0,0.18,-0.06,g);
    mk(G.box(1.7,0.07,0.86), blockMat(), 0,0.895,0,g);
    for (let i=0;i<3;i++){ const b=mk(G.box(0.36,0.2,0.36), rattanMat(0xc89a5a), -0.46+i*0.46,0.3,-0.06,g); void b; }
    for (let i=0;i<2;i++){ const tw=mk(G.box(0.34,0.03,0.22), fabricMat([0xf8f0e4,0xd85a4a][i],'check',[0x6a9ac8,0xf8f0e4][i]), -0.46+i*0.46,0.43+i*0.03,-0.06,g); tw.rotation.y=i*0.3-0.1; }
    mk(lathe([[0,0],[0.08,0],[0.2,0.05],[0.23,0.12],[0.23,0.13]],24), woodMat(0xd8a870), 0.4,0.93,0.05,g);
    for (const [x,z] of [[0.36,0.04],[0.44,0.0],[0.4,0.1],[0.46,0.09],[0.33,0.11]]){ const l=mk(G.sph(0.05,12,10), ceramic(0xf8e040), x,1.02,z,g); l.scale.set(1.25,1,1); }
    const bd=mk(G.box(0.4,0.03,0.28), woodMat(0xd8a870), -0.3,0.945,0.1,g); bd.rotation.y=-0.2;
    for (let i=0;i<4;i++){ const c=mk(CYL(0.035,0.035,0.012,14), ceramic(0xe8f0c8), -0.36+i*0.05,0.97,0.08+i*0.02,g); void c; }
    const kn=mk(G.box(0.2,0.008,0.035), chrome(), -0.18,0.968,0.14,g); kn.rotation.y=-0.4; mk(G.box(0.1,0.02,0.03), woodMat(0x3a2e26), -0.06,0.968,0.19,g).rotation.y=-0.4; },
  kstool(g){ const W=woodMat(0x8b5e3a);
    for (let i=0;i<4;i++){ const a=i/4*TAU+0.78; const l=mk(CYL(0.03,0.025,0.72,10), W, Math.cos(a)*0.16,0.36,Math.sin(a)*0.16,g); l.rotation.set(Math.sin(a)*0.08,0,-Math.cos(a)*0.08); }
    mk(G.tor(0.17,0.016,6,24), W, 0,0.28,0,g).rotation.x=Math.PI/2;
    mk(CYL(0.21,0.2,0.05,24), woodMat(0xa8754a), 0,0.74,0,g);
    const cu=pad(g, 0.36,0.06,0.36, fabricMat(0xd85a4a,'check',0xf8f0e4), 0,0.79,0, 0.03); cu.scale.set(1,1,1);
    for (const s of [-1,1]) mk(G.tor(0.015,0.004,4,8), M(0xd85a4a), s*0.1,0.76,-0.18,g); },
  kitchentable(g){ const W=woodMat(0xa8754a), Wd=woodMat(0x7a5232);
    for (const x of [-0.78,0.78]) for (const z of [-0.36,0.36]) turned(g, x,z, 0.72, woodMat(0xf2e8d4), 0.045);
    mk(G.box(1.6,0.1,0.74), woodMat(0xf2e8d4), 0,0.68,0,g);
    for (let i=0;i<5;i++) mk(G.box(1.8,0.05,0.18), i%2?W:woodMat(0xb8865a), 0,0.75,-0.36+i*0.18,g);
    mk(G.box(1.5,0.006,0.3), fabricMat(0xf0e4d0,'flower',0xc86a7a), 0,0.778,0,g);
    mk(lathe([[0,0],[0.07,0],[0.1,0.08],[0.08,0.2],[0.05,0.24],[0.06,0.26]],20), ceramic(0x6a9ac8), 0,0.78,0,g); mk(G.tor(0.05,0.012,6,12,Math.PI), ceramic(0x6a9ac8), 0.08,0.92,0,g).rotation.z=-Math.PI/2;
    for (let i=0;i<7;i++){ const st=new THREE.Group(); st.position.set(0,1.02,0); st.rotation.set(Math.cos(i*0.9)*0.35,0,Math.sin(i*0.9)*0.35); g.add(st); mk(CYL(0.005,0.005,0.24,4), M(0x4f8a3a), 0,0.06,0,st); const f=mk(G.sph(0.035,10,8), ceramic([0xf8f0a0,0xf8a0b0,0xffffff,0xc8a0f0][i%4]), 0,0.19,0,st); f.scale.y=0.7; }
    for (const s of [-1,1]){ plate(g, s*0.55,0.79,0.12, 0xfaf6ee, 0xd85a6a, 0.12); const cu=mk(lathe([[0,0],[0.035,0],[0.045,0.07],[0.047,0.08]],14), ceramic(0xfaf6ee), s*0.55+0.18*s,0.78,-0.05,g); void cu; } },
  kchair(g){ const W=woodMat(0x8b5e3a), Wl=woodMat(0xa8754a);
    for (const [x,z] of [[0.2,0.18],[-0.2,0.18],[0.2,-0.18],[-0.2,-0.18]]){ const l=mk(CYL(0.025,0.02,0.46,10), W, x,0.23,z,g); l.rotation.set(-z*0.25,0,x*0.25); }
    for (const z of [0.15,-0.15]) mk(CYL(0.012,0.012,0.42,6), W, 0,0.14,z,g).rotation.z=Math.PI/2;
    const seat=mk(CYL(0.26,0.26,0.05,28), Wl, 0,0.46,0,g); seat.scale.z=0.92;
    mk(tube([[-0.22,0.48,-0.16],[-0.24,0.8,-0.22],[-0.12,0.98,-0.26],[0.12,0.98,-0.26],[0.24,0.8,-0.22],[0.22,0.48,-0.16]],0.022,30,8), W, 0,0,0,g);
    for (let i=0;i<5;i++){ const x=-0.14+i*0.07; mk(tube([[x,0.48,-0.18],[x*1.05,0.75,-0.23],[x*1.1,0.96,-0.26]],0.011,10,6), Wl, 0,0,0,g); }
    const cu=pad(g, 0.4,0.05,0.38, fabricMat(0xe8c868,'check',0xfaf4e8), 0,0.51,0.02, 0.022); void cu; },
  churn(g){ const W=woodMat(0xc99a6a), I=iron();
    mk(lathe([[0,0],[0.2,0],[0.21,0.05],[0.18,0.7],[0.16,0.74],[0,0.74]],28), W, 0,0,0,g);
    for (let i=0;i<16;i++){ const a=i/16*TAU; const st=mk(G.box(0.008,0.7,0.006), woodMat(0x8b5e3a), Math.cos(a)*0.196,0.36,Math.sin(a)*0.196,g); st.rotation.y=-a; st.rotation.z=Math.cos(a)*0.03; }
    for (const y of [0.1,0.62]) mk(G.tor(y<0.5?0.205:0.175,0.012,6,32), I, 0,y,0,g).rotation.x=Math.PI/2;
    mk(CYL(0.17,0.17,0.04,24), woodMat(0xa8754a), 0,0.76,0,g);
    const dash=new THREE.Group(); g.add(dash); mk(CYL(0.018,0.018,0.6,8), woodMat(0xe8c99a), 0,1.0,0,dash); mk(G.sph(0.03,10,8), woodMat(0xe8c99a), 0,1.3,0,dash);
    const spill=mk(G.sph(0.03,10,8), ceramic(0xfaf0c8), 0.1,0.78,0.06,g); spill.scale.y=0.4;
    anim(g,(t)=>{ const k=Math.sin(t*2.2); dash.position.y=k*0.06; spill.scale.set(1+Math.max(0,-k)*0.2,0.4,1); }); },

  /* ---------------- Living room ---------------- */
  sofa(g){ const F=fabricMat(0x5a9aa0,'plain'), Fd=fabricMat(0x4a8088,'plain'), Wd=woodMat(0x5a3a28);
    for (const x of [-0.92,0.92]) for (const z of [-0.32,0.32]) mk(lathe([[0,0],[0.03,0],[0.045,0.08],[0.04,0.12],[0,0.12]],12), Wd, x,0,z,g);
    pad(g, 2.0,0.26,0.86, Fd, 0,0.24,0, 0.08);
    for (let i=0;i<3;i++) pad(g, 0.56,0.14,0.62, F, -0.58+i*0.58,0.43,0.08, 0.07);
    pad(g, 1.84,0.5,0.26, Fd, 0,0.62,-0.32, 0.12);
    for (let i=0;i<3;i++){ const b=pad(g, 0.56,0.44,0.2, F, -0.58+i*0.58,0.68,-0.2, 0.1); b.rotation.x=-0.14; }
    for (const s of [-1,1]){ pad(g, 0.2,0.5,0.86, Fd, s*0.95,0.48,0, 0.09); const roll=mk(CYL(0.12,0.12,0.86,20), F, s*0.97,0.72,0,g); roll.rotation.x=Math.PI/2; }
    pillow(g, -0.68,0.66,-0.04, fabricMat(0xf2d8a8,'flower',0xd86a5a), 0.36, 0.35); pillow(g, 0.7,0.66,-0.04, knit(0xf8f0e0,0xd8a060,6), 0.34, -0.3);
    const thr=pad(g, 0.5,0.03,0.7, knit(0xe86a5a,0xf8d8b0,8), 0.95,0.62,0.12, 0.012); thr.rotation.set(0,0,-0.9); },
  loveseat(g){ const F=fabricMat(0xf2d8c0,'flower',0xd87a8a), Fs=fabricMat(0xe8c8b0,'plain'), Wd=woodMat(0x6a4a3a);
    for (const x of [-0.58,0.58]) for (const z of [-0.3,0.3]) turned(g, x,z, 0.14, Wd, 0.035);
    pad(g, 1.4,0.26,0.8, F, 0,0.26,0, 0.07);
    for (let i=0;i<10;i++){ const p=mk(G.box(0.14,0.12,0.02), Fs, -0.63+i*0.14,0.16,0.405,g); p.rotation.x=0.05; }
    for (const s of [-1,1]) pad(g, 0.6,0.13,0.58, F, s*0.31,0.43,0.07, 0.065);
    const back=mk(G.sph(0.7,28,16,0,TAU,0,Math.PI/2), F, 0,0.42,-0.3,g); back.scale.set(1,0.62,0.22);
    for (const s of [-1,1]){ pad(g, 0.16,0.38,0.8, F, s*0.67,0.48,0, 0.08); const r=mk(CYL(0.1,0.1,0.8,18), F, s*0.7,0.68,0,g); r.rotation.x=Math.PI/2; }
    pillow(g, 0,0.62,-0.1, fabricMat(0xc86a7a,'plain'), 0.32, 0, -0.2);
    mk(G.sph(0.04,10,8), ceramic(0xfaf4ea), 0,0.62,-0.035,g).scale.z=0.4; },
  chesterfield(g){ const L=leather(0x7a3a22), Ld=leather(0x5e2a18), Wd=woodMat(0x3a2e26), B=brass();
    for (const x of [-0.9,0.9]) for (const z of [-0.32,0.32]) mk(lathe([[0,0],[0.035,0],[0.05,0.06],[0.045,0.1],[0,0.1]],14), Wd, x,0,z,g);
    pad(g, 2.0,0.3,0.86, Ld, 0,0.25,0, 0.05);
    for (let i=0;i<3;i++) pad(g, 0.55,0.13,0.62, L, -0.57+i*0.57,0.45,0.09, 0.055);
    pad(g, 2.0,0.52,0.22, L, 0,0.66,-0.32, 0.08);
    for (let r=0;r<2;r++) for (let i=0;i<9;i++){ const x=-0.8+i*0.2+(r%2)*0.1; if (r===1 && i===8) continue; const y=0.58+r*0.16; mk(G.sph(0.018,8,6), Ld, x,y,-0.205,g); }
    for (const s of [-1,1]){ pad(g, 0.2,0.52,0.86, L, s*0.95,0.5,0, 0.06); const roll=mk(CYL(0.15,0.15,0.88,22), L, s*0.99,0.74,0,g); roll.rotation.x=Math.PI/2;
      const face=mk(CYL(0.15,0.15,0.01,22), Ld, s*0.99,0.74,0.445,g); face.rotation.x=Math.PI/2;
      for (let i=0;i<12;i++) mk(G.sph(0.012,6,5), B, s*0.99,0.74+Math.sin(i/12*TAU)*0.12,0.45+0.0,g).position.x=s*0.99+Math.cos(i/12*TAU)*0.12; }
    for (let i=0;i<20;i++) mk(G.sph(0.012,6,5), B, -0.94+i*0.099,0.12,0.435,g);
    pillow(g, 0.62,0.66,-0.08, plaidMat(0x2a4a3a,0xb83a2a,0xf2d080), 0.34, -0.3); },
  recliner(g){ const F=fabricMat(0x9a7a5a,'plain'), Fd=fabricMat(0x84664a,'plain');
    pad(g, 1.0,0.34,0.84, Fd, 0,0.24,0, 0.1);
    pad(g, 0.68,0.18,0.66, F, 0,0.46,0.06, 0.09);
    const back=pad(g, 0.78,0.78,0.3, F, 0,0.86,-0.32, 0.14); back.rotation.x=-0.28;
    pad(g, 0.6,0.22,0.2, Fd, 0,1.12,-0.38, 0.1).rotation.x=-0.28;
    for (const s of [-1,1]) pad(g, 0.2,0.4,0.84, F, s*0.44,0.5,0.02, 0.1);
    const fr=new THREE.Group(); fr.position.set(0,0.38,0.42); fr.rotation.x=-1.25; g.add(fr); pad(fr, 0.6,0.42,0.14, F, 0,-0.22,0.02, 0.07);
    for (const s of [-1,1]) mk(G.box(0.02,0.32,0.04), iron(), s*0.24,-0.16,-0.06,fr);
    const lv=new THREE.Group(); lv.position.set(0.55,0.4,0.18); g.add(lv); mk(G.box(0.02,0.14,0.03), woodMat(0x5a3a28), 0,0.07,0,lv); lv.rotation.x=0.4;
    pad(g, 0.24,0.03,0.5, knit(0x6aa07a,0xf2e2c0,9), -0.44,0.715,0.04, 0.012); pad(g, 0.03,0.3,0.5, knit(0x6aa07a,0xf2e2c0,9), -0.555,0.56,0.04, 0.012);
    for (const x of [-0.36,0.36]) for (const z of [-0.3,0.3]) mk(G.cyl(0.04,0.035,0.08,10), woodMat(0x3a2e26), x,0.04,z,g); },
  wingback(g){ const F=plaidMat(0x3a5a4a,0xc8a060,0xb83a2a), Fd=fabricMat(0x34503f,'plain'), Wd=woodMat(0x4a3a30);
    for (const [x,z] of [[0.34,0.3],[-0.34,0.3]]){ const l=mk(tube([[x,0.32,z],[x*1.04,0.18,z+0.04],[x*0.98,0.0,z+0.02]],0.03,10,8), Wd, 0,0,0,g); void l; mk(G.sph(0.03,8,6), Wd, x*0.98,0.01,z+0.02,g); }
    for (const [x,z] of [[0.34,-0.3],[-0.34,-0.3]]) mk(CYL(0.03,0.025,0.32,8), Wd, x,0.16,z,g);
    pad(g, 0.84,0.18,0.76, Fd, 0,0.32,0, 0.05); pad(g, 0.7,0.12,0.6, F, 0,0.46,0.06, 0.06);
    const back=pad(g, 0.78,0.98,0.16, F, 0,0.94,-0.32, 0.07); back.rotation.x=-0.08; const cr=pad(g, 0.56,0.14,0.16, F, 0,1.44,-0.36, 0.07); cr.rotation.x=-0.08;
    for (const s of [-1,1]){ const w=pad(g, 0.1,0.62,0.4, F, s*0.38,1.02,-0.16, 0.05); w.rotation.y=s*0.35; pad(g, 0.14,0.24,0.66, F, s*0.38,0.52,0.04, 0.06); const r=mk(CYL(0.08,0.08,0.62,16), F, s*0.4,0.66,0.06,g); r.rotation.x=Math.PI/2; }
    pillow(g, 0,0.72,-0.16, fabricMat(0xf2e2c0,'plain'), 0.3, 0, -0.15); },
  clubchair(g){ const L=leather(0xa8683a), Ld=leather(0x8a5430), B=brass(), gap=1.0, R=0.46;
    mk(G.cyl(R,R+0.02,0.3,40), Ld, 0,0.2,0,g).scale.z=0.92;
    const wall=mk(CYL(R,R,0.5,40,1,true,gap,TAU-2*gap), L, 0,0.6,0,g); wall.material=L.clone(); wall.material.side=THREE.DoubleSide; wall.scale.z=0.92; wall.receiveShadow=false;
    const inner=mk(CYL(R-0.1,R-0.1,0.5,40,1,true,gap,TAU-2*gap), Ld, 0,0.6,0,g); inner.material=Ld.clone(); inner.material.side=THREE.DoubleSide; inner.scale.z=0.92; inner.receiveShadow=false; inner.castShadow=false;
    const arc=[]; for (let i=0;i<=24;i++){ const t=gap+i/24*(TAU-2*gap); arc.push([Math.sin(t)*(R-0.05), 0.86-Math.max(0,Math.cos(t))*0.16, Math.cos(t)*(R-0.05)*0.92]); }
    mk(tube(arc,0.075,48,12), L, 0,0,0,g);
    pad(g, 0.68,0.16,0.62, L, 0,0.42,0.06, 0.07); pillow(g, 0,0.66,-0.26, leather(0xc8884a), 0.36, 0, -0.2);
    for (let i=0;i<24;i++){ const t=gap*0.6+i/23*(TAU-1.2*gap); mk(G.sph(0.012,6,5), B, Math.sin(t)*(R+0.015),0.1,Math.cos(t)*(R+0.015)*0.92,g); }
    for (const x of [-0.3,0.3]) for (const z of [-0.3,0.3]) mk(G.sph(0.04,10,8), woodMat(0x3a2e26), x,0.03,z,g); },
  chaise(g){ const V=velvet(0xc86a7a), Vd=velvet(0xa8556a), Wd=woodMat(0x4a3028), Gd=shellMat(0xe8b84a,{ metalness:0.9, roughness:0.25 });
    for (const [x,z] of [[0.3,0.7],[-0.3,0.7],[0.3,-0.7],[-0.3,-0.7]]){ const l=mk(tube([[x,0.22,z],[x*1.1,0.1,z*1.03],[x*1.05,0,z*1.02]],0.028,10,8), Wd, 0,0,0,g); void l; }
    pad(g, 0.72,0.14,1.7, Wd, 0,0.26,0, 0.04);
    pad(g, 0.66,0.16,1.64, V, 0,0.4,0.02, 0.07);
    const back=new THREE.Group(); back.position.set(0,0.4,-0.72); g.add(back);
    const bk=pad(back, 0.7,0.62,0.18, V, 0,0.34,0.02, 0.08); bk.rotation.x=-0.35;
    const sc=mk(CYL(0.13,0.13,0.72,22), Vd, 0,0.66,-0.06,back); sc.rotation.z=Math.PI/2;
    for (const s of [-1,1]){ const sw=mk(G.tor(0.09,0.02,8,20,Math.PI*1.5), Gd, s*0.37,0.66,-0.06,back); sw.rotation.y=Math.PI/2; }
    const side=pad(g, 0.08,0.26,0.9, Vd, -0.36,0.58,-0.3, 0.04); void side;
    for (let i=0;i<6;i++) mk(G.sph(0.016,8,6), Gd, -0.37,0.38,-0.68+i*0.17,g);
    const bol=mk(CYL(0.1,0.1,0.56,20), fabricMat(0xf2e2c8,'plain'), 0,0.6,-0.5,g); bol.rotation.z=Math.PI/2; for (const s of [-1,1]){ const ts=mk(G.cone(0.04,0.1,8), Gd, s*0.32,0.6,-0.5,g); ts.rotation.z=s*Math.PI/2; } },
  daybed(g){ const R=rattanMat(0xd8b07a), Rw=woodMat(0xc89a6a), F=fabricMat(0xf4ecdc,'plain');
    for (const x of [-0.95,0.95]) for (const z of [-0.42,0.42]) mk(CYL(0.04,0.035,0.24,10), Rw, x,0.12,z,g);
    pad(g, 2.0,0.16,0.94, Rw, 0,0.3,0, 0.04);
    const bk=mk(G.box(1.96,0.62,0.04), R, 0,0.68,-0.45,g); void bk; mk(CYL(0.035,0.035,2.0,10), Rw, 0,1.0,-0.45,g).rotation.z=Math.PI/2;
    for (const s of [-1,1]){ const arm=mk(CYL(0.45,0.45,0.04,24,1,false,0,Math.PI), R, s*0.99,0.38,0,g); arm.rotation.z=Math.PI/2;
      const top=mk(tube([[s*0.99,0.38,-0.45],[s*0.99,0.7,-0.3],[s*0.99,0.82,0],[s*0.99,0.7,0.3],[s*0.99,0.38,0.45]],0.03,24,8), Rw, 0,0,0,g); void top; }
    pad(g, 1.84,0.16,0.84, F, 0,0.46,0.02, 0.07);
    for (const s of [-1,1]){ const bo=mk(CYL(0.12,0.12,0.7,20), fabricMat(0x6a9ab0,'plain'), s*0.74,0.66,0.02,g); bo.rotation.x=Math.PI/2; }
    for (let i=0;i<3;i++) pillow(g, -0.4+i*0.4,0.72,-0.3, [fabricMat(0xe8a060,'plain'), fabricMat(0xf4ecdc,'check',0x6a9ab0), fabricMat(0x6a9ab0,'flower',0xf4ecdc)][i], 0.38, 0, -0.2);
    const thr=pad(g, 0.5,0.025,0.86, knit(0xe8d0a8,0xc86a4a,7), 0.3,0.555,0.04, 0.01); void thr; },
  sunlounger(g){ const W=woodMat(0xb8885a), Wd=woodMat(0x8b5e3a), S=stripeMat(0x3a8ab8,0xf8f4ec,8);
    for (const s of [-1,1]){ mk(G.box(0.05,0.08,1.9), Wd, s*0.3,0.3,0,g); for (const z of [-0.8,0.8]) mk(G.box(0.05,0.3,0.06), Wd, s*0.3,0.15,z,g); }
    for (let i=0;i<10;i++) mk(G.box(0.62,0.025,0.08), W, 0,0.35,0.86-i*0.12,g);
    for (const s of [-1,1]){ const wh=mk(CYL(0.08,0.08,0.04,16), M(0x3a3a3a), s*0.34,0.08,0.85,g); wh.rotation.z=Math.PI/2; }
    const bk=new THREE.Group(); bk.position.set(0,0.36,-0.32); bk.rotation.x=0.95; g.add(bk);
    for (const s of [-1,1]) mk(G.box(0.04,0.04,0.66), Wd, s*0.28,0,-0.33,bk); for (let i=0;i<6;i++) mk(G.box(0.56,0.02,0.08), W, 0,0.02,-0.06-i*0.11,bk);
    pad(bk, 0.54,0.06,0.62, S, 0,0.06,-0.33, 0.03);
    for (const s of [-1,1]){ const pr=mk(G.box(0.03,0.5,0.03), Wd, s*0.24,0.5,-0.62,g); pr.rotation.x=-0.35; }
    pad(g, 0.54,0.06,1.12, S, 0,0.39,0.28, 0.03);
    const pl=mk(CYL(0.09,0.09,0.46,18), fabricMat(0xf8f4ec,'plain'), 0,0.15,-0.56,bk); pl.rotation.z=Math.PI/2;
    const tw=pad(g, 0.36,0.03,0.24, fabricMat(0xf8d040,'plain'), 0.08,0.43,0.65, 0.012); tw.rotation.y=0.2; },
  deckchair(g){ const W=woodMat(0xc99a6a), S=stripeMat(0xe86a5a,0xf8f0e4,6);
    for (const s of [-1,1]){ const a=mk(G.box(0.04,1.15,0.04), W, s*0.3,0.52,-0.12,g); a.rotation.x=0.62; const b=mk(G.box(0.04,0.82,0.04), W, s*0.34,0.38,0.1,g); b.rotation.x=-0.55;
      const c=mk(G.box(0.04,0.04,0.5), W, s*0.32,0.48,0.06,g); void c; }
    for (const [y,z] of [[0.02,0.33],[0.98,-0.46],[0.14,-0.34],[0.62,0.34]]) mk(CYL(0.018,0.018,0.66,8), W, 0,y,z,g).rotation.z=Math.PI/2;
    const pts=[]; for (let i=0;i<=12;i++){ const k=i/12; pts.push(V3(0, 0.98-k*0.62+Math.sin(k*Math.PI)*-0.06, -0.46+k*0.72-Math.sin(k*Math.PI)*0.0)); }
    pts.push(V3(0,0.4,0.32)); const cv=new THREE.CatmullRomCurve3(pts);
    const n=24, pos=[], uv=[], idx=[]; for (let i=0;i<=n;i++){ const p=cv.getPoint(i/n); for (const s of [-1,1]){ pos.push(s*0.29,p.y,p.z); uv.push(s>0?1:0, i/n); } }
    for (let i=0;i<n;i++){ const a=i*2; idx.push(a,a+1,a+2, a+1,a+3,a+2); }
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); geo.setIndex(idx); geo.computeVertexNormals();
    const sling=mk(geo, S, 0,0,0,g); void sling; },
  adirondack(g){ const W=woodMat(0xe8e0d0), Wd=woodMat(0xc8c0b0);
    for (const s of [-1,1]){ const r=mk(G.box(0.05,0.08,0.9), W, s*0.32,0.28,0.02,g); r.rotation.x=0.18; mk(G.box(0.05,0.62,0.06), W, s*0.32,0.31,0.36,g); mk(G.box(0.05,0.36,0.06), W, s*0.32,0.18,-0.3,g);
      mk(G.box(0.16,0.03,0.78), W, s*0.36,0.64,0.04,g); }
    for (let i=0;i<6;i++) mk(G.box(0.62,0.025,0.08), Wd, 0,0.34-i*0.022,0.34-i*0.11,g);
    const bk=new THREE.Group(); bk.position.set(0,0.24,-0.34); bk.rotation.x=-0.42; g.add(bk);
    for (let i=0;i<7;i++){ const x=-0.27+i*0.09, h=0.82+Math.cos((i-3)/3*1.2)*0.22; const sl=mk(G.box(0.075,h,0.025), W, x*1.0,h/2,0,bk); sl.rotation.z=-x*0.18; const tp=mk(CYL(0.0375,0.0375,0.025,10,1,false,0,Math.PI), W, x-Math.sin(-x*0.18)*h, h, 0, bk); tp.rotation.set(Math.PI/2,0,-x*0.18); }
    mk(G.box(0.62,0.05,0.03), Wd, 0,0.42,-0.02,bk); mk(G.box(0.7,0.05,0.03), Wd, 0,0.8,-0.02,bk);
    const pil=pillow(g, 0,0.62,-0.42, fabricMat(0x3a8ab8,'check',0xf8f4ec), 0.34, 0, -0.42); void pil; },
  beanbag(g){ const C=velvet(0xd8803a); const p=new THREE.Group(); g.add(p);
    const b=mk(G.sph(0.55,32,22), C, 0,0.27,0.02,p); b.scale.set(1,0.5,1);
    const bk=mk(G.sph(0.42,28,18), C, 0,0.56,-0.26,p); bk.scale.set(1.15,1.05,0.75);
    const dip=mk(G.sph(0.36,24,14), velvet(0xc87430), 0,0.43,0.1,p); dip.scale.set(1,0.2,0.85);
    mk(G.tor(0.04,0.01,6,12), M(0xb86a2a), 0,0.64,-0.48,p).rotation.x=0.4;
    anim(g,(t)=>{ const k=Math.sin(t*1.1)*0.02; p.scale.set(1+k,1-k,1+k); }); },
  pouf(g){ const L=leather(0xc8884a), Th=M(0xf2e2c0,{roughness:1});
    const b=mk(G.sph(0.32,28,18), L, 0,0.22,0,g); b.scale.set(1,0.68,1);
    for (let i=0;i<12;i++){ const a=i/12*TAU; const st=mk(G.tor(0.32,0.004,4,30,Math.PI*0.8), Th, 0,0.22,0,g); st.rotation.set(0,a,Math.PI/2); st.scale.set(0.68,1,1); }
    const tp=mk(G.cyl(0.12,0.12,0.012,24), leather(0xa86a34), 0,0.44,0,g); void tp;
    for (let i=0;i<8;i++){ const a=i/8*TAU; mk(G.sph(0.03,8,6), leather(0xa86a34), Math.cos(a)*0.08,0.445,Math.sin(a)*0.08,g).scale.y=0.3; } },
  coffeetable(g){ const W=woodMat(0x8b5e3a), Wl=woodMat(0xa8754a);
    for (const x of [-0.5,0.5]) for (const z of [-0.24,0.24]) turned(g, x,z, 0.4, W, 0.035);
    const top=mk(G.cyl(0.62,0.62,0.06,40), Wl, 0,0.42,0,g); top.scale.z=0.55; const rim=mk(G.tor(0.62,0.02,6,40), W, 0,0.42,0,g); rim.rotation.x=Math.PI/2; rim.scale.y=0.55;
    const sh=mk(G.box(1.0,0.03,0.44), W, 0,0.12,0,g); void sh;
    for (let i=0;i<3;i++){ const b=mk(G.box(0.3-i*0.03,0.045,0.22-i*0.02), shellMat([0x2a4a8a,0xb83a3a,0x3a7a4a][i],{roughness:0.55,clearcoat:0.4}), -0.3,0.16+i*0.045,0,g); b.rotation.y=i*0.15-0.1; }
    for (let i=0;i<2;i++){ const b=mk(G.box(0.28,0.04,0.2), shellMat([0xd8a030,0x6a3a7a][i],{roughness:0.55,clearcoat:0.4}), -0.25,0.47+i*0.04,0.04,g); b.rotation.y=0.3+i*0.25; }
    const mug=new THREE.Group(); mug.position.set(0.2,0.45,0.06); g.add(mug); mk(CYL(0.045,0.04,0.1,16), ceramic(0xf8c8a8), 0,0.05,0,mug); mk(G.tor(0.03,0.008,6,12), ceramic(0xf8c8a8), 0.05,0.05,0,mug); quiet(mk(CYL(0.04,0.04,0.005,16), ceramic(0x6a3a22), 0,0.095,0,mug));
    steam(g, 3, 0.2,0.56,0.06, { r:0.022, h:0.3, speed:0.45, op:0.25 });
    mk(lathe([[0,0],[0.05,0],[0.06,0.08],[0.05,0.09]],16), ceramic(0xe8e0d0), 0.42,0.45,-0.08,g); for (let i=0;i<5;i++){ const l=mk(G.sph(0.03,8,6), M(0x6aae5a), 0.42+Math.cos(i*1.25)*0.03,0.57,-0.08+Math.sin(i*1.25)*0.03,g); l.scale.set(0.8,0.5,0.8); } },
});
