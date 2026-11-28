/* =====================================================================
   FIREFLY LANTERN NIGHT (co-op party game): the island, the lanterns, the fireflies and the night sky.
   The team sails to a small island for one short night (3 minutes). Lanterns fade on their own. Swing near a
   firefly to catch it (you carry up to 3), then walk up to a lantern to pour them in. Keep at least 5 of the
   8 lanterns lit until dawn to win. The rules live in party-firefly-core.js; the lobby and syncing in party-coop.js.
   The island is a room far from home (like the shops), so it has its own night whatever the time is at home.
   ===================================================================== */
import * as THREE from 'three';
import { M, mk, G as GEO, buildTree } from './models.js';
import { mulberry32 } from './util.js';
import { createCoop, COLS, esc } from './party-coop.js';
import { FF, ffIsland, ffNew, ffHost, ffPos, ffCatch, ffFeed, ffWants, ffLit, ffResult, ffNearest, ffBotThink, ffTeam, ffDecay } from './party-firefly-core.js';

const ROOM = 'ffnight', OX = 1700, OZ = 1700, TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

let _glow = null;
function glowTex() { if (_glow) return _glow; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return _glow = new THREE.CanvasTexture(cv); }
const glowSprite = (color, s, op = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.set(s, s, 1); return sp; };

