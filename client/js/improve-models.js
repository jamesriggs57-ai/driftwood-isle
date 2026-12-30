/* =====================================================================
   v1.132 BUSINESS IMPROVEMENT PROPS. Small pieces built beside a shop, Russet's spot or the farmhand's shed, one per improvement.
   Each builder returns a Group standing on y=0, facing +z (the way the shop faces). Kept to a handful of meshes each.
   Also the models for the new goods: cider, aged cider, pickles, farm pies and Perfect fruit (registered as furniture builders).
   ===================================================================== */
import * as THREE from 'three';
import { M, MF, mk, G, glowMat, addGlow, FURN_BUILDERS, buildItemModel } from './models.js'
import { fitFont } from './util.js';
import { ITEMS } from './content.js';

const WOOD=0xa8754a, WOOD2=0x8b5e3a, DARK=0x5a3a24, CREAM=0xf4e4c0, BRASS=0xd8a84a, GLASS=0xbfe6f0, GREEN=0x5f9a4a, RED=0xd8604d, BLUE=0x3a7ab8;
const brass = () => M(BRASS, { metalness:0.6, roughness:0.35 });
const glass = (c=GLASS, o=0.4) => new THREE.MeshStandardMaterial({ color:c, transparent:true, opacity:o, roughness:0.1, depthWrite:false });

// a canvas sign
function label(lines, { w=256, h=128, bg='#f4e4c0', fg='#5b4336', border='#8b5e3a', size=30 }={}){
  const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const x=cv.getContext('2d');
  x.fillStyle=bg; x.fillRect(0,0,w,h); if (border){ x.strokeStyle=border; x.lineWidth=8; x.strokeRect(4,4,w-8,h-8); }
  x.fillStyle=fg; x.textAlign='center'; x.textBaseline='middle';
  const L=[].concat(lines); L.forEach((t,i)=>{ const s=String(t).slice(0,22); fitFont(x, s, w-(border?28:16), i===0?size:Math.round(size*0.72)); x.fillText(s, w/2, h*(i+1)/(L.length+1)); });
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map:t, roughness:0.85 });
}
const post = (g, x, h=1.1, c=WOOD2) => mk(G.box(0.08,h,0.08), M(c), x, h/2, 0, g);
const board = (g, w, h, y, mat, z=0.03) => mk(new THREE.PlaneGeometry(w,h), mat, 0, y, z, g);
const crate = (g, x, z, c=WOOD, s=0.5) => { const b=mk(G.box(s,s*0.6,s*0.8), M(c), x, s*0.3, z, g); mk(G.box(s*1.02,0.05,s*0.82), M(WOOD2), x, s*0.6, z, g); return b; };
const pot = (g, x, z, c=0xc87a50) => mk(G.cyl(0.14,0.1,0.22,10), M(c), x, 0.11, z, g);
const bloom = (g, x, y, z, c) => { mk(G.cyl(0.012,0.012,0.3,4), M(GREEN), x, y+0.15, z, g); mk(G.sph(0.07,8,6), M(c), x, y+0.32, z, g); };
const jar = (g, x, y, z, c) => { mk(G.cyl(0.08,0.08,0.18,10), glass(0xe8f4f0,0.5), x, y+0.09, z, g); mk(G.cyl(0.085,0.085,0.03,10), M(c), x, y+0.19, z, g); };
const shelfUnit = (g, w=1.2, h=1.3, d=0.35, c=WOOD) => { for (const s of [-1,1]) mk(G.box(0.06,h,d), M(c), s*w/2, h/2, 0, g); for (let i=0;i<3;i++) mk(G.box(w,0.05,d), M(c), 0, 0.1+i*(h-0.15)/2, 0, g); };
const roofTop = (g, w, d, y, c=RED) => { const r=mk(G.cone(Math.max(w,d)*0.75, 0.45, 4), M(c), 0, y+0.22, 0, g); r.rotation.y=Math.PI/4; };
const tank = (g, w=0.9, h=0.6, d=0.5, y=0.55) => { mk(G.box(w+0.08,0.08,d+0.08), M(DARK), 0, y-0.04, 0, g); mk(G.box(w,h,d), glass(0x8fd8e8,0.35), 0, y+h/2, 0, g); mk(G.box(w+0.06,0.05,d+0.06), M(DARK), 0, y+h, 0, g); for (const s of [-1,1]) mk(G.box(0.07,y,0.07), M(DARK), s*w/2, y/2, 0, g); };
const lamp = (g, x, y, z, c=0xffd08a) => { mk(G.box(0.18,0.24,0.18), glowMat(c), x, y, z, g); mk(G.cone(0.16,0.12,4), M(DARK), x, y+0.18, z, g).rotation.y=Math.PI/4; addGlow(g, y, 1.2, c); };

// shows a real item (a rare piece, a fish, a bug) at a size that reads well
function itemAt(g, id, y, s=0.7){ if (!id || !ITEMS[id]) return null; try { const m=buildItemModel(id); const box=new THREE.Box3().setFromObject(m), sz=box.getSize(new THREE.Vector3()), k=s/Math.max(0.2, sz.x, sz.y, sz.z); m.scale.setScalar(k); m.position.y=y-box.min.y*k; g.add(m); return m; } catch(e){ return null; } }

