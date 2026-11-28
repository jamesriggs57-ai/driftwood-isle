/* =====================================================================
   CRITTER ROUNDUP (team game in the party ring)
   Chickens and ducks got loose in the ring. They shy away from anyone who comes close, get nudged along when you
   walk into them, and get shooed a few meters when you Swing (or Act) near them. Herd them all through the gate
   of the pen before time runs out. Once one is in the pen it stays put.
   The host runs the critters; everyone else sends their shoos and draws where the host says the critters are.
   ===================================================================== */
import * as THREE from 'three';
import { M, mk, G, buildDuck } from './models.js';
import { dispose, rnd } from './party-kit.js';

const TIME = 90;
const count = n => 4 + 3 * n;                 // n = everyone playing, buddies included
const PEN_R = 2.1, GATE = 0.55;               // pen radius, and half the gate opening (radians, about 2.3 m wide)
const WANDER = 1.0, FLEE_R = 2.2, FLEE_SPEED = 2.6, BUMP_R = 0.7, SHOO_R = 2.3, SHOO = 6.5, STUN = 0.45, CR = 0.28;
const BOT_SPEED = 0.55, BOT_SHOO = 0.6;      // buddies herd slower and shoo softer than you, so they help but can't do it alone

function buildChicken(col) {
  const g = new THREE.Group(), body = M(col), red = M(0xd8402a), beak = M(0xf0a030), eye = M(0x111111);
  mk(G.sph(0.22, 12, 10), body, 0, 0.24, 0, g).scale.set(0.85, 0.85, 1.1);
  mk(G.sph(0.13, 12, 10), body, 0, 0.45, 0.16, g);
  mk(G.box(0.04, 0.08, 0.12), red, 0, 0.6, 0.15, g);
  const b = mk(G.cone(0.04, 0.09, 6), beak, 0, 0.45, 0.31, g); b.rotation.x = Math.PI / 2;
  mk(G.sph(0.025, 6, 5), red, 0, 0.38, 0.27, g);
  for (const s of [1, -1]) { mk(G.sph(0.02, 6, 5), eye, s * 0.07, 0.49, 0.25, g); mk(G.cyl(0.015, 0.015, 0.14, 4), beak, s * 0.07, 0.07, 0, g); }
  const tail = mk(G.cone(0.1, 0.2, 6), body, 0, 0.33, -0.25, g); tail.rotation.x = -0.9;
  return g; }

