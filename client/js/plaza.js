// The town plaza: a paved circle of cut stone with a compass medallion in the middle and a raised curb around it,
// the fountain the town hall puts in the middle (small with the Town Hall, two-tiered with the Grand Town Hall),
// and the holiday tree that takes the fountain's place from December 1 to January 6, dressed a little more each day.
// Everything is local to the plaza center, ground at y 0.
import * as THREE from 'three';
import { TAU, mulberry32 } from './util.js';
import { M, mk, G, glowMat, addGlow } from './models.js';

export const PLAZA_R = 4.85;      // outer edge of the curb
const PAVE_R0 = 1.25, PAVE_R1 = 4.42, CURB_R0 = 4.48, CURB_R1 = PLAZA_R;
const anim=(g,fn)=>{ (g.userData.anims ||= []).push(fn); };
const quiet=m=>{ m.castShadow=false; return m; };

const TEX=new Map(); const once=(k,f)=>{ if (!TEX.has(k)) TEX.set(k,f()); return TEX.get(k); };
function canvasTex(w,h,draw){ const cv=document.createElement('canvas'); cv.width=w; cv.height=h; draw(cv.getContext('2d'),w,h); const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; }
// fine grain for the cut stone (instance colors tint it)
const grainTex=()=>once('grain', ()=>canvasTex(128,128,(x,W,H)=>{ const r=mulberry32(5); x.fillStyle='#e8e4dc'; x.fillRect(0,0,W,H);
  for (let i=0;i<1400;i++){ const v=200+Math.floor(r()*50); x.fillStyle=`rgba(${v},${v-4},${v-10},${0.25+r()*0.4})`; x.fillRect(r()*W, r()*H, 1+r()*2, 1+r()*2); }
  for (let i=0;i<6;i++){ x.strokeStyle='rgba(150,140,125,.18)'; x.lineWidth=0.6; x.beginPath(); let px=r()*W, py=r()*H; x.moveTo(px,py); for (let k=0;k<5;k++){ px+=(r()-0.5)*30; py+=(r()-0.5)*30; x.lineTo(px,py); } x.stroke(); } }));
const stoneMat=()=>once('pave', ()=>new THREE.MeshStandardMaterial({ color:0xffffff, roughness:0.82, map:grainTex() }));

// an annular sector, beveled, lying flat (top at y = h)
function sectorGeo(r0, r1, th, h, bevel=0.018){
  const s=new THREE.Shape(), n=Math.max(3, Math.ceil(th*r1/0.12));
  for (let i=0;i<=n;i++){ const a=-th/2+th*i/n; const x=Math.cos(a)*r1, y=Math.sin(a)*r1; if (i===0) s.moveTo(x,y); else s.lineTo(x,y); }
  for (let i=n;i>=0;i--){ const a=-th/2+th*i/n; s.lineTo(Math.cos(a)*r0, Math.sin(a)*r0); }
  const g=new THREE.ExtrudeGeometry(s, { depth:Math.max(0.01,h-bevel*2), bevelEnabled:true, bevelThickness:bevel, bevelSize:bevel, bevelSegments:2, curveSegments:4 });
  g.rotateX(-Math.PI/2); g.translate(0, bevel, 0);   // extruded along +y, sitting on y 0
  // planar uvs from x/z so the grain doesn't stretch
  const p=g.attributes.position, uv=g.attributes.uv; for (let i=0;i<p.count;i++) uv.setXY(i, p.getX(i)*0.9, p.getZ(i)*0.9);
  g.computeVertexNormals(); return g; }

// the compass rose set into the middle of the plaza
const roseTex=()=>once('rose', ()=>canvasTex(512,512,(x,W,H)=>{ const c=W/2, R=W/2;
  x.fillStyle='#cfc6b4'; x.fillRect(0,0,W,H);
  const ring=(r,col)=>{ x.beginPath(); x.arc(c,c,r,0,TAU); x.fillStyle=col; x.fill(); };
  ring(R*0.98,'#9c8f7a'); ring(R*0.9,'#e4dccb'); ring(R*0.86,'#b8a98e'); ring(R*0.8,'#ebe4d5');
  // little tesserae around the band
  for (let i=0;i<72;i++){ const a=i/72*TAU; x.save(); x.translate(c+Math.cos(a)*R*0.94, c+Math.sin(a)*R*0.94); x.rotate(a); x.fillStyle=i%2?'#8a7c66':'#c9bba0'; x.fillRect(-6,-5,12,10); x.restore(); }
  const star=(n, r1, r2, col, rot=0)=>{ x.beginPath(); for (let i=0;i<n*2;i++){ const a=rot+i/(n*2)*TAU-Math.PI/2, r=i%2?r2:r1; const px=c+Math.cos(a)*r, py=c+Math.sin(a)*r; if(i) x.lineTo(px,py); else x.moveTo(px,py); } x.closePath(); x.fillStyle=col; x.fill(); };
  star(8, R*0.62, R*0.18, '#a89a82', Math.PI/8);
  star(4, R*0.76, R*0.16, '#5f6e78');
  // shade one side of each point so the rose reads as raised
  for (let i=0;i<4;i++){ const a=i/4*TAU-Math.PI/2; x.beginPath(); x.moveTo(c,c); x.lineTo(c+Math.cos(a)*R*0.76, c+Math.sin(a)*R*0.76); x.lineTo(c+Math.cos(a+Math.PI/4)*R*0.16, c+Math.sin(a+Math.PI/4)*R*0.16); x.closePath(); x.fillStyle='#3f4c56'; x.fill(); }
  ring(R*0.12,'#c8a050'); ring(R*0.07,'#e8cf88'); }));