const B = {
  /* ---------- Pemberton ---------- */
  displaywindow(g, o){ mk(G.box(1.3,0.5,0.6), M(WOOD), 0, 0.25, 0, g); mk(G.box(1.3,0.9,0.05), glass(), 0, 0.95, 0.28, g); for (const s of [-1,1]) mk(G.box(0.06,0.95,0.6), M(WOOD2), s*0.65, 0.97, 0, g);
    mk(G.box(1.42,0.08,0.7), M(RED), 0, 1.45, 0, g); if (o.item) itemAt(g, o.item, 0.52, 0.7); else mk(G.cyl(0.2,0.24,0.1,10), M(CREAM), 0, 0.55, 0, g); },
  bargainbin(g){ const b=mk(G.cyl(0.42,0.36,0.6,12), M(0xc8a070), 0, 0.3, 0, g); for (let i=0;i<5;i++) mk(G.box(0.18,0.14,0.18), M([RED,BLUE,GREEN,0xf0c040,0xe8e0d0][i]), (i%3-1)*0.16, 0.62, (i>2?0.1:-0.08), g).rotation.y=i;
    const s=mk(G.box(0.5,0.26,0.03), label(['HALF','PRICE'],{w:128,h:64,size:26,bg:'#fff4dc'}), 0, 0.85, 0.36, g); s.rotation.x=-0.2; },
  orderboard(g){ post(g,-0.45,1.5); post(g,0.45,1.5); mk(G.box(1.0,0.7,0.05), M(0xc89a6a), 0, 1.15, 0, g); for (let i=0;i<4;i++) mk(G.box(0.2,0.24,0.01), M(0xfff8e8), -0.3+i*0.2, 1.15+((i%2)-0.5)*0.12, 0.03, g); board(g, 0.9, 0.18, 1.6, label(['ORDERS'],{w:192,h:48,size:28}), 0.03); },
  pedestal(g, o){ mk(G.cyl(0.42,0.48,0.7,12), M(0xe8dcc4), 0, 0.35, 0, g); mk(G.cyl(0.48,0.48,0.05,12), M(BRASS,{metalness:0.4}), 0, 0.72, 0, g); itemAt(g, o.item, 0.74, 0.9); },
  regularsboard(g, o){ mk(G.box(0.9,0.55,0.05), M(0xc89a6a), 0, 0, 0, g); board(g, 0.82, 0.48, 0, label(['Regulars', o.player||'You'],{w:256,h:150,size:34}), 0.03); },
  counter2(g){ mk(G.box(1.4,0.8,0.55), M(WOOD), 0, 0.4, 0, g); mk(G.box(1.5,0.06,0.62), M(WOOD2), 0, 0.83, 0, g); mk(G.box(0.32,0.22,0.26), brass(), 0.4, 0.97, 0, g); mk(G.box(0.3,0.04,0.2), M(0x2a2a2a), 0.4, 1.1, 0, g); },
  clothesrack(g){ for (const s of [-1,1]) post(g, s*0.6, 1.5, DARK); const bar=mk(G.cyl(0.03,0.03,1.3,6), M(DARK), 0, 1.45, 0, g); bar.rotation.z=Math.PI/2;
    [RED,BLUE,0xf0c040,GREEN,0xe8a0b0].forEach((c,i)=>{ mk(G.box(0.2,0.55,0.05), M(c), -0.45+i*0.22, 1.12, 0, g); }); mk(G.box(0.4,1.2,0.04), M(0xd8e8f0,{metalness:0.4,roughness:0.15}), 0.95, 0.75, -0.1, g); },
  homeshelf(g){ shelfUnit(g, 1.0, 1.6, 0.35); [0xe8c060,0x6a9ac8,0xd87a6a,0x8ac08a,0xf4e4c0,0x9a7ac8].forEach((c,i)=>mk(G.cyl(0.08,0.08,0.16,8), M(c), -0.32+(i%3)*0.32, 0.22+Math.floor(i/3)*0.72, 0.02, g)); },
  saplamp(g){ const arm=mk(G.box(0.05,0.05,0.5), M(DARK), 0, 0.35, 0.25, g); mk(G.cyl(0.02,0.02,0.25,4), M(DARK), 0, 0.22, 0.48, g); mk(G.sph(0.14,12,10), glowMat(0xf0b030), 0, 0.03, 0.48, g); addGlow(g, 0.03, 1.6, 0xffc050); mk(G.box(0.14,0.3,0.04), M(DARK), 0, 0.3, 0, g); },
  backdoor(g){ mk(G.box(1.6,1.9,1.2), M(0xe8dcc4), 0, 0.95, 0, g); const r=mk(G.box(1.8,0.12,1.4), M(0x6a8a4a), 0, 1.98, 0, g); r.rotation.x=0.12; mk(G.box(0.7,1.4,0.06), M(0x8a3a4a), 0, 0.7, 0.61, g); mk(G.sph(0.04,8,6), brass(), 0.22, 0.72, 0.65, g);
    board(g, 0.8, 0.22, 1.6, label(['BACK ROOM'],{w:192,h:56,size:26}), 0.62); for (const s of [-1,1]) mk(G.box(0.3,0.3,0.04), glass(0xfff0c0,0.7), s*0.55, 1.15, 0.61, g); },
  deliverycart(g){ mk(G.box(1.0,0.4,0.6), M(WOOD), 0, 0.5, 0, g); for (const s of [-1,1]){ const w=mk(G.cyl(0.26,0.26,0.06,14), M(DARK), s*0.4, 0.26, 0.34, g); w.rotation.x=Math.PI/2; const w2=w.clone(); w2.position.z=-0.34; g.add(w2); }
    const h=mk(G.cyl(0.025,0.025,0.8,5), M(WOOD2), 0, 0.7, 0.55, g); h.rotation.x=1.2; crate(g, -0.2, 0, 0xc8a070, 0.4); mk(G.box(0.3,0.22,0.3), M(0xc9a06a), 0.25, 0.81, 0, g); },
  plancabinet(g){ mk(G.box(1.0,1.3,0.45), M(WOOD2), 0, 0.65, 0, g); for (let i=0;i<4;i++) mk(G.box(0.86,0.24,0.02), M(WOOD), 0, 0.22+i*0.3, 0.23, g); for (let i=0;i<4;i++){ const r=mk(G.cyl(0.04,0.04,0.5,6), M(0xf4ecd8), -0.3+i*0.2, 1.36, 0, g); r.rotation.z=Math.PI/2; } },
  collectorshelf(g){ mk(G.box(1.0,1.5,0.4), M(WOOD), 0, 0.75, 0, g); mk(G.box(0.88,1.36,0.02), glass(), 0, 0.77, 0.21, g); for (let i=0;i<3;i++) mk(G.box(0.88,0.03,0.36), M(WOOD2), 0, 0.3+i*0.45, 0, g); mk(G.sph(0.1,10,8), M(BRASS,{metalness:0.6}), -0.2, 0.42, 0, g); mk(G.box(0.16,0.2,0.12), M(0x6a4aa0), 0.2, 0.87, 0, g); },
  display(g, o){ const it=o.item && ITEMS[o.item]; const k=it ? it.kind : '';
    if (k==='fish'){ tank(g, 0.95, 0.6, 0.55, 0.55); itemAt(g, o.item, 0.62, 0.5); mk(G.box(0.3,0.08,0.02), brass(), 0, 0.4, 0.29, g); }
    else if (k==='bug'){ mk(G.cyl(0.36,0.4,0.6,12), M(WOOD2), 0, 0.3, 0, g); mk(G.sph(0.38,16,10,0,Math.PI*2,0,Math.PI/2), glass(0xe8f8ff,0.3), 0, 0.6, 0, g); itemAt(g, o.item, 0.62, 0.42); }
    else B.pedestal(g, o); },
  quilldesk(g){ mk(G.box(1.1,0.06,0.6), M(WOOD2), 0, 0.75, 0, g); for (const [x,z] of [[-0.5,-0.25],[0.5,-0.25],[-0.5,0.25],[0.5,0.25]]) mk(G.box(0.06,0.75,0.06), M(DARK), x, 0.37, z, g);
    mk(G.box(0.4,0.05,0.3), M(0x6a3a2a), -0.15, 0.8, 0, g); mk(G.box(0.36,0.02,0.26), M(0xfff8e8), -0.15, 0.83, 0, g); const q=mk(G.cone(0.03,0.3,5), M(0xf4f0e0), 0.25, 0.92, 0, g); q.rotation.z=-0.5; mk(G.cyl(0.05,0.05,0.07,8), M(0x2a2a3a), 0.25, 0.81, 0.1, g); },
  clocktower(g){ mk(G.box(0.8,1.0,0.8), M(0xe8dcc4), 0, 0.5, 0, g); roofTop(g, 0.8, 0.8, 1.0, 0x6a8a4a); const f=mk(G.cyl(0.28,0.28,0.04,20), M(0xfff8e8), 0, 0.55, 0.41, g); f.rotation.x=Math.PI/2;
    const h1=mk(G.box(0.03,0.2,0.02), M(DARK), 0, 0.62, 0.44, g); const h2=mk(G.box(0.03,0.15,0.02), M(DARK), 0.05, 0.55, 0.44, g); h2.rotation.z=-1.2; g.userData.spin=h1; },
  grandsign(g){ mk(G.box(1.5,0.45,0.08), M(BRASS,{metalness:0.7,roughness:0.25}), 0, 0, 0, g); board(g, 1.38, 0.36, 0, label(['GRAND EMPORIUM'],{w:384,h:96,size:40,bg:'#3a5a3a',fg:'#f0d070',border:'#d8a84a'}), 0.05); },
  weathervane(g){ mk(G.cyl(0.02,0.02,0.9,6), M(DARK), 0, 0.45, 0, g); const a=mk(G.box(0.7,0.02,0.02), M(0x4a9a7a,{metalness:0.5}), 0, 0.85, 0, g); const b=mk(G.box(0.02,0.02,0.7), M(0x4a9a7a,{metalness:0.5}), 0, 0.85, 0, g);
    const v=new THREE.Group(); v.position.y=1.0; g.add(v); mk(G.sph(0.12,10,8), M(0xb87333,{metalness:0.6}), 0, 0.05, 0, v).scale.set(1.6,0.8,0.8); mk(G.cone(0.06,0.2,6), M(0xb87333,{metalness:0.6}), 0.25, 0.08, 0, v).rotation.z=-1.3; g.userData.vane=v; },
  bell(g){ for (const s of [-1,1]) post(g, s*0.35, 1.6, DARK); mk(G.box(0.8,0.08,0.1), M(DARK), 0, 1.6, 0, g); mk(G.cone(0.2,0.32,14,1,true), M(0x9ab8e8,{metalness:0.7,roughness:0.2}), 0, 1.34, 0, g); mk(G.sph(0.05,8,6), M(0x9ab8e8,{metalness:0.7}), 0, 1.18, 0, g); addGlow(g, 1.35, 0.9, 0xb8d0ff); },
  plaque(g, o){ mk(G.box(0.7,0.32,0.05), brass(), 0, 0, 0, g); board(g, 0.62, 0.25, 0, label(['Founded by', o.player||'you'],{w:256,h:110,size:30,bg:'#c89a4a',fg:'#3a2a1a',border:null}), 0.03); },

  /* ---------- Marlo ---------- */
  tipboard(g){ for (const s of [-1,1]){ const l=mk(G.box(0.06,1.3,0.06), M(WOOD2), s*0.35, 0.62, 0.15, g); l.rotation.x=-0.18; } mk(G.box(0.8,0.6,0.04), M(0x2a3a30), 0, 0.95, 0.05, g).rotation.x=-0.18;
    const t=board(g, 0.72, 0.5, 0.95, label(['What\'s biting','ask the board!'],{w:256,h:180,bg:'#2a3a30',fg:'#f4f4ee',border:'#8b5e3a',size:30}), 0.08); t.rotation.x=-0.18; },
  livewell(g){ mk(G.box(1.0,0.5,0.7), M(WOOD), 0, 0.25, 0, g); mk(G.box(0.88,0.05,0.58), new THREE.MeshStandardMaterial({ color:0x3a8aa8, roughness:0.1, transparent:true, opacity:0.8 }), 0, 0.45, 0, g); for (const s of [-1,1]) mk(G.box(0.06,0.55,0.74), M(WOOD2), s*0.5, 0.27, 0, g); },
  baitbarrel(g){ mk(G.cyl(0.32,0.32,0.7,12), M(WOOD), 0, 0.35, 0, g); for (const y of [0.12,0.58]) mk(G.cyl(0.335,0.335,0.05,12), M(DARK), 0, y, 0, g); mk(G.cyl(0.29,0.29,0.02,12), M(0x6a5a3a), 0, 0.68, 0, g); const l=mk(G.cyl(0.02,0.02,0.6,5), M(WOOD2), 0.15, 0.85, 0, g); l.rotation.z=0.5; },
  recordboard(g, o){ post(g,-0.6,1.7); post(g,0.6,1.7); mk(G.box(1.3,0.95,0.05), M(0x2a3a30), 0, 1.15, 0, g);
    const L=(o.records||[]).slice(0,5).map(r=>`${r.n}  ${r.l}`); board(g, 1.22, 0.88, 1.15, label(['RECORDS', ...(L.length?L:['(none yet)'])],{w:320,h:240,bg:'#2a3a30',fg:'#f4f4ee',border:'#8b5e3a',size:26}), 0.03); },
  spyglass(g){ for (let i=0;i<3;i++){ const l=mk(G.cyl(0.025,0.025,1.2,5), M(DARK), Math.cos(i*2.1)*0.2, 0.55, Math.sin(i*2.1)*0.2, g); l.rotation.z=Math.cos(i*2.1)*0.25; l.rotation.x=-Math.sin(i*2.1)*0.25; }
    const t=mk(G.cyl(0.06,0.08,0.8,10), brass(), 0, 1.2, 0.1, g); t.rotation.x=1.2; },
  showroom(g){ mk(G.box(1.5,0.12,0.9), M(0xe8e0d0), 0, 0.06, 0, g); for (const s of [-1,1]) mk(G.box(0.06,1.4,0.9), M(0xe8f4f6), s*0.75, 0.7, 0, g); mk(G.box(1.56,0.08,0.96), M(BLUE), 0, 1.42, 0, g); mk(G.box(1.44,1.3,0.03), glass(), 0, 0.72, 0.44, g); tank(g, 0.6, 0.4, 0.35, 0.3); },
  marketcrate(g){ mk(G.box(1.0,0.45,0.6), M(0x6a8aa8), 0, 0.22, 0, g); for (let i=0;i<7;i++) mk(G.box(0.18,0.08,0.14), M(0xe8f4ff), -0.35+(i%4)*0.23, 0.48, -0.12+Math.floor(i/4)*0.24, g); const c=mk(G.box(0.4,0.26,0.02), label(['TODAY +5%'],{w:160,h:96,size:26}), 0, 0.72, 0.31, g); c.rotation.x=-0.3; },
  pearllamp(g){ mk(G.cyl(0.05,0.08,1.3,8), brass(), 0, 0.65, 0, g); mk(G.cyl(0.25,0.3,0.06,12), brass(), 0, 0.03, 0, g); mk(G.sph(0.2,14,12), glowMat(0xf0ecff), 0, 1.45, 0, g); addGlow(g, 1.45, 1.6, 0xe8e0ff); },
  latelantern(g){ post(g, 0, 1.8, DARK); mk(G.box(0.45,0.05,0.05), M(DARK), 0.2, 1.75, 0, g); lamp(g, 0.4, 1.55, 0, 0xffc860); },
  rareshelf(g){ shelfUnit(g, 1.2, 1.4, 0.4, 0x6a4a3a); for (let i=0;i<3;i++) mk(G.box(1.1,0.03,0.3), glowMat(0xa8e0ff), 0, 0.16+i*0.62, 0, g); mk(G.sph(0.12,10,8), glowMat(0x9ae0f0), -0.3, 0.3, 0, g); mk(G.ico(0.12,0), glowMat(0xe0a0ff), 0.3, 0.92, 0, g); },
  deeptank(g){ mk(G.cyl(0.42,0.42,0.12,16), M(DARK), 0, 0.06, 0, g); mk(G.cyl(0.38,0.38,1.6,16,1,true), glass(0x7ad0e8,0.3), 0, 0.92, 0, g); mk(G.cyl(0.42,0.42,0.1,16), M(DARK), 0, 1.75, 0, g); for (let i=0;i<5;i++) mk(G.sph(0.03,6,4), glass(0xffffff,0.6), (i%2-0.5)*0.15, 0.4+i*0.25, 0.1, g); },
  tideclock(g){ const f=mk(G.cyl(0.32,0.32,0.06,24), M(0xf4f0e8), 0, 0, 0.03, g); f.rotation.x=Math.PI/2; const r=mk(G.tor(0.32,0.04,8,24), brass(), 0, 0, 0.05, g); const h=mk(G.box(0.03,0.24,0.02), M(BLUE), 0, 0.08, 0.08, g); g.userData.spin=h; },
  baycounter(g){ mk(G.box(1.4,0.8,0.55), M(0x3a8a9a), 0, 0.4, 0, g); mk(G.box(1.5,0.06,0.62), M(0xf0e8d8), 0, 0.83, 0, g); for (let i=0;i<6;i++) mk(G.ico(0.09,0), M([0xf08a7a,0xf0c060,0xe86ab0][i%3]), -0.6+i*0.24, 0.12+(i%2)*0.5, 0.3, g); },
  rooflamp(g){ mk(G.cyl(0.25,0.3,0.4,10), M(0xf4f0e8), 0, 0.2, 0, g); mk(G.cyl(0.22,0.22,0.35,10), glowMat(0xfff0b0), 0, 0.57, 0, g); mk(G.cone(0.3,0.3,10), M(RED), 0, 0.9, 0, g); addGlow(g, 0.57, 2.2, 0xfff0b0);
    const beam=mk(G.cone(0.6,4,10,1,true), new THREE.MeshBasicMaterial({ color:0xfff4c0, transparent:true, opacity:0.12, depthWrite:false }), 2.0, 0.57, 0, g); beam.rotation.z=Math.PI/2; beam.castShadow=false; g.userData.beam=beam; },
  figurehead(g){ mk(G.cyl(0.18,0.08,0.8,8), M(0xe8d8c0), 0, 0, 0.3, g).rotation.x=1.2; mk(G.sph(0.16,10,8), M(0xe8d8c0), 0, 0.15, 0.62, g); mk(G.box(0.5,0.08,0.3), M(BRASS), 0, -0.25, 0.1, g); },
  anchorfountain(g){ mk(G.cyl(0.8,0.9,0.4,18), M(0xc8c0b0), 0, 0.2, 0, g); mk(G.cyl(0.7,0.7,0.05,18), new THREE.MeshStandardMaterial({ color:0x5ab0d0, roughness:0.1 }), 0, 0.38, 0, g); mk(G.cyl(0.06,0.06,1.0,8), M(0x4a4a50,{metalness:0.6}), 0, 0.85, 0, g);
    const a=mk(G.tor(0.25,0.05,8,16,Math.PI), M(0x4a4a50,{metalness:0.6}), 0, 0.55, 0, g); a.rotation.z=Math.PI; mk(G.box(0.4,0.06,0.06), M(0x4a4a50,{metalness:0.6}), 0, 1.25, 0, g); },

  /* ---------- Sprig ---------- */
  seedrack(g){ mk(G.box(0.8,1.3,0.12), M(WOOD), 0, 0.65, 0, g); for (let i=0;i<9;i++) mk(G.box(0.18,0.24,0.02), M([0xe8c060,0x8ac08a,0xe88a6a,0x9ac0e8,0xf0b0c0][i%5]), -0.24+(i%3)*0.24, 0.35+Math.floor(i/3)*0.36, 0.07, g); },
  bugjars(g){ shelfUnit(g, 1.0, 1.2, 0.3); for (let i=0;i<6;i++) jar(g, -0.3+(i%3)*0.3, 0.13+Math.floor(i/3)*0.53, 0, [GREEN,0xe8c060,BLUE][i%3]); },
  flowerbucket(g){ for (let i=0;i<3;i++){ const x=-0.45+i*0.45; mk(G.cyl(0.16,0.13,0.32,10), M(0x9aa8b0,{metalness:0.4}), x, 0.16, 0, g); for (let k=0;k<4;k++) bloom(g, x+((k%2)-0.5)*0.12, 0.25, ((k>>1)-0.5)*0.12, [0xe8403a,0xf8d040,0xf8a0c0,0xffffff,0x8a4ac0][(i+k)%5]); } },
  windowbox(g, o){ mk(G.box(1.3,0.28,0.32), M(WOOD), 0, 0.5, 0, g); for (const s of [-1,1]) mk(G.box(0.06,0.5,0.06), M(WOOD2), s*0.6, 0.25, 0, g); mk(G.box(1.2,0.04,0.26), M(0x6e4a30), 0, 0.64, 0, g);
    (o.flowers||[]).slice(0,5).forEach((id,i)=>{ const m=itemAt(g, id, 0.64, 0.42); if (m) m.position.x=-0.48+i*0.24; }); },
  feeder(g){ post(g, 0, 1.5, WOOD2); mk(G.cyl(0.3,0.3,0.04,12), M(WOOD), 0, 1.5, 0, g); mk(G.cone(0.34,0.25,12), M(RED), 0, 1.78, 0, g); for (let i=0;i<3;i++){ const w=mk(G.box(0.16,0.01,0.1), M([0xf8c030,0x9ad0f0,0xf0a0d0][i]), Math.cos(i*2)*0.25, 1.56, Math.sin(i*2)*0.25, g); w.rotation.y=i; } },
  pottingbench(g){ mk(G.box(1.2,0.06,0.5), M(WOOD), 0, 0.8, 0, g); for (const [x,z] of [[-0.55,-0.2],[0.55,-0.2],[-0.55,0.2],[0.55,0.2]]) mk(G.box(0.06,0.8,0.06), M(WOOD2), x, 0.4, z, g); for (let i=0;i<3;i++){ pot(g, -0.4+i*0.4, 0); g.children[g.children.length-1].position.y=0.94; bloom(g, -0.4+i*0.4, 0.95, 0, [0x4a7ae8,0x2a1a30,0x3ac08a][i]); } },
  beebed(g){ mk(G.box(1.3,0.18,0.7), M(WOOD), 0, 0.09, 0, g); mk(G.box(1.2,0.04,0.6), M(0x6e4a30), 0, 0.19, 0, g); for (let i=0;i<8;i++) bloom(g, -0.5+(i%4)*0.33, 0.12, (i>3?0.15:-0.15), [0xf8d040,0x8a6ae8,0xffffff][i%3]); mk(G.sph(0.06,8,6), M(0xf0c020), 0.2, 0.75, 0.1, g).scale.set(1.3,1,1); },
  nightbed(g){ mk(G.box(1.3,0.18,0.7), M(0x4a3a2a), 0, 0.09, 0, g); mk(G.box(1.2,0.04,0.6), M(0x2a2018), 0, 0.19, 0, g); for (let i=0;i<5;i++){ const x=-0.5+i*0.25; mk(G.cyl(0.012,0.012,0.4,4), M(0x3a6a4a), x, 0.4, 0, g); mk(G.sph(0.07,8,6), glowMat(0x9af0ff), x, 0.6, 0, g); } addGlow(g, 0.5, 1.4, 0x9af0ff); },
  nurseryshelf(g){ shelfUnit(g, 1.0, 1.2, 0.35, 0x3a8a9a); for (let i=0;i<6;i++){ mk(G.cyl(0.07,0.07,0.06,8), M(0xc8c0b0), -0.3+(i%3)*0.3, 0.16+Math.floor(i/3)*0.53, 0, g); mk(G.ico(0.07,0), M([0xf08a7a,0xf0c060,0xe86ab0][i%3]), -0.3+(i%3)*0.3, 0.25+Math.floor(i/3)*0.53, 0, g); } },
  seedtable(g){ mk(G.box(1.6,0.06,0.6), M(WOOD), 0, 0.75, 0, g); for (const [x,z] of [[-0.75,-0.25],[0.75,-0.25],[-0.75,0.25],[0.75,0.25]]) mk(G.box(0.06,0.75,0.06), M(WOOD2), x, 0.37, z, g); mk(G.box(1.5,0.4,0.5), glass(), 0, 1.0, 0, g); for (let i=0;i<4;i++) mk(G.box(0.2,0.26,0.02), M([0x4a7ae8,0xf8d040,0x9af0ff,0xe8303a][i]), -0.5+i*0.33, 0.92, 0, g); },
  hybridlab(g){ mk(G.box(1.2,0.75,0.55), M(WOOD2), 0, 0.37, 0, g); for (let i=0;i<3;i++){ const x=-0.4+i*0.4; mk(G.sph(0.17,14,10,0,Math.PI*2,0,Math.PI*0.6), glass(0xe8fff4,0.35), x, 0.78, 0, g); bloom(g, x, 0.74, 0, [0x7a8af0,0xf8d040,0xffffff][i]); } },
  glowhouse(g){ mk(G.box(1.2,0.1,1.0), M(0xc8c0b0), 0, 0.05, 0, g); mk(G.box(1.1,0.9,0.9), glass(0xd8fff0,0.3), 0, 0.55, 0, g); const r=mk(G.cone(0.85,0.5,4), glass(0xd8fff0,0.35), 0, 1.25, 0, g); r.rotation.y=Math.PI/4;
    for (let i=0;i<4;i++) mk(G.sph(0.08,8,6), glowMat(0xf8f4c0), -0.3+i*0.2, 0.35, 0, g); addGlow(g, 0.5, 2.0, 0xf8f4c0); },
  rosette(g){ const r=mk(G.cyl(0.18,0.18,0.03,16), M(BLUE), 0, 0, 0.02, g); r.rotation.x=Math.PI/2; const c=mk(G.cyl(0.1,0.1,0.04,12), M(0xf0d070), 0, 0, 0.04, g); c.rotation.x=Math.PI/2; for (const s of [-1,1]){ const t=mk(G.box(0.08,0.3,0.01), M(BLUE), s*0.07, -0.25, 0.02, g); t.rotation.z=s*0.2; } },
  cupola(g){ mk(G.cyl(0.55,0.6,0.25,14), M(0xe8e0d0), 0, 0.12, 0, g); mk(G.sph(0.55,16,10,0,Math.PI*2,0,Math.PI/2), glass(0xd8fff0,0.4), 0, 0.25, 0, g); mk(G.sph(0.07,8,6), M(BRASS,{metalness:0.6}), 0, 0.82, 0, g); },
  topiaryfox(g){ mk(G.cyl(0.3,0.35,0.3,10), M(0xc87a50), 0, 0.15, 0, g); const body=mk(G.sph(0.42,12,10), M(0x3f7a3a), 0, 0.7, 0, g); body.scale.set(1.3,0.85,0.8); mk(G.sph(0.3,12,10), M(0x3f7a3a), 0.5, 1.05, 0, g);
    for (const s of [-1,1]) mk(G.cone(0.1,0.22,6), M(0x3f7a3a), 0.5+s*0.06, 1.35, s*0.12, g); const tail=mk(G.sph(0.22,10,8), M(0x3f7a3a), -0.62, 0.9, 0, g); tail.scale.set(1.4,0.8,0.8); },
  rosearch(g){ for (const s of [-1,1]){ const a=mk(G.tor(0.55,0.05,8,16,Math.PI), M(0x6a8a4a), s*0.9, 0.9, 0, g); a.rotation.y=Math.PI/2; for (const z of [-0.55,0.55]) mk(G.cyl(0.05,0.05,0.9,6), M(0x6a8a4a), s*0.9, 0.45, z, g); for (let i=0;i<6;i++) mk(G.sph(0.08,8,6), M(i%2?0xe8405a:0xf8a0c0), s*0.9+0.04, 0.9+Math.sin(i/5*Math.PI)*0.55, Math.cos(i/5*Math.PI)*0.55, g); } },

  /* ---------- Russet ---------- */
  pole(g){ const p=mk(G.cyl(0.025,0.03,2.4,6), M(WOOD), 0, 1.15, 0, g); p.rotation.z=0.25; const c=mk(G.tor(0.1,0.015,6,12), M(0x8a8a90,{metalness:0.6}), -0.3, 2.3, 0, g); c.rotation.x=Math.PI/2; mk(G.cyl(0.1,0.05,0.15,8), M(0xc8a070), -0.3, 2.22, 0, g); },
  gloves(g){ post(g, 0, 1.0, WOOD2); mk(G.box(0.3,0.04,0.04), M(WOOD2), 0, 0.9, 0.05, g); for (const s of [-1,1]){ const gl=mk(G.box(0.12,0.2,0.05), M(0x8a5a3a), s*0.1, 0.75, 0.07, g); gl.rotation.z=s*0.15; } },
  coconuthook(g){ const p=mk(G.cyl(0.025,0.03,2.6,6), M(WOOD2), 0, 1.25, 0, g); p.rotation.z=-0.2; const h=mk(G.tor(0.1,0.02,6,10,Math.PI), M(0x8a8a90,{metalness:0.6}), 0.27, 2.5, 0, g); crate(g, 0.5, 0.2, WOOD, 0.45); for (let i=0;i<3;i++) mk(G.sph(0.11,10,8), M(0x6a4a2a), 0.4+i*0.1, 0.33, 0.2, g); },
  trailmap(g){ post(g,-0.3,1.3); post(g,0.3,1.3); mk(G.box(0.75,0.55,0.04), M(WOOD), 0, 1.05, 0, g); board(g, 0.68, 0.48, 1.05, label(['Trails','to every tree'],{w:256,h:180,size:30,bg:'#f0e2c0'}), 0.03); },
  saddlebags(g){ for (const s of [-1,1]){ mk(G.box(0.3,0.36,0.18), M(0x8a5a3a), s*0.24, 0.18, 0, g); mk(G.box(0.3,0.1,0.2), M(0x6a3a2a), s*0.24, 0.38, 0, g); } mk(G.box(0.4,0.05,0.25), M(0x6a3a2a), 0, 0.45, 0, g); },
  graftbench(g){ mk(G.box(1.0,0.06,0.45), M(WOOD), 0, 0.7, 0, g); for (const [x,z] of [[-0.45,-0.18],[0.45,-0.18],[-0.45,0.18],[0.45,0.18]]) mk(G.box(0.06,0.7,0.06), M(WOOD2), x, 0.35, z, g); for (let i=0;i<4;i++){ const c=mk(G.cyl(0.015,0.02,0.3,5), M(0x7a5a3a), -0.3+i*0.2, 0.74, 0, g); c.rotation.z=Math.PI/2; mk(G.sph(0.03,6,4), M(GREEN), -0.15+i*0.2, 0.75, 0, g); } mk(G.box(0.2,0.02,0.04), M(0xc0c8d0,{metalness:0.7}), 0.35, 0.74, 0.1, g); },
  sorttable(g){ mk(G.box(1.2,0.06,0.6), M(WOOD), 0, 0.72, 0, g); for (const [x,z] of [[-0.55,-0.25],[0.55,-0.25],[-0.55,0.25],[0.55,0.25]]) mk(G.box(0.06,0.72,0.06), M(WOOD2), x, 0.36, z, g);
    for (let i=0;i<3;i++){ crate(g, -0.4+i*0.4, 0, WOOD, 0.32); g.children[g.children.length-1].position.y+=0.75; g.children[g.children.length-2].position.y+=0.75; mk(G.sph(0.07,8,6), M([RED,0xf59a2f,0xf8d860][i]), -0.4+i*0.4, 1.0, 0, g); } mk(G.sph(0.05,8,6), glowMat(0xffe080), 0.4, 1.12, 0, g); },
  fruitstall(g){ mk(G.box(1.3,0.8,0.6), M(WOOD), 0, 0.4, 0, g); for (const s of [-1,1]) post(g, s*0.6, 1.8, WOOD2); const aw=mk(G.box(1.5,0.06,0.8), M(0xe8505a), 0, 1.8, 0.1, g); aw.rotation.x=0.2;
    for (let i=0;i<6;i++) mk(G.sph(0.09,8,6), M([RED,0xf59a2f,0xffb08a,0xc9d65a][i%4]), -0.45+i*0.18, 0.88, 0, g); },
  islemap(g){ mk(G.box(0.7,0.5,0.03), label(['Isles','fruit this way'],{w:256,h:180,size:30,bg:'#e8f0e0'}), 0, 0.9, 0, g); post(g,0,0.7,WOOD2); },
  ciderpress(g){ mk(G.box(0.9,0.12,0.9), M(WOOD2), 0, 0.06, 0, g); mk(G.cyl(0.32,0.32,0.5,14), M(WOOD), 0, 0.37, 0, g); for (const s of [-1,1]) post(g, s*0.42, 1.4, DARK); mk(G.box(1.0,0.12,0.12), M(DARK), 0, 1.35, 0, g); const sc=mk(G.cyl(0.05,0.05,0.7,8), M(0x6a6a70,{metalness:0.6}), 0, 0.98, 0, g); const h=mk(G.box(0.6,0.05,0.05), M(DARK), 0, 0.75, 0, g); g.userData.spin=h; },
  oakbarrels(g){ for (let i=0;i<3;i++){ const b=mk(G.cyl(0.3,0.3,0.7,12), M(0x8a5a3a), -0.6+i*0.6, 0.3, 0, g); b.rotation.z=Math.PI/2; for (const x of [-0.25,0.25]){ const r=mk(G.cyl(0.31,0.31,0.04,12), M(DARK), -0.6+i*0.6+x, 0.3, 0, g); r.rotation.z=Math.PI/2; } } },
  cidercart(g){ mk(G.box(1.1,0.5,0.6), M(0x5a8a4a), 0, 0.55, 0, g); for (const s of [-1,1]){ const w=mk(G.cyl(0.3,0.3,0.06,14), M(DARK), s*0.42, 0.3, 0.34, g); w.rotation.x=Math.PI/2; } for (let i=0;i<5;i++) mk(G.cyl(0.05,0.06,0.25,8), glass(0xe8a040,0.85), -0.35+i*0.17, 0.92, 0, g); board(g, 1.0, 0.25, 0.55, label(['CIDER'],{w:192,h:56,size:30,bg:'#f4e4c0'}), 0.31); },
  sampler(g, o){ mk(G.box(1.4,0.9,0.1), M(WOOD), 0, 1.0, 0, g); post(g,-0.65,1.5); post(g,0.65,1.5); (o.fruits||[]).slice(0,8).forEach((id,i)=>{ const m=itemAt(g, id, 0, 0.22); if (m){ m.position.x=-0.5+(i%4)*0.33; m.position.y+=0.78+Math.floor(i/4)*0.38; m.position.z=0.08; } }); },
  apprentice(g){ const l=new THREE.Group(); g.add(l); for (const s of [-1,1]) mk(G.box(0.05,1.8,0.05), M(WOOD), s*0.2, 0.9, 0, l); for (let i=0;i<5;i++) mk(G.box(0.4,0.04,0.04), M(WOOD), 0, 0.3+i*0.33, 0, l); l.rotation.x=-0.3; mk(G.cyl(0.2,0.16,0.22,10), M(0xc8a070), 0.5, 0.11, 0.2, g); },

  /* ---------- the farmhand ---------- */
  toolshed(g){ mk(G.box(1.2,1.1,0.9), M(0x8a6a4a), 0, 0.55, 0, g); roofTop(g, 1.2, 0.9, 1.1, 0x5a7a4a); mk(G.box(0.5,0.85,0.03), M(WOOD2), 0, 0.45, 0.46, g); const r=mk(G.cyl(0.02,0.02,1.0,5), M(WOOD), 0.55, 0.5, 0.5, g); r.rotation.z=0.15; },
  compostbin(g){ for (let i=0;i<4;i++){ const a=i*Math.PI/2; const s=mk(G.box(0.9,0.6,0.06), M(WOOD), Math.sin(a)*0.42, 0.3, Math.cos(a)*0.42, g); s.rotation.y=a; } mk(G.box(0.8,0.1,0.8), M(0x4a3a24), 0, 0.5, 0, g); },
  sprinkler(g){ mk(G.cyl(0.04,0.04,0.7,6), M(0x6a7078,{metalness:0.6}), 0, 0.35, 0, g); const h=mk(G.box(0.4,0.04,0.04), M(0x6a7078,{metalness:0.6}), 0, 0.72, 0, g); g.userData.spin=h; mk(G.sph(0.06,8,6), new THREE.MeshStandardMaterial({ color:0x9ad8f0, transparent:true, opacity:0.6 }), 0.2, 0.72, 0, g); },
  kitchenrow(g, o){ mk(G.box(1.6,0.08,0.45), M(0x6e4a30), 0, 0.04, 0, g); (o.crops||[]).slice(0,6).forEach((id,i)=>{ const m=itemAt(g, id, 0.08, 0.26); if (m) m.position.x=-0.6+i*0.24; }); },
  rowmarkers(g){ for (let i=0;i<4;i++){ const x=-0.6+i*0.4; mk(G.box(0.04,0.4,0.04), M(WOOD), x, 0.2, 0, g); mk(G.box(0.18,0.12,0.02), M([RED,BLUE,0xf0c040,GREEN][i]), x, 0.4, 0.02, g); } },
  barrow2(g){ mk(G.box(0.6,0.25,0.45), M(0x6a8aa8), 0, 0.42, 0, g); const w=mk(G.cyl(0.18,0.18,0.06,12), M(DARK), 0.42, 0.18, 0, g); w.rotation.x=Math.PI/2; for (const s of [-1,1]){ const h=mk(G.cyl(0.02,0.02,0.7,5), M(WOOD), -0.45, 0.45, s*0.18, g); h.rotation.z=1.3; } },
  seedtins(g){ shelfUnit(g, 0.8, 1.0, 0.3); for (let i=0;i<6;i++) mk(G.cyl(0.08,0.08,0.16,10), M([0xd8604d,0x6a9ac8,0xe8c060][i%3],{metalness:0.4}), -0.24+(i%3)*0.24, 0.2+Math.floor(i/3)*0.43, 0, g); },
  crocks(g){ for (let i=0;i<3;i++){ mk(G.sph(0.22,12,10), M(0xc8a878), -0.5+i*0.5, 0.25, 0, g).scale.set(1,1.2,1); mk(G.cyl(0.13,0.13,0.06,10), M(DARK), -0.5+i*0.5, 0.52, 0, g); } },
  gardenhive(g){ mk(G.box(0.6,0.2,0.6), M(WOOD2), 0, 0.1, 0, g); for (let i=0;i<3;i++) mk(G.box(0.55,0.22,0.55), M(0xf0d080), 0, 0.32+i*0.23, 0, g); mk(G.box(0.65,0.06,0.65), M(0x8a6a4a), 0, 1.0, 0, g); for (let i=0;i<3;i++) mk(G.sph(0.04,6,4), M(0xf0c020), Math.cos(i*2)*0.5, 0.9+i*0.1, Math.sin(i*2)*0.5, g); },
  flourSacks(g){ for (let i=0;i<3;i++){ const s=mk(G.sph(0.25,10,8), M(0xf0ead8), -0.3+i*0.3, 0.25, (i%2)*0.15, g); s.scale.set(0.9,1.2,0.8); } },
  umbrella(g){ mk(G.cyl(0.03,0.03,2.2,6), M(0xe8e0d0), 0, 1.1, 0, g); const c=mk(G.cone(1.2,0.5,10), M(0xe8505a), 0, 2.3, 0, g); mk(G.cone(1.21,0.5,10,1,true,0,Math.PI/5), M(0xfff4dc), 0, 2.3, 0, g); },
  produceboxes(g){ for (let i=0;i<3;i++){ crate(g, -0.5+i*0.5, 0, WOOD, 0.42); for (let k=0;k<3;k++) mk(G.sph(0.06,6,4), M([RED,0xf08a2a,0x9ad86a][i]), -0.6+i*0.5+k*0.1, 0.28, 0, g); } },
  pieoven(g){ mk(G.box(1.0,0.5,0.8), M(0xb8684a), 0, 0.25, 0, g); const d=mk(G.sph(0.5,14,10,0,Math.PI*2,0,Math.PI/2), M(0xc87a50), 0, 0.5, 0, g); mk(G.box(0.36,0.3,0.05), M(0x2a1a14), 0, 0.65, 0.42, g); mk(G.cyl(0.08,0.08,0.5,8), M(0x8a4a3a), 0.25, 1.15, -0.1, g); addGlow(g, 0.65, 0.8, 0xff9050); },
  ribbon(g, o){ mk(G.cyl(0.16,0.2,0.6,10), M(0xe8dcc4), 0, 0.3, 0, g); itemAt(g, o.item, 0.6, 0.45); const r=mk(G.cyl(0.1,0.1,0.02,12), M(BLUE), 0.18, 0.45, 0.17, g); r.rotation.x=Math.PI/2; },
  farmsign(g, o){ post(g,-0.55,1.6); post(g,0.55,1.6); mk(G.box(1.3,0.5,0.06), M(WOOD), 0, 1.3, 0, g); board(g, 1.22, 0.42, 1.3, label([(o.island||'Island')+' Farm'],{w:384,h:128,size:44,bg:'#f0e2c0'}), 0.04); },
};

