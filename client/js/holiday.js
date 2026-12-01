// v1.113 December on the island: string lights go up along the roofs of houses and shops, a little snow sits on some of
// the decorated roofs, and pines (and bare trees and palms near houses) get lights and ornaments. A few things on
// December 1, a few more every day, until by Christmas every house and shop is lit and most of the pines are dressed.
// Everything comes down after January 6.
//
// Which things are decorated is fixed per island (a rank from the island seed), so a visitor sees the same island as
// its owner, and nothing ever comes down mid-season. All bulbs, ornaments and snow are drawn as a handful of instanced
// meshes for the whole island; points are worked out once per building and tree and cached.
import * as THREE from 'three';
import { mulberry32, hashStr } from './util.js';
import { holidayOf, HOLIDAY_SHARE } from './holiday-core.js';
import { BULB_COLS, bulbMat } from './plaza.js';

const HOUSE_KINDS = new Set(['home','rhome']);
const SHOP_KINDS = new Set(['shop','aquarium','garden','museum','hall','tearoom','postoffice','nook','antiques','bathhouse','forge','workshop','reefhall','tower']);
const ORN_COLS = [0xd8282a, 0xe8b830, 0xc8ccd4, 0x2a6ad8, 0x2a9a5a, 0xb83a8a];
const rank = s => hashStr(s)/4294967296;