export function buildPlazaPaving(seed=1){
  const g=new THREE.Group(), r=mulberry32(seed), dm=new THREE.Object3D(), col=new THREE.Color();
  // grout bed under the stones (hides the grass)
  const bed=mk(new THREE.CylinderGeometry(CURB_R1+0.02, CURB_R1+0.06, 0.05, 72), M(0x8e8676,{ roughness:0.95 }), 0,0.0,0,g); bed.castShadow=false;
  // the medallion
  const med=mk(new THREE.CylinderGeometry(PAVE_R0-0.03, PAVE_R0-0.03, 0.07, 64), [M(0xb8ab94), new THREE.MeshStandardMaterial({ map:roseTex(), roughness:0.6 }), M(0xb8ab94)], 0,0.035,0,g); med.castShadow=false;
  { const uv=med.geometry.attributes.uv, p=med.geometry.attributes.position; for (let i=0;i<p.count;i++) if (p.getY(i)>0.03) uv.setXY(i, p.getX(i)/(2*(PAVE_R0-0.03))+0.5, -p.getZ(i)/(2*(PAVE_R0-0.03))+0.5); }
  const rimG=new THREE.TorusGeometry(PAVE_R0-0.02, 0.035, 6, 64); const rim=mk(rimG, M(0x9a8c74,{ roughness:0.7 }), 0,0.065,0,g); rim.rotation.x=Math.PI/2; rim.castShadow=false;
  // rings of cut pavers, each ring offset so the joints stagger; one darker band partway out
  const tones=[0xe6dccb,0xdcd0bc,0xd2c6b0,0xe0d6c4,0xcfc4b2], slate=[0x8a919a,0x7e858e,0x959ca4];
  const W=0.5, gap=0.04, rings=[]; for (let a=PAVE_R0+gap; a+W<=PAVE_R1+0.01; a+=W+gap) rings.push([a, Math.min(PAVE_R1, a+W)]);
  rings.forEach(([r0,r1],k)=>{ const mid=(r0+r1)/2, n=Math.max(8, Math.round(TAU*mid/0.62)), th=TAU/n-gap/mid, dark=k===2;
    const geo=sectorGeo(r0, r1, th, 0.075), im=new THREE.InstancedMesh(geo, stoneMat(), n), off=(k%2)*0.5*TAU/n+r()*0.02;
    for (let i=0;i<n;i++){ dm.position.set(0, (r()-0.5)*0.008, 0); dm.rotation.set((r()-0.5)*0.006, -(off+i*TAU/n), (r()-0.5)*0.006); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix);
      col.setHex(dark ? slate[i%slate.length] : tones[Math.floor(r()*tones.length)]).offsetHSL(0,(r()-0.5)*0.03,(r()-0.5)*0.05); im.setColorAt(i, col); }
    im.receiveShadow=true; im.castShadow=false; g.add(im); });
  // eight inlaid lines out from the rose, in the darker stone (between the rings, flush)
  for (let i=0;i<8;i++){ const a=i/8*TAU+TAU/16, L=PAVE_R1-PAVE_R0-0.1; const s=mk(new THREE.BoxGeometry(L, 0.012, 0.05), M(0x7e858e,{ roughness:0.6 }), Math.cos(a)*(PAVE_R0+L/2+0.05), 0.081, Math.sin(a)*(PAVE_R0+L/2+0.05), g); s.rotation.y=-a; s.castShadow=false; }
  // the curb: long dressed stones, a step up from the paving
  { const n=Math.round(TAU*(CURB_R0+CURB_R1)/2/0.95), th=TAU/n-0.03/CURB_R1, geo=sectorGeo(CURB_R0, CURB_R1, th, 0.16, 0.03), im=new THREE.InstancedMesh(geo, stoneMat(), n);
    for (let i=0;i<n;i++){ dm.position.set(0,0,0); dm.rotation.set(0, -(i*TAU/n), 0); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); col.setHex(0xefe8da).offsetHSL(0,0,(r()-0.5)*0.05); if (r()<0.15) col.lerp(new THREE.Color(0x9aae78), 0.18); im.setColorAt(i, col); }
    im.receiveShadow=true; im.castShadow=true; g.add(im); }
  g.userData.radius=PLAZA_R; return g; }