// the props always at the farmhand's spot, by tier: a crate, then a wheelbarrow, then the stand
export function buildFarmBase(tier){ const g=new THREE.Group();
  const c=crate(g, 0, 0, WOOD, 0.6); g.userData.crate=c;
  if (tier>=1) { const b=new THREE.Group(); B.barrow2(b); b.position.set(-1.0, 0, 0.3); b.rotation.y=0.5; g.add(b); }
  if (tier>=2) { const s=new THREE.Group(); mk(G.box(1.4,0.8,0.6), M(WOOD), 0, 0.4, 0, s); for (const k of [-1,1]) post(s, k*0.65, 1.7, WOOD2); const a=mk(G.box(1.6,0.06,0.8), M(0x5a9a5a), 0, 1.7, 0.1, s); a.rotation.x=0.2;
    for (let i=0;i<6;i++) mk(G.sph(0.09,8,6), M([0xe2483d,0xf08a2a,0x9ad86a][i%3]), -0.45+i*0.18, 0.88, 0, s); s.position.set(1.2, 0, -0.2); g.add(s); }
  // a watering can
  const can=new THREE.Group(); mk(G.cyl(0.15,0.17,0.3,10), M(0x6a9a8a,{metalness:0.4}), 0, 0.15, 0, can); const sp=mk(G.cyl(0.02,0.03,0.35,6), M(0x6a9a8a,{metalness:0.4}), 0.2, 0.25, 0, can); sp.rotation.z=-0.9; can.position.set(0.5, 0, 0.5); g.add(can);
  return g; }