export default {
  key: 'roundup',
  def: { name: 'Critter Roundup', R: 9, time: TIME, coop: true, bots: 2, winText: 'All penned up!', loseText: 'Out of time!',
         how: ['Chickens and ducks got loose! They shy away from you, so walk them toward the pen. Swing near one to shoo it along.', 'Get every one through the pen\'s gate before time runs out. Once they\'re in, they stay in.'] },
  make(api) {
    const { C } = api, S = { cr: [], n: 0, endIn: 0 };
    let root = null, pen = null;
    const penAt = () => { const P = api.P, a = -Math.PI / 2, d = P.R - PEN_R - 1.0; return { x: P.cx + Math.cos(a) * d, z: P.cz + Math.sin(a) * d, ga: a + Math.PI }; };   // the gate faces the middle

    function build() {
      const P = api.P; root = new THREE.Group(); C.scene.add(root); pen = penAt();
      const y0 = C.groundY(pen.x, pen.z), drift = M(0xb9a68c, { roughness: 0.95 }), rope = M(0xd8c49a, { roughness: 1 });
      const hay = mk(G.cyl(PEN_R - 0.05, PEN_R - 0.05, 0.03, 32), M(0xe8cf7a, { roughness: 1 }), pen.x, y0 + 0.02, pen.z, root); hay.castShadow = false;
      const n = 18, UP = new THREE.Vector3(0, 1, 0), tops = [];
      for (let k = 0; k <= n; k++) { const a = pen.ga + GATE + k / n * (Math.PI * 2 - GATE * 2), x = pen.x + Math.cos(a) * PEN_R, z = pen.z + Math.sin(a) * PEN_R, y = C.groundY(x, z);
        mk(G.cyl(0.06, 0.08, 0.7, 6), drift, x, y + 0.35, z, root); tops.push(new THREE.Vector3(x, y + 0.55, z)); }
      for (let k = 0; k < n; k++) { const a = tops[k], b = tops[k + 1], mid = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a), L = dir.length();
        const r = mk(G.cyl(0.02, 0.02, L, 4), rope, mid.x, mid.y, mid.z, root); r.quaternion.setFromUnitVectors(UP, dir.normalize()); r.castShadow = false; }
      // gate posts with little flags, so the way in is easy to spot
      for (const s of [-1, 1]) { const a = pen.ga + s * GATE, x = pen.x + Math.cos(a) * PEN_R, z = pen.z + Math.sin(a) * PEN_R, y = C.groundY(x, z);
        mk(G.cyl(0.08, 0.1, 1.2, 6), M(0xa8754a), x, y + 0.6, z, root); const f = mk(G.box(0.03, 0.22, 0.34), M(0x5fae43), x, y + 1.08, z + 0.16, root); f.castShadow = false; }
      const tag = C.nameTag('Pen'); tag.position.set(pen.x, y0 + 1.7, pen.z); root.add(tag);
      spawn(); }
    function spawn() {
      for (const c of S.cr) dispose(c.obj); S.cr = [];
      const P = api.P, N = count(P.players.length);
      for (let i = 0; i < N; i++) {
        // scatter them away from the pen
        let x = P.cx, z = P.cz; for (let k = 0; k < 20; k++) { const a = Math.random() * Math.PI * 2, r = rnd(1.5, P.R - 1.2); x = P.cx + Math.cos(a) * r; z = P.cz + Math.sin(a) * r; if (Math.hypot(x - pen.x, z - pen.z) > PEN_R + 2.2) break; }
        const duck = i % 3 === 2, obj = duck ? buildDuck() : buildChicken([0xfaf6ee, 0xc8864a, 0xfaf6ee, 0x6a4a3a][i % 4]); obj.scale.setScalar(1.6); root.add(obj);
        S.cr.push({ i, x, z, vx: 0, vz: 0, h: Math.random() * Math.PI * 2, wt: rnd(0.5, 2), st: 0, pen: 0, obj, face: 0, hop: Math.random() * 6, tx: x, tz: z }); }
      S.n = 0; }
    function start() { spawn(); S.endIn = 0; }

    /* ---------- the critters (host) ---------- */
    function inGate(c) { const a = Math.atan2(c.z - pen.z, c.x - pen.x); return Math.abs(Math.atan2(Math.sin(a - pen.ga), Math.cos(a - pen.ga))) < GATE - 0.08; }
    function simCritter(c, dt, bodies) {
      const P = api.P, k = c.st > 0 ? 1.4 : 4; c.st -= dt; c.wt -= dt;
      let wx = 0, wz = 0;
      if (c.pen) { if (c.wt <= 0) { c.h = Math.random() * Math.PI * 2; c.wt = rnd(1.5, 3.5); } wx = Math.sin(c.h) * 0.35; wz = Math.cos(c.h) * 0.35; }
      else if (c.st <= 0) {
        if (c.wt <= 0) { c.h += rnd(-1.4, 1.4); c.wt = rnd(1.2, 2.8); }
        wx = Math.sin(c.h) * WANDER; wz = Math.cos(c.h) * WANDER;
        // shy away from anyone close; walking right into one bumps it along
        let fx = 0, fz = 0; for (const b of bodies) { const dx = c.x - b.pos.x, dz = c.z - b.pos.z, d = Math.hypot(dx, dz) || 1e-3;
          if (d < FLEE_R) { const w = (FLEE_R - d) / FLEE_R; fx += dx / d * w; fz += dz / d * w; }
          if (d < BUMP_R) { const push = 2.6; c.vx += dx / d * push * dt * 8; c.vz += dz / d * push * dt * 8; c.x = b.pos.x + dx / d * BUMP_R; c.z = b.pos.z + dz / d * BUMP_R; } }
        const fl = Math.hypot(fx, fz); if (fl > 0.01) { const s = Math.min(1, fl) * FLEE_SPEED; wx = wx * 0.3 + fx / fl * s; wz = wz * 0.3 + fz / fl * s; } }
      const e = Math.min(1, dt * k); c.vx += (wx - c.vx) * e; c.vz += (wz - c.vz) * e;
      c.x += c.vx * dt; c.z += c.vz * dt;
      // keep apart from each other
      for (const o of S.cr) { if (o === c) continue; const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz); if (d < CR * 2 && d > 1e-4) { const p = (CR * 2 - d) / 2; c.x += dx / d * p; c.z += dz / d * p; } }
      // the ring's rope
      const rx = c.x - P.cx, rz = c.z - P.cz, rd = Math.hypot(rx, rz), lim = P.R - 0.45;
      if (rd > lim) { c.x = P.cx + rx / rd * lim; c.z = P.cz + rz / rd * lim; const vr = (c.vx * rx + c.vz * rz) / rd; if (vr > 0) { c.vx -= rx / rd * vr * 1.6; c.vz -= rz / rd * vr * 1.6; } c.h += Math.PI * 0.8; }
      // the pen: its rope keeps critters out except at the gate, and keeps penned ones in
      const px = c.x - pen.x, pz = c.z - pen.z, pd = Math.hypot(px, pz) || 1e-3;
      if (c.pen) { const l2 = PEN_R - 0.35; if (pd > l2) { c.x = pen.x + px / pd * l2; c.z = pen.z + pz / pd * l2; c.h += Math.PI; } }
      else if (pd < PEN_R + CR && !inGate(c)) { const l2 = PEN_R + CR; c.x = pen.x + px / pd * l2; c.z = pen.z + pz / pd * l2; const vr = (c.vx * px + c.vz * pz) / pd; if (vr < 0) { c.vx -= px / pd * vr * 1.5; c.vz -= pz / pd * vr * 1.5; } }
      else if (pd < PEN_R - 0.45) { c.pen = 1; S.n++; const sc = api.scoreOf(c.by || ''); if (sc) sc.score += 1; penFx(c);
        if (S.n >= S.cr.length && !(S.endIn > 0)) S.endIn = 0.8; } }
    function host(dt) {
      const P = api.P; if (P.ph !== 'play') return;
      if (S.endIn > 0 && (S.endIn -= dt) <= 0) { api.endGame(); return; }
      const bodies = api.bodies();
      for (const c of S.cr) { simCritter(c, dt, bodies);
        // whoever is closest gets the credit when it walks into the pen
        if (!c.pen) { let bd = 3.2; for (const b of bodies) { const d = Math.hypot(b.pos.x - c.x, b.pos.z - c.z); if (d < bd) { bd = d; c.by = b.id; } } } } }
    function penFx(c) { const at = new THREE.Vector3(c.x, C.groundY(c.x, c.z) + 0.7, c.z); C.Snd.pop(); C.sparkBurst(at, 10, 2.5, 0xffd0e0); C.floatText('In!', at); }

    /* ---------- shooing ---------- */
    function shoo(id, x, z, face, pow = 1) {
      let n = 0;
      for (const c of S.cr) { if (c.pen) continue; const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz); if (d > SHOO_R) continue;
        let a = Math.atan2(dx, dz) - face; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (d > 0.9 && a > 1.3) continue;
        const ux = d > 0.05 ? dx / d : Math.sin(face), uz = d > 0.05 ? dz / d : Math.cos(face), s = SHOO * pow * (1 - d / SHOO_R * 0.4);
        c.vx = ux * s; c.vz = uz * s; c.st = STUN; c.h = Math.atan2(ux, uz); c.by = id; n++; }
      return n; }
    function swing() {
      const P = api.P, me = C.player; if (P.ph !== 'play') return false;
      let near = null, nd = SHOO_R; for (const c of S.cr) { if (c.pen) continue; const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z); if (d < nd) { nd = d; near = c; } }
      if (!near) return false;
      // turn toward the nearest one, so a shoo always goes where it's aimed: straight away from you
      const face = Math.atan2(near.x - me.pos.x, near.z - me.pos.z); C.swingAnim(face);
      const n = shoo(api.myId(), me.pos.x, me.pos.z, face); if (n) { C.Snd.boing(); C.puff(new THREE.Vector3(near.x, C.groundY(near.x, near.z) + 0.4, near.z), 0xffffff, 6, 0.5, 1.5, 0.6, 0.4); }
      if (!P.isHost) api.send({ k: 'xr', id: P.id, x: +me.pos.x.toFixed(2), z: +me.pos.z.toFixed(2), f: +face.toFixed(3) });
      return true; }
    function net(from, d, asHost) {
      if (asHost && d.k === 'xr' && api.P.ph === 'play') { const q = api.posOf(from); if (!q) return; const x = +d.x, z = +d.z;
        if (!Number.isFinite(x) || !Number.isFinite(z) || Math.hypot(x - q.x, z - q.z) > 3) return; shoo(from, x, z, +d.f || 0); } }

    /* ---------- buddies ---------- */
    function bot(b, dt, t) {
      const P = api.P; api.botSwingAnim(b, dt);
      if (P.ph !== 'play') { api.botWalk(b, b.pos.x, b.pos.z, dt, t); return; }
      let c = b.rc != null ? S.cr[b.rc] : null;
      if (!c || c.pen || (b.think -= dt) <= 0) {
        const taken = new Set((P.bots || []).filter(o => o !== b && o.rc != null).map(o => o.rc)); let best = null, bs = 1e9;
        for (const k of S.cr) { if (k.pen || taken.has(k.i)) continue; const s = Math.hypot(k.x - b.pos.x, k.z - b.pos.z) + Math.hypot(k.x - pen.x, k.z - pen.z) * 0.5; if (s < bs) { bs = s; best = k; } }
        b.rc = best ? best.i : null; b.think = rnd(2.5, 4); c = best; }
      if (!c) { api.botWalk(b, b.pos.x, b.pos.z, dt, t); return; }
      // the gate's mouth, and the spot just behind the critter on the far side from it
      const mx = pen.x + Math.cos(pen.ga) * (PEN_R + 0.2), mz = pen.z + Math.sin(pen.ga) * (PEN_R + 0.2);
      const close = Math.hypot(c.x - mx, c.z - mz) < 1.0, gx = close ? pen.x : mx, gz = close ? pen.z : mz;
      const ux = c.x - gx, uz = c.z - gz, L = Math.hypot(ux, uz) || 1, bx = c.x + ux / L * 1.5, bz = c.z + uz / L * 1.5;
      const tbx = c.x - b.pos.x, tbz = c.z - b.pos.z, dc = Math.hypot(tbx, tbz) || 1;
      const lined = (tbx * -ux + tbz * -uz) / (dc * L) > 0.85;   // standing behind it, facing the gate
      let wx = bx, wz = bz;
      if (!lined && dc < 2.0) { const sx = -tbz / dc, sz = tbx / dc, side = (sx * (bx - b.pos.x) + sz * (bz - b.pos.z)) > 0 ? 1 : -1; wx = b.pos.x + sx * side * 1.5 - tbx / dc * 0.6; wz = b.pos.z + sz * side * 1.5 - tbz / dc * 0.6; }   // walk round it, not into it
      else if (lined) { wx = c.x; wz = c.z; }
      api.botWalk(b, wx, wz, dt, t, BOT_SPEED);
      if (lined && dc < 1.9 && b.cd <= 0) { b.face = Math.atan2(tbx, tbz); b.swingT = 0.35; b.cd = rnd(2.5, 3.5); C.Snd.swoosh(); shoo(b.id, b.pos.x, b.pos.z, b.face, BOT_SHOO); } }

    /* ---------- drawing ---------- */
    function update(dt, t) {
      const P = api.P; if (!P || !root) return;
      for (const c of S.cr) {
        if (!P.isHost) { if (P.ph === 'play') { c.tx += c.vx * dt; c.tz += c.vz * dt; } const k = Math.min(1, dt * 10); c.x += (c.tx - c.x) * k; c.z += (c.tz - c.z) * k; }
        const sp = Math.hypot(c.vx, c.vz); if (sp > 0.15) { let a = Math.atan2(c.vx, c.vz) - c.face; a = Math.atan2(Math.sin(a), Math.cos(a)); c.face += a * Math.min(1, dt * 8); }
        c.hop += dt * (4 + sp * 4);
        c.obj.position.set(c.x, C.groundY(c.x, c.z) + (sp > 0.2 ? Math.abs(Math.sin(c.hop)) * Math.min(0.18, sp * 0.06) : 0), c.z);
        c.obj.rotation.y = c.face; c.obj.rotation.z = c.st > 0 ? Math.sin(t * 30) * 0.2 : 0; } }

    function pack() { return S.cr.map(c => [+c.x.toFixed(2), +c.z.toFixed(2), +c.vx.toFixed(1), +c.vz.toFixed(1), c.pen]); }
    function unpack(x) { if (!Array.isArray(x)) return; const P = api.P;
      if (x.length !== S.cr.length) { const want = x.length; const keep = S.cr.length; if (want > keep) { while (S.cr.length < want) spawnOne(S.cr.length); } else { for (const c of S.cr.splice(want)) dispose(c.obj); } }
      let n = 0; x.forEach((a, i) => { const c = S.cr[i]; if (!c || !Array.isArray(a)) return; const nx = +a[0], nz = +a[1]; if (!Number.isFinite(nx) || !Number.isFinite(nz)) return;
        if (Math.hypot(nx - c.x, nz - c.z) > 3) { c.x = nx; c.z = nz; } c.tx = nx; c.tz = nz; c.vx = +a[2] || 0; c.vz = +a[3] || 0; const was = c.pen; c.pen = a[4] ? 1 : 0; if (c.pen && !was && P.ph === 'play') penFx(c); n += c.pen; });
      S.n = n; }
    function spawnOne(i) { const P = api.P, duck = i % 3 === 2, obj = duck ? buildDuck() : buildChicken([0xfaf6ee, 0xc8864a, 0xfaf6ee, 0x6a4a3a][i % 4]); obj.scale.setScalar(1.6); root.add(obj);
      S.cr.push({ i, x: P.cx, z: P.cz, tx: P.cx, tz: P.cz, vx: 0, vz: 0, h: 0, wt: 1, st: 0, pen: 0, obj, face: 0, hop: 0 }); }
    function sub() { return `${S.n}/${S.cr.length} penned`; }
    function result() { return { win: S.cr.length > 0 && S.n >= S.cr.length, text: `Your team penned ${S.n} of ${S.cr.length} critters.` }; }
    function teardown() { dispose(root); root = null; S.cr = []; }
    return { build, start, host, bot, update, pack, unpack, net, swing, act: swing, sub, result, teardown, S };
  } };