/* ---------- the fountain ---------- */
const waterMat=c=>once('pw'+c, ()=>new THREE.MeshPhysicalMaterial({ color:c, transparent:true, opacity:0.78, roughness:0.05, clearcoat:1, metalness:0.1 }));
const fStone=()=>once('fstone', ()=>new THREE.MeshStandardMaterial({ color:0xe2dacb, roughness:0.55, map:grainTex() }));
const lathe=(pts,seg=40)=>new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),seg);
// the round basin both the fountain and the holiday tree stand in. Returns the height of the water / soil line.
function basin(g, R){
  const st=fStone();
  mk(lathe([[0,0],[R+0.06,0],[R+0.1,0.06],[R+0.06,0.12],[R,0.14],[R,0.42],[R+0.07,0.46],[R+0.08,0.52],[R-0.1,0.54],[R-0.12,0.5],[R-0.12,0.2],[0,0.2]],56), st, 0,0,0,g);
  // carved panels round the outside
  for (let i=0;i<12;i++){ const a=i/12*TAU; const p=mk(G.box(0.36*R,0.2,0.025), M(0xd2c8b6,{ roughness:0.6 }), Math.cos(a)*(R+0.005), 0.29, Math.sin(a)*(R+0.005), g); p.rotation.y=-a+Math.PI/2; p.castShadow=false; }
  return 0.44; }
function spout(g, y0, y1, n, rad, h){   // droplets that arc out of a bowl and fall back into the pool
  const drops=[]; for (let i=0;i<n;i++) drops.push({ m:quiet(mk(G.sph(0.028,6,5), waterMat(0xc8f0ff), 0,y0,0,g)), a:i/n*TAU, off:(i*0.37)%1 });
  anim(g, t=>{ for (const d of drops){ const k=(t*0.55+d.off)%1, rr=0.12+k*rad; d.m.position.set(Math.cos(d.a)*rr, y0+Math.sin(k*Math.PI)*h-(y0-y1)*k*k, Math.sin(d.a)*rr); } }); }
function ripples(g, y, R){ const rs=[0,1,2].map(()=>{ const m=quiet(mk(G.tor(0.3,0.01,6,40), new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0.5 }), 0,y,0,g)); m.rotation.x=Math.PI/2; return m; });
  anim(g, t=>rs.forEach((m,i)=>{ const k=(t*0.35+i/3)%1; m.scale.setScalar(0.4+k*R*2.6); m.material.opacity=0.45*(1-k); })); }

// tier 1: a small round fountain. tier 2: a wider basin with two tiers and a jet
export function buildPlazaFountain(tier=1){
  const g=new THREE.Group(), st=fStone(), big=tier>=2, R=big?1.15:0.95;
  const wl=basin(g, R); quiet(mk(G.cyl(R-0.12,R-0.12,0.02,48), waterMat(0x5ec4dc), 0,wl,0,g)); ripples(g, wl+0.015, R*0.35);
  mk(lathe([[0,0],[0.22,0],[0.16,0.1],[0.11,0.5],[0.13,0.7],[0.2,0.78],[0,0.8]],24), st, 0,wl-0.05,0,g);
  const y1=wl+0.75; mk(lathe([[0,0],[0.08,0],[0.42,0.1],[0.52,0.2],[0.5,0.24],[0.4,0.18],[0,0.16]],32), st, 0,y1,0,g); quiet(mk(G.cyl(0.4,0.4,0.02,32), waterMat(0x7ad8f0), 0,y1+0.19,0,g));
  if (!big){ mk(G.sph(0.08,12,10), st, 0,y1+0.28,0,g); spout(g, y1+0.32, wl, 14, R*0.55, 0.22); }
  else { mk(lathe([[0,0],[0.07,0],[0.06,0.5],[0.1,0.56],[0,0.58]],16), st, 0,y1+0.18,0,g); const y2=y1+0.72;
    mk(lathe([[0,0],[0.06,0],[0.26,0.07],[0.32,0.14],[0.3,0.17],[0.24,0.12],[0,0.11]],28), st, 0,y2,0,g); quiet(mk(G.cyl(0.24,0.24,0.02,28), waterMat(0x7ad8f0), 0,y2+0.13,0,g));
    const jet=quiet(mk(G.cyl(0.02,0.05,0.5,10), waterMat(0xd8f8ff), 0,y2+0.4,0,g)); anim(g, t=>{ jet.scale.y=0.85+Math.sin(t*5)*0.12; });
    spout(g, y2+0.62, y1+0.2, 12, 0.32, 0.12); spout(g, y1+0.24, wl, 18, R*0.6, 0.18); }
  g.userData.radius=R+0.12; return g; }