export function createHoliday(D){
  // D: { THREE scene bits: OUT, renderer }, ents, trees, S(), Time, World, groundY, TRIP, isIsleKey(key), litOwn() (player's own lights this season)
  const root=new THREE.Group(); root.name='holiday'; D.OUT.add(root);
  const bulbGeo=new THREE.SphereGeometry(0.068, 8, 6); bulbGeo.scale(1,1.3,1);
  const ornGeo=new THREE.SphereGeometry(0.085, 10, 8);
  const ornMats=ORN_COLS.map(c=>new THREE.MeshPhysicalMaterial({ color:c, metalness:0.55, roughness:0.22, clearcoat:1, clearcoatRoughness:0.05 }));
  const snowMat=new THREE.MeshStandardMaterial({ color:0xf6f9fc, roughness:0.85, side:THREE.DoubleSide, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 });
  // soft halos round the bulbs after dark
  const haloTex=(()=>{ const cv=document.createElement('canvas'); cv.width=cv.height=64; const x=cv.getContext('2d'), g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.12,'rgba(255,255,255,.7)'); g.addColorStop(0.35,'rgba(255,255,255,.18)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(cv); })();
  const haloMat=new THREE.PointsMaterial({ size:1.5, map:haloTex, vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:0 });
  let meshes=[], halo=null, sig='', cacheB=new Map(), cacheT=new Map();

  function clear(){ for (const m of meshes){ root.remove(m); m.dispose && m.dispose(); } meshes=[]; if (halo){ root.remove(halo); halo.geometry.dispose(); halo=null; } }

  /* ---------- roofs: a height map of the building seen from straight above ---------- */
  const rt=new THREE.WebGLRenderTarget(96, 96), tmpScene=new THREE.Scene();
  const hmMat=new THREE.ShaderMaterial({ uniforms:{ y0:{ value:0 } },
    vertexShader:`varying vec3 vW; varying vec3 vN; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`uniform float y0; varying vec3 vW; varying vec3 vN; void main(){ float h=clamp((vW.y-y0)/16.0,0.0,0.9999)*255.0; vec3 n=normalize(vN); if (n.y<0.0) n=-n;
      gl_FragColor=vec4(floor(h)/255.0, fract(h), n.x*0.5+0.5, 0.02+0.98*(n.z*0.5+0.5)); }`, side:THREE.DoubleSide });
  function roofPoints(e){
    const obj=e.obj; obj.updateMatrixWorld(true); const box=new THREE.Box3();
    obj.traverse(o=>{ if (o.isMesh && o.visible && !(o.material && o.material.visible===false) && !o.isSprite){ o.geometry.computeBoundingBox && !o.geometry.boundingBox && o.geometry.computeBoundingBox(); if (o.geometry.boundingBox) box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
    if (box.isEmpty()) return { edge:[], snow:[] };
    const step=0.12, W=Math.min(128, Math.ceil((box.max.x-box.min.x)/step)+2), H=Math.min(128, Math.ceil((box.max.z-box.min.z)/step)+2), cx=(box.min.x+box.max.x)/2, cz=(box.min.z+box.max.z)/2;
    const gy=D.groundY(e.pos.x, e.pos.z), y0=gy-1;
    const cam=new THREE.OrthographicCamera(-W*step/2, W*step/2, H*step/2, -H*step/2, 0.1, box.max.y-y0+4); cam.position.set(cx, box.max.y+2, cz); cam.up.set(0,0,-1); cam.lookAt(cx, y0, cz); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    rt.setSize(W, H); hmMat.uniforms.y0.value=y0;
    const hidden=[]; obj.traverse(o=>{ if (o.visible && (o.isSprite || o.isPoints || o.isLine || (o.material && (o.material.visible===false || (o.material.transparent && o.material.depthWrite===false))))){ o.visible=false; hidden.push(o); } });
    const parent=obj.parent, idx=parent?parent.children.indexOf(obj):-1, R=D.renderer, prevT=R.getRenderTarget(), prevC=new THREE.Color(), prevA=R.getClearAlpha(); R.getClearColor(prevC);
    tmpScene.add(obj); obj.updateMatrixWorld(true); tmpScene.overrideMaterial=hmMat;
    R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(tmpScene, cam);
    const px=new Uint8Array(W*H*4); R.readRenderTargetPixels(rt, 0, 0, W, H, px);
    R.setRenderTarget(prevT); R.setClearColor(prevC, prevA); tmpScene.overrideMaterial=null; tmpScene.remove(obj); if (parent){ parent.children.splice(idx,0,obj); obj.parent=parent; } obj.updateMatrixWorld(true);   // back where it was, same place in the list
    for (const o of hidden) o.visible=true;
    const hAt=new Float32Array(W*H).fill(-1), nrm=new Float32Array(W*H*3), v=new THREE.Vector3();
    for (let i=0;i<W*H;i++){ if (px[i*4+3]===0) continue; const y=y0+(px[i*4]+px[i*4+1]/255)/255*16; if (y<gy+1.45) continue;   // walls, porches, lamps: only roofs count
      hAt[i]=y; const nx=px[i*4+2]/255*2-1, nz=((px[i*4+3]/255)-0.02)/0.98*2-1; nrm[i*3]=nx; nrm[i*3+2]=nz; nrm[i*3+1]=Math.sqrt(Math.max(0,1-nx*nx-nz*nz)); }
    const world=(i,j)=>{ v.set(((i+0.5)/W)*2-1, ((j+0.5)/H)*2-1, 0).unproject(cam); return [v.x, v.z]; };
    const edge=[], isE=new Uint8Array(W*H);
    for (let j=1;j<H-1;j++) for (let i=1;i<W-1;i++){ const k=j*W+i, h=hAt[k]; if (h<0) continue;
      let isEdge=false; for (const q of [k-1,k+1,k-W,k+W]){ const hq=hAt[q]; if (hq<0 || h-hq>1.0){ isEdge=true; break; } }   // the roof's outline, or a sheer drop to a lower roof (not just a steep slope)
      if (isEdge){ isE[k]=1; const [x,z]=world(i,j); edge.push([x, h, z]); } }
    // snow: a thin layer laid over the roof itself (a grid through the height map, lifted a little), in drifts with bare patches
    const ok=k=>hAt[k]>=0 && !isE[k] && nrm[k*3+1]>0.5, sx=e.pos.x*0.37, sz=e.pos.z*0.29, tri=[], nor=[];
    const lift=k=>{ const [x,z]=world(k%W, Math.floor(k/W)); return [x+nrm[k*3]*0.035, hAt[k]+nrm[k*3+1]*0.035, z+nrm[k*3+2]*0.035]; };
    for (let j=1;j<H-2;j++) for (let i=1;i<W-2;i++){ const a=j*W+i, b=a+1, c=a+W, d=c+1; if (!ok(a)||!ok(b)||!ok(c)||!ok(d)) continue;
      const hs=[hAt[a],hAt[b],hAt[c],hAt[d]]; if (Math.max(...hs)-Math.min(...hs)>0.3) continue;
      const [x,z]=world(i,j), n=Math.sin(x*0.8+sx)*Math.cos(z*0.7+sz)+Math.sin(x*2.3-z*1.9+sx)*0.35; if (n<0.0) continue;
      const A=lift(a), B=lift(b), Cc=lift(c), Dd=lift(d), N=k=>[nrm[k*3],nrm[k*3+1],nrm[k*3+2]]; tri.push(...A, ...B, ...Cc, ...B, ...Dd, ...Cc); nor.push(...N(a), ...N(b), ...N(c), ...N(b), ...N(d), ...N(c)); }   // wound to face up
    // thin the edge points to one every ~0.26 m
    const keep=[]; const cell=new Map(); const ck=(x,z)=>Math.floor(x/0.26)+':'+Math.floor(z/0.26);
    for (const p of edge){ const c=ck(p[0],p[2]); if (cell.has(c)) continue; if (keep.length && keep.slice(-8).some(q=>Math.hypot(q[0]-p[0],q[2]-p[2])<0.2)) continue; cell.set(c,1); keep.push(p); }
    return { edge:keep, snow:new Float32Array(tri), snowN:new Float32Array(nor) }; }

  /* ---------- trees: points on the foliage (pines) or along the branches (bare trees, palms) ---------- */
  function treePoints(t){
    const g=t.obj, ud=g.userData, out={ bulbs:[], orns:[] }; g.updateMatrixWorld(true); const r=mulberry32(hashStr('htree:'+t.key));
    const verts=(mesh)=>{ const p=mesh.geometry.attributes.position, a=[], v=new THREE.Vector3(); const st=Math.max(1, Math.floor(p.count/2500)); for (let i=0;i<p.count;i+=st){ v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld); a.push([v.x,v.y,v.z]); } return a; };
    const cx=t.pos.x, cz=t.pos.z, spaced=(list,n,minD)=>{ const o=[]; for (let k=0;k<list.length*3 && o.length<n;k++){ const p=list[Math.floor(r()*list.length)]; if (o.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])>minD)) o.push(p); } return o; };
    if (ud.form==='conifer' && ud.foliage){
      const vs=verts(ud.foliage); if (!vs.length) return out; let y0=1e9, y1=-1e9; for (const p of vs){ y0=Math.min(y0,p[1]); y1=Math.max(y1,p[1]); }
      const NB=14, bmax=new Float32Array(NB), bin=y=>Math.min(NB-1, Math.max(0, Math.floor((y-y0)/(y1-y0+1e-6)*NB)));
      for (const p of vs){ const d=Math.hypot(p[0]-cx,p[2]-cz), b=bin(p[1]); if (d>bmax[b]) bmax[b]=d; }
      const env=y=>{ const f=(y-y0)/(y1-y0+1e-6)*NB-0.5, b=Math.max(0,Math.min(NB-1,Math.floor(f))), b2=Math.min(NB-1,b+1), k=Math.max(0,Math.min(1,f-b)); return bmax[b]*(1-k)+bmax[b2]*k; };
      const H=y1-y0, turns=4.5, N=Math.round(40+H*14), ph=r()*Math.PI*2;
      for (let i=0;i<N;i++){ const s=i/(N-1), y=y0+H*(0.06+0.86*s), a=ph+s*turns*Math.PI*2, rr=env(y)*0.9; if (rr<0.12) continue; out.bulbs.push([cx+Math.cos(a)*rr, y, cz+Math.sin(a)*rr]); }
      const outer=vs.filter(p=>{ const d=Math.hypot(p[0]-cx,p[2]-cz); return p[1]<y0+H*0.86 && p[1]>y0+H*0.08 && d>env(p[1])*0.82; });
      for (const p of spaced(outer, Math.round(10+H*4), 0.42)){ const d=Math.hypot(p[0]-cx,p[2]-cz)||1; out.orns.push([p[0]+(p[0]-cx)/d*0.03, p[1]-0.07, p[2]+(p[2]-cz)/d*0.03]); }
      out.top=[cx, y1+0.12, cz]; }
    else if (ud.form==='leafy' && ud.foliage){   // brown winter leaves: fairy lights sit on the outside of the canopy
      const vs=verts(ud.foliage); if (!vs.length) return out; let y0=1e9, y1=-1e9, dm=0; for (const p of vs){ y0=Math.min(y0,p[1]); y1=Math.max(y1,p[1]); dm=Math.max(dm, Math.hypot(p[0]-cx,p[2]-cz)); }
      const H=y1-y0, outer=vs.filter(p=>p[1]>y0+H*0.2 && (Math.hypot(p[0]-cx,p[2]-cz)>dm*0.55 || p[1]>y0+H*0.8));
      out.bulbs=spaced(outer, Math.round(30+H*8), 0.24).map(p=>{ const d=Math.hypot(p[0]-cx,p[2]-cz)||1; return [p[0]+(p[0]-cx)/d*0.04, p[1], p[2]+(p[2]-cz)/d*0.04]; }); }
    else if (ud.trunk && (ud.form==='bare' || ud.form==='palm' || ud.form==='leafy')){
      const vs=verts(ud.trunk); if (!vs.length) return out; let y0=1e9, y1=-1e9; for (const p of vs){ y0=Math.min(y0,p[1]); y1=Math.max(y1,p[1]); }
      const H=y1-y0, pool=vs.filter(p=>ud.form==='palm' ? (p[1]>y0+H*0.15 && p[1]<y0+H*0.85) : p[1]>y0+H*0.4);
      out.bulbs=spaced(pool, ud.form==='palm'?26:Math.round(36+H*6), ud.form==='palm'?0.16:0.2).map(p=>{ const d=Math.hypot(p[0]-cx,p[2]-cz)||1; return [p[0]+(p[0]-cx)/d*0.05, p[1], p[2]+(p[2]-cz)/d*0.05]; }); }
    return out; }

  // the buildings and trees, each with its rank and kind
  function things(){
    const S=D.S(), seed=S.seed, bl=[], tr=[];
    for (const e of D.ents){ if (e.removed || !e.obj || !e.obj.visible) continue; const house=HOUSE_KINDS.has(e.kind), shop=SHOP_KINDS.has(e.kind); if (!house && !shop) continue;
      if (e.pos.x>500) continue;   // rooms
      const id=e.kind+':'+Math.round(e.pos.x)+','+Math.round(e.pos.z); bl.push({ e, id, house, u:rank('hb:'+id+':'+seed) }); }
    const near=(x,z,d)=>bl.some(b=>Math.hypot(b.e.pos.x-x, b.e.pos.z-z)<d);
    for (const t of D.trees){ if (t.removed || !t.obj || t.obj.visible===false || (t.stage!==undefined && t.stage<3) || D.isIsleKey(t.key)) continue; const f=t.obj.userData.form; if (!f) continue;
      const kind = f==='conifer' ? 'pine' : f==='palm' ? 'palm' : 'broad', by=near(t.pos.x, t.pos.z, 14);
      if (kind!=='pine' && !by) continue;
      let u=rank('ht:'+t.key+':'+seed); if (kind==='pine' && by) u*=0.55; tr.push({ t, kind, u }); }
    return { bl, tr }; }

  function refresh(force){
    const H = D.TRIP ? null : holidayOf(D.Time.now());
    if (!H){ if (meshes.length || halo) clear(); sig=''; return; }
    const S=D.S(), { bl, tr }=things(), own=D.litOwn();
    const key=[D.Time.dayKey(), own?1:0, bl.map(b=>b.id+(b.e.obj.uuid.slice(0,6))).join(','), tr.length, tr.reduce((s,x)=>s+x.t.obj.id,0)].join('|');
    if (!force && key===sig) return; sig=key; clear();
    const p=H.p, bulbs=BULB_COLS.map(()=>[]), orns=ORN_COLS.map(()=>[]), snow=[];
    for (const b of bl){ const share=b.house ? HOLIDAY_SHARE.house(p) : HOLIDAY_SHARE.shop(p), mine=b.e.kind==='home' && own;
      if (!(b.u<share || mine)) continue;
      const ck=b.id+':'+b.e.obj.uuid; let pts=cacheB.get(ck); if (!pts){ try { pts=roofPoints(b.e); } catch(err){ console.warn('holiday roof', err); pts={ edge:[], snow:[] }; } cacheB.set(ck, pts); }
      const warm=rank('hw:'+b.id+':'+S.seed)<0.35;
      pts.edge.forEach((q,i)=>bulbs[warm?5:i%5].push([q[0], q[1]-0.07, q[2]]));
      // a little snow on some roofs: soft clumps in drifts along the upper roof
      if (rank('hs:'+b.id+':'+S.seed)<HOLIDAY_SHARE.snow(p) && pts.snow.length) snow.push([pts.snow, pts.snowN]); }
    for (const x of tr){ const share=HOLIDAY_SHARE[x.kind](p); if (x.u>=share) continue;
      const ck=x.t.key+':'+x.t.obj.uuid; let pts=cacheT.get(ck); if (!pts){ try { pts=treePoints(x.t); } catch(err){ console.warn('holiday tree', err); pts={ bulbs:[], orns:[] }; } cacheT.set(ck, pts); }
      const warm=x.kind!=='pine' || rank('tw:'+x.t.key+':'+S.seed)<0.3;
      pts.bulbs.forEach((q,i)=>bulbs[warm?5:i%5].push(x.kind==='pine' ? q : [q[0],q[1],q[2],0.6]));   // smaller fairy lights on the brown winter canopies and palms
      if (x.kind==='pine'){ const dress=Math.min(1, 0.45+p*0.7), r=mulberry32(hashStr('orn:'+x.t.key)); pts.orns.forEach((q,i)=>{ if (r()<dress) orns[i%ORN_COLS.length].push(q); }); } }
    const dm=new THREE.Object3D(), up=new THREE.Vector3(0,1,0), nv=new THREE.Vector3();
    bulbs.forEach((list,ci)=>{ if (!list.length) return; const im=new THREE.InstancedMesh(bulbGeo, bulbMat(ci), list.length); list.forEach(([x,y,z,sc],i)=>{ dm.position.set(x,y,z); dm.rotation.set(0,0,0); dm.scale.setScalar(sc||1); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
      im.castShadow=false; im.receiveShadow=false; im.computeBoundingSphere(); root.add(im); meshes.push(im); });
    orns.forEach((list,ci)=>{ if (!list.length) return; const im=new THREE.InstancedMesh(ornGeo, ornMats[ci], list.length); list.forEach(([x,y,z],i)=>{ dm.position.set(x,y,z); dm.rotation.set(0,0,0); dm.scale.setScalar(0.85+((i*37)%10)/20); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
      im.castShadow=false; im.computeBoundingSphere(); root.add(im); meshes.push(im); });
    if (snow.length){ const n=snow.reduce((t,a)=>t+a[0].length,0), pos=new Float32Array(n), nor=new Float32Array(n); let o=0; for (const [a,b] of snow){ pos.set(a,o); nor.set(b,o); o+=a.length; }
      const geo=new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos,3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor,3)); geo.computeBoundingSphere();
      const m=new THREE.Mesh(geo, snowMat); m.castShadow=false; m.receiveShadow=true; m.dispose=()=>geo.dispose(); root.add(m); meshes.push(m); }
    // halos
    const all=[]; bulbs.forEach((l,ci)=>l.forEach(q=>all.push([[q[0],q[1],q[2]], BULB_COLS[ci]]))); if (all.length){ const pos=new Float32Array(all.length*3), col=new Float32Array(all.length*3), c=new THREE.Color();
      all.forEach(([q,h],i)=>{ pos.set(q,i*3); c.setHex(h); col.set([c.r,c.g,c.b],i*3); }); const geo=new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos,3)); geo.setAttribute('color', new THREE.BufferAttribute(col,3));
      halo=new THREE.Points(geo, haloMat); halo.frustumCulled=false; halo.renderOrder=2; root.add(halo); }
    root.userData.counts={ bulbs:bulbs.reduce((s,l)=>s+l.length,0), orns:orns.reduce((s,l)=>s+l.length,0), snow:snow.length, buildings:bl.length, trees:tr.length }; }

  function update(t){ if (halo){ const n=D.World.night; haloMat.opacity=n*0.9*(0.9+0.1*Math.sin(t*2.1)); halo.visible=n>0.02; } }
  return { refresh, update, root, forget(){ cacheB.clear(); cacheT.clear(); sig=''; } };
}