export function buildImpProp(kind, o={}){ const g=new THREE.Group(); const f=B[kind]; if (f) f(g, o); else mk(G.box(0.3,0.3,0.3), M(0xc8a070), 0, 0.15, 0, g); return g; }
export const PROP_KINDS = Object.keys(B);

/* ---------- the new goods ---------- */
const bottle = (g, c, cork=0x9a6a3a, gold=false) => { const gl=new THREE.MeshStandardMaterial({ color:c, transparent:true, opacity:0.88, roughness:0.15, emissive:c, emissiveIntensity:0.12 });
  mk(G.cyl(0.16,0.17,0.42,14), gl, 0, 0.21, 0, g); mk(G.cyl(0.06,0.13,0.14,10), gl, 0, 0.49, 0, g); mk(G.cyl(0.055,0.05,0.08,8), M(cork), 0, 0.6, 0, g);
  mk(G.cyl(0.165,0.165,0.14,14), M(gold?0xd8a84a:0xf4e4c0, gold?{metalness:0.5}:undefined), 0, 0.22, 0, g); };
FURN_BUILDERS.imp_cider = g => bottle(g, 0xe8a040);
FURN_BUILDERS.imp_agedcider = g => bottle(g, 0xa85a20, 0x5a3a24, true);
FURN_BUILDERS.imp_pickles = g => { mk(G.cyl(0.18,0.18,0.36,14), glass(0xd8f0c0,0.55), 0, 0.18, 0, g); for (let i=0;i<4;i++){ const p=mk(G.cap(0.04,0.2,4,8), M(0x6a9a3a), (i%2-0.5)*0.12, 0.18, ((i>>1)-0.5)*0.1, g); p.rotation.z=0.1*i; } mk(G.cyl(0.19,0.19,0.06,14), M(0xd8604d), 0, 0.39, 0, g); };
FURN_BUILDERS.imp_farmpie = g => { mk(G.cyl(0.3,0.26,0.1,16), M(0xe8dcc4), 0, 0.05, 0, g); const t=mk(G.cyl(0.27,0.27,0.08,16), M(0xd8a060), 0, 0.12, 0, g); for (let i=0;i<4;i++){ const s=mk(G.box(0.05,0.02,0.3), M(0xc88a4a), 0, 0.17, 0, g); s.rotation.y=i*Math.PI/4; } };
// Perfect fruit: the fruit itself, a touch bigger, with a little gold star ring
export function registerPerfect(){ for (const id of Object.keys(ITEMS)) if (/^perfect_/.test(id)){ const of=ITEMS[id].of;
  FURN_BUILDERS['imp_'+id] = g => { const m=buildItemModel(of); m.scale.setScalar(1.15); g.add(m); const r=mk(G.tor(0.36,0.025,6,24), M(0xf0c040,{metalness:0.6,roughness:0.3}), 0, 0.02, 0, g); r.rotation.x=Math.PI/2; mk(G.ico(0.07,0), M(0xf8d860,{emissive:0xc89a20,emissiveIntensity:0.4}), 0.22, 0.6, 0, g); }; } }
registerPerfect();
