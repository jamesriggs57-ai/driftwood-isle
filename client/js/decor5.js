// v1.113 holiday furniture: lights on posts, a holly wreath, a candy cane lamp, a pile of presents, a little potted pine,
// a toy soldier, a menorah, a gingerbread house, a full holiday tree, an ice lantern, a wooden sleigh and a hot cocoa cart.
// Builders push per-frame callbacks into g.userData.anims (t, dt), like furn.js. Pieces face +z, backs at -z.
import * as THREE from 'three';
import { M, mk, G, glowMat, addGlow, FURN_BUILDERS } from './models.js';
import { woodMat, fabricMat, glassMat, brass, ceramic, shellMat, felt } from './look.js';
import { BULB_COLS, bulbMat } from './plaza.js';

const TAU=Math.PI*2, V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const CYL=(...a)=>new THREE.CylinderGeometry(...a);
const lathe=(pts,seg=28)=>new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),seg);
const tube=(pts,r,seg=24,rs=6,closed=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V3(...p)),closed),seg,r,rs,closed);
const anim=(g,fn)=>{ (g.userData.anims ||= []).push(fn); };
const quiet=m=>{ m.castShadow=false; return m; };
const TEX=new Map(); const once=(k,f)=>{ if (!TEX.has(k)) TEX.set(k,f()); return TEX.get(k); };
const gloss=c=>shellMat(c,{ roughness:0.3, clearcoat:0.8 });
const metal=c=>shellMat(c,{ metalness:0.6, roughness:0.25, clearcoat:1 });
const needle=()=>once('ndl', ()=>new THREE.MeshStandardMaterial({ color:0x2e7444, roughness:0.85, flatShading:true }));
const snowM=()=>once('snw', ()=>new THREE.MeshStandardMaterial({ color:0xf8fbff, roughness:0.75 }));
const stripeTex=(a='#d8282a', b='#f8f4ee', n=8)=>once('stripe'+a+b+n, ()=>{ const cv=document.createElement('canvas'); cv.width=256; cv.height=64; const x=cv.getContext('2d'); x.fillStyle=b; x.fillRect(0,0,256,64);
  const w=256/n; x.fillStyle=a; for (let i=-1;i<=n;i++){ const x0=i*w; x.beginPath(); x.moveTo(x0,0); x.lineTo(x0+w*0.45,0); x.lineTo(x0+w*0.45+w,64); x.lineTo(x0+w,64); x.closePath(); x.fill(); }
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; return t; });
const candyMat=()=>once('candy', ()=>{ const t=stripeTex().clone(); t.needsUpdate=true; t.repeat.set(3,1); return new THREE.MeshPhysicalMaterial({ map:t, roughness:0.25, clearcoat:1 }); });

// a string of bulbs along a curve; returns the meshes (for twinkling)
function bulbString(g, pts, n, wire=0x24422c, rb=0.045){
  const c=new THREE.CatmullRomCurve3(pts.map(p=>V3(...p))); quiet(mk(new THREE.TubeGeometry(c, 40, 0.008, 4), M(wire), 0,0,0,g));
  const out=[]; for (let i=0;i<n;i++){ const p=c.getPoint((i+0.5)/n); const b=quiet(mk(G.sph(rb,8,6), bulbMat(i%5), p.x, p.y-rb*0.6, p.z, g)); b.scale.y=1.3; out.push(b); } return out; }
// a little fir in stacked cones
function miniFir(g, H, R, y0=0){ const tiers=5; for (let i=0;i<tiers;i++){ const t=i/(tiers-1), h=H*0.34*(1-t*0.3), rr=R*(1-t*0.8); mk(G.cone(rr,h,12), needle(), 0,y0+H*0.12+t*H*0.66+h/2,0,g); } }
function ornaments(g, H, R, y0, n, seed=3){ const cols=[0xd8282a,0xe8b830,0xc8ccd4,0x2a6ad8,0xb83a8a]; let s=seed;
  for (let i=0;i<n;i++){ s=(s*9301+49297)%233280; const r1=s/233280; s=(s*9301+49297)%233280; const r2=s/233280;
    const t=0.1+r1*0.72, y=y0+H*0.12+t*H*0.8, rr=R*(1-t*0.85)*0.95+0.02, a=r2*TAU; quiet(mk(G.sph(0.045*Math.max(0.6,R),10,8), metal(cols[i%cols.length]), Math.cos(a)*rr, y, Math.sin(a)*rr, g)); } }
