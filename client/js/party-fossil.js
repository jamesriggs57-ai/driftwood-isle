/* =====================================================================
   FOSSIL DIG CREW (team game in the party ring)
   The ring is dotted with dig spots. Under six of them are the bones of one old skeleton; the rest are just sand.
   A glowing ring at your feet tells you how close the nearest buried bone is: blue is cold, then yellow, orange and
   red when you're right on top of one. Swing (or Act) on a spot to dig it. Digging up plain sand costs the team a
   few seconds. Find all six bones before time runs out and the skeleton stands up in the middle.
   The host keeps the dig and the clock; everyone else sends their digs and draws what the host says.
   ===================================================================== */
import * as THREE from 'three';
import { M, mk, G } from './models.js';
import { facePick, dispose, rnd } from './party-kit.js';

const TIME = 75, BONES = 6, SAND_COST = 5, DIG_CD = 0.8;
const spots = n => 26 + 2 * n;                 // n = everyone playing, buddies included
const HOT = 1.1, WARM = 2.4, COOL = 4.2;          // meters to the nearest buried bone
const BOT_SPEED = 0.6;                         // buddies dig at a walk, so they help but rarely finish alone
const PARTS = ['skull', 'neck', 'ribs', 'front leg', 'back leg', 'tail'];

// one bone of the skeleton, built in place so the found ones line up into a whole animal
function buildBone(k) {
  const g = new THREE.Group(), b = M(0xeee2c4, { roughness: 0.7 }), d = M(0xc8b890, { roughness: 0.8 });
  if (k === 0) { mk(G.sph(0.26, 12, 10), b, 0, 1.25, 0.95, g).scale.set(0.8, 0.75, 1.2); mk(G.box(0.24, 0.08, 0.36), b, 0, 1.08, 1.12, g).rotation.x = 0.25; for (const s of [1, -1]) mk(G.sph(0.06, 8, 6), d, s * 0.12, 1.33, 1.05, g); }
  else if (k === 1) { for (let i = 0; i < 4; i++) mk(G.sph(0.09, 8, 6), b, 0, 0.95 + i * 0.07, 0.42 + i * 0.12, g); }
  else if (k === 2) { mk(G.cyl(0.06, 0.06, 1.1, 8), b, 0, 0.85, 0, g).rotation.x = Math.PI / 2; for (let i = 0; i < 5; i++) { const r = mk(G.tor(0.24 - Math.abs(i - 2) * 0.02, 0.025, 6, 14, Math.PI * 1.2), b, 0, 0.84, -0.35 + i * 0.17, g); r.rotation.set(0, Math.PI / 2, Math.PI * 0.9); } }
  else if (k === 3) { for (const s of [1, -1]) { const u = mk(G.cyl(0.05, 0.04, 0.5, 6), b, s * 0.18, 0.55, 0.35, g); u.rotation.x = 0.25; mk(G.sph(0.06, 6, 5), d, s * 0.18, 0.3, 0.42, g); } }
  else if (k === 4) { for (const s of [1, -1]) { const u = mk(G.cyl(0.07, 0.05, 0.7, 6), b, s * 0.2, 0.42, -0.35, g); u.rotation.x = -0.15; mk(G.box(0.12, 0.05, 0.22), d, s * 0.2, 0.06, -0.28, g); } }
  else { for (let i = 0; i < 6; i++) mk(G.sph(0.08 - i * 0.01, 8, 6), b, 0, 0.82 - i * 0.07, -0.65 - i * 0.18, g); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }

export default {
  key: 'fossil',
  def: { name: 'Fossil Dig Crew', R: 9, time: TIME, coop: true, bots: 2, winText: 'Skeleton complete!', loseText: 'Out of time!',
         how: ['Six bones are buried under the dig spots. The ring at your feet glows blue when you\'re far, then yellow, orange and red as you get close.', 'Swing on a spot to dig it. Plain sand costs the team 5 seconds, so follow the glow. Find all six bones before time runs out!'] },
  make(api) {
    const { C } = api, S = { sp: [], bones: [], found: 0, endIn: 0, cd: 0 };
    let root = null, glow = null, display = null;
    const posOfSpot = s => s.p;

    function build() {
      const P = api.P; root = new THREE.Group(); C.scene.add(root);
      // the dig site's sign and the stand the skeleton gets put together on
      const y0 = C.groundY(P.cx, P.cz); display = new THREE.Group(); display.position.set(P.cx, y0, P.cz); root.add(display);
      mk(G.cyl(1.0, 1.1, 0.18, 20), M(0xc8b890, { roughness: 0.9 }), 0, 0.09, 0, display);
      const tag = C.nameTag('Dig site'); tag.position.set(0, 2.2, 0); display.add(tag);
      const rg = new THREE.RingGeometry(0.55, 0.72, 32); rg.rotateX(-Math.PI / 2);
      glow = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0x6ab0ff, transparent: true, opacity: 0.7, depthWrite: false })); glow.visible = false; C.scene.add(glow);
      layout(); }
    // scatter the spots (away from the stand and from each other) and bury the bones
    function layout(fixed) {
      for (const s of S.sp) { dispose(s.obj); dispose(s.hole); } S.sp = [];
      const P = api.P, N = fixed ? fixed.length : spots(P.players.length);
      for (let i = 0; i < N; i++) { let x = 0, z = 0;
        if (fixed) { x = P.cx + fixed[i][0]; z = P.cz + fixed[i][1]; }
        else for (let k = 0; k < 60; k++) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (P.R - 1.0); x = P.cx + Math.cos(a) * r; z = P.cz + Math.sin(a) * r;
          if (Math.hypot(x - P.cx, z - P.cz) > 1.8 && S.sp.every(s => Math.hypot(s.p.x - x, s.p.z - z) > 1.25)) break; }
        const y = C.groundY(x, z), obj = new THREE.Group(); obj.position.set(x, y, z); root.add(obj);
        const mound = mk(G.sph(0.42, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(0xb08a5a, { roughness: 1 }), 0, 0, 0, obj); mound.scale.y = 0.35;
        for (let c = 0; c < 3; c++) { const cr = mk(G.box(0.04, 0.02, 0.36), M(0x6a4e30), 0, 0.13, 0, obj); cr.rotation.y = c * 1.05 + i; cr.castShadow = false; }
        S.sp.push({ i, p: new THREE.Vector3(x, y, z), dug: 0, obj, hole: null }); }
      if (!fixed) { const idx = S.sp.map(s => s.i).sort(() => Math.random() - 0.5); S.bones = idx.slice(0, BONES); }
      S.found = 0; for (const c of display.children.filter(o => o.userData.bone != null)) dispose(c); }
    function start() { layout(); S.endIn = 0; }

    /* ---------- digging ---------- */
    const boneAt = i => S.bones.indexOf(i);   // which part is under spot i, or -1
    function dig(id, i) {   // host only
      const s = S.sp[i], P = api.P; if (!s || s.dug) return 0;
      const k = boneAt(i); s.dug = k >= 0 ? 2 : 1;
      if (k >= 0) { S.found++; const sc = api.scoreOf(id); if (sc) sc.score += 1; if (S.found >= BONES && !(S.endIn > 0)) S.endIn = 1.0; }
      else P.left = Math.max(0.5, P.left - SAND_COST);
      digFx(s, k, id); return s.dug; }
    function digFx(s, k, id) {
      const at = s.p.clone(); C.Snd.dig(); C.puff(at.clone().setY(at.y + 0.25), 0xb08a5a, 8, 0.6, 2.5, 1, 0.6);
      if (s.obj) { dispose(s.obj); s.obj = null; }
      if (!s.hole) { const h = mk(G.cyl(0.38, 0.32, 0.04, 14), M(0x4a3420, { roughness: 1 }), at.x, at.y + 0.02, at.z, root); h.castShadow = false; s.hole = h; }
      if (k >= 0) { C.Snd.jingle(); C.sparkBurst(at.clone().setY(at.y + 0.6), 14, 3, 0xfff0c0); C.floatText(`Found the ${PARTS[k]}!`, at); addBone(k); }
      else { C.floatText(`Just sand (-${SAND_COST}s)`, at); if (id === api.myId()) C.Snd.fail(); } }
    function addBone(k) { if (display.children.some(o => o.userData.bone === k)) return; const b = buildBone(k); b.userData.bone = k; b.position.y = 0.18; b.scale.setScalar(0.01); b.userData.grow = 0; display.add(b); }
    function act() {
      const P = api.P, me = C.player; if (P.ph !== 'play') return false;
      const s = facePick(S.sp.filter(q => !q.dug), posOfSpot, me.pos, me.face, 1.6); if (!s) return false;
      if (S.cd > 0) return true;
      S.cd = DIG_CD; C.swingAnim(Math.atan2(s.p.x - me.pos.x, s.p.z - me.pos.z));
      if (P.isHost) { dig(api.myId(), s.i); api.broadcast(); }
      else { s.dug = -1; s.pend = api.now(); api.send({ k: 'xf', id: P.id, i: s.i }); C.Snd.dig(); C.puff(s.p.clone().setY(s.p.y + 0.25), 0xb08a5a, 6, 0.5, 2, 0.9, 0.5); }   // the host says what was under it
      return true; }
    function net(from, d, asHost) {
      if (asHost && d.k === 'xf' && api.P.ph === 'play') { const s = S.sp[d.i | 0], q = api.posOf(from); if (!s || !q || Math.hypot(q.x - s.p.x, q.z - s.p.z) > 3) return; if (dig(from, s.i)) api.broadcast(); } }
    function host(dt) {
      const P = api.P; if (P.ph !== 'play') return;
      if (S.endIn > 0 && (S.endIn -= dt) <= 0) api.endGame(); }

    /* ---------- how close is the nearest buried bone ---------- */
    function nearest(x, z) { let bd = 99; for (const i of S.bones) { const s = S.sp[i]; if (!s || s.dug === 2) continue; bd = Math.min(bd, Math.hypot(s.p.x - x, s.p.z - z)); } return bd; }
    const heat = d => d < HOT ? 3 : d < WARM ? 2 : d < COOL ? 1 : 0;
    const HEAT_COL = [0x6ab0ff, 0xf2d84a, 0xf2963a, 0xef4a3a], HEAT_WORD = ['Cold', 'Cool', 'Warm', 'Hot!'];

    /* ---------- buddies ---------- */
    function bot(b, dt, t) {
      const P = api.P; api.botSwingAnim(b, dt);
      if (P.ph !== 'play') { api.botWalk(b, b.pos.x, b.pos.z, dt, t); return; }
      let s = b.ds != null ? S.sp[b.ds] : null;
      if (!s || s.dug) {
        // buddies go by the glow at their own feet, just like you: hot means dig close by, warm means look nearby, cold means try somewhere else
        const taken = new Set((P.bots || []).filter(o => o !== b && o.ds != null).map(o => o.ds)), h = heat(nearest(b.pos.x, b.pos.z));
        const cand = S.sp.filter(q => !q.dug && !taken.has(q.i)).map(q => ({ q, d: Math.hypot(q.p.x - b.pos.x, q.p.z - b.pos.z) })).sort((x, y) => x.d - y.d);
        const pool = h === 3 ? cand.filter(c => c.d < HOT + 0.3) : h === 2 ? cand.filter(c => c.d < WARM + 0.3) : cand.filter(c => c.d > COOL - 1);
        const pick = (pool.length ? pool : cand)[Math.floor(Math.random() * Math.min(5, (pool.length ? pool : cand).length))];
        b.ds = pick ? pick.q.i : null; s = pick ? pick.q : null; b.hot = h; b.cd = Math.max(b.cd, rnd(0.8, 1.5)); }
      if (!s) { api.botWalk(b, b.pos.x, b.pos.z, dt, t); return; }
      const dx = b.pos.x - s.p.x, dz = b.pos.z - s.p.z, d = Math.hypot(dx, dz) || 1;
      if (d > 0.9) api.botWalk(b, s.p.x + dx / d * 0.7, s.p.z + dz / d * 0.7, dt, t, BOT_SPEED); else api.botWalk(b, b.pos.x, b.pos.z, dt, t);
      if (d < 1.2 && b.cd <= 0) { const h = heat(nearest(b.pos.x, b.pos.z)); b.ds = null;
        if ((h === 3 && Math.random() < 0.8) || (h === 2 && Math.random() < 0.2)) { b.face = Math.atan2(-dx, -dz); b.swingT = 0.35; b.cd = rnd(2.4, 3.2); dig(b.id, s.i); } else b.cd = rnd(0.3, 0.7); } }

    /* ---------- drawing ---------- */
    function update(dt, t) {
      const P = api.P; if (!P || !root) return; S.cd -= dt;
      for (const b of display.children) if (b.userData.grow != null && b.userData.grow < 1) { b.userData.grow = Math.min(1, b.userData.grow + dt * 2.5); const k = b.userData.grow; b.scale.setScalar(Math.max(0.01, k + Math.sin(k * Math.PI) * 0.2)); }
      if (S.found >= BONES) display.rotation.y += dt * 0.6;
      const on = P.ph === 'play' && api.inGame() && !C.World.inside; glow.visible = on;
      if (on) { const me = C.player.pos, h = heat(nearest(me.x, me.z)); glow.position.set(me.x, C.groundY(me.x, me.z) + 0.06, me.z);
        glow.material.color.setHex(HEAT_COL[h]); glow.material.opacity = 0.45 + Math.abs(Math.sin(t * (2 + h * 3))) * 0.45; const s = 1 + h * 0.12; glow.scale.set(s, 1, s); S.word = HEAT_WORD[h]; } }

    // the spots' places only go out now and then (they never move); what's been dug goes out every time
    let packN = 0;
    function pack() { const P = api.P, o = { d: S.sp.map(s => Math.max(0, s.dug)).join(''), b: S.bones, f: S.found };
      if (P.ph !== 'play' || packN++ % 20 === 0) o.s = S.sp.map(s => [+(s.p.x - P.cx).toFixed(2), +(s.p.z - P.cz).toFixed(2)]);
      return o; }
    function unpack(x) { if (!x || typeof x.d !== 'string' || !Array.isArray(x.b)) return; const P = api.P;
      if (Array.isArray(x.s)) { const same = x.s.length === S.sp.length && x.s.every((a, i) => Math.abs(S.sp[i].p.x - P.cx - a[0]) < 0.05 && Math.abs(S.sp[i].p.z - P.cz - a[1]) < 0.05);
        if (!same) { layout(x.s.map(a => [+a[0] || 0, +a[1] || 0])); for (const s of S.sp) s.dug = 0; } }
      if (x.d.length !== S.sp.length) return;
      S.bones = x.b.map(v => v | 0);
      for (let i = 0; i < S.sp.length; i++) { const s = S.sp[i], dug = +x.d[i] || 0;
        if (dug && s.dug !== dug) { s.dug = dug; digFx(s, dug === 2 ? boneAt(i) : -1, ''); }
        else if (!dug && s.dug === -1 && api.now() - (s.pend || 0) > 1.5) s.dug = 0; }   // the host turned that dig down
      S.found = x.f | 0; }
    function sub() { return `${S.found}/${BONES} bones` + (S.word && api.P.ph === 'play' ? ` · ${S.word}` : ''); }
    function result() { return { win: S.found >= BONES, text: S.found >= BONES ? 'Your team dug up the whole skeleton.' : `Your team found ${S.found} of ${BONES} bones.` }; }
    function teardown() { dispose(root); dispose(glow); root = null; glow = null; S.sp = []; }
    return { build, start, host, bot, update, pack, unpack, net, act, swing: () => act(), sub, result, teardown, S };
  } };