/* ---------- the holiday tree ---------- */
export const BULB_COLS = [0xff5a4a, 0x5ad070, 0x5a96ff, 0xffc84a, 0xff8ad8, 0xfff0c8];
const bulbMats = [];
export function bulbMat(i){ if (!bulbMats[i]) bulbMats[i]=glowMat(BULB_COLS[i]); return bulbMats[i]; }
const ORN_COLS = [0xd8282a, 0xe8b830, 0xc8ccd4, 0x2a6ad8, 0x2a9a5a, 0xb83a8a];
const ornMat = i => once('orn'+i, ()=>new THREE.MeshPhysicalMaterial({ color:ORN_COLS[i], metalness:0.55, roughness:0.22, clearcoat:1, clearcoatRoughness:0.05 }));
const needles=()=>once('needles', ()=>new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.9, flatShading:true }));

// a full, layered fir. Returns { g, env(y) } where env gives the outer radius at height y (local to the tree base)
function firInto(g, H, R, seed){
  const r=mulberry32(seed), tiers=8, y0=H*0.13, pal=[0x2a6e3e,0x327c46,0x3c8a50,0x24603a].map(h=>new THREE.Color(h)), L=[];
  mk(G.cyl(0.12,0.2,y0+0.4,10), M(0x6a4a30,{ roughness:0.9 }), 0,(y0+0.4)/2,0,g);
  for (let i=0;i<tiers;i++){ const t=i/(tiers-1), base=y0+t*(H-y0)*0.86, rad=R*(1-t*0.9), h=(H-y0)*0.3*(1-t*0.35);
    const geo=new THREE.ConeGeometry(rad, h, 22, 3, true), p=geo.attributes.position, cols=[];
    for (let k=0;k<p.count;k++){ const y=p.getY(k), x=p.getX(k), z=p.getZ(k), rr=Math.hypot(x,z);
      if (y<-h/2+0.01 && rr>0.01){ const a=Math.atan2(z,x), j=(Math.round(a/TAU*22)%2) ? 0.16 : -0.04; p.setY(k, y-j*h*0.6+(r()-0.5)*0.05); const s=1+(r()-0.5)*0.1; p.setX(k,x*s); p.setZ(k,z*s); }
      const c=pal[Math.floor(r()*pal.length)].clone().offsetHSL(0,0,(y/h)*0.08); cols.push(c.r,c.g,c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols,3)); geo.computeVertexNormals();
    const m=mk(geo, needles(), 0, base+h/2, 0, g); m.material.side=THREE.DoubleSide; L.push([base, rad, h]); }
  const env=y=>{ let best=0; for (const [b,rad,h] of L){ if (y<b-0.05 || y>b+h) continue; best=Math.max(best, rad*Math.max(0,1-(y-b)/h)); } return best; };
  return env; }

