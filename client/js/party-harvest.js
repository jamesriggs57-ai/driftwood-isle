/* =====================================================================
   HARVEST RUSH (team game in the party ring)
   Crops sprout in waves on a shared 5 by 5 patch. Each sprout needs water before it dries out, then grows,
   and once it's ripe it has to be picked before it wilts. Act or Swing next to a crop does whatever it needs.
   The team wins by picking the target number of crops before the clock runs out.
   The host runs the patch; everyone else sends what they did and draws what the host says.
   ===================================================================== */
import * as THREE from 'three';
import { M, mk, G } from './models.js';
import { buildCrop } from './models3.js';
import { iconSprite, iconTex, facePick, dispose } from './party-kit.js';

const GRID = 5, GAP = 1.9;                 // 25 plots, 1.9 m apart
const DRY_WILT = 8, GROW = 3, RIPE_WILT = 6, WILT_CLEAR = 2.5;
const WAVE_GAP = 6, FIRST_WAVE = 1;
const TIME = 100;
const BOT_SPEED = 0.7;                      // buddies walk a bit slower than you, so they help but can't win it alone
const target = n => 18 * n;             // n = everyone playing, buddies included
const waveSize = (n, w) => 2 + n + Math.floor(w / 3);
const CROPS = ['carrot', 'tomato', 'pumpkin', 'lettuce', 'corn', 'strawberry', 'melon', 'onion'];
const E = 0, DRY = 1, GROWING = 2, RIPE = 3, WILT = 4;