function twinkle(g, bulbs){ anim(g, t=>{ bulbs.forEach((b,i)=>{ b.visible = Math.sin(t*2.2+i*1.7)>-0.85; }); }); }

Object.assign(FURN_BUILDERS, {
  // two little posts with a string of lights swagged between them
  holidaylights(g){ const w=woodMat(0x8a5e3a);
    for (const x of [-0.6,0.6]){ mk(CYL(0.04,0.05,1.1,8), w, x,0.55,0,g); mk(CYL(0.12,0.14,0.06,10), w, x,0.03,0,g); mk(G.sph(0.05,8,6), w, x,1.12,0,g); }
    const pts=[]; for (let i=0;i<=8;i++){ const t=i/8; pts.push([-0.6+t*1.2, 1.05-Math.sin(t*Math.PI)*0.3, 0]); }
    const b1=bulbString(g, pts, 11); const pts2=[]; for (let i=0;i<=8;i++){ const t=i/8; pts2.push([-0.6+t*1.2, 0.8-Math.sin(t*Math.PI)*0.22, 0.02]); } const b2=bulbString(g, pts2, 9);
    twinkle(g, [...b1, ...b2]); addGlow(g, 0.85, 1.6, 0xffd8a0); },
  // a holly wreath on a little easel
  wreath(g){ const w=woodMat(0x6a4a30);
    for (const s of [-1,1]){ const l=mk(CYL(0.025,0.03,1.15,6), w, s*0.2,0.56,-0.05,g); l.rotation.z=s*0.12; }
    const bk=mk(CYL(0.02,0.025,1.0,6), w, 0,0.5,-0.32,g); bk.rotation.x=-0.35;
    const R0=0.3, cr=new THREE.Group(); cr.position.set(0,0.82,0.02); g.add(cr);
    mk(G.tor(R0,0.07,8,28), M(0x2a6a3a,{ roughness:0.8 }), 0,0,0,cr);
    for (let i=0;i<30;i++){ const a=i/30*TAU, l=mk(G.sph(0.06,6,4), M(i%3?0x2f7a44:0x3a8a4a,{ roughness:0.7, flatShading:true }), Math.cos(a)*R0, Math.sin(a)*R0, 0.04, cr); l.scale.set(1.4,0.6,0.5); l.rotation.z=a+0.6; }
    for (let i=0;i<9;i++){ const a=i/9*TAU+0.3; for (let k=0;k<3;k++) mk(G.sph(0.024,8,6), gloss(0xd8282a), Math.cos(a)*R0+(k-1)*0.03, Math.sin(a)*R0+(k===1?0.03:0), 0.08, cr); }
    const bow=new THREE.Group(); bow.position.set(0,-R0,0.08); cr.add(bow); const rib=fabricMat(0xc8202a,'plain');
    for (const s of [-1,1]){ const lp=mk(G.tor(0.07,0.025,6,12), rib, s*0.07,0.02,0,bow); lp.scale.y=0.7; const tl=mk(G.box(0.05,0.18,0.01), rib, s*0.04,-0.1,0,bow); tl.rotation.z=s*0.25; }
    mk(G.sph(0.035,8,6), rib, 0,0.02,0.01,bow); },
  // a lamp post bent into a candy cane, with a warm globe hanging from the crook
  candycanelamp(g){ const m=candyMat(); mk(CYL(0.16,0.2,0.08,14), M(0xf4f0e8), 0,0.04,0,g);
    const pts=[[0,0.05,0],[0,0.7,0],[0,1.3,0],[0,1.6,0],[0.08,1.78,0],[0.24,1.84,0],[0.38,1.76,0],[0.42,1.62,0]];
    const cane=mk(tube(pts,0.06,48,10), m, 0,0,0,g);
    const glob=quiet(mk(G.sph(0.13,16,12), glowMat(0xffe0a0), 0.42,1.4,0,g)); void glob; mk(CYL(0.05,0.07,0.06,10), brass(), 0.42,1.55,0,g);
    addGlow(g, 1.4, 2.2, 0xffd890).position.x=0.42;
    const bow=new THREE.Group(); bow.position.set(0,1.1,0.06); g.add(bow); for (const s of [-1,1]){ const lp=mk(G.tor(0.06,0.02,6,12), fabricMat(0x2a8a4a), s*0.06,0,0,bow); lp.scale.y=0.7; } },
  // a heap of wrapped presents with ribbons
  presentpile(g){ const wrap=[0xd8382a,0x2a8a4a,0x3a6ad8,0xe8c040,0xf4f0e8,0xb84a9a];
    const box=(x,z,w,h,d,ry,ci,y=0)=>{ const p=new THREE.Group(); p.position.set(x,y,z); p.rotation.y=ry; g.add(p); const c=wrap[ci%6], rb=wrap[(ci+3)%6];
      mk(G.box(w,h,d), gloss(c), 0,h/2,0,p); mk(G.box(w+0.01,h+0.01,0.045), gloss(rb), 0,h/2,0,p); mk(G.box(0.045,h+0.012,d+0.01), gloss(rb), 0,h/2,0,p);
      for (const s of [-1,1]){ const l=mk(G.tor(0.045,0.016,6,12), gloss(rb), s*0.045,h+0.035,0,p); l.rotation.y=Math.PI/2+s*0.3; } return h; };
    const h1=box(-0.22,0,0.42,0.32,0.36,0.2,0); box(0.24,0.08,0.34,0.26,0.3,-0.3,1); box(0.05,-0.28,0.28,0.2,0.26,0.6,2); box(-0.18,0.02,0.26,0.22,0.24,-0.2,3,h1); box(0.3,-0.25,0.2,0.36,0.2,0.1,4);
    mk(G.cyl(0.05,0.05,0.42,10), candyMat(), 0.42,0.06,0.18,g).rotation.z=Math.PI/2; },
  // a little fir in a pot, with lights and ornaments
  pottedpine(g){ mk(lathe([[0,0],[0.2,0],[0.24,0.28],[0.27,0.3],[0.27,0.34],[0,0.34]],20), ceramic(0xb8402e), 0,0,0,g); mk(CYL(0.24,0.24,0.02,16), M(0x4a3426), 0,0.33,0,g);
    mk(CYL(0.04,0.05,0.2,8), woodMat(0x6a4a30), 0,0.42,0,g); miniFir(g, 0.95, 0.38, 0.3); ornaments(g, 0.95, 0.38, 0.3, 10, 7);
    const pts=[]; for (let i=0;i<=40;i++){ const t=i/40, y=0.42+t*0.75, rr=0.36*(1-t*0.8)+0.02, a=t*TAU*3; pts.push([Math.cos(a)*rr, y, Math.sin(a)*rr]); }
    twinkle(g, bulbString(g, pts, 20, 0x24422c, 0.025)); const st=quiet(mk(G.ico(0.06,0), glowMat(0xffd860), 0,1.33,0,g)); anim(g, t=>{ st.rotation.y=t; }); },
  // a wooden toy soldier with a drum
  nutcracker(g){ const red=gloss(0xc8282a), blk=gloss(0x1e1e24), skin=gloss(0xf2d2b0), gold=metal(0xe8c050), wht=gloss(0xf4f0e8);
    mk(CYL(0.22,0.25,0.08,16), woodMat(0x5a3a26), 0,0.04,0,g);
    for (const s of [-1,1]){ mk(CYL(0.06,0.06,0.42,10), blk, s*0.08,0.29,0,g); mk(G.box(0.13,0.07,0.18), blk, s*0.08,0.11,0.03,g); }
    mk(CYL(0.15,0.13,0.4,14), red, 0,0.7,0,g); mk(CYL(0.155,0.155,0.05,14), wht, 0,0.52,0,g); for (let i=0;i<3;i++) mk(G.sph(0.018,6,5), gold, 0,0.6+i*0.1,0.15,g);
    for (const s of [-1,1]){ const a=mk(CYL(0.045,0.04,0.34,8), red, s*0.19,0.72,0,g); a.rotation.z=s*0.12; mk(G.sph(0.05,8,6), wht, s*0.21,0.55,0,g); mk(G.sph(0.05,8,6), gold, s*0.18,0.9,0,g); }
    mk(CYL(0.11,0.11,0.2,14), skin, 0,1.0,0,g); mk(G.box(0.16,0.07,0.04), wht, 0,0.93,0.1,g);
    for (const s of [-1,1]) mk(G.sph(0.016,6,5), blk, s*0.04,1.04,0.105,g); mk(G.sph(0.025,6,5), gloss(0xe8907a), 0,1.0,0.115,g);
    mk(CYL(0.13,0.12,0.3,14), blk, 0,1.25,0,g); mk(CYL(0.135,0.135,0.04,14), gold, 0,1.13,0,g); mk(G.sph(0.04,8,6), gold, 0,1.42,0.06,g);
    const dr=new THREE.Group(); dr.position.set(0.1,0.62,0.2); dr.rotation.x=0.3; g.add(dr); mk(CYL(0.1,0.1,0.12,16), wht, 0,0,0,dr); mk(CYL(0.105,0.105,0.02,16), red, 0,0.06,0,dr); mk(CYL(0.105,0.105,0.02,16), red, 0,-0.06,0,dr); },
  // nine candles on a brass menorah, the middle one raised
  menorah(g){ const b=brass(); mk(lathe([[0,0],[0.18,0],[0.2,0.03],[0.12,0.06],[0.05,0.12],[0.04,0.5],[0,0.5]],20), b, 0,0,0,g);
    const flames=[]; for (let i=-4;i<=4;i++){ const x=i*0.075, mid=i===0, top=mid?0.68:0.58;
      if (i){ const arm=mk(tube([[0,0.42,0],[x*0.5,0.44,0],[x,0.5,0],[x,top-0.03,0]],0.012,12,5), b, 0,0,0,g); void arm; }
      mk(CYL(0.022,0.018,0.04,10), b, x,top,0,g); mk(CYL(0.012,0.012,0.12,8), M(i%2?0x7ab0e8:0xf4f0e8,{ roughness:0.5 }), x,top+0.08,0,g);
      const f=quiet(mk(G.sph(0.016,8,6), glowMat(0xffc860), x,top+0.16,0,g)); f.scale.y=1.8; flames.push(f); }
    addGlow(g, 0.7, 1.5, 0xffc870);
    anim(g, t=>flames.forEach((f,i)=>{ f.scale.set(1+Math.sin(t*12+i)*0.1, 1.8+Math.sin(t*17+i*2)*0.25, 1); })); },
  // a gingerbread house with icing on the roof and gumdrops along the ridge
  gingerbread(g){ const gb=M(0xa8683a,{ roughness:0.7 }), ice=gloss(0xfbf8f2), drop=[0xe84a6a,0x4ac86a,0xe8c040,0x6a9ae8];
    mk(G.box(0.95,0.06,0.8), ceramic(0xf2f0ea), 0,0.03,0,g); mk(G.box(0.62,0.42,0.5), gb, 0,0.27,0,g);
    for (const s of [-1,1]){ const roof=mk(G.box(0.72,0.04,0.38), gb, 0,0.6,s*0.15,g); roof.rotation.x=s*0.75; const ic=mk(G.box(0.74,0.025,0.4), ice, 0,0.62,s*0.16,g); ic.rotation.x=s*0.75; ic.scale.y=0.6;
      for (let i=0;i<9;i++){ const d=mk(G.sph(0.022,6,5), ice, -0.33+i*0.083, 0.47, s*0.3,g); d.scale.y=1.6; } }
    { const tri=new THREE.Shape(); tri.moveTo(-0.25,0); tri.lineTo(0.25,0); tri.lineTo(0,0.26); tri.closePath(); const pg=new THREE.ExtrudeGeometry(tri,{ depth:0.62, bevelEnabled:false }); pg.rotateY(Math.PI/2); pg.translate(-0.31,0,0); mk(pg, gb, 0,0.48,0,g); }
    for (let i=0;i<5;i++) mk(G.sph(0.035,10,8), gloss(drop[i%4]), -0.28+i*0.14, 0.75, 0, g);
    mk(G.box(0.14,0.22,0.02), M(0x6a3a1e), 0,0.17,0.255,g); for (const x of [-0.2,0.2]){ mk(G.box(0.12,0.12,0.02), glowMat(0xffd890), x,0.3,0.255,g); mk(G.box(0.14,0.02,0.025), ice, x,0.37,0.26,g); }
    for (let i=0;i<6;i++) mk(G.cyl(0.02,0.02,0.18,8), candyMat(), -0.38+i*0.15, 0.12, 0.36, g); },
  // a full holiday tree, lights, ornaments and a star
  holidaytree(g){ mk(CYL(0.36,0.42,0.06,20), fabricMat(0xb8282a,'plain'), 0,0.03,0,g); mk(CYL(0.08,0.1,0.35,8), woodMat(0x6a4a30), 0,0.2,0,g);
    miniFir(g, 2.1, 0.78, 0.15); ornaments(g, 2.1, 0.78, 0.15, 26, 11);
    const pts=[]; for (let i=0;i<=80;i++){ const t=i/80, y=0.45+t*1.6, rr=0.76*(1-t*0.82)+0.03, a=t*TAU*5; pts.push([Math.cos(a)*rr, y, Math.sin(a)*rr]); }
    twinkle(g, bulbString(g, pts, 48, 0x24422c, 0.035));
    const s=new THREE.Shape(); for (let i=0;i<10;i++){ const a=i/10*TAU+Math.PI/2, rr=i%2?0.06:0.14; if (i) s.lineTo(Math.cos(a)*rr, Math.sin(a)*rr); else s.moveTo(Math.cos(a)*rr, Math.sin(a)*rr); }
    const st=quiet(mk(new THREE.ExtrudeGeometry(s,{ depth:0.03, bevelEnabled:false }), glowMat(0xffd860), 0,2.38,0,g)); anim(g, t=>{ st.rotation.y=t*0.5; }); addGlow(g, 2.38, 1.4, 0xffe090);
    for (let i=0;i<4;i++){ const a=i/4*TAU+0.4, c=[0xd8382a,0x2a8a4a,0x3a6ad8,0xe8c040][i]; const p=mk(G.box(0.22,0.18,0.2), gloss(c), Math.cos(a)*0.5, 0.15, Math.sin(a)*0.5, g); p.rotation.y=a; } },
  // a block of ice, hollowed, with a candle glowing inside
  icelantern(g){ mk(CYL(0.3,0.34,0.08,16), snowM(), 0,0.04,0,g);
    const ice=quiet(mk(G.box(0.42,0.56,0.42), new THREE.MeshPhysicalMaterial({ color:0xcfefff, transparent:true, opacity:0.5, roughness:0.08, transmission:0.3, thickness:0.3, clearcoat:1 }), 0,0.36,0,g)); void ice;
    for (let i=0;i<6;i++){ const f=quiet(mk(G.box(0.02,0.4,0.005), new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0.25 }), -0.15+i*0.06, 0.38, 0.212, g)); f.rotation.z=(i%2?0.2:-0.15); }
    mk(CYL(0.05,0.05,0.12,10), M(0xf4ecd8), 0,0.2,0,g); const fl=quiet(mk(G.sph(0.03,8,6), glowMat(0xffc860), 0,0.3,0,g)); fl.scale.y=1.7;
    const gl=addGlow(g, 0.36, 1.6, 0xbfe8ff); anim(g, t=>{ fl.scale.y=1.7+Math.sin(t*13)*0.25; gl.scale.setScalar(1.6+Math.sin(t*7)*0.06); });
    for (let i=0;i<5;i++){ const s=mk(G.sph(0.08,8,6), snowM(), Math.cos(i*1.3)*0.25, 0.08, Math.sin(i*1.3)*0.25, g); s.scale.y=0.5; } },
  // a red wooden sleigh with curled runners, a blanket and a sack of presents
  sleigh(g){ const red=gloss(0xb8242a), gold=metal(0xe0b850), w=woodMat(0x6a4024);
    for (const s of [-1,1]){ const run=mk(tube([[s*0.4,0.05,-0.75],[s*0.4,0.03,0],[s*0.4,0.05,0.6],[s*0.4,0.25,0.85],[s*0.4,0.45,0.78],[s*0.4,0.42,0.62]],0.028,40,6), gold, 0,0,0,g); void run;
      for (const z of [-0.45,0.3]) mk(CYL(0.02,0.02,0.3,6), gold, s*0.4,0.2,z,g); }
    const body=new THREE.Group(); body.position.y=0.32; g.add(body);
    mk(G.box(0.92,0.32,1.1), red, 0,0.16,-0.05,body); mk(G.box(0.96,0.04,1.14), gold, 0,0.33,-0.05,body);
    const back=mk(G.box(0.92,0.5,0.12), red, 0,0.5,-0.55,body); back.rotation.x=-0.15; mk(G.box(0.96,0.04,0.14), gold, 0,0.76,-0.6,body);
    const front=mk(tube([[-0.46,0.3,0.5],[-0.46,0.45,0.62],[0,0.52,0.66],[0.46,0.45,0.62],[0.46,0.3,0.5]],0.03,20,6), gold, 0,0,0,body); void front;
    mk(G.box(0.84,0.1,0.6), fabricMat(0x2a6a4a,'check',0xe8d8b0), 0,0.36,-0.2,body);
    const sack=mk(G.sph(0.3,14,10), fabricMat(0xc8a878,'plain'), 0.05,0.62,-0.3,body); sack.scale.set(1,1.1,0.9);
    for (let i=0;i<3;i++){ const c=[0xd8382a,0x3a6ad8,0xe8c040][i]; const p=mk(G.box(0.16,0.14,0.14), gloss(c), -0.12+i*0.14, 0.92, -0.32+i*0.03, body); p.rotation.y=i*0.6; }
    for (let i=0;i<5;i++) quiet(mk(G.sph(0.035,8,6), gold, -0.3+i*0.15, 0.37, 0.52, body)); },
  // a little cart with a copper pot of cocoa, mugs and a striped canopy; steam curls up from the pot
  cocoacart(g){ const w=woodMat(0x8a5a38), cu=metal(0xc8784a);
    mk(G.box(1.1,0.55,0.6), w, 0,0.5,0,g); mk(G.box(1.16,0.04,0.66), woodMat(0x6a4024), 0,0.79,0,g); mk(G.box(1.0,0.32,0.01), fabricMat(0xf4ead8,'stripe',0x8a4a2a), 0,0.52,0.305,g);
    for (const s of [-1,1]){ const wh=mk(G.tor(0.2,0.03,8,20), woodMat(0x4a3020), s*0.6,0.22,0,g); wh.rotation.y=Math.PI/2; mk(CYL(0.035,0.035,0.06,8), w, s*0.6,0.22,0,g).rotation.z=Math.PI/2; }
    for (const x of [-0.5,0.5]) for (const z of [-0.26,0.26]) mk(CYL(0.02,0.02,1.0,6), w, x,1.28,z,g);
    for (let i=0;i<6;i++){ const st=mk(G.box(0.19,0.025,0.72), fabricMat(i%2?0xf4ead8:0x8a4a2a,'plain'), -0.475+i*0.19, 1.8, 0, g); st.rotation.x=0.05; }
    mk(lathe([[0,0],[0.18,0],[0.2,0.24],[0.22,0.26],[0,0.26]],20), cu, -0.18,0.81,0,g); quiet(mk(CYL(0.19,0.19,0.01,20), M(0x5a2e1a,{ roughness:0.3 }), -0.18,1.05,0,g));
    for (let i=0;i<4;i++){ const m=new THREE.Group(); m.position.set(0.15+i*0.1, 0.81, (i%2)*0.12-0.06); g.add(m); mk(CYL(0.035,0.03,0.08,10), ceramic([0xf4f0e8,0xd8382a,0x3a7a5a,0xe8c040][i]), 0,0.04,0,m); }
    const puffs=[]; for (let i=0;i<5;i++) puffs.push(quiet(mk(G.sph(0.06,8,6), new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0.35, depthWrite:false }), -0.18,1.1,0,g)));
    anim(g, t=>puffs.forEach((p,i)=>{ const k=(t*0.4+i/5)%1; p.position.set(-0.18+Math.sin(k*6+i)*0.05, 1.1+k*0.6, Math.cos(k*5+i)*0.04); p.scale.setScalar(0.6+k*1.4); p.material.opacity=0.35*(1-k); }));
  },
});
void felt; void glassMat; void BULB_COLS;