/* level 0..1: lights, then ornaments and garland, then the star. gifts: presents under the tree (Christmas week) */
export function buildPlazaTree(tier=1, level=0, gifts=false, seed=7){
  const g=new THREE.Group(), r=mulberry32(seed), big=tier>=2, R=big?1.15:0.95;
  const wl=basin(g, R); const soil=quiet(mk(G.cyl(R-0.12,R-0.12,0.03,48), M(0xf2f4f6,{ roughness:0.9 }), 0,wl,0,g)); void soil;   // a bed of snow in the basin
  const H=big?5.6:4.4, TR=big?1.6:1.3, tree=new THREE.Group(); tree.position.y=wl; g.add(tree);
  const env=firInto(tree, H, TR, seed); const top=H*0.995;
  // lights: a spiral from the bottom up, more of it each day
  const nB=Math.round(level*(big?220:170)), turns=big?9:7.5, y0=H*0.16, byCol=BULB_COLS.map(()=>[]);
  for (let i=0;i<nB;i++){ const t=i/((big?220:170)-1), y=y0+t*(H*0.93-y0), a=t*turns*TAU+(r()-0.5)*0.15, rr=env(y)*0.97+0.03;
    if (rr<0.08) continue; byCol[i%5].push([Math.cos(a)*rr, y, Math.sin(a)*rr]); }
  const bG=G.sph(0.05,8,6); byCol.forEach((list,ci)=>{ if (!list.length) return; const im=new THREE.InstancedMesh(bG, bulbMat(ci), list.length), dm=new THREE.Object3D();
    list.forEach(([x,y,z],i)=>{ dm.position.set(x,y,z); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); }); im.castShadow=false; tree.add(im); });
  // ornaments from a quarter of the way in
  const ol=Math.max(0, (level-0.12)/0.88), nO=Math.round(ol*(big?90:64)), oG=G.sph(0.11,14,10), byO=ORN_COLS.map(()=>[]);
  for (let i=0;i<nO;i++){ const y=y0+0.1+r()*(H*0.86-y0), a=r()*TAU, rr=env(y)*0.93; if (rr<0.15) continue; byO[i%ORN_COLS.length].push([Math.cos(a)*rr, y-0.06, Math.sin(a)*rr, 0.8+r()*0.5]); }
  byO.forEach((list,ci)=>{ if (!list.length) return; const im=new THREE.InstancedMesh(oG, ornMat(ci), list.length), dm=new THREE.Object3D();
    list.forEach(([x,y,z,s],i)=>{ dm.position.set(x,y,z); dm.scale.setScalar(s); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); }); im.castShadow=false; tree.add(im); });
  // gold garland, swagged round the tree, from about the second week
  if (level>=0.35){ const k=Math.min(1,(level-0.35)/0.5), loops=Math.round(k*5), gm=once('garland', ()=>new THREE.MeshPhysicalMaterial({ color:0xe8c050, metalness:0.7, roughness:0.3, clearcoat:0.6 }));
    for (let L=0;L<loops;L++){ const y=y0+0.35+L*(H*0.7-y0)/5, pts=[]; for (let i=0;i<=60;i++){ const a=i/60*TAU, yy=y+0.12*Math.sin(a*6)*-1-0.1*Math.abs(Math.sin(a*3)); pts.push(new THREE.Vector3(Math.cos(a)*(env(yy)+0.05), yy, Math.sin(a)*(env(yy)+0.05))); }
      quiet(mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, 0.035, 5, true), gm, 0,0,0,tree)); } }
  // the star, the last thing up
  if (level>=0.9){ const s=new THREE.Shape(); for (let i=0;i<10;i++){ const a=i/10*TAU+Math.PI/2, rr=i%2?0.13:0.32; if (i) s.lineTo(Math.cos(a)*rr, Math.sin(a)*rr); else s.moveTo(Math.cos(a)*rr, Math.sin(a)*rr); }
    const sg=new THREE.ExtrudeGeometry(s, { depth:0.06, bevelEnabled:true, bevelThickness:0.02, bevelSize:0.02, bevelSegments:1 }); sg.translate(0,0,-0.03);
    const star=quiet(mk(sg, once('starm', ()=>glowMat(0xffd860)), 0, top+0.28, 0, tree)); addGlow(tree, top+0.28, 2.6, 0xffe090);
    anim(g, t=>{ star.rotation.y=t*0.4; }); }
  // presents round the foot
  if (gifts){ const wrap=[0xd8382a,0x2a8a4a,0x3a6ad8,0xe8c040,0xf4f0e8,0xb84a9a], n=big?10:7;
    for (let i=0;i<n;i++){ const a=i/n*TAU+r()*0.3, d=R+0.35+r()*0.25, w=0.28+r()*0.22, h=0.2+r()*0.2, p=new THREE.Group(); p.position.set(Math.cos(a)*d, 0, Math.sin(a)*d); p.rotation.y=r()*TAU; g.add(p);
      const c=wrap[Math.floor(r()*wrap.length)], rib=wrap[(wrap.indexOf(c)+3)%wrap.length];
      mk(G.box(w,h,w*0.85), M(c,{ roughness:0.5 }), 0,h/2,0,p); mk(G.box(w+0.01,h+0.01,0.05), M(rib,{ roughness:0.4 }), 0,h/2,0,p); mk(G.box(0.05,h+0.012,w*0.85+0.01), M(rib,{ roughness:0.4 }), 0,h/2,0,p);
      for (const s of [-1,1]){ const b=mk(G.tor(0.05,0.018,6,12), M(rib,{ roughness:0.4 }), s*0.05,h+0.04,0,p); b.rotation.y=Math.PI/2; } } }
  g.userData.radius=R+0.12; g.userData.reachR=gifts?R+0.7:R+0.12; return g; }