export function createFirefly(C, H) {
  const isl = ffIsland(7);
  let W = null;          // the island's objects, built once and kept
  let L = null;          // the scene's lights, handed over by the room's light hook
  let jar = 0, feedCD = [], arrowT = 0;
  const NIGHT = { bg: new THREE.Color(0x0b1433), hs: new THREE.Color(0x6d84c4), hg: new THREE.Color(0x141a2a), sun: new THREE.Color(0x9fb4ff) };
  const DAWN = { bg: new THREE.Color(0xf0b58a), hs: new THREE.Color(0xffe0c0), hg: new THREE.Color(0x5a6a50), sun: new THREE.Color(0xffc890) };
  const _bg = new THREE.Color(), _c = new THREE.Color();

  /* ---------- building the island (once) ---------- */
  function build() {
    if (W) return W;
    const group = new THREE.Group(); group.visible = false; C.scene.add(group);
    const I = new THREE.Group(); I.position.set(OX, 0, OZ); group.add(I);
    const r = mulberry32(1234);
    // sea, beach and grass
    const sea = new THREE.Mesh(new THREE.CircleGeometry(150, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x10264a, roughness: 0.35, metalness: 0.1 })); sea.position.y = -0.3; sea.receiveShadow = true; I.add(sea);
    const shape = grow => { const s = new THREE.Shape(); for (let k = 0; k <= 72; k++) { const a = k / 72 * TAU, e = isl.edge(a) + grow; const x = Math.cos(a) * e, z = Math.sin(a) * e; k ? s.lineTo(x, -z) : s.moveTo(x, -z); } return new THREE.ShapeGeometry(s, 2).rotateX(-Math.PI / 2); };
    const sand = new THREE.Mesh(shape(1.1), M(0xcdb98a, { roughness: 1 })); sand.position.y = -0.04; sand.receiveShadow = true; I.add(sand);
    const shore = new THREE.Mesh(shape(2.6), new THREE.MeshStandardMaterial({ color: 0x2a5a7a, roughness: 0.4, transparent: true, opacity: 0.7 })); shore.position.y = -0.2; I.add(shore);
    const grass = new THREE.Mesh(shape(-0.6), M(0x4f8a4a, { roughness: 1 })); grass.position.y = 0.01; grass.receiveShadow = true; I.add(grass);
    // the pond with reeds
    const [px, pz, pr] = isl.pond;
    const pond = new THREE.Mesh(new THREE.CircleGeometry(pr, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x173a5e, roughness: 0.2, metalness: 0.2 })); pond.position.set(px, 0.03, pz); I.add(pond);
    const reed = M(0x6a8a3a);
    for (let k = 0; k < 14; k++) { const a = r() * TAU, d = pr + 0.1 + r() * 0.35; const m = mk(GEO.cyl(0.02, 0.03, 0.7 + r() * 0.5, 4), reed, px + Math.cos(a) * d, 0.35, pz + Math.sin(a) * d, I); m.rotation.z = (r() - 0.5) * 0.4; }
    // the dock where you land
    const D = isl.dock, wood = M(0x8a6a48), woodD = M(0x6a5038);
    const deck = mk(GEO.box(D.w, 0.12, D.len + 1), wood, D.x, 0.1, D.z + (D.len - 1) / 2, I); deck.receiveShadow = true;
    for (let k = 0; k <= 3; k++) for (const s of [-1, 1]) mk(GEO.cyl(0.08, 0.08, 0.9, 6), woodD, D.x + s * D.w / 2, -0.25, D.z - 0.8 + k * (D.len + 0.6) / 3, I);
    for (let k = 0; k < 7; k++) mk(GEO.box(D.w + 0.02, 0.02, 0.04), woodD, D.x, 0.17, D.z - 0.8 + k * (D.len + 0.6) / 6, I);
    const boat = new THREE.Group(); boat.position.set(D.x + 1.6, -0.12, D.z + D.len - 0.6); I.add(boat);
    const hull = mk(GEO.cap(0.42, 1.6, 4, 10), M(0x9a5a3a), 0, 0, 0, boat); hull.rotation.x = Math.PI / 2; hull.scale.set(1, 1, 0.55);
    // trees and rocks
    const kinds = ['pine', 'cedar', 'birch'];
    for (const [x, z, , k, s] of isl.trees) { const t = buildTree(mulberry32(Math.floor(s * 1e6) + 5), kinds[k]); t.position.set(x, 0, z); t.rotation.y = s * TAU; t.scale.setScalar(0.85 + s * 0.3); I.add(t); }
    const rockM = M(0x8a8f96, { roughness: 0.95, flatShading: true });
    for (const [x, z, rr] of isl.rocks) { const m = mk(GEO.dod(rr), rockM, x, rr * 0.45, z, I); m.rotation.set(r(), r() * TAU, r()); m.scale.y = 0.7; }
    // a few glowing mushrooms, just for the look
    const capM = new THREE.MeshStandardMaterial({ color: 0x8ad8ff, emissive: 0x3aa8e8, emissiveIntensity: 0.9 });
    for (let k = 0; k < 16; k++) { const a = r() * TAU, d = Math.sqrt(r()) * (isl.RB - 2); const x = Math.cos(a) * d, z = Math.sin(a) * d; if (!isl.walk(x, z, 0.4)) continue;
      mk(GEO.cyl(0.025, 0.03, 0.14, 5), M(0xeae0c8), x, 0.07, z, I); mk(GEO.sph(0.07, 8, 5, 0, TAU, 0, Math.PI / 2), capM, x, 0.13, z, I); }
    // lanterns
    const post = M(0x4a3a2c), metal = M(0x3a3a40, { metalness: 0.5, roughness: 0.5 });
    const lanterns = isl.lanterns.map(([x, z], j) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); I.add(g);
      mk(GEO.cyl(0.08, 0.11, 2.1, 7), post, 0, 1.05, 0, g); const arm = mk(GEO.box(0.7, 0.07, 0.07), post, 0.3, 2.0, 0, g);
      const hang = new THREE.Group(); hang.position.set(0.58, 1.68, 0); g.add(hang);
      mk(GEO.cyl(0.012, 0.012, 0.28, 4), metal, 0, 0.18, 0, hang);
      mk(GEO.box(0.34, 0.05, 0.34), metal, 0, 0.03, 0, hang); mk(GEO.cone(0.27, 0.18, 4), metal, 0, -0.42 + 0.53, 0, hang).rotation.y = Math.PI / 4;
      const glassM = new THREE.MeshStandardMaterial({ color: 0xfff3c0, emissive: 0xffc04a, emissiveIntensity: 1, roughness: 0.3, transparent: true, opacity: 0.9 });
      const glass = mk(GEO.box(0.26, 0.34, 0.26), glassM, 0, -0.17, 0, hang); glass.castShadow = false;
      mk(GEO.box(0.3, 0.04, 0.3), metal, 0, -0.36, 0, hang);
      const glow = glowSprite(0xffc860, 2.6, 0.9); glow.position.set(0.58, 1.5, 0); g.add(glow);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(3.4, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      pool.position.set(0.3, 0.05, 0); g.add(pool);
      const num = C.nameTag ? C.nameTag(String(j + 1)) : null; if (num) { num.position.set(0, 2.55, 0); num.scale.multiplyScalar(0.7); g.add(num); }
      return { g, glassM, glow, pool, hang, shown: -1 }; });
    // fireflies: a pool of little lights, reused
    const flies = [];
    for (let k = 0; k < 26; k++) { const f = new THREE.Group(); const halo = glowSprite(0xd8ff6a, 0.9, 0.9), core = glowSprite(0xf8ffd0, 0.22, 1); f.add(halo, core); f.visible = false; I.add(f); flies.push({ f, halo, core }); }
    // the little glowing jar over my head, and an arrow on the ground toward the lantern that needs it most
    const jarG = new THREE.Group(); const jarGlass = mk(GEO.cyl(0.13, 0.13, 0.26, 10), new THREE.MeshStandardMaterial({ color: 0xe8fff0, transparent: true, opacity: 0.35, roughness: 0.1 }), 0, 0, 0, jarG); jarGlass.castShadow = false;
    mk(GEO.cyl(0.14, 0.14, 0.05, 10), M(0x8a6a48), 0, 0.15, 0, jarG); const jarGlow = glowSprite(0xd8ff6a, 0.8, 0); jarG.add(jarGlow); jarG.visible = false; C.scene.add(jarG);
    const arrow = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.32, 0, 0), new THREE.Vector3(0.32, 0, 0), new THREE.Vector3(0, 0, 0.62)]), new THREE.MeshBasicMaterial({ color: 0xffd870, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    arrow.visible = false; group.add(arrow);
    // others' jars (buddies and friends), keyed by id
    const others = new Map();
    W = { group, I, lanterns, flies, jarG, jarGlow, arrow, others };
    C.ROOMS[ROOM] = { id: ROOM, ox: OX, oz: OZ, w: isl.RB * 2.6 + 8, d: isl.RB * 2.6 + 8, group, shell: null, spec: { mood: ROOM }, entry: [OX, OZ], exit: [0, 0], bed: [OX, OZ], cutState: null,
      walk: (x, z) => isl.walk(x - OX, z - OZ), exitCheck: () => false, light: lg => { L = lg; applyLight(); } };
    return W; }

  /* ---------- night sky (while you're on the island) ---------- */
  function dawnK() { const G = coop.state; if (!G) return 0; if (G.ph === 'end') return 1; if (G.ph !== 'play') return 0; return smooth(FF.TIME - FF.DAWN, FF.TIME, G.el); }
  function applyLight() {
    if (!L || C.World.inside !== ROOM) return; const k = dawnK();
    _bg.copy(NIGHT.bg).lerp(DAWN.bg, k); L.scene.background = _bg.clone(); L.scene.fog.color.copy(_bg); L.scene.fog.near = 26 + k * 30; L.scene.fog.far = 80 + k * 80;
    L.hemi.color.copy(NIGHT.hs).lerp(DAWN.hs, k); L.hemi.groundColor.copy(NIGHT.hg).lerp(DAWN.hg, k); L.hemi.intensity = 0.62 + k * 0.7;
    L.sun.color.copy(NIGHT.sun).lerp(DAWN.sun, k); L.sun.intensity = 0.42 + k * 1.0; L.sunDir.set(0.25 + k * 0.6, 1 - k * 0.6, 0.3 - k * 0.8).normalize();
    if (L.stars) { L.stars.visible = true; if (L.starMat) L.starMat.opacity = 1 - k; }
    if (L.renderer) L.renderer.toneMappingExposure = 1.05; }

  /* ---------- the game ---------- */
  const def = {
    key: 'ff', name: 'Firefly Lantern Night', blurb: 'Catch fireflies to keep the lanterns lit until dawn.', room: ROOM, time: FF.TIME, buddies: 2, go: 'Night falls!', clockWord: 'to dawn',
    winText: 'Dawn! The lanterns made it!', loseText: 'Dawn... too many went dark',
    how: ['A short night on a tiny island. The lanterns fade on their own.', 'Swing near a firefly to catch it (any tool, or none). You can carry 3.', `Walk up to a lantern to pour them in. Keep at least ${FF.NEED} of the ${FF.LANTERNS} lanterns lit until dawn.`],
    setup() { build(); jar = 0; feedCD = isl.lanterns.map(() => 0); },
    teardown() { if (W) { W.jarG.visible = false; W.arrow.visible = false; for (const o of W.others.values()) { if (o.g.parent) o.g.parent.remove(o.g); } W.others.clear(); for (const f of W.flies) f.f.visible = false; } jar = 0; },
    begin(G, client) {
      const humans = G.players.filter(p => !p.bot).length, bots = G.players.length - humans, team = ffTeam(humans, bots);
      G.data = client ? { el: 0, team, lv: isl.lanterns.map(() => 1), ff: [], nid: 1, spawnT: 0, fed: 0, jars: {}, gone: new Map() } : Object.assign(ffNew(team, isl), { jars: {}, gone: new Map() });
      jar = 0; for (const b of G.bots || []) b.ffb = { jar: 0, tgt: null, x: 0, z: 0 }; },
    onPlay(G) { if (G.data) G.data.el = 0; },
    hostTick(G, dt) { const st = G.data; for (const j of ffHost(st, dt, isl)) coop.ev({ t: 'out', j }); },
    snap(G) { const st = G.data; return { lv: st.lv.map(v => +v.toFixed(3)), ff: st.ff, j: Object.entries(st.jars), t: +st.team.toFixed(2), f: st.fed }; },
    load(G, s) { const st = G.data; if (!st || !s) return;
      if (Array.isArray(s.lv)) st.lv = s.lv.slice(0, isl.lanterns.length).map(v => clamp(+v || 0, 0, 1));
      const now = performance.now(); for (const [id, t] of st.gone) if (now - t > 2500) st.gone.delete(id);
      if (Array.isArray(s.ff)) st.ff = s.ff.filter(f => Array.isArray(f) && f.length === 5 && !st.gone.has(f[0])).slice(0, 40).map(f => f.map(v => +v || 0));
      if (Array.isArray(s.j)) { st.jars = {}; for (const [id, n] of s.j) st.jars[String(id)] = clamp(+n | 0, 0, FF.JAR); }
      if (s.t) st.team = clamp(+s.t, 1, 4.5); st.fed = +s.f || 0; st.el = G.el; },
    act(G, from, a) { const st = G.data; if (!st || !Array.isArray(a)) return; const P = G.players.find(p => p.id === from); if (!P) return;
      const mine = from === coop.myId();   // my own jar count is kept by the code that caught or poured
      if (a[0] === 'c') { ffCatch(st, +a[1]); if (!mine) st.jars[from] = Math.min(FF.JAR, (st.jars[from] || 0) + 1); }
      else if (a[0] === 'f') { const j = a[1] | 0, was = st.lv[j]; const k = ffFeed(st, j, Math.min(+a[2] | 0, FF.JAR)); if (!k) return; if (!mine) st.jars[from] = Math.max(0, (st.jars[from] || 0) - k); P.score += k;
        coop.ev({ t: was <= 0 ? 'relit' : 'fed', j, by: from }); } },
    ev(G, e) { if (!e || !W) return; const Lt = W.lanterns[e.j | 0]; if (!Lt) return; const at = new THREE.Vector3(OX + isl.lanterns[e.j | 0][0] + 0.58, 1.6, OZ + isl.lanterns[e.j | 0][1]);
      if (C.World.inside !== ROOM) return;
      if (e.t === 'out') { C.puff(at, 0x50586a, 8, 0.4, 1, 1, 0.8); if (near(at, 16)) C.Snd.plip && C.Snd.plip(); }
      else if (e.t === 'relit' || e.t === 'fed') { C.sparkBurst(at, e.t === 'relit' ? 18 : 8, 3, 0xffd870); if (near(at, 18)) C.Snd[e.t === 'relit' ? 'magic' : 'bell'](); if (e.t === 'relit') C.floatText('Lit!', at.clone().setY(0.6)); } },
    swing(G) {
      const st = G.data; if (!st) return false;
      const x = C.player.pos.x - OX, z = C.player.pos.z - OZ, f = ffNearest(st, x, z, FF.CATCH_R);
      if (!f) return false;
      if (jar >= FF.JAR) { C.toast('Your jar is full. Pour it into a lantern.'); C.Snd.fail(); return true; }
      const p = ffPos(f, st.el); C.swingAnim(Math.atan2(p[0] - x, p[2] - z));
      ffCatch(st, f[0]); st.gone.set(f[0], performance.now()); jar++; st.jars[coop.myId()] = jar;
      setTimeout(() => { const w = new THREE.Vector3(OX + p[0], p[1], OZ + p[2]); C.sparkBurst(w, 8, 2, 0xd8ff6a); C.Snd.pluck ? C.Snd.pluck() : C.Snd.pop(); C.floatText(jar >= FF.JAR ? 'Jar full!' : `${jar}/${FF.JAR}`, w.setY(0.2)); }, 110);
      if (!G.isHost) coop.act(['c', f[0]]); return true; },
    bot(G, b, dt, t) {
      const st = G.data, bb = b.ffb || (b.ffb = { jar: 0, tgt: null }); bb.x = b.pos.x - OX; bb.z = b.pos.z - OZ;
      if (b.wait > 0) { b.wait -= dt; coop.botWalk(b, b.pos.x, b.pos.z, dt, t); return; }
      const claims = new Set((G.bots || []).filter(o => o !== b && o.ffb && o.ffb.tgt).map(o => o.ffb.tgt));
      b.think -= dt; if (b.think <= 0 || !b.goal) { b.goal = ffBotThink(bb, st, isl, claims); b.think = 0.3 + Math.random() * 0.2; }
      else if (bb.tgt && bb.tgt[0] === 'F') { const f = st.ff.find(q => 'F' + q[0] === bb.tgt); if (f) { const p = ffPos(f, st.el); b.goal = [p[0], p[2]]; } else b.think = 0; }
      coop.botWalk(b, OX + b.goal[0], OZ + b.goal[1], dt, t, 0.85);
      bb.x = b.pos.x - OX; bb.z = b.pos.z - OZ;
      if (bb.jar < FF.JAR && b.cd <= 0) { const f = ffNearest(st, bb.x, bb.z, 1.4); if (f) { const p = ffPos(f, st.el); coop.botSwing(b, OX + p[0], OZ + p[2]); ffCatch(st, f[0]); bb.jar++; b.cd = 0.7; b.think = 0; st.jars[b.id] = bb.jar;
        if (C.World.inside === ROOM) C.sparkBurst(new THREE.Vector3(OX + p[0], p[1], OZ + p[2]), 6, 2, 0xd8ff6a); } }
      if (bb.jar > 0) for (let j = 0; j < st.lv.length; j++) { const [lx, lz] = isl.lanterns[j]; if (Math.hypot(lx - bb.x, lz - bb.z) < FF.FEED_R && ffWants(st.lv[j]) > 0) { const was = st.lv[j], k = ffFeed(st, j, bb.jar); bb.jar -= k; st.jars[b.id] = bb.jar;
          const P = G.players.find(p => p.id === b.id); if (P) P.score += k; b.think = 0; b.wait = FF.BOT_REST; coop.ev({ t: was <= 0 ? 'relit' : 'fed', j, by: b.id }); break; } } },
    result(G) { const r = ffResult(G.data); return { win: r.win, line: `${r.lit} of ${FF.LANTERNS} lanterns were still lit at dawn (you needed ${FF.NEED}).` }; },
    spot(G, slot) { const s = isl.spawns[slot % isl.spawns.length]; return [OX + s[0], OZ + s[1], Math.atan2(-s[0], -s[1])]; },
    hudKey(G) { const st = G.data; return st ? st.lv.map(v => v <= 0 ? 'x' : Math.ceil(v * 5)).join('') + '|' + jar : ''; },
    hud(G) { const st = G.data; if (!st) return ''; const lit = ffLit(st);
      const pips = st.lv.map((v, j) => `<span title="Lantern ${j + 1}" style="display:inline-block;width:13px;height:20px;border-radius:4px;border:2px solid ${v <= 0 ? '#8a8f9a' : v < 0.3 ? '#ef7a5a' : '#d8a640'};background:linear-gradient(to top,${v <= 0 ? '#c8ccd4' : '#ffd060'} ${Math.round(v * 100)}%,#fff8e8 ${Math.round(v * 100)}%);margin-right:3px"></span>`).join('');
      return `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:2px">${pips}</div><div style="font-size:12px;margin-top:3px"><b>${lit}</b> lit, need ${FF.NEED} &nbsp;·&nbsp; Jar <b>${jar}/${FF.JAR}</b></div>`; },
    tick(G, dt, t) { tick(G, dt, t); },
  };
  const coop = createCoop(C, def, H);
  const near = (p, r) => Math.hypot(p.x - C.player.pos.x, p.z - C.player.pos.z) < r;

  function tick(G, dt, t) {
    if (!W || !G.data) { if (W) { W.jarG.visible = false; W.arrow.visible = false; } return; }
    const st = G.data, here = C.World.inside === ROOM;
    // between the host's updates the lanterns keep fading on everyone's screen
    if (!G.isHost && G.ph === 'play') { const dec = ffDecay(st.team) * dt; for (let j = 0; j < st.lv.length; j++) if (st.lv[j] > 0) st.lv[j] = Math.max(0, st.lv[j] - dec); st.el = G.el; }
    if (!here) { W.jarG.visible = false; W.arrow.visible = false; return; }
    if (G.ph === 'play' || G.ph === 'end') applyLight();
    // lanterns
    for (let j = 0; j < W.lanterns.length; j++) { const Lt = W.lanterns[j], v = st.lv[j], warn = v > 0 && v < 0.3;
      const fl = warn ? 0.65 + 0.35 * Math.abs(Math.sin(t * 9 + j)) : 1, k = v <= 0 ? 0 : (0.35 + 0.65 * v) * fl;
      Lt.glassM.emissiveIntensity = k * 1.6; Lt.glassM.color.setHex(v <= 0 ? 0x6a6e78 : 0xfff3c0); Lt.glow.material.opacity = k * 0.95; Lt.glow.scale.setScalar(1.4 + 1.6 * k);
      Lt.pool.material.opacity = k * 0.32; Lt.pool.scale.setScalar(0.45 + 0.6 * k); Lt.hang.rotation.z = Math.sin(t * 1.3 + j) * 0.05; }
    // fireflies
    for (let k = 0; k < W.flies.length; k++) { const F = W.flies[k], f = st.ff[k];
      if (!f || G.ph !== 'play') { F.f.visible = false; continue; }
      const p = ffPos(f, st.el); F.f.visible = true; F.f.position.set(p[0], p[1], p[2]);
      const b = 0.55 + 0.45 * Math.sin(t * 5.5 + f[3]); F.halo.material.opacity = 0.35 + 0.55 * b; F.core.material.opacity = 0.6 + 0.4 * b; F.halo.scale.setScalar(0.7 + 0.35 * b); }
    // others' jars
    const seen = new Set();
    for (const P of G.players) { if (P.id === coop.myId()) continue; const n = (st.jars || {})[P.id] || 0, pos = coop.posOf(P.id); if (!pos) continue; seen.add(P.id);
      let o = W.others.get(P.id); if (!o) { const g = new THREE.Group(); const s = glowSprite(0xd8ff6a, 0.7, 0); g.add(s); W.group.add(g); o = { g, s }; W.others.set(P.id, o); }
      o.g.position.set(pos.x, pos.y + 2.95, pos.z); o.s.material.opacity = n ? 0.5 + 0.15 * n : 0; o.s.scale.setScalar(0.4 + 0.25 * n); }
    for (const [id, o] of W.others) if (!seen.has(id)) o.s.material.opacity = 0;
    // my jar, pouring, and the arrow
    const mine = coop.inGame() && G.ph === 'play';
    W.jarG.visible = mine && jar > 0; if (W.jarG.visible) { W.jarG.position.set(C.player.pos.x, C.player.pos.y + 2.9 + Math.sin(t * 3) * 0.05, C.player.pos.z); W.jarGlow.material.opacity = 0.45 + 0.18 * jar + 0.1 * Math.sin(t * 6); W.jarGlow.scale.setScalar(0.5 + 0.2 * jar); }
    if (!mine) { W.arrow.visible = false; return; }
    const x = C.player.pos.x - OX, z = C.player.pos.z - OZ;
    for (let j = 0; j < feedCD.length; j++) feedCD[j] -= dt;
    if (jar > 0) for (let j = 0; j < st.lv.length; j++) { const [lx, lz] = isl.lanterns[j]; if (feedCD[j] > 0 || Math.hypot(lx - x, lz - z) > FF.FEED_R) continue; const want = ffWants(st.lv[j]); if (!want) continue;
      const k = Math.min(jar, want); jar -= k; st.jars[coop.myId()] = jar; feedCD[j] = 0.7;
      if (G.isHost) coop.act(['f', j, k]); else { st.lv[j] = Math.min(1, st.lv[j] + k * FF.FEED); coop.act(['f', j, k]); C.sparkBurst(new THREE.Vector3(OX + lx + 0.58, 1.6, OZ + lz), 10, 3, 0xffd870); C.Snd.bell ? C.Snd.bell() : C.Snd.pop(); }
      break; }
    // the arrow points at the dimmest lantern worth walking to, once you have fireflies to pour
    arrowT -= dt; let best = -1, bs = 1e9;
    if (jar > 0) for (let j = 0; j < st.lv.length; j++) { if (!ffWants(st.lv[j])) continue; const [lx, lz] = isl.lanterns[j], d = Math.hypot(lx - x, lz - z), s = st.lv[j] * 24 + d * 0.5 - (st.lv[j] <= 0 ? 3 : 0); if (s < bs) { bs = s; best = j; } }
    if (best >= 0) { const [lx, lz] = isl.lanterns[best], d = Math.hypot(lx - x, lz - z);
      W.arrow.visible = d > 3; const a = Math.atan2(lx - x, lz - z); W.arrow.position.set(C.player.pos.x + Math.sin(a) * 1.3, 0.08, C.player.pos.z + Math.cos(a) * 1.3); W.arrow.rotation.set(0, a, 0);
      W.arrow.material.opacity = 0.55 + 0.25 * Math.sin(t * 5); }
    else W.arrow.visible = false; }

  return Object.assign(coop, { isl, jarCount: () => jar, ROOM, OX, OZ, build });
}
