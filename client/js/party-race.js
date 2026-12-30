/* =====================================================================
   RACES: the Rowboat Race, the Bike Race and Leaky Rowboat (co-op). The rules live in race-core.js.
   Each race happens on its own little race island, a separate scene like Cay Bay: everyone who joins fades over
   to it together and fades back home at the end. Nothing on the home island moves or gets in the way.
   One player hosts: their game runs the lobby, the clock, the buddies and the results, and sends them out through
   the live room (`game` messages whose k starts with "R:"). Every player rows or pedals their own racer and sends
   where it is; Leaky Rowboat's boat is run by the host, and the other seat sends its strokes or bails.
   Practice puts islanders in the other seats. Prizes only with 2 or more real players.
   ===================================================================== */
import * as THREE from 'three';
import { M, mk, G, buildBike, textSprite, buildTree } from './models.js';
import { buildRowboat } from './reef.js';
import * as RC from './race-core.js';
import { mulberry32, clamp, lerp, TAU, vnoise } from './util.js';

export const RACES = {
  row: { name: 'Rowboat Race', prize: 'rowcup', max: 4, act: 'Row',
    how: ['Press Act as the needle passes through the green for a full stroke. Anywhere else is a weak stroke, and pressing faster does nothing: you get one stroke per sweep.',
      'At a fork, Swing picks the rapids (shorter, but a weak stroke there bumps a rock) or the calm water. Swing beside a boat to splash it, but you lose your own next stroke.'] },
  bike: { name: 'Bike Race', prize: 'bikecup', max: 4, act: 'Pedal',
    how: ['Press Act as the ring closes on the circle to push the pedals. A press between beats wobbles you. Uphills slow the beat down, and downhills coast by themselves.',
      'At a fork, Swing picks the jump (hit the beat on the ramp to clear the creek) or the road. Swing beside a rider to ring your bell and wobble them.'] },
  leaky: { name: 'Leaky Rowboat', prize: 'leakycup', max: 2, act: 'Row',
    how: ['Two of you, one boat. The rower presses Act as the needle passes through the green. The bailer waits for the watering can to fill, then presses Act to throw the water out.',
      'The boat leaks faster and faster, and faster still in choppy water. Water slows you down, and a full boat sinks. Reach the far island together.'] },
};
const COLS = [0xef7a5a, 0x4fb8c8, 0xf2c24a, 0xa98ad8], CSS = ['#ef7a5a', '#4fb8c8', '#e9b632', '#a98ad8'];
const LOBBY_MAX = 300, LOAD_T = 1.8, COUNT = 3, END_T = 9;
export const RACE_PRIZE = { win: 500, play: 200, leaky: 300 };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
const fmtT = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); };
const ord = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
const clk = () => performance.now() / 1000;
const angLerp = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function createRaces(C) {
  /* C: player, remotes, BOOT, S, toast, dialog, Snd, nameTag, addItem, itemToast, dropNear, addClams, buddies, buildChar(id),
        borrowSky(scn), returnSky(), skyFollow(camTarget), camera, resetLimbs, prep, partyBusy(), knockedDown(), fade(cb), hud */
  const myId = () => C.BOOT.myId || 'me';
  const myName = () => (C.BOOT.user && C.BOOT.user.displayName) || C.S.player || 'You';
  const online = () => !!C.BOOT.sendLive && !!C.BOOT.myId;
  const send = d => { if (C.BOOT.sendLive && R && !R.practice) C.BOOT.sendLive({ t: 'game', d }); };
  const peersHere = () => { let n = 0; for (const r of C.remotes.values()) if (r.seen) n++; return n; };
  const nameOf = id => id === myId() ? 'You' : ((R && R.players.find(p => p.id === id)) || {}).name || (C.remotes.get(id) || {}).name || 'Friend';
  let R = null;            // the race this device knows about
  let on = false;          // true while I'm on the race island
  let W = null;            // the race island scene while I'm on it
  let ui = null, dismissed = null, lastT = 0, snapT = 0, meSendT = 0, lastPtr = -9;
  // the how-to-play popup: the race never starts while anyone taking part still has it open
  let readFor = null, howPending = false;
  function showHow(title, lines) { if (!R) return; readFor = R.id; howPending = false; C.dialog(title, 560, lines, null); }
  function readersLeft() { return R && R.reading ? R.players.filter(p => R.reading.has(p.id)) : []; }
  function doneReading(id) { if (!R || !R.isHost || !R.reading || !R.reading.has(id)) return; R.reading.delete(id); if (R.wantStart && R.ph === 'lobby' && !readersLeft().length) startRace(); else { renderLobby(); broadcast(); } }
  const readWait = (list, me) => { const n = list.map(p => p.id === me ? 'you' : esc(p.name)); if (!n.length) return 'Starting...';
    return `Starts once ${n.join(' and ')} ${n.length === 1 && n[0] !== 'you' ? 'clicks' : 'click'} through the rules`; };

  /* ======================= the race island ======================= */
  const own = [];          // geometries, materials and textures made for this island, freed when it goes
  const keep = o => { own.push(o); return o; };
  function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = keep(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function bounds(Cc) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const add = (x, z, m = 0) => { x0 = Math.min(x0, x - m); x1 = Math.max(x1, x + m); z0 = Math.min(z0, z - m); z1 = Math.max(z1, z + m); };
    for (const p of Cc.main.p) add(p[0], p[1], 34); for (const q of Cc.islets) add(q.x, q.z, q.s + 10); return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, E: Math.max(x1 - x0, z1 - z0) + 20 }; }
  function waterMat(Cc, B) {
    const N = 128, data = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = B.cx - B.E / 2 + (i + 0.5) / N * B.E, z = B.cz - B.E / 2 + (j + 0.5) / N * B.E, d = clamp(-RC.landHeight(Cc, x, z) / 4.5, 0, 1); data[(j * N + i) * 4] = Math.round(d * 255); data[(j * N + i) * 4 + 3] = 255; }
    const tex = keep(new THREE.DataTexture(data, N, N)); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const U = { uT: { value: 0 }, uD: { value: tex }, uE: { value: B.E }, uC: { value: new THREE.Vector2(B.cx, B.cz) }, uShal: { value: new THREE.Color(0x46d6c4) }, uDeep: { value: new THREE.Color(0x1676ac) } };
    const m = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, transparent: true, depthWrite: false }));
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vWp;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wq=modelMatrix*vec4(transformed,1.); transformed.z+=0.03*sin(wq.x*0.45+uT*1.3)+0.025*sin(wq.z*0.6-uT*1.1);')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWp=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform sampler2D uD; uniform float uE; uniform vec2 uC; uniform vec3 uShal; uniform vec3 uDeep; varying vec3 vWp;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float dep=texture2D(uD, (vWp.xz-uC)/uE+0.5).r; float k=smoothstep(0.03,0.6,dep);
          diffuseColor.rgb=mix(uShal, uDeep, k); diffuseColor.a=mix(0.35,0.92,smoothstep(0.25,0.95,dep));
          float foam=1.0-smoothstep(0.0,0.03,dep); diffuseColor.rgb=mix(diffuseColor.rgb, vec3(1.0), foam*0.7*(0.6+0.4*sin(vWp.x*2.0+uT*2.0))); diffuseColor.a=max(diffuseColor.a, foam*0.8);`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          vec2 p=vWp.xz*2.4; float s=sin(p.x*1.7+uT*1.6+sin(p.y*1.3+uT))*sin(p.y*1.9-uT*1.2+sin(p.x*1.1-uT*0.8));
          gl_FragColor.rgb+=vec3(smoothstep(0.93,0.995,s)*0.4);`); };
    m.userData.U = U; return m; }
  // a strip laid along a route (current streaks, rapids foam), with its texture running along it
  function ribbon(path, d0, d1, half, y, mat, lift = 0) {
    const pos = [], uv = [], idx = []; let n = 0;
    for (let d = d0; d <= d1 + 0.01; d += 1) { const p = path.at(Math.min(d, d1)); for (const s of [-1, 1]) { pos.push(p.x - p.tz * half * s, (path.h ? p.y : y) + lift, p.z + p.tx * half * s); uv.push(s < 0 ? 0 : 1, (d - d0) / (half * 2)); }
      if (n) { const a = (n - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n++; }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.renderOrder = 2; return m; }
  function chevronTex() { const t = canvasTex(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(12, 46); x.lineTo(32, 22); x.lineTo(52, 46); x.stroke(); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  function checkerTex() { const t = canvasTex(128, 32, (x, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#222' : '#fff'; x.fillRect(i * 8, j * 8, 8, 8); } }); return t; }
  function puffTex() { return canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }); }
  function banner(scn, at, half, h, label) {   // a start or finish arch across the course
    const g = new THREE.Group(), wood = M(0x8a5e3a), tex = checkerTex();
    for (const s of [-1, 1]) mk(G.cyl(0.13, 0.16, h + 0.6, 8), wood, s * half, (h + 0.6) / 2 - 0.4, 0, g);
    const b = new THREE.Mesh(keep(new THREE.PlaneGeometry(half * 2, 0.7)), keep(new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }))); b.position.y = h; g.add(b);
    if (label) { const t = textSprite(label, '#5b4336', 'rgba(255,248,234,.95)', 1.3); t.position.y = h + 1.0; g.add(t); }
    g.position.set(at.x, at.y || 0, at.z); g.rotation.y = Math.atan2(at.tx, at.tz) + Math.PI / 2; scn.add(g); return g; }
  // a few trees built once and copied, so the island stays cheap to draw (userData is set aside while copying: clone copies it as JSON, and a tree keeps its parts there)
  function treeKit(seed) {
    const r = mulberry32(seed), kit = {};
    for (const type of ['palm', 'oak', 'pine', 'birch']) kit[type] = [0, 1].map(i => buildTree(mulberry32(seed + i * 31 + type.length), type, { stage: 3 }));
    return (type, x, y, z, s) => { const src = kit[type][Math.floor(r() * 2)], ud = src.userData; src.userData = {}; const t = src.clone(); src.userData = ud; t.position.set(x, y - 0.05, z); t.rotation.y = r() * TAU; t.scale.setScalar(s); return t; }; }
  function buildWorld(kind, seed) {
    const Cc = RC.makeCourse(kind, seed), scn = new THREE.Scene(), B = bounds(Cc), r = mulberry32(seed + 9);
    scn.fog = new THREE.Fog(0xbfe6f0, 90, 340);
    // ground: one big mesh, coloured by height (and the road on the bike island)
    const N = Math.min(230, Math.round(B.E / 1.5)), geo = keep(new THREE.PlaneGeometry(B.E, B.E, N, N)); geo.rotateX(-Math.PI / 2); geo.translate(B.cx, 0, B.cz);
    const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3), c = new THREE.Color(), ri = RC.routeIndex(Cc);
    const GR = [new THREE.Color(0x7cbf5a), new THREE.Color(0x5fa84a)], SAND = new THREE.Color(0xf0e2bc), WET = new THREE.Color(0xd8c89c), DEEP = new THREE.Color(0x8ab8a8), ROAD = new THREE.Color(0xcfae7c), ROCK = new THREE.Color(0x9a968c);
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = RC.landHeight(Cc, x, z); pos.setY(i, h);
      if (h > 0.9) c.copy(GR[0]).lerp(GR[1], vnoise(x * 0.12, z * 0.12)).lerp(SAND, clamp((1.4 - h) / 0.5, 0, 1));
      else if (h > 0.08) c.copy(SAND).offsetHSL(0, 0, (vnoise(x * 0.9, z * 0.9) - 0.5) * 0.05);
      else if (h > -0.2) c.copy(WET); else c.copy(SAND).lerp(DEEP, clamp(-h / 3, 0, 1));
      if (kind === 'bike') { const n = ri.near(x, z, 6); if (n && n.d < 0.3 && h > 0.3) c.copy(ROAD).offsetHSL(0, 0, (vnoise(x * 1.3, z * 1.3) - 0.5) * 0.06); else if (n && n.d < 1.2 && h > 0.3) c.lerp(ROAD, 0.4);
        for (const f of Cc.forks) { const p = f.alt.at((f.ramp + f.land) / 2); if (Math.hypot(x - p.x, z - p.z) < 9 && h < p.y - 0.6) c.copy(ROCK).offsetHSL(0, 0, (vnoise(x, z) - 0.5) * 0.1); } }
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }))); ground.receiveShadow = true; scn.add(ground);
    const sea = new THREE.Mesh(keep(new THREE.PlaneGeometry(1600, 1600)), M(0x3d93b8)); sea.rotation.x = -Math.PI / 2; sea.position.y = -5; scn.add(sea);
    const wm = waterMat(Cc, B), water = new THREE.Mesh(keep(new THREE.PlaneGeometry(B.E, B.E, 100, 100)), wm); water.rotation.x = -Math.PI / 2; water.position.set(B.cx, 0, B.cz); water.renderOrder = 1; scn.add(water);
    const outer = new THREE.Mesh(keep(new THREE.RingGeometry(B.E * 0.7, 800, 48, 1)), keep(new THREE.MeshStandardMaterial({ color: 0x2a86b0, roughness: 0.15, transparent: true, opacity: 0.92, depthWrite: false }))); outer.rotation.x = -Math.PI / 2; outer.position.set(B.cx, 0.01, B.cz); outer.renderOrder = 1; scn.add(outer);
    const tree = treeKit(seed + 77), anim = [];
    // trees on dry land, clear of the course
    for (let k = 0, n = 0; k < 1400 && n < (kind === 'bike' ? 46 : 30); k++) { const x = B.cx + (r() - 0.5) * B.E * 0.9, z = B.cz + (r() - 0.5) * B.E * 0.9, h = RC.landHeight(Cc, x, z); if (h < 1.3) continue;
      const nn = ri.near(x, z, 10); if (nn && nn.d < (kind === 'bike' ? 4.5 : 6)) continue;
      const type = kind === 'bike' ? ['oak', 'pine', 'birch', 'oak'][Math.floor(r() * 4)] : h < 2.4 ? 'palm' : r() < 0.6 ? 'palm' : 'oak';
      scn.add(tree(type, x, h, z, 0.85 + r() * 0.35)); n++; }
    for (const q of Cc.islets) { const h = RC.landHeight(Cc, q.x, q.z); if (h > 1.0) scn.add(tree(kind === 'bike' ? 'pine' : 'palm', q.x, h, q.z, 0.9)); }
    const half = (Cc.lanes - 1) / 2 * Cc.laneW + (kind === 'bike' ? 1.6 : 2.4);
    if (kind === 'row' || kind === 'leaky') {
      // buoys along the course, the current streaks and the rapids
      const buoyG = keep(G.cyl(0.22, 0.3, 0.5, 10)), red = M(0xe2483d), wht = M(0xffffff), path = Cc.main, step = kind === 'leaky' ? 16 : 20;
      for (let d = 6; d < path.len - (kind === 'leaky' ? 4 : 0); d += step) { if (Cc.forks.some(f => d > f.s0 - 2 && d < f.s1 + 2)) continue; const p = path.at(d);
        for (const s of [-1, 1]) { const b = mk(buoyG, (Math.floor(d / step) + (s > 0 ? 1 : 0)) % 2 ? red : wht, p.x - p.tz * half * s, 0.1, p.z + p.tx * half * s, scn); b.castShadow = false; anim.push({ o: b, ph: d * 0.3 + s, bob: 1 }); } }
      if (Cc.streaks.length) { const tex = chevronTex(); for (const [a, b] of Cc.streaks) { const m = keep(new THREE.MeshBasicMaterial({ map: tex.clone(), transparent: true, opacity: 0.7, depthWrite: false })); keep(m.map); m.map.repeat.set(1, (b - a) / (half * 2) * 0.8); m.map.needsUpdate = true;
        const rb = ribbon(path, a, b, half * 0.9, 0.04, m); scn.add(rb); anim.push({ o: rb, flow: m.map }); } }
      const rock = M(0x8f8a80, { flatShading: true }), foamTex = puffTex();
      for (const f of Cc.forks) { const A = f.alt;   // rocks along the edges of the rapids, and white water
        for (let d = 5; d < A.len - 5; d += 3.2) { const p = A.at(d); for (const s of [-1, 1]) { const o = 3.3 + r() * 1.6, k = mk(keep(G.dod(0.5 + r() * 0.7)), rock, p.x - p.tz * o * s, 0.05 + r() * 0.2, p.z + p.tx * o * s, scn); k.scale.y = 0.65; k.rotation.set(r(), r(), r()); } }
        for (let d = 3; d < A.len - 3; d += 2.5) { const p = A.at(d), sp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: foamTex, transparent: true, opacity: 0.55, depthWrite: false }))); const o = (r() - 0.5) * 5;
          sp.position.set(p.x - p.tz * o, 0.12, p.z + p.tx * o); sp.scale.set(1.6, 0.5, 1); scn.add(sp); anim.push({ o: sp, foam: r() * TAU }); }
        signs(scn, Cc, f, 'Rapids', 'Calm water'); }
      if (kind === 'leaky') { // a little pier at each end, and choppy water marked with white caps
        for (const [d, label] of [[Cc.start - 4, null], [Cc.total + 3, 'Finish']]) pier(scn, path.at(d), label);
        for (const [a, b] of Cc.chop) for (let d = a; d < b; d += 2) for (let k = 0; k < 2; k++) { const p = path.at(d), o = (r() - 0.5) * 12, sp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: foamTex, transparent: true, opacity: 0.6, depthWrite: false })));
          sp.position.set(p.x - p.tz * o, 0.15, p.z + p.tx * o); sp.scale.set(0.9, 0.35, 1); scn.add(sp); anim.push({ o: sp, foam: r() * TAU, chop: 1 }); }
        banner(scn, path.at(Cc.total), half, 3.0, null); }
      else banner(scn, path.at(0.5), half, 3.4, 'Finish');
    }
    if (kind === 'bike') {
      const wood = M(0xa8754a), wd = M(0x8a5e3a), water2 = keep(new THREE.MeshStandardMaterial({ color: 0x3fa8c8, roughness: 0.2, transparent: true, opacity: 0.85 }));
      for (const f of Cc.forks) { const A = f.alt, a0 = A.at(f.ramp - 4.5), a1 = A.at(f.ramp), l0 = A.at(f.land), mid = A.at((f.ramp + f.land) / 2);
        // the ramp: a wooden wedge up to the lip, and a landing on the far bank
        const ramp = new THREE.Group(); ramp.position.set(a1.x, a1.y, a1.z); ramp.rotation.y = Math.atan2(a1.tx, a1.tz); scn.add(ramp);
        const top = mk(keep(G.box(2.6, 0.12, 4.6)), wood, 0, 0.42, -2.25, ramp); top.rotation.x = -0.2;
        for (const s of [-1, 1]) mk(keep(G.box(0.12, 0.9, 0.12)), wd, s * 1.2, 0.35, -0.2, ramp);
        const crk = new THREE.Mesh(keep(new THREE.CircleGeometry(1, 28)), water2); crk.rotation.x = -Math.PI / 2; crk.scale.set(10, RC.BIKE.JUMP_GAP * 0.42 + 0.4, 1);
        const cw = new THREE.Group(); cw.position.set(mid.x, a1.y - 1.9, mid.z); cw.rotation.y = Math.atan2(mid.tx, mid.tz) + Math.PI / 2; cw.add(crk); crk.rotation.z = 0; scn.add(cw);
        signs(scn, Cc, f, 'Jump', 'Road'); void a0; void l0; }
      // fences along the road edges here and there, and the finish arch
      for (let d = 8; d < Cc.main.len; d += 14) { if (Cc.forks.some(f => d > f.s0 - 4 && d < f.s1 + 4)) continue; const p = Cc.main.at(d);
        for (const s of [-1, 1]) { const x = p.x - p.tz * (half + 0.6) * s, z = p.z + p.tx * (half + 0.6) * s; mk(keep(G.cyl(0.07, 0.08, 0.9, 6)), wd, x, p.y + 0.4, z, scn); } }
      const fp = Cc.main.at(0.5); banner(scn, fp, half, 3.2, 'Finish');
    }
    // splashes and dust
    const pTex = puffTex(), puffs = []; for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: pTex, transparent: true, opacity: 0, depthWrite: false }))); s.visible = false; scn.add(s); puffs.push({ s, life: 0, v: new THREE.Vector3() }); }
    return { kind, seed, C: Cc, scn, wm, anim, puffs, racers: new Map(), camT: new THREE.Vector3(), camP: new THREE.Vector3(), camInit: false, B };
  }
  function signs(scn, Cc, f, altName, mainName) {   // the two names over the split, so you can see which way is which
    const a = f.alt.at(9), m = Cc.main.at(f.s0 + 9), y = Cc.kind === 'bike' ? 2.6 : 2.2;
    const sa = textSprite(altName, '#ffffff', 'rgba(226,72,61,.92)', 1.2); sa.position.set(a.x, (a.y || 0) + y, a.z); scn.add(sa);
    const sm = textSprite(mainName, '#ffffff', 'rgba(63,138,168,.92)', 1.2); sm.position.set(m.x, (m.y || 0) + y, m.z); scn.add(sm); }
  function pier(scn, at, label) { const g = new THREE.Group(), wood = M(0xa8754a), wd = M(0x8a5e3a); g.position.set(at.x, 0, at.z); g.rotation.y = Math.atan2(at.tx, at.tz);
    mk(keep(G.box(3.2, 0.14, 6)), wood, 0, 0.55, 0, g); for (const [x, z] of [[-1.4, -2.6], [1.4, -2.6], [-1.4, 2.6], [1.4, 2.6]]) mk(keep(G.cyl(0.12, 0.12, 2.2, 6)), wd, x, -0.4, z, g);
    if (label) { const t = textSprite(label, '#5b4336', 'rgba(255,248,234,.95)', 1.3); t.position.set(0, 3, 0); g.add(t); } scn.add(g); }
  function puff(x, y, z, n = 6, col = 0xffffff, spd = 2, size = 0.7) { if (!W) return; for (let i = 0; i < n; i++) { const p = W.puffs.find(q => q.life <= 0); if (!p) return;
    p.life = 0.6 + Math.random() * 0.4; p.max = p.life; p.size = size * (0.7 + Math.random() * 0.6); p.s.visible = true; p.s.material.color.setHex(col); p.s.position.set(x + (Math.random() - 0.5) * 0.6, y, z + (Math.random() - 0.5) * 0.6);
    p.v.set((Math.random() - 0.5) * spd, 1 + Math.random() * spd, (Math.random() - 0.5) * spd); } }
  function freeWorld() { if (!W) return; for (const r of W.racers.values()) if (r.obj && r.obj.parent) r.obj.parent.remove(r.obj);
    if (W.boatObj) { W.boatV.remove(W.can); W.boatV.remove(W.wtr); if (W.boatV.parent) W.boatV.parent.remove(W.boatV); W.scn.remove(W.boatObj); }
    // everything left in the scene was made for this island: free its shapes and the sprites' pictures (shared colours from M() stay)
    const gs = new Set(); W.scn.traverse(o => { if (o.geometry) gs.add(o.geometry); if (o.isSprite && o.material) { if (o.material.map) gs.add(o.material.map); gs.add(o.material); } });
    for (const o of [...gs, ...own]) { try { o.dispose(); } catch (_) {} } own.length = 0; W = null; }

  /* ---------- the racers you see ---------- */
  const vehicles = { row: [], bike: [] }, chars = new Map();
  function vehicle(kind, i) { const L = vehicles[kind === 'bike' ? 'bike' : 'row']; if (!L[i]) L[i] = kind === 'bike' ? buildBike(COLS[i % 4]) : buildRowboat(); return L[i]; }
  function charFor(id) { if (id === myId()) return C.player.obj; if (!chars.has(id)) chars.set(id, C.buildChar(id)); return chars.get(id); }
  // put a rider into a boat or onto a bike; returns the group that moves along the course
  function mount(kind, i, who, slot) {
    const g = new THREE.Group(), v = vehicle(kind, i); v.position.set(0, 0, 0); v.rotation.set(0, 0, 0);
    if (kind === 'bike') { g.add(v); g.add(who); who.position.set(0, 0, 0); who.rotation.set(0, 0, 0); const u = who.userData; if (u.body) u.body.position.y = 0.42; }
    else { const boat = new THREE.Group(); boat.rotation.y = -Math.PI / 2; g.add(boat); boat.add(v); v.position.y = 0.06; const seat = v.userData.seat;
      v.add(who); who.position.set(seat[0] - 0.05, seat[1] - 0.02, seat[2]); who.rotation.set(0, Math.PI / 2, 0); const u = who.userData; (u.legs || []).forEach(l => l.rotation.x = -1.35); if (u.body) u.body.position.y = 0;
      // the boat's colour stripe tells racers apart
      if (!v.userData.flag) { const fl = new THREE.Group(); fl.position.set(-1.3, 0.45, 0); v.add(fl); mk(G.cyl(0.02, 0.02, 1.1, 5), M(0x5a4a3a), 0, 0.55, 0, fl); const f = mk(G.box(0.02, 0.3, 0.45), M(COLS[slot % 4]), 0, 0.95, 0.22, fl); v.userData.flag = fl; v.userData.flagMesh = f; }
      v.userData.flagMesh.material = M(COLS[slot % 4]); }
    const tag = C.nameTag(who === C.player.obj ? 'You' : nameOf(R.players.find(p => p.slot === slot)?.id || '')); tag.position.y = kind === 'bike' ? 2.9 : 2.6; g.add(tag); g.userData.tag = tag;
    g.userData.v = v; g.userData.who = who; return g; }
  function unmount(g) { if (!g) return; const who = g.userData.who, tag = g.userData.tag; if (tag) { g.remove(tag); if (tag.material) { if (tag.material.map) tag.material.map.dispose(); tag.material.dispose(); } } if (who && who.parent) who.parent.remove(who); const u = who && who.userData; if (u) { C.resetLimbs(u); if (u.body) u.body.position.y = 0; } }

  /* ======================= lobby and phases ======================= */
  function hostOpen(kind, practice, role) {
    if (C.partyBusy && C.partyBusy()) { C.toast('Races start from outdoors on your island, when no other game is going.'); C.Snd.fail(); return; }
    if (R) leave(true);
    const G0 = RACES[kind];
    R = { id: Math.random().toString(36).slice(2, 9), kind, seed: (Math.random() * 1e9) >>> 0, host: myId(), hostName: myName(), isHost: true, joined: true, practice: !!practice, ph: 'lobby', left: LOBBY_MAX,
      players: [{ id: myId(), name: myName(), slot: 0, role: role || 'row', fin: 0, prog: 0 }], bots: [], reading: new Set([myId()]) };
    // practice: one quick islander, one middling, one easygoing
    if (practice) { const n = kind === 'leaky' ? 1 : 3, bs = C.buddies(n), skills = [0.95, 0.83, 0.7].sort(() => Math.random() - 0.5); if (!bs.length) { R = null; C.toast('No islanders are free to race right now.'); return; }
      bs.forEach((b, i) => { R.bots.push(b); R.players.push({ id: b.id, name: b.name, slot: i + 1, role: role === 'bail' ? 'row' : 'bail', fin: 0, prog: 0, bot: true, skill: kind === 'leaky' ? 0.85 : skills[i] }); });
      showHow(G0.name + ' practice', [...G0.how, kind === 'leaky' ? `${R.bots[0].name} takes the other seat. No prizes, just for fun.` : `Racing ${R.bots.map(b => b.name).join(', ')}. No prizes, just for fun.`]); R.wantStart = true;
      return; }
    showHow(G0.name, [...G0.how, peersHere() ? 'Friends here can join now. Press Start when everyone is in.' : 'Nobody else is here yet. Friends who arrive can join before you press Start.']);
    broadcast(); renderLobby(); }
  function broadcast() {
    if (!R || !R.isHost || R.practice) return;
    const d = { k: 'R:st', id: R.id, g: R.kind, h: R.host, hn: R.hostName, s: R.seed, ph: R.ph, left: +R.left.toFixed(2), pl: R.players.map(p => [p.id, p.name, p.slot, p.role, +(p.fin || 0).toFixed(2), +(p.prog || 0).toFixed(1)]) };
    if (R.ph === 'lobby') { d.rd = readersLeft().map(p => p.id); d.ws = R.wantStart ? 1 : 0; }
    if (R.res) d.res = R.res; send(d); }
  function startRace() {
    if (!R || !R.isHost || R.ph !== 'lobby') return;
    if (R.kind === 'leaky' && R.players.length < 2) { C.toast('Leaky Rowboat needs two: wait for a friend, or pick Practice.'); return; }
    if (readersLeft().length) { R.wantStart = true; renderLobby(); broadcast(); return; }   // starts by itself once everyone has clicked through the rules
    R.wantStart = false;
    R.prize = !R.practice && R.players.filter(p => !p.bot).length >= 2;
    R.ph = 'load'; R.left = LOAD_T; R.res = null; R.players.forEach(p => { p.fin = 0; p.prog = 0; }); broadcast(); renderLobby(); enter(); }
  function hostTick(dt) {
    R.left -= dt;
    if (R.ph === 'lobby') { if (R.wantStart) R.left = Math.max(R.left, 30); if (R.left <= 0) { closeRace('The race was never started, so it was put away.'); return; } }
    else if (R.ph === 'load' && R.left <= 0) { R.ph = 'count'; R.left = COUNT; onPhase(); broadcast(); }
    else if (R.ph === 'count' && R.left <= 0) { R.ph = 'play'; R.left = RC.RACE_LIMIT; onPhase(); broadcast(); }
    else if (R.ph === 'play') {
      if (R.kind !== 'leaky') { const el = RC.RACE_LIMIT - R.left, real = R.players.filter(p => !p.bot);
        if (!R.firstFin && real.some(p => p.fin > 0)) R.firstFin = el;            // the clock for the rest starts when a real player finishes
        if (!R.realDone && real.every(p => p.fin > 0)) R.realDone = el;
        if (R.players.every(p => p.fin > 0) || (R.realDone && el - R.realDone > 15) || (R.firstFin && el - R.firstFin > RC.FINISH_WAIT) || R.left <= 0) endRace(); }
      else if (W && W.boat && (W.boat.sunk || W.boat.done)) endRace(); }
    else if (R.ph === 'end' && R.left <= 0 && !R.practice) { closeRace(null); return; }
    snapT -= dt; if (snapT <= 0) { snapT = R.ph === 'lobby' ? 0.5 : 0.6; broadcast(); } }
  function endRace() {
    if (!R || R.ph === 'end') return;
    if (R.kind === 'leaky') { const b = W.boat; R.res = [b.done ? 1 : 0, +(b.done ? b.fin : b.t).toFixed(2), Math.round(b.d - W.C.start), Math.round(W.C.total - W.C.start)]; }
    else { const L = R.players.slice().sort((a, b) => (a.fin > 0 && b.fin > 0) ? a.fin - b.fin : a.fin > 0 ? -1 : b.fin > 0 ? 1 : b.prog - a.prog); R.res = L.map(p => [p.id, +(p.fin || 0).toFixed(2)]); }
    R.ph = 'end'; R.left = END_T; onPhase(); broadcast(); }
  function closeRace(why) { if (!R) return; if (R.isHost && !R.practice) send({ k: 'R:close', id: R.id }); if (why) C.toast(why); if (on) exit(); R = null; renderLobby(); }

  // what everyone does when the phase changes
  function onPhase() {
    if (!R) return;
    if (R.ph === 'count' && on) { bigText('3', 0.9); setTimeout(() => R && R.ph === 'count' && bigText('2', 0.9), 1000); setTimeout(() => R && R.ph === 'count' && bigText('1', 0.9), 2000); C.Snd.click(); }
    if (R.ph === 'play' && on) { bigText('Go!', 1); C.Snd.boing(); R.t0 = clk(); for (const r of W.racers.values()) { r.tPh = R.t0; } if (W.gauge) W.gauge.tPh = R.t0; }
    if (R.ph === 'end' && on) showResults();
    renderLobby(); renderHud(); }

  /* ---------- entering and leaving the race island ---------- */
  function enter() {
    if (on || !R) return; C.prep();
    C.fade(() => {
      if (!R) return; W = buildWorld(R.kind, R.seed); W.bots = R.bots || []; on = true; C.borrowSky(W.scn);
      document.body.classList.add('raceOn'); C.hud.classList.add('inrace');
      const Cc = W.C;
      if (R.kind === 'leaky') { const b = RC.newBoat(Cc), g = new THREE.Group(), v = vehicle('row', 0), boat = new THREE.Group(); boat.rotation.y = -Math.PI / 2; g.add(boat); boat.add(v); v.position.y = 0.06;
        const rower = R.players.find(p => p.role === 'row') || R.players[0], bailer = R.players.find(p => p !== rower) || null;
        const seatR = v.userData.seat, put = (who, x, rot) => { v.add(who); who.position.set(x, seatR[1] - 0.02, 0); who.rotation.set(0, rot, 0); const u = who.userData; (u.legs || []).forEach(l => l.rotation.x = -1.35); if (u.body) u.body.position.y = 0; };
        for (const bt of R.bots) bt.away();
        const rw = rower.bot ? R.bots.find(x => x.id === rower.id).obj : charFor(rower.id); put(rw, seatR[0] - 0.05, Math.PI / 2);
        let bw = null; if (bailer) { bw = bailer.bot ? R.bots.find(x => x.id === bailer.id).obj : charFor(bailer.id); put(bw, -0.95, -Math.PI / 2); }
        const can = new THREE.Group(); mk(G.cyl(0.14, 0.16, 0.26, 12), M(0x6ab0d8), 0, 0, 0, can); const sp = mk(G.cyl(0.02, 0.035, 0.32, 6), M(0x6ab0d8), 0, 0.07, 0.2, can); sp.rotation.x = 1.0; can.position.set(-0.55, 0.42, 0.25); v.add(can);
        const wtr = new THREE.Mesh(keep(new THREE.PlaneGeometry(2.1, 0.8)), keep(new THREE.MeshStandardMaterial({ color: 0x3fa8c8, transparent: true, opacity: 0.75, roughness: 0.2 }))); wtr.rotation.x = -Math.PI / 2; wtr.position.set(-0.05, 0.14, 0); v.add(wtr);
        W.boat = b; W.boatObj = g; W.boatV = v; W.can = can; W.wtr = wtr; W.leakSeats = { rower, bailer, rw, bw }; W.scn.add(g);
        W.gauge = { ph: -0.35, tPh: clk(), lastLap: -1 }; W.canFill = 0; W.strokeAnim = 9; W.bailAnim = 9;
        const bot = R.players.find(p => p.bot); if (bot) W.leakBot = { p: bot, ph: -0.35, tPh: clk(), lastLap: -1, plan: null, skill: bot.skill, rnd: Math.random, wait: 0 };
        placeLeaky(1); }
      else for (const p of R.players) addRacer(p);
      C.toast(RACES[R.kind].name, null, '', R.kind === 'leaky' ? 'Get ready to row and bail.' : 'Get ready. Steering is automatic.');
      camSnap(); renderHud(); });
    C.Snd.swoosh(); }
  function addRacer(p) {
    if (!W || W.racers.has(p.id)) return; const r = RC.newRacer(p.id, p.slot, W.C), who = p.bot ? (R.bots.find(b => b.id === p.id) || {}).obj : charFor(p.id); if (!who) return;
    if (p.bot) { const b = R.bots.find(x => x.id === p.id); b.away(); RC.botPlan(r, p.skill || 0.8, mulberry32((R.seed + p.slot * 97) >>> 0)); }
    r.obj = mount(W.kind, p.slot, who, p.slot); r.bot = !!p.bot; r.remote = !p.bot && p.id !== myId(); r.anim = 9; r.tPh = clk(); W.racers.set(p.id, r); W.scn.add(r.obj); place(r, 1); }
  function exit() {
    if (!on) return; on = false; const bots = R ? (R.bots || []) : (W && W.bots) || [];
    C.fade(() => { if (W) { for (const r of W.racers.values()) unmount(r.obj); if (W.leakSeats) { for (const w of [W.leakSeats.rw, W.leakSeats.bw]) if (w) unmount({ userData: { who: w } }); } }
      for (const b of bots) b.back();
      C.returnSky(); freeWorld(); document.body.classList.remove('raceOn'); C.hud.classList.remove('inrace'); C.afterRace(); renderHud(); renderLobby(); });
    C.Snd.swoosh(); }
  function leave(quiet) {
    if (!R) return;
    if (R.isHost) { if (R.practice) { const bots = R.bots; if (on) exit(); else for (const b of bots) b.back(); R = null; renderLobby(); return; } closeRace(quiet ? null : 'You put the race away.'); return; }
    if (R.joined) send({ k: 'R:leave', id: R.id }); dismissed = R.id; R.joined = false; if (on) exit(); if (R.ph !== 'lobby') R = null; renderLobby(); }

  /* ======================= every frame ======================= */
  const _v = new THREE.Vector3();
  function place(r, k) { const Cc = W.C, p = RC.pose(Cc, r), o = r.obj; let y = W.kind === 'bike' ? p.y + RC.airHeight(r) : 0.0;
    if (W.kind !== 'bike') y += Math.sin(clk() * 2 + r.slot) * 0.04;
    if (k >= 1) o.position.set(p.x, y, p.z); else { o.position.x = lerp(o.position.x, p.x, k); o.position.z = lerp(o.position.z, p.z, k); o.position.y = lerp(o.position.y, y, Math.min(1, k * 1.5)); }
    const yaw = Math.atan2(p.tx, p.tz); o.rotation.y = k >= 1 ? yaw : angLerp(o.rotation.y, yaw, Math.min(1, k * 1.2));
    if (W.kind === 'bike') { const s = RC.routePath(Cc, r).slope(RC.routeD(r)); o.rotation.x = lerp(o.rotation.x, -Math.atan(s) * 0.9, Math.min(1, k)); o.rotation.z = r.wob > 0 ? Math.sin(clk() * 30) * 0.12 : o.rotation.z * 0.8; }
    else o.rotation.z = r.bumpT > 0 ? Math.sin(clk() * 40) * 0.1 : r.splashT > 0 ? Math.sin(clk() * 25) * 0.06 : o.rotation.z * 0.85; }
  function animRider(r, dt) { const g = r.obj, u = g.userData.who && g.userData.who.userData, v = g.userData.v; if (!u) return;
    if (W.kind === 'bike') { const spin = r.v * dt / 0.34; for (const w of v.userData.wheels) w.rotation.x += spin; r.ped = (r.ped || 0) + (r.mode === 'coast' || r.air ? 0 : r.v * dt * 1.6);
      if (u.legs) { u.legs[0].rotation.x = -0.9 + Math.sin(r.ped) * 0.5; u.legs[1].rotation.x = -0.9 - Math.sin(r.ped) * 0.5; } if (u.arms) { u.arms[0].rotation.x = -0.9; u.arms[1].rotation.x = r.bell > 0 ? -2.2 : -0.9; } r.bell = Math.max(0, (r.bell || 0) - dt); }
    else rowAnim(v, u, r.anim, dt), r.anim += dt; }
  function rowAnim(v, u, a, dt) { const rowing = a < 0.75, ph = a / 0.75 * TAU;
    for (const o of v.userData.oars) { const s = o.userData.s; o.parent.rotation.y = rowing ? s * Math.sin(ph) * 0.55 : o.parent.rotation.y * 0.9; o.parent.rotation.x = rowing ? -s * (0.25 + 0.2 * Math.cos(ph)) : -s * 0.35; }
    if (u && u.arms) { const ar = rowing ? -1.0 - Math.sin(ph) * 0.5 : -0.6; u.arms[0].rotation.x = lerp(u.arms[0].rotation.x, ar, Math.min(1, dt * 8)); u.arms[1].rotation.x = lerp(u.arms[1].rotation.x, ar, Math.min(1, dt * 8)); } }
  function myRacer() { return W && W.racers.get(myId()); }
  function allRacers() { return W ? [...W.racers.values()] : []; }

  function update(dtFrame) {
    const t = clk(), dt = Math.min(0.1, Math.max(0, t - (lastT || t))); lastT = t;
    if (!R) { readFor = null; if (on) exit(); return; }
    if (readFor && (readFor !== R.id || !C.dialogOpen())) { const was = readFor; readFor = null;
      if (was === R.id) { if (R.isHost) doneReading(myId()); else if (R.joined) send({ k: 'R:rd', id: R.id }); } }
    if (!R) return;
    if (R.isHost) hostTick(dt); else { R.left -= dt; if (R.ph === 'count' && R.left <= 0 && on) { R.ph = 'play'; R.left = RC.RACE_LIMIT; onPhase(); } }
    if (!R) return;
    if (!on || !W) { lobbyTick(); return; }
    for (const b of R.bots || []) b.keep();
    const playing = R.ph === 'play' || R.ph === 'end';
    if (W.kind === 'leaky') leakyTick(dt, t, playing);
    else {
      const all = allRacers(), me = myRacer();
      for (const r of all) {
        if (r.remote) { if (playing) { if (W.kind === 'row') { r.cur = RC.inStreak(W.C, r); RC.advance(W.C, r, (r.v + (r.cur ? RC.ROWR.CURRENT : 0)) * dt); } else RC.advance(W.C, r, r.v * dt); } place(r, Math.min(1, dt * 10)); animRider(r, dt); continue; }
        if (!playing) { r.tPh = t; place(r, 1); animRider(r, dt); continue; }
        if (r.bot) { RC.botFork(W.C, r); let res; if (W.kind === 'row') res = RC.botRow(W.C, r, t, all); else res = RC.botBike(W.C, r, t);
          if (res === 'full' || res === 'weak' || res === 'bump') r.anim = 0; if (res === 'jump') puff(r.obj.position.x, r.obj.position.y, r.obj.position.z, 4, 0xe8d8b0);
          // buddies splash or ring now and then when they're right behind someone
          r.swingT = (r.swingT ?? 3) - dt; if (r.swingT <= 0) { r.swingT = 2 + r.rnd() * 3; if (r.rnd() < 0.35 && RC.forkAhead(W.C, r) < 0) { const res2 = RC.raceSwing(W.C, r, all); if (res2.target) hitFx(r, res2.target, res2.kind); } } }
        const ev = W.kind === 'row' ? RC.stepRow(W.C, r, dt, t, all) : RC.stepBike(W.C, r, dt, t, all);
        if (ev === 'bump') { puff(r.obj.position.x, 0.3, r.obj.position.z, 6); if (r === me) { C.Snd.thunk(); flash('Bump!'); } }
        if (ev === 'creek' && r === me) { C.Snd.splash && C.Snd.splash(); flash('Splash! Into the creek'); }
        if (ev === 'creek') puff(r.obj.position.x, r.obj.position.y, r.obj.position.z, 8, 0xbfe6ff);
        if (ev === 'land') puff(r.obj.position.x, r.obj.position.y, r.obj.position.z, 5, 0xe8d8b0);
        if (ev === 'ramp' && r === me) flash('Ramp! Hit the next beat');
        const p = R.players.find(q => q.id === r.id); if (p) p.prog = RC.progress(W.C, r);
        if (!r.fin && R.ph === 'play' && RC.progress(W.C, r) >= W.C.total) finished(r, t);
        place(r, 1); animRider(r, dt); }
      if (me && R.ph !== 'end') { meSendT -= dt; if (meSendT <= 0 && !R.practice) { meSendT = 0.1; let mask = 0; for (let i = 0; i < W.C.forks.length; i++) if (me.pick[i]) mask |= 1 << i;
        send({ k: 'R:me', id: R.id, s: [+me.d.toFixed(2), me.lap, me.fork, +me.a.toFixed(2), +me.v.toFixed(2), mask, me.wob > 0 ? 1 : 0] }); } }
    }
    // the world
    W.wm.userData.U.uT.value = t;
    for (const a of W.anim) { if (a.bob) a.o.position.y = 0.1 + Math.sin(t * 1.6 + a.ph) * 0.06; else if (a.flow) a.flow.offset.y = -t * 0.9; else if (a.foam !== undefined) { a.o.material.opacity = (a.chop ? 0.35 : 0.3) + 0.3 * Math.sin(t * 3 + a.foam); } }
    for (const p of W.puffs) if (p.life > 0) { p.life -= dt; const k = p.life / p.max; p.s.position.addScaledVector(p.v, dt); p.v.y -= 3 * dt; p.s.material.opacity = k * 0.8; const s = p.size * (1.6 - k * 0.6); p.s.scale.set(s, s, 1); if (p.life <= 0) p.s.visible = false; }
    cam(dt); hudTick(t); }

  function finished(r, t) { r.fin = Math.max(0.01, t - (R.t0 || t)); const p = R.players.find(q => q.id === r.id); if (p) p.fin = r.fin;
    if (r.id === myId()) { const place1 = R.players.filter(q => q.fin > 0).length; bigText(`${ord(place1)}!`, 2.2, true); C.Snd.fanfare(); flash('Finished in ' + fmtT(r.fin)); send({ k: 'R:fin', id: R.id, t: +r.fin.toFixed(2) }); }
    puff(r.obj.position.x, r.obj.position.y + 1, r.obj.position.z, 10, COLS[r.slot % 4], 3); }
  function hitFx(from, target, kind) {
    if (target.bot || target.id === myId()) RC.hitBy(W.C, target, kind);
    if (!target.bot && target.id !== myId() && !from.bot) send({ k: 'R:hit', id: R.id, to: target.id, kd: kind });
    const o = target.obj.position; if (kind === 'splash') puff(o.x, 0.6, o.z, 8, 0xd8f4ff, 2.5); else { from.bell = 0.4; C.Snd.bell ? C.Snd.bell() : C.Snd.jingle(); }
    if (target.id === myId()) flash(kind === 'splash' ? `${nameOf(from.id)} splashed you!` : `${nameOf(from.id)} rang their bell at you!`); }

  /* ---------- Leaky Rowboat ---------- */
  function myRole() { const p = R.players.find(q => q.id === myId()); return p ? p.role : null; }
  function placeLeaky(k) { const Cc = W.C, b = W.boat, p = Cc.main.at(b.d), o = W.boatObj;
    const y = 0.02 - b.W * 0.32 + Math.sin(clk() * 2) * 0.04 - (b.sunk ? Math.min(2.2, (clk() - (W.sunkAt || clk())) * 0.9) : 0);
    if (k >= 1) o.position.set(p.x, y, p.z); else { o.position.x = lerp(o.position.x, p.x, k); o.position.z = lerp(o.position.z, p.z, k); o.position.y = y; }
    o.rotation.y = angLerp(o.rotation.y, Math.atan2(p.tx, p.tz), k >= 1 ? 1 : Math.min(1, k)); o.rotation.z = RC.inChop(Cc, b.d) ? Math.sin(clk() * 3.3) * 0.07 : o.rotation.z * 0.9;
    W.wtr.position.y = 0.14 + b.W * 0.28; W.wtr.visible = b.W > 0.02; }
  function leakyTick(dt, t, playing) {
    const b = W.boat, Cc = W.C, role = myRole(), S0 = W.leakSeats;
    W.gauge.ph += (playing ? dt : 0) / RC.LEAK.PERIOD; W.gauge.tPh = t; if (!playing) W.gauge.ph = -0.35;
    if (playing && !b.sunk && !b.done && role === 'bail') W.canFill = Math.min(1, W.canFill + dt / RC.LEAK.FILL);
    if (R.isHost) {
      if (playing && R.ph === 'play') { const ev = RC.stepLeaky(Cc, b, dt, t); if (ev === 'sunk') { W.sunkAt = clk(); C.Snd.fail(); } if (ev === 'done') C.Snd.fanfare(); }
      const lb = W.leakBot; if (lb && playing && !b.sunk && !b.done) {
        lb.ph += dt / RC.LEAK.PERIOD; lb.tPh = t;
        if (lb.p.role === 'row') { RC.botRow(Cc, lb, t, [], (C2, g, tt) => { const res = RC.leakJudge(g, tt); if (res !== 'skip') { RC.leakRow(b, res === 'full'); W.strokeAnim = 0; } return res; }); }
        else { lb.fill = Math.min(1, (lb.fill || 0) + dt / RC.LEAK.FILL); if (lb.fill >= 1) { lb.wait = (lb.wait || (0.25 + Math.random() * 0.35)) - dt; if (lb.wait <= 0) { lb.wait = 0; bail(b, lb.fill); lb.fill = 0; } } } }
      snapT -= 0; meSendT -= dt; if (meSendT <= 0) { meSendT = 0.1; send({ k: 'R:boat', id: R.id, b: [+b.d.toFixed(2), +b.v.toFixed(2), +b.W.toFixed(3), +b.t.toFixed(2), b.sunk ? 1 : 0, b.done ? 1 : 0, +(b.fin || 0).toFixed(2)] }); } }
    else if (playing && !b.sunk && !b.done) { b.d = Math.min(Cc.total, b.d + b.v * dt); b.W = Math.min(1, b.W + RC.leakRate(Cc, b) * dt); b.t += dt; }
    placeLeaky(Math.min(1, dt * 10));
    const v = W.boatV; rowAnim(v, S0.rw.userData, W.strokeAnim, dt); W.strokeAnim += dt;
    // the bailer scoops and throws
    W.bailAnim += dt; const ba = W.bailAnim < 0.45 ? Math.sin(W.bailAnim / 0.45 * Math.PI) : 0;
    W.can.position.set(-0.55 + ba * 0.1, 0.42 + ba * 0.55, 0.25 + ba * 0.35); W.can.rotation.x = ba * 1.6;
    if (S0.bw && S0.bw.userData.arms) { const u = S0.bw.userData; u.arms[1].rotation.x = -0.7 - ba * 1.4; u.arms[0].rotation.x = -0.5 - ba * 0.8; }
    if (R.ph === 'play' && playing && W.lastW !== undefined && b.W > 0.75 && W.lastW <= 0.75) flash('The boat is nearly full!');
    W.lastW = b.W; }
  function bail(b, fill) { const out = R.isHost ? RC.leakBail(b, fill) : 0; W.bailAnim = 0; const o = W.boatObj.position; puff(o.x + (Math.random() - 0.5), 0.9, o.z + (Math.random() - 0.5), 4, 0xd8f4ff, 2.2, 0.5); C.Snd.plip && C.Snd.plip(); return out; }

  /* ======================= Act and Swing ======================= */
  function act(tEv) {
    if (!on || !R || !W) return; const t = tEv || clk();
    if (R.ph === 'end') return;
    if (R.ph !== 'play') return;
    if (W.kind === 'leaky') { const role = myRole(), b = W.boat; if (b.sunk || b.done) return;
      if (role === 'row') { const res = RC.leakJudge(W.gauge, t); if (res === 'skip') return; W.strokeAnim = 0; gaugeFlash(res === 'full');
        if (R.isHost) RC.leakRow(b, res === 'full'); else send({ k: 'R:in', id: R.id, a: 'row', g: res === 'full' ? 1 : 0 }); }
      else { const f = W.canFill; if (f < RC.LEAK.MIN) { flash('The can is still filling'); return; } W.canFill = 0; bail(b, f); gaugeFlash(f >= 1);
        if (!R.isHost) send({ k: 'R:in', id: R.id, a: 'bail', f: +f.toFixed(2) }); }
      return; }
    const me = myRacer(); if (!me || me.fin) return;
    if (W.kind === 'row') { const res = RC.rowStroke(W.C, me, t); if (res === 'skip') return; if (res === 'full' || res === 'weak') { me.anim = 0; gaugeFlash(res === 'full'); if (res === 'full' && RC.inRapids(W.C, me)) puff(me.obj.position.x, 0.4, me.obj.position.z, 3); }
      else if (res === 'bump') { me.anim = 0; puff(me.obj.position.x, 0.3, me.obj.position.z, 6); C.Snd.thunk(); flash('Bump! Rapids need full strokes'); gaugeFlash(false); }
      else if (res === 'void') flash('Still shaking off your splash'); else if (res === 'splashed') flash('Splashed! Wait a moment'); }
    else { const res = RC.bikeTap(W.C, me, t); if (res === 'good') gaugeFlash(true); else if (res === 'jump') { gaugeFlash(true); C.Snd.boing(); flash('Jump!'); puff(me.obj.position.x, me.obj.position.y, me.obj.position.z, 4, 0xe8d8b0); }
      else if (res === 'wobble') { gaugeFlash(false); flash('Wobble! Press on the beat'); } }
  }
  function swing() {
    if (!on || !R || !W || R.ph !== 'play' || W.kind === 'leaky') return; const me = myRacer(); if (!me || me.fin) return;
    const res = RC.raceSwing(W.C, me, allRacers());
    if (res.kind === 'fork') { C.Snd.click(); renderHud(); }
    else if (res.kind === 'splash' || res.kind === 'bell') { hitFx(me, res.target, res.kind); if (res.kind === 'splash') C.Snd.splash ? C.Snd.splash() : C.Snd.swoosh(); }
    else if (res.kind === 'wait') flash(W.kind === 'bike' ? 'Your bell needs a moment' : 'Your arms need a moment');
    else if (res.kind === 'none') flash(W.kind === 'bike' ? 'Nobody close enough to ring at' : 'Nobody close enough to splash'); }

  /* ======================= network ======================= */
  function onNet(from, d) {
    if (!d || typeof d !== 'object' || typeof d.k !== 'string' || d.k.slice(0, 2) !== 'R:') return;
    if (R && R.isHost && d.id === R.id) {
      if (d.k === 'R:join') { const max = RACES[R.kind].max; if (R.ph !== 'lobby') { send({ k: 'R:full', id: R.id, to: from, why: 'started' }); return; } if (R.players.some(p => p.id === from)) { broadcast(); return; }
        if (R.players.length >= max) { send({ k: 'R:full', id: R.id, to: from, why: 'full' }); return; }
        const used = new Set(R.players.map(p => p.slot)); let s = 0; while (used.has(s)) s++;
        const nm = String((C.remotes.get(from) || {}).name || 'Friend').slice(0, 30);
        R.players.push({ id: from, name: nm, slot: s, role: R.players[0].role === 'row' ? 'bail' : 'row', fin: 0, prog: 0 }); if (R.reading) R.reading.add(from); C.toast(`${nm} joined the ${RACES[R.kind].name}!`); C.Snd.pop(); renderLobby(); broadcast(); }
      else if (d.k === 'R:leave') dropPlayer(from);
      else if (d.k === 'R:rd') doneReading(from);
      else if (d.k === 'R:fin' && R.ph === 'play') { const p = R.players.find(q => q.id === from); if (p && !p.fin) { p.fin = clamp(num(d.t), 1, RC.RACE_LIMIT); const r = W && W.racers.get(from); if (r) r.fin = p.fin; broadcast(); } }
      else if (d.k === 'R:in' && W && W.boat && R.ph === 'play') { const p = R.players.find(q => q.id === from); if (!p) return;
        if (d.a === 'row' && p.role === 'row') { RC.leakRow(W.boat, !!d.g); W.strokeAnim = 0; } else if (d.a === 'bail' && p.role === 'bail') bail(W.boat, clamp(num(d.f), 0, 1)); }
      if (d.k !== 'R:me' && d.k !== 'R:hit') return; }
    if (d.k === 'R:st') {
      if (typeof d.id !== 'string' || !RACES[d.g] || !Array.isArray(d.pl)) return;
      if (R && R.id !== d.id) { if (R.isHost || R.joined) return; R = null; }
      if (from !== d.h) return;
      const fresh = !R;
      if (fresh) { if (dismissed === d.id && d.ph !== 'lobby') return; R = { id: d.id, kind: d.g, seed: num(d.s) >>> 0, host: d.h, hostName: String(d.hn || 'Friend').slice(0, 30), isHost: false, joined: false, practice: false, ph: d.ph, left: num(d.left), players: [], bots: [] }; if (d.ph === 'lobby' && dismissed !== d.id) C.Snd.jingle(); }
      const prev = R.ph;
      R.players = d.pl.slice(0, 4).map(a => ({ id: String(a[0]), name: String(a[1] || 'Friend').slice(0, 30), slot: num(a[2]) | 0, role: a[3] === 'bail' ? 'bail' : 'row', fin: num(a[4]), prog: num(a[5]) }));
      R.joined = R.players.some(p => p.id === myId());
      const ph = ['lobby', 'load', 'count', 'play', 'end'].includes(d.ph) ? d.ph : 'lobby';
      if (Array.isArray(d.res)) R.res = d.res;
      R.reading = new Set(Array.isArray(d.rd) ? d.rd.map(String) : []); R.wantStart = !!d.ws;
      // the host still thinks I'm reading but my popup is gone (or never opened): tell it again
      if (R.joined && ph === 'lobby' && R.reading.has(myId()) && readFor !== R.id && !howPending) send({ k: 'R:rd', id: R.id });
      if (ph !== prev) { const order = ['lobby', 'load', 'count', 'play', 'end'];
        if (!(prev === 'play' && ph === 'count')) { if (!(order.indexOf(ph) < order.indexOf(prev) && ph !== 'lobby')) { R.ph = ph; R.left = num(d.left); if (R.joined && (ph === 'load' || ph === 'count' || ph === 'play') && !on) enter(); onPhase(); } } }
      else if (ph !== 'play') R.left = num(d.left);
      if (W && W.kind !== 'leaky') for (const p of R.players) { const r = W.racers.get(p.id); if (r && r.remote && p.fin && !r.fin) r.fin = p.fin; }
      renderLobby(); return; }
    if (!R || d.id !== R.id) return;
    if (d.k === 'R:me' && W && W.kind !== 'leaky' && Array.isArray(d.s)) { const r = W.racers.get(from); if (!r || !r.remote) return; const s = d.s, fk = num(s[2], -1) | 0;
      r.d = clamp(num(s[0]), 0, W.C.main.len); r.lap = num(s[1]) | 0; r.fork = fk >= 0 && fk < W.C.forks.length ? fk : -1; r.a = clamp(num(s[3]), 0, r.fork >= 0 ? W.C.forks[r.fork].alt.len : 0); r.v = clamp(num(s[4]), 0, 20);
      r.pick = {}; for (let i = 0; i < W.C.forks.length; i++) r.pick[i] = !!(num(s[5]) & (1 << i)); r.wob = s[6] ? 0.2 : 0;
      // the message is about half a round trip old: move them on by that much so they're where they are now
      const lag = (C.BOOT.liveLag && C.BOOT.liveLag()) || 0; if (lag > 0 && R.ph === 'play' && r.v > 0) RC.advance(W.C, r, r.v * lag);
      const p = R.players.find(q => q.id === from); if (p) p.prog = RC.progress(W.C, r); }
    else if (d.k === 'R:hit' && d.to === myId() && W) { const me = myRacer(), from0 = W.racers.get(from); if (me && from0) { RC.hitBy(W.C, me, d.kd === 'bell' ? 'bell' : 'splash'); flash(d.kd === 'bell' ? `${nameOf(from)} rang their bell at you!` : `${nameOf(from)} splashed you!`); puff(me.obj.position.x, 0.8, me.obj.position.z, 8, 0xd8f4ff, 2.5); } }
    else if (d.k === 'R:boat' && W && W.boat && from === R.host && Array.isArray(d.b)) { const b = W.boat, a = d.b, wasSunk = b.sunk; b.d = num(a[0], b.d); b.v = num(a[1]); b.W = clamp(num(a[2]), 0, 1); b.t = num(a[3]); b.sunk = !!a[4]; b.done = !!a[5]; b.fin = num(a[6]); if (b.sunk && !wasSunk) { W.sunkAt = clk(); C.Snd.fail(); } }
    else if (d.k === 'R:close' && from === R.host) { const was = R.joined && R.ph !== 'end'; R = null; if (on) exit(); renderLobby(); if (was) C.toast('The race was put away.'); }
    else if (d.k === 'R:full' && d.to === myId()) C.toast(d.why === 'started' ? 'That race already started. Catch the next one!' : 'That race is full.'); }
  function dropPlayer(id) { if (!R || !R.isHost) return; const p = R.players.find(q => q.id === id); if (!p || id === R.host) return;
    R.players = R.players.filter(q => q.id !== id); C.toast(`${p.name} left the race.`);
    if (W && W.racers.has(id)) { const r = W.racers.get(id); unmount(r.obj); W.scn.remove(r.obj); W.racers.delete(id); }
    if (R.kind === 'leaky' && R.ph !== 'lobby' && R.ph !== 'end') { closeRace('Your partner left, so the boat headed back.'); return; }
    if (R.reading && R.reading.delete(id) && R.wantStart && R.ph === 'lobby' && !readersLeft().length) { startRace(); return; }
    renderLobby(); broadcast(); }
  function onLeave(id) { if (!R) return; if (R.isHost) { dropPlayer(id); return; } if (id === R.host) { const was = R.joined; R = null; if (on) exit(); renderLobby(); if (was) C.toast('The host left, so the race ended.'); } }
  function join() { if (!R || R.joined || R.ph !== 'lobby') return; send({ k: 'R:join', id: R.id }); C.Snd.click(); R.wantJoin = true; howPending = true; renderLobby();
    const id = R.id, wait = setInterval(() => { if (!R || R.id !== id) { clearInterval(wait); howPending = false; return; } if (R.joined) { clearInterval(wait); showHow(RACES[R.kind].name, RACES[R.kind].how); } }, 200); setTimeout(() => { clearInterval(wait); howPending = false; }, 6000); }

  /* ======================= camera ======================= */
  const _look = new THREE.Vector3();
  function focus() { if (!W) return null; if (W.kind === 'leaky') return { o: W.boatObj.position, yaw: W.boatObj.rotation.y }; const me = myRacer(); return me ? { o: me.obj.position, yaw: me.obj.rotation.y } : null; }
  function cam(dt) { const f = focus(); if (!f) return; const cmr = C.camera, back = W.kind === 'bike' ? 8.5 : W.kind === 'leaky' ? 10 : 9.5, up = W.kind === 'bike' ? 5 : 5.6;
    _v.set(f.o.x - Math.sin(f.yaw) * back, f.o.y + up, f.o.z - Math.cos(f.yaw) * back); _look.set(f.o.x + Math.sin(f.yaw) * 6, f.o.y + 1.2, f.o.z + Math.cos(f.yaw) * 6);
    if (!W.camInit) { W.camP.copy(_v); W.camT.copy(_look); W.camInit = true; } else { W.camP.lerp(_v, Math.min(1, dt * 3.2)); W.camT.lerp(_look, Math.min(1, dt * 5)); }
    if (W.kind === 'bike') { const gy = RC.landHeight(W.C, W.camP.x, W.camP.z) + 1.5; if (W.camP.y < gy) W.camP.y = gy; }
    cmr.position.copy(W.camP); cmr.lookAt(W.camT); C.skyFollow(W.camT); W.scn.fog.color.copy(C.fogColor()); }
  function camSnap() { if (W) W.camInit = false; cam(1); }

  /* ======================= screen ======================= */
  function ensureUI() {
    if (ui) return ui;
    const st = document.createElement('style'); st.textContent = `
#raceBox{position:absolute;left:calc(env(safe-area-inset-left) + 10px);top:calc(env(safe-area-inset-top) + 150px);pointer-events:auto;max-width:min(270px,calc(100vw - 130px));display:none;flex-direction:column;align-items:flex-start;gap:5px;padding:7px 10px;font-size:13px;text-align:left;z-index:5}
#raceBox.show{display:flex}
#raceBox .pt{font-weight:700;font-size:14px}#raceBox .pt small{font-weight:500;color:var(--brown2);margin-left:6px}
#raceBox .chips{display:flex;flex-wrap:wrap;gap:4px}#raceBox .chip{display:flex;align-items:center;gap:4px;background:#fff;border:2px solid var(--line);border-radius:12px;padding:1px 7px;font-weight:600;font-size:12px}
#raceBox .chip i{width:11px;height:11px;border-radius:50%;display:inline-block}
#raceBox .row2,#raceRes .row2{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
#raceBox button,#raceRes button,#raceLeave{font-family:inherit;font-weight:700;font-size:14px;border-radius:14px;border:3px solid #fff;padding:6px 14px;cursor:pointer;background:radial-gradient(circle at 40% 35%,#9ee27a,#5fae43);color:#fff;box-shadow:0 3px 0 #3f8a2f}
#raceBox button.alt,#raceRes button.alt,#raceLeave{background:var(--cream2);color:var(--brown);border-color:var(--line);box-shadow:0 3px 0 rgba(91,67,50,.2)}
#raceHud{position:fixed;inset:0;display:none;z-index:4;touch-action:none;user-select:none;-webkit-user-select:none;font-family:inherit;color:var(--brown)}
body.raceOn #raceHud{display:block}
#hud.inrace>*:not(#toasts){display:none!important}
body.raceOn #joyZone{display:none!important}
#raceTop{position:absolute;top:calc(env(safe-area-inset-top) + 10px);left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:6px 14px;pointer-events:none;white-space:nowrap}
#raceTop .pos{font-weight:800;font-size:26px;line-height:1}#raceTop .pos small{font-size:13px;font-weight:600;color:var(--brown2)}
#raceTop .tm{font-weight:700;font-size:15px;font-variant-numeric:tabular-nums;min-width:58px}
#raceBar{position:absolute;top:calc(env(safe-area-inset-top) + 62px);left:50%;transform:translateX(-50%);width:min(320px,70vw);height:10px;border-radius:6px;background:rgba(255,248,234,.85);border:2px solid var(--line);pointer-events:none}
#raceBar i{position:absolute;top:50%;width:14px;height:14px;border-radius:50%;border:2px solid #fff;transform:translate(-50%,-50%);box-shadow:0 1px 3px rgba(0,0,0,.25)}
#raceBar i.me{width:18px;height:18px;z-index:2;border-color:#5b4332}
#raceFork{position:absolute;top:calc(env(safe-area-inset-top) + 86px);left:50%;transform:translateX(-50%);display:none;padding:7px 12px;font-weight:700;font-size:14px;text-align:center;pointer-events:none}
#raceFork.show{display:block}#raceFork .opts{display:flex;gap:8px;justify-content:center;margin-top:4px}
#raceFork .opt{padding:3px 10px;border-radius:10px;border:2px solid var(--line);background:#fff;opacity:.55}
#raceFork .opt.on{opacity:1;border-color:#5b4332;box-shadow:0 0 0 3px #ffe08a}
#raceFork small{display:block;font-weight:500;font-size:12px;color:var(--brown2)}
#raceGauge{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 22px);transform:translateX(-50%);width:150px;height:150px;pointer-events:none}
#raceMsg{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 182px);transform:translateX(-50%);font-weight:700;font-size:16px;color:#fff;-webkit-text-stroke:3px #5b4332;paint-order:stroke;opacity:0;transition:opacity .25s;pointer-events:none;white-space:nowrap}
#raceMsg.show{opacity:1}
#raceAct,#raceSwing{position:absolute;border-radius:50%;border:4px solid #fff;color:#fff;font-family:inherit;font-weight:700;cursor:pointer;touch-action:none;text-shadow:0 2px 0 rgba(0,0,0,.18)}
#raceAct{right:calc(env(safe-area-inset-right) + 18px);bottom:calc(env(safe-area-inset-bottom) + 26px);width:104px;height:104px;font-size:20px;background:radial-gradient(circle at 40% 35%,#9ee27a,#5fae43);box-shadow:0 5px 0 #3f8a2f,0 10px 24px rgba(0,0,0,.2)}
#raceSwing{left:calc(env(safe-area-inset-left) + 18px);bottom:calc(env(safe-area-inset-bottom) + 30px);width:86px;height:86px;font-size:14px;line-height:1.1;padding:0 6px;background:radial-gradient(circle at 40% 35%,#ffc27a,#e8853a);box-shadow:0 4px 0 #b8642a,0 8px 18px rgba(0,0,0,.18)}
#raceAct.down,#raceSwing.down{transform:translateY(3px);box-shadow:none}
#raceLeave{position:absolute;top:calc(env(safe-area-inset-top) + 10px);right:calc(env(safe-area-inset-right) + 10px);padding:3px 10px;font-size:12px;border-width:2px}
#raceTip{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom) + 176px);transform:translateX(-50%);font-size:12px;font-weight:600;background:rgba(255,248,234,.9);border:2px solid var(--line);border-radius:10px;padding:2px 8px;pointer-events:none;white-space:nowrap}
#raceRes{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:none;flex-direction:column;gap:8px;min-width:min(300px,86vw);padding:14px 16px;text-align:center}
#raceRes.show{display:flex}#raceRes h3{margin:0;font-size:20px}
#raceRes .ln{display:flex;align-items:center;gap:8px;font-weight:600;font-size:15px;text-align:left}#raceRes .ln b{width:34px}#raceRes .ln span{flex:1}#raceRes .ln em{font-style:normal;font-variant-numeric:tabular-nums}
#raceRes .ln i{width:12px;height:12px;border-radius:50%}
#raceBig{position:fixed;left:0;right:0;top:36%;text-align:center;pointer-events:none;font-weight:700;font-size:clamp(34px,9vw,68px);color:#fff;-webkit-text-stroke:3px #5b4332;paint-order:stroke;text-shadow:0 5px 0 rgba(91,67,50,.35);opacity:0;transition:opacity .25s;z-index:6}
#raceBig.small{font-size:clamp(26px,6.5vw,46px)}#raceBig.show{opacity:1;animation:rbig .35s ease-out}
@keyframes rbig{0%{transform:scale(.6)}70%{transform:scale(1.12)}100%{transform:scale(1)}}
@media (max-width:420px){#raceGauge{width:124px;height:124px;bottom:calc(env(safe-area-inset-bottom) + 130px)}#raceMsg{bottom:calc(env(safe-area-inset-bottom) + 262px)}#raceTip{bottom:calc(env(safe-area-inset-bottom) + 258px)}}`;
    document.head.appendChild(st);
    const box = document.createElement('div'); box.id = 'raceBox'; box.className = 'pill'; C.hud.appendChild(box);
    box.addEventListener('pointerdown', e => e.stopPropagation()); box.addEventListener('click', e => e.stopPropagation());
    const hud = document.createElement('div'); hud.id = 'raceHud';
    hud.innerHTML = `<div id="raceTop" class="pill"><div class="pos" data-pos>1st <small>of 1</small></div><div class="tm" data-tm>0:00.0</div></div><div id="raceBar"></div>
      <div id="raceFork" class="pill"></div><canvas id="raceGauge" width="300" height="300"></canvas><div id="raceTip"></div><div id="raceMsg"></div>
      <button id="raceSwing">Splash</button><button id="raceAct">Row</button><button id="raceLeave">Leave</button><div id="raceRes" class="pill"></div>`;
    document.body.appendChild(hud);
    const big = document.createElement('div'); big.id = 'raceBig'; document.body.appendChild(big);
    const $ = s => hud.querySelector(s);
    // press, not release: a tap counts the moment the finger lands, same as a key (taps on phones would otherwise run late)
    const stamp = e => (e && e.timeStamp && Math.abs(e.timeStamp - performance.now()) < 1000) ? e.timeStamp / 1000 : clk();
    const press = (el, fn) => { el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); lastPtr = clk(); el.classList.add('down'); fn(stamp(e)); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => el.classList.remove('down')); el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }); };
    press($('#raceAct'), t => act(t)); press($('#raceSwing'), () => swing());
    hud.addEventListener('pointerdown', e => { if (e.target !== hud && e.target.id !== 'raceGauge' && !e.target.closest('#raceTop,#raceBar,#raceFork')) return; e.preventDefault(); lastPtr = clk(); act(stamp(e)); });
    $('#raceLeave').addEventListener('pointerdown', e => e.stopPropagation());
    $('#raceLeave').addEventListener('click', e => { e.stopPropagation(); if (!R) return; if (R.isHost && !R.practice && R.ph !== 'end' && window.confirm && !window.confirm('End the race for everyone?')) return; leave(); });
    $('#raceRes').addEventListener('pointerdown', e => e.stopPropagation());
    ui = { box, hud, big, $, g: $('#raceGauge').getContext('2d'), msgT: 0, flashT: 0, flashGood: false }; return ui; }
  function bigText(s, dur = 1.2, small) { ensureUI(); ui.big.textContent = s; ui.big.classList.toggle('small', !!small || s.length > 6); ui.big.classList.remove('show'); void ui.big.offsetWidth; ui.big.classList.add('show'); clearTimeout(ui.bigTO); ui.bigTO = setTimeout(() => ui.big.classList.remove('show'), dur * 1000); }
  function flash(s) { ensureUI(); const m = ui.$('#raceMsg'); m.textContent = s; m.classList.add('show'); clearTimeout(ui.msgTO); ui.msgTO = setTimeout(() => m.classList.remove('show'), 1300); }
  function gaugeFlash(good) { if (!ui) return; ui.flashT = 0.25; ui.flashGood = good; }
  function renderLobby() {
    ensureUI(); const b = ui.box;
    b.classList.toggle('mgMine', !!(R && R.joined));   // v1.96 scoreboard to the top while you wait
    if (!R || on || R.practice) { b.classList.remove('show'); return; }
    const G0 = RACES[R.kind], me = myId();
    if (!R.joined && (dismissed === R.id || R.ph !== 'lobby')) {
      if (R.ph === 'lobby' && dismissed === R.id) { b.innerHTML = `<div class="row2"><button class="alt" data-a="join">Join the ${esc(G0.name)}</button></div>`; b.classList.add('show'); bindLobby(); return; }
      b.innerHTML = `<div class="pt">${esc(G0.name)} <small>${R.ph === 'end' ? 'finished' : 'racing on the race island'}</small></div>`; b.classList.add('show'); return; }
    const chips = R.players.slice().sort((a, c) => a.slot - c.slot).map(p => `<span class="chip"><i style="background:${CSS[p.slot % 4]}"></i>${esc(p.id === me ? 'You' : p.name)}${R.kind === 'leaky' ? ` (${p.role === 'row' ? 'rows' : 'bails'})` : ''}</span>`).join('');
    let sub = '', btns = '';
    if (R.ph === 'lobby') {
      if (R.isHost) { sub = R.players.length > 1 ? 'Ready when you are' : 'Waiting for friends to join'; btns = `<button data-a="start">Start</button><button class="alt" data-a="cancel">Put away</button>`; }
      else if (R.joined) { sub = `Waiting for ${esc(R.hostName)} to start`; btns = `<button class="alt" data-a="leave">Leave</button>`; }
      else { sub = `${esc(R.hostName)} set up a race`; btns = R.wantJoin ? '<span class="muted">Joining...</span>' : `<button data-a="join">Join</button><button class="alt" data-a="no">No thanks</button>`; } }
    else sub = 'Heading to the race island';
    if (R.ph === 'lobby' && R.joined && R.wantStart) { sub = readWait(readersLeft(), me); if (R.isHost) btns = `<button class="alt" data-a="cancel">Put away</button>`; }
    b.innerHTML = `<div class="pt">${esc(G0.name)} <small>${sub}</small></div>${R.joined ? `<div class="chips">${chips}</div>` : ''}${btns ? `<div class="row2">${btns}</div>` : ''}`;
    b.classList.add('show'); bindLobby(); }
  function bindLobby() { ui.box.querySelectorAll('[data-a]').forEach(el => el.onclick = () => { const a = el.dataset.a;
    if (a === 'start') startRace(); else if (a === 'cancel') leave(); else if (a === 'leave') leave(); else if (a === 'join') { dismissed = null; join(); } else if (a === 'no') { dismissed = R.id; renderLobby(); } }); }
  function lobbyTick() {}
  function renderHud() {
    ensureUI(); if (!on || !W || !R) return; const $ = ui.$, G0 = RACES[R.kind];
    const role = W.kind === 'leaky' ? myRole() : null;
    $('#raceAct').textContent = W.kind === 'leaky' ? (role === 'bail' ? 'Bail' : 'Row') : G0.act;
    $('#raceSwing').style.display = W.kind === 'leaky' || R.ph === 'end' ? 'none' : '';
    $('#raceAct').style.display = R.ph === 'end' ? 'none' : '';
    $('#raceGauge').style.display = R.ph === 'end' ? 'none' : '';
    $('#raceTip').style.display = R.ph === 'end' ? 'none' : '';
    $('#raceLeave').textContent = R.practice ? 'Stop' : 'Leave';
    if (R.ph !== 'end') $('#raceRes').classList.remove('show');
    ui.key = ''; }
  function hudTick(t) {
    const $ = ui.$, Cc = W.C;
    // top line: place and clock
    const el = R.ph === 'play' || R.ph === 'end' ? (R.t0 ? t - R.t0 : 0) : 0;
    if (W.kind === 'leaky') { const b = W.boat; $('[data-pos]').innerHTML = `${Math.round(clamp((b.d - Cc.start) / (Cc.total - Cc.start), 0, 1) * 100)}% <small>of the way</small>`; $('[data-tm]').textContent = fmtT(R.isHost ? b.t : b.t); }
    else { const me = myRacer(); if (me) { const rank = rankOf(me.id); $('[data-pos]').innerHTML = `${ord(rank)} <small>of ${W.racers.size}</small>`; $('[data-tm]').textContent = fmtT(me.fin || el); } }
    // progress bar dots
    const bar = $('#raceBar'), dots = W.kind === 'leaky' ? [{ id: 'boat', slot: 0, k: (W.boat.d - Cc.start) / (Cc.total - Cc.start) }] : allRacers().map(r => ({ id: r.id, slot: r.slot, k: RC.progress(Cc, r) / Cc.total }));
    if (bar.children.length !== dots.length) bar.innerHTML = dots.map(() => '<i></i>').join('');
    dots.forEach((d, i) => { const n = bar.children[i]; n.style.left = (clamp(d.k, 0, 1) * 100).toFixed(1) + '%'; n.style.background = CSS[d.slot % 4]; n.classList.toggle('me', d.id === myId() || d.id === 'boat'); });
    // the fork sign
    const fork = $('#raceFork'), me = W.kind !== 'leaky' ? myRacer() : null, f = me && R.ph === 'play' ? RC.forkAhead(Cc, me) : -1;
    if (f >= 0) { const alt = !!me.pick[f], an = W.kind === 'bike' ? 'Jump' : 'Rapids', mn = W.kind === 'bike' ? 'Road' : 'Calm water', key = f + ':' + alt;
      if (fork.dataset.k !== key) { fork.innerHTML = `Fork ahead<div class="opts"><span class="opt${alt ? ' on' : ''}">${an}</span><span class="opt${alt ? '' : ' on'}">${mn}</span></div><small>Swing to switch</small>`; fork.dataset.k = key; }
      fork.classList.add('show'); $('#raceSwing').textContent = alt ? mn : an; }
    else { fork.classList.remove('show'); fork.dataset.k = ''; if (W.kind !== 'leaky') $('#raceSwing').textContent = W.kind === 'bike' ? 'Bell' : 'Splash'; }
    // tip under the gauge
    let tip = '';
    if (R.ph === 'count' || R.ph === 'load') tip = W.kind === 'leaky' ? (myRole() === 'bail' ? 'You bail: press Act when the can is full' : 'You row: press Act in the green') : W.kind === 'bike' ? 'Press Act as the ring lands' : 'Press Act in the green';
    else if (me && me.fin) tip = 'Finished! Waiting for the others';
    else if (me && W.kind === 'bike') tip = me.air ? 'Flying!' : me.creek ? 'In the creek' : me.mode === 'coast' ? 'Downhill: coasting' : me.mode === 'up' ? 'Uphill: slower beat' : me.draft ? 'Drafting' : '';
    else if (me && W.kind === 'row') tip = RC.inRapids(Cc, me) ? 'Rapids: full strokes only!' : me.cur ? 'Riding the current' : me.draft ? 'Drafting' : me.cd > 0 ? '' : '';
    else if (W.kind === 'leaky') { const b = W.boat; tip = b.sunk ? 'Glub glub...' : b.done ? 'Made it!' : RC.inChop(Cc, b.d) ? 'Choppy water: it leaks faster' : ''; }
    const tipEl = $('#raceTip'); if (tipEl.textContent !== tip) tipEl.textContent = tip; tipEl.style.visibility = tip ? 'visible' : 'hidden';
    drawGauge(t); }
  function rankOf(id) { const L = allRacers().slice().sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : RC.progress(W.C, b) - RC.progress(W.C, a)); return L.findIndex(r => r.id === id) + 1; }
  function drawGauge(t) {
    const g = ui.g, S0 = 300, c = S0 / 2; g.clearRect(0, 0, S0, S0); ui.flashT = Math.max(0, ui.flashT - 1 / 30);
    const ring = (r, w, col, a0 = 0, a1 = TAU) => { g.beginPath(); g.arc(c, c, r, a0 - Math.PI / 2, a1 - Math.PI / 2); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    g.beginPath(); g.arc(c, c, 128, 0, TAU); g.fillStyle = 'rgba(255,248,234,.82)'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#d9c3a0'; g.stroke();
    if (ui.flashT > 0) { g.beginPath(); g.arc(c, c, 128, 0, TAU); g.fillStyle = ui.flashGood ? `rgba(120,210,90,${ui.flashT * 2})` : `rgba(240,120,90,${ui.flashT * 2})`; g.fill(); }
    const me = W.kind !== 'leaky' ? myRacer() : null, role = W.kind === 'leaky' ? myRole() : null;
    if (W.kind === 'row' || role === 'row') {   // the stroke ring: a needle sweeps round; press in the green at the top
      const K = W.kind === 'row' ? RC.ROWR : RC.LEAK, gs = me || W.gauge, ph = R.ph === 'play' ? gs.ph + (t - gs.tPh) / K.PERIOD : gs.ph;
      const w = K.WIN / K.PERIOD * TAU, rapids = me && RC.inRapids(W.C, me), dead = me && (me.splashT > 0 || me.voidNext);
      ring(100, 26, '#eadcc2'); ring(100, 26, rapids ? '#f0b040' : '#78c850', -w, w);
      const used = me ? me.lastLap >= Math.round(ph) : gs.lastLap >= Math.round(ph); const a = (ph - Math.floor(ph)) * TAU;
      g.save(); g.translate(c, c); g.rotate(a); g.beginPath(); g.moveTo(0, 10); g.lineTo(0, -116); g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = dead ? '#b0a090' : used ? '#a08870' : '#5b4332'; g.stroke(); g.restore();
      g.beginPath(); g.arc(c, c, 14, 0, TAU); g.fillStyle = '#5b4332'; g.fill();
      g.fillStyle = '#5b4332'; g.font = '700 30px "Shantell Sans", sans-serif'; g.textAlign = 'center'; g.fillText(dead ? 'Wait' : rapids ? 'Rapids' : '', c, c + 58); }
    else if (W.kind === 'bike') { const ph = R.ph === 'play' ? me.ph + (t - me.tPh) / me.T : me.ph, fr = ph - Math.floor(ph), coast = me.mode === 'coast' || me.air;
      const win = RC.BIKE.WIN / me.T; ring(70, 30, coast ? '#e6dccb' : '#cfe8b8'); ring(70, 8, coast ? '#c8bca8' : '#78c850');
      if (!coast) { const rr = 70 + (1 - fr) * 52, near = Math.min(fr, 1 - fr) <= win; if (fr > 0.08 || near) { g.beginPath(); g.arc(c, c, Math.max(56, rr), 0, TAU); g.lineWidth = 8; g.strokeStyle = near ? '#4a9a38' : '#5b4332'; g.stroke(); } }
      if (me.jump && !me.jump.ok && !me.jump.fail) { ring(108, 6, '#f0b040'); }
      g.fillStyle = '#5b4332'; g.font = '700 30px "Shantell Sans", sans-serif'; g.textAlign = 'center'; g.fillText(coast ? (me.air ? 'Air!' : 'Coast') : me.mode === 'up' ? 'Uphill' : me.wob > 0 ? 'Wobble' : '', c, c + 10); }
    else if (role === 'bail') { const f = W.canFill; ring(100, 26, '#eadcc2'); ring(100, 26, f >= 1 ? '#78c850' : f >= RC.LEAK.MIN ? '#9ec8e8' : '#c8d8e8', 0, f * TAU);
      g.fillStyle = '#5b4332'; g.font = '700 32px "Shantell Sans", sans-serif'; g.textAlign = 'center'; g.fillText(f >= 1 ? 'Bail!' : 'Filling', c, c + 12); }
    if (W.kind === 'leaky') { const b = W.boat; g.fillStyle = 'rgba(40,110,170,.85)'; const h = 150 * b.W; g.fillRect(282, 225 - h, 14, h); g.strokeStyle = '#5b4332'; g.lineWidth = 3; g.strokeRect(282, 75, 14, 150); } }
  function showResults() {
    ensureUI(); const box = ui.$('#raceRes'); renderHud(); let html = '';
    if (R.kind === 'leaky') { const res = R.res || [0, 0, 0, 1], ok = !!res[0], stars = ok ? (res[1] < RC.LEAK.STARS[0] ? 3 : res[1] < RC.LEAK.STARS[1] ? 2 : 1) : 0;
      html = `<h3>${ok ? 'You made it!' : 'Glub glub. You sank.'}</h3><div class="ln"><span>${ok ? 'Time' : 'Made it'}</span><em>${ok ? fmtT(res[1]) : Math.round(res[2] / Math.max(1, res[3]) * 100) + '% of the way'}</em></div>${ok ? `<div class="ln"><span>Stars</span><em>${'&#9733;'.repeat(stars)}${'&#9734;'.repeat(3 - stars)}</em></div>` : ''}`;
      prizes(ok); }
    else { const L = (R.res || []).map(a => ({ id: String(a[0]), t: num(a[1]) })), names = L.map((x, i) => { const p = R.players.find(q => q.id === x.id) || { slot: i, name: 'Friend' };
        return `<div class="ln"><b>${ord(i + 1)}</b><i style="background:${CSS[p.slot % 4]}"></i><span>${esc(x.id === myId() ? 'You' : p.name)}</span><em>${x.t > 0 ? fmtT(x.t) : 'still going'}</em></div>`; }).join('');
      const first = L[0], win = first && first.id === myId();
      html = `<h3>${win ? 'You win!' : first ? esc(nameOf(first.id)) + ' wins!' : 'Race over'}</h3>${names}`; prizes(win); }
    html += R.practice ? `<div class="row2"><button data-r="again">Race again</button><button class="alt" data-r="home">Head home</button></div>` : `<div class="row2"><button class="alt" data-r="home">Head home</button></div>`;
    box.innerHTML = html; box.classList.add('show'); C.Snd.fanfare();
    box.querySelectorAll('[data-r]').forEach(el => el.onclick = () => { if (!R) return; if (el.dataset.r === 'again' && R.practice) { const k = R.kind, role = myRole(); leave(true); setTimeout(() => hostOpen(k, true, role), 900); } else leave(true); }); }
  function prizes(won) {
    if (!R || R.prized) return; R.prized = true; const G0 = RACES[R.kind], kind = R.kind, practice = R.practice;
    const prize = R.isHost ? R.prize : (!R.practice && R.players.length >= 2);   // joiners: everyone in the host's list is a real player
    if (!prize) { setTimeout(() => C.toast(practice ? 'Practice race. Race with friends to win cups and clams.' : 'Race with a friend to win prizes.'), 1500); return; }
    setTimeout(() => {
      if (kind === 'leaky') { if (!won) { C.toast('No prize this time. Try again together!'); return; } giveCup(G0); C.addClams(RACE_PRIZE.leaky); setTimeout(() => C.toast(`+${RACE_PRIZE.leaky} clams for making it across!`), 900); return; }
      if (won) { giveCup(G0); C.addClams(RACE_PRIZE.win); } else C.addClams(RACE_PRIZE.play);
      setTimeout(() => C.toast(won ? `+${RACE_PRIZE.win} clams for winning!` : `+${RACE_PRIZE.play} clams for racing!`), 900); }, 1400); }
  function giveCup(G0) { const r = C.addItem(G0.prize); if (r) C.itemToast(G0.prize, r === 'new', 'Won'); else { C.dropNear(G0.prize, C.player.pos.clone()); C.toast(`Your bag is full, so your ${G0.name} Cup is on the ground next to you.`); } }

  /* ======================= the menu ======================= */
  function open() {
    if (R && (R.isHost || R.joined)) { C.dialog('Races', 560, [`You're already in the ${RACES[R.kind].name}.`], null, [{ label: 'Leave it', fn: () => leave() }, { label: 'Keep going', alt: true, fn: () => {} }]); return; }
    if (R && R.ph === 'lobby') { C.dialog('Races', 560, [`${R.hostName} set up a ${RACES[R.kind].name}.`], null, [{ label: 'Join', fn: () => { dismissed = null; join(); } }, { label: 'Not now', alt: true, fn: () => {} }]); return; }
    const solo = !online() || !peersHere();
    C.dialog('Races', 560, [solo ? 'Races happen on a little race island. Nobody else is here right now, so Practice puts islanders in to race you.' : 'Races happen on a little race island. Everyone here gets asked to join.'], null, [
      { label: 'Rowboat Race', fn: () => hostOpen('row') }, { label: 'Bike Race', fn: () => hostOpen('bike') }, { label: 'Leaky Rowboat', fn: () => setTimeout(() => leakyRole(false), 30) },
      { label: 'Practice with islanders', fn: () => setTimeout(practiceMenu, 30) }, { label: 'Not now', alt: true, fn: () => {} }]); }
  function leakyRole(practice) { C.dialog('Leaky Rowboat', 560, ['Do you want to row or bail? ' + (practice ? 'An islander takes the other seat.' : 'Whoever joins takes the other seat.')], null, [
      { label: 'Row', fn: () => hostOpen('leaky', practice, 'row') }, { label: 'Bail', fn: () => hostOpen('leaky', practice, 'bail') }, { label: 'Back', alt: true, fn: () => setTimeout(open, 30) }]); }
  function practiceMenu() { C.dialog('Practice', 560, ['Islanders race against you, or share your boat. No prizes, just for trying it out.'], null, [
      { label: 'Rowboat Race', fn: () => hostOpen('row', true) }, { label: 'Bike Race', fn: () => hostOpen('bike', true) }, { label: 'Leaky Rowboat', fn: () => setTimeout(() => leakyRole(true), 30) }, { label: 'Back', alt: true, fn: () => setTimeout(open, 30) }]); }

  return { open, update, act: (t) => { if (clk() - lastPtr < 0.35) return; act(t); }, swing: () => { if (clk() - lastPtr < 0.35) return; swing(); }, onNet, onLeave, get on() { return on; }, get scn() { return W && W.scn; }, get state() { return R; }, get world() { return W; }, RACES, hostOpen, startRace, join, leave };
}