export default {
  key: 'harvest',
  def: { name: 'Harvest Rush', R: 8, time: TIME, coop: true, bots: 2, winText: 'Harvest in!', loseText: 'Out of time!',
         how: ['Crops sprout in waves. Act or Swing next to one (or tap it) to water it, then again to pick it once it\'s ripe.', 'Sprouts dry out and ripe crops wilt if you wait too long. Pick enough as a team before time runs out!'] },
  make(api) {
    const { C } = api, S = { plots: [], n: 0, tg: 0, wl: 0, wave: 0, nextWave: FIRST_WAVE }, objs = [];
    let root = null;
    const wilt = M(0x8a6a3a, { roughness: 1 });
    const plotXZ = i => { const P = api.P, gx = i % GRID, gz = Math.floor(i / GRID), o = (GRID - 1) / 2; return [P.cx + (gx - o) * GAP, P.cz + (gz - o) * GAP]; };
    const posOfPlot = pl => pl.p;

    function build() {
      const P = api.P; root = new THREE.Group(); C.scene.add(root);
      S.plots = [];
      for (let i = 0; i < GRID * GRID; i++) { const [x, z] = plotXZ(i), y = C.groundY(x, z);
        const bed = mk(G.cyl(0.62, 0.7, 0.12, 14), M(0x6e4a30, { roughness: 0.95 }), x, y + 0.03, z, root); bed.castShadow = false;
        const icon = iconSprite('drop', 0.5); icon.position.set(x, y + 1.35, z); icon.visible = false; root.add(icon);
        S.plots.push({ i, st: E, c: 0, t: 0, p: new THREE.Vector3(x, y, z), icon, obj: null, key: '' }); }
      // a little sign so people know what the patch is
      const post = mk(G.cyl(0.05, 0.06, 1.1, 6), M(0xa8754a), P.cx, C.groundY(P.cx, P.cz - GAP * 2.9) + 0.55, P.cz - GAP * 2.9, root);
      const tag = C.nameTag('Harvest Rush'); tag.position.set(P.cx, post.position.y + 0.85, P.cz - GAP * 2.9); root.add(tag); }
    function start() { for (const pl of S.plots) { pl.st = E; pl.t = 0; } S.n = 0; S.wl = 0; S.wave = 0; S.endIn = 0; S.nextWave = FIRST_WAVE; S.tg = target(api.P.players.length); }

    /* ---------- host ---------- */
    function sprout() {
      const free = S.plots.filter(p => p.st === E), k = Math.min(free.length, waveSize(api.P.players.length, S.wave)); S.wave++;
      for (let j = 0; j < k; j++) { const p = free.splice(Math.floor(Math.random() * free.length), 1)[0]; p.st = DRY; p.t = 0; p.c = Math.floor(Math.random() * CROPS.length); }
      if (k) C.Snd.pop(); }
    function host(dt) {
      const P = api.P; if (P.ph !== 'play') return;
      if (S.endIn > 0 && (S.endIn -= dt) <= 0) { api.endGame(); return; }
      S.nextWave -= dt; if (S.nextWave <= 0) { sprout(); S.nextWave = WAVE_GAP; }
      for (const p of S.plots) { p.t += dt;
        if (p.st === DRY && p.t > DRY_WILT) { p.st = WILT; p.t = 0; S.wl++; }
        else if (p.st === GROWING && p.t > GROW) { p.st = RIPE; p.t = 0; }
        else if (p.st === RIPE && p.t > RIPE_WILT) { p.st = WILT; p.t = 0; S.wl++; }
        else if (p.st === WILT && p.t > WILT_CLEAR) { p.st = E; p.t = 0; } } }
    // someone waters or picks plot i; returns what happened
    function apply(id, i, what) {
      const p = S.plots[i]; if (!p) return '';
      if (what === 'w' && p.st === DRY) { p.st = GROWING; p.t = 0; const sc = api.scoreOf(id); if (sc) sc.score += 0.25; return 'w'; }
      if (what === 'p' && p.st === RIPE) { p.st = E; p.t = 0; S.n++; const sc = api.scoreOf(id); if (sc) sc.score += 1;
        if (S.n >= S.tg && !(S.endIn > 0)) S.endIn = 0.7; return 'p'; }
      return ''; }
    function net(from, d, asHost) {
      if (asHost && d.k === 'xh' && api.P.ph === 'play') { const r = apply(from, d.i | 0, d.a === 'p' ? 'p' : 'w'); if (r) { fx(S.plots[d.i | 0], r); api.broadcast(); } }
      else if (!asHost && d.k === 'xh') fx(S.plots[d.i | 0], d.a === 'p' ? 'p' : 'w'); }

    /* ---------- doing it ---------- */
    function fx(p, what) { if (!p) return; const at = p.p.clone();
      if (what === 'w') { C.Snd.water(); for (let k = 0; k < 7; k++) C.puff(at.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.9, (Math.random() - 0.5) * 0.6)), 0x7fc8f0, 1, 0.15, -1, 0.4, 0.5); }
      else { C.Snd.pop(); C.puff(at.clone().setY(at.y + 0.4), 0x7cc35a, 6, 0.5, 1.6, 0.7, 0.5); C.floatText('+1', at); } }
    function act() {
      const P = api.P, me = C.player; if (P.ph !== 'play') return false;
      const want = S.plots.filter(p => p.st === DRY || p.st === RIPE), pl = facePick(want, posOfPlot, me.pos, me.face, 1.7);
      if (!pl) { const any = facePick(S.plots.filter(p => p.st === GROWING), posOfPlot, me.pos, me.face, 1.7); if (any) { C.floatText('Growing...', any.p); return true; } return false; }
      const what = pl.st === DRY ? 'w' : 'p';
      C.swingAnim(Math.atan2(pl.p.x - me.pos.x, pl.p.z - me.pos.z));
      if (P.isHost) { if (apply(api.myId(), pl.i, what)) { fx(pl, what); api.broadcast(); } }
      else { if (what === 'w') { pl.st = GROWING; pl.t = 0; } else { pl.st = E; pl.t = 0; S.n++; } fx(pl, what); api.send({ k: 'xh', id: P.id, i: pl.i, a: what }); }
      return true; }
    // v1.96 phones: the Act button says what the crop in front of you needs, and tapping a crop walks you over to do it
    function label() { const P = api.P, me = C.player; if (P.ph !== 'play') return '';
      const pl = facePick(S.plots.filter(p => p.st === DRY || p.st === RIPE), posOfPlot, me.pos, me.face, 1.7);
      return pl ? (pl.st === DRY ? 'Water' : 'Pick') : ''; }
    function tap(pt) {
      if (api.P.ph !== 'play' || !pt) return null; let pl = null, bd = 1.15;
      for (const p of S.plots) { if (p.st === E) continue; const d = Math.hypot(p.p.x - pt.x, p.p.z - pt.z); if (d < bd) { bd = d; pl = p; } }
      if (!pl) return null; const me = C.player.pos, dx = me.x - pl.p.x, dz = me.z - pl.p.z, d = Math.hypot(dx, dz) || 1;
      return { near: d < 1.2, to: new THREE.Vector3(pl.p.x + dx / d * 0.85, 0, pl.p.z + dz / d * 0.85), face: () => Math.atan2(pl.p.x - C.player.pos.x, pl.p.z - C.player.pos.z), go: () => act() }; }

    /* ---------- buddies ---------- */
    function bot(b, dt, t) {
      const P = api.P; if (P.ph !== 'play') { api.botWalk(b, b.pos.x, b.pos.z, dt, t); return; }
      const mine = b.hv && S.plots[b.hv.i];
      if (!mine || (mine.st !== DRY && mine.st !== RIPE) || b.hv.st !== mine.st) {
        // pick the most urgent plot nobody else is heading for
        const taken = new Set((P.bots || []).filter(o => o !== b && o.hv).map(o => o.hv.i)); let best = null, bs = 1e9;
        for (const p of S.plots) { if ((p.st !== DRY && p.st !== RIPE) || taken.has(p.i)) continue;
          const left = (p.st === DRY ? DRY_WILT : RIPE_WILT) - p.t, d = Math.hypot(p.p.x - b.pos.x, p.p.z - b.pos.z), sc = d * 0.6 + left;
          if (sc < bs) { bs = sc; best = p; } }
        b.hv = best ? { i: best.i, st: best.st } : null; b.cd = Math.max(b.cd, 0.6 + Math.random() * 0.5); }
      if (!b.hv) { const a = (b.id.length + t * 0.3) % (Math.PI * 2); api.botWalk(b, P.cx + Math.cos(a) * 4.5, P.cz + Math.sin(a) * 4.5, dt, t, 0.5); api.botSwingAnim(b, dt); return; }
      const p = S.plots[b.hv.i], dx = b.pos.x - p.p.x, dz = b.pos.z - p.p.z, d = Math.hypot(dx, dz) || 1;
      if (d > 1.0) api.botWalk(b, p.p.x + dx / d * 0.85, p.p.z + dz / d * 0.85, dt, t, BOT_SPEED); else api.botWalk(b, b.pos.x, b.pos.z, dt, t);
      api.botSwingAnim(b, dt);
      if (d < 1.3 && b.cd <= 0) { b.face = Math.atan2(p.p.x - b.pos.x, p.p.z - b.pos.z); b.swingT = 0.35; b.cd = 1.3 + Math.random() * 0.7;
        const r = apply(b.id, p.i, p.st === DRY ? 'w' : 'p'); if (r) fx(p, r); b.hv = null; } }

    /* ---------- drawing ---------- */
    function cropObj(p) {
      const sp = CROPS[p.c] || 'carrot';
      if (p.st === DRY) return buildCrop(sp, 0);
      if (p.st === GROWING) return buildCrop(sp, p.t < GROW / 2 ? 1 : 2);
      if (p.st === RIPE) return buildCrop(sp, 3);
      if (p.st === WILT) { const g = buildCrop(sp, 2); g.traverse(o => { if (o.isMesh) o.material = wilt; }); g.rotation.z = 0.5; g.scale.y = 0.6; return g; }
      return null; }
    function update(dt, t) {
      const P = api.P; if (!P || !root) return;
      for (const p of S.plots) {
        if (!P.isHost && P.ph === 'play') p.t += dt;
        const key = p.st + ':' + p.c + ':' + (p.st === GROWING ? (p.t < GROW / 2 ? 1 : 2) : 0);
        if (key !== p.key) { p.key = key; if (p.obj) { dispose(p.obj); p.obj = null; }
          const o = cropObj(p); if (o) { o.position.copy(p.p); o.position.y += 0.06; o.scale.multiplyScalar(1.5); root.add(o); p.obj = o; if (p.st === RIPE) C.puff(p.p.clone().setY(p.p.y + 0.6), 0xfff3a0, 5, 0.4, 1.2, 0.5, 0.5); } }
        // the badge over a crop: a drop when it's thirsty, a star when it's ready; it blinks faster when it's about to go
        const need = p.st === DRY || p.st === RIPE; p.icon.visible = need;
        if (need) { const kind = p.st === DRY ? 'drop' : 'star'; if (p.icon.userData.k !== kind) { p.icon.userData.k = kind; p.icon.material.map = iconTex(kind); p.icon.material.needsUpdate = true; }
          const left = (p.st === DRY ? DRY_WILT : RIPE_WILT) - p.t, rate = left < 3 ? 9 : left < 5 ? 5 : 2;
          const s = 0.5 + Math.abs(Math.sin(t * rate)) * (left < 3 ? 0.16 : 0.06); p.icon.scale.set(s, s, 1); p.icon.position.y = p.p.y + 1.35 + Math.sin(t * 2 + p.i) * 0.05;
          p.icon.material.color.setHex(left < 3 ? 0xffb0a0 : 0xffffff); } } }

    function pack() { return { p: S.plots.map(p => p.st * 100 + p.c * 10 + Math.min(9, Math.floor(p.t))), n: S.n, tg: S.tg, wl: S.wl }; }
    function unpack(x) { if (!x || !Array.isArray(x.p)) return;
      x.p.forEach((v, i) => { const p = S.plots[i]; if (!p) return; v = v | 0; const st = Math.floor(v / 100), c = Math.floor(v / 10) % 10, ts = v % 10;
        if (st !== p.st || c !== p.c) { p.st = st; p.c = c; p.t = ts; } else if (Math.abs(p.t - ts) > 1.5) p.t = ts; });
      S.n = x.n | 0; S.tg = x.tg | 0; S.wl = x.wl | 0; }
    function sub() { return `${S.n}/${S.tg || target(api.P.players.length)} picked`; }
    function result() { return { win: S.tg > 0 && S.n >= S.tg, text: `Your team picked ${S.n} of ${S.tg} crops${S.wl ? `, and ${S.wl} wilted` : ''}.` }; }
    function teardown() { dispose(root); root = null; for (const p of S.plots) p.obj = null; }
    return { build, start, host, bot, update, pack, unpack, net, act, label, tap, swing: () => act(), sub, result, teardown, S };
  } };
