/* =====================================================================
   BONK-SKET-BALL (v1.90): a party game in the party ring.
   - Every player has their own raised hoop in their color at the edge of the ring. Get the ball down through
     YOUR hoop to score: 1 point, or 2 from behind the painted line. First to 10, or the most points after 3 minutes.
   - The ball is smaller than the Bonk Ball and bouncy. Walk into it to dribble it along.
   - Swing with the shovel to scoop it up high: near your hoop that's a shot at the hoop, further out it's a lob.
     Swing with the axe to drive it low and hard: a pass, or a steal off someone else's dribble. A hard drive knocks people over.
     Act swaps between the two, so you don't need to own either tool. You start with whichever one you're holding.
   - Shots aim themselves. Closer is surer: from under the hoop nearly every shot goes in, from the far side of
     the ring only a few do. Standing still steadies the shot.
   The host runs the score; everyone simulates the ball so hits feel instant, then drifts back to the host's ball.
   It plugs into party.js as an add-on game (party-ext.js).
   ===================================================================== */
import * as THREE from 'three';
import { M, mk, G } from './models.js';

const BR = 0.3;            // ball radius (the Bonk Ball is 0.5)
const GRAV = 14, BOUNCE = 0.64;
const HOOP_H = 2.75;       // rim height above the ground: too high to swing at, so only a shot gets it there
const RIM = 0.5, TUBE = 0.045, IN_R = RIM - BR * 0.35;   // the ball's middle has to come down inside IN_R to count
const RIM_IN = 1.15;       // rim center, measured in from the rope
const BOARD_IN = 0.5, BOARD_W = 1.55, BOARD_H = 1.05;
const LINE = 5.5;          // shots from at least this far from the hoop are worth 2
const SHOT_MAX = 9.5;      // a scoop further than this from your hoop is a lob, not a shot
const REACH = 2.3, KNOCK = 7.5;
const DRIVE_POW = 11, DRIVE_UP = 2.2, LOB_POW = 5.5, LOB_UP = 8;
const SCORE_HOLD = 1.5;
const near0 = v => Math.round(v * 100) / 100;
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
// how far off a shot lands (meters, each way) for a shot from D meters away
export const shotSpread = (D, moving, bot) => (0.1 + 0.075 * Math.max(0, D - 2.5) + (D < 1 ? 0.15 : 0) + (moving ? 0.08 : 0)) * (bot ? 1.25 : 1);

function ballTex() { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = '#e8793a'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#4a2a1a'; x.lineWidth = 5;
  for (const xx of [64, 192]) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, 128); x.stroke(); }
  x.beginPath(); x.moveTo(0, 64); x.lineTo(256, 64); x.stroke();
  for (const s of [-1, 1]) { x.beginPath(); for (let i = 0; i <= 32; i++) { const yy = i / 32 * 128; x.lineTo(128 + s * (40 + Math.sin(i / 32 * Math.PI) * 40), yy); } x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
let _bt = null, _nt = null;
function netTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 2.5;
  for (let i = -64; i <= 128; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke(); x.beginPath(); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return t; }

// hoops go where Bonk Ball goals would: one per player, spread round the ring
function hoopList(P) {
  const pl = P.players.slice().sort((a, b) => a.slot - b.slot), n = pl.length;
  const base = n <= 1 ? [-Math.PI / 2] : n === 2 ? [0, Math.PI] : n === 3 ? [-Math.PI / 2, Math.PI / 6, 5 * Math.PI / 6] : [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  return pl.map((p, i) => ({ a: base[i], owner: p.id, name: p.name, slot: p.slot }));
}
function geom(P, h, A) {   // where a hoop's parts are in the world
  const ca = Math.cos(h.a), sa = Math.sin(h.a), C = A.C;
  const rx = P.cx + ca * (P.R - RIM_IN), rz = P.cz + sa * (P.R - RIM_IN), gy = C.groundY(rx, rz);
  const bx = P.cx + ca * (P.R - BOARD_IN), bz = P.cz + sa * (P.R - BOARD_IN);
  return { rim: new THREE.Vector3(rx, gy + HOOP_H, rz), gx: rx, gz: rz, board: new THREE.Vector3(bx, gy + HOOP_H + BOARD_H * 0.35, bz), n: new THREE.Vector3(-ca, 0, -sa), t: new THREE.Vector3(-sa, 0, ca) };
}
function buildHoop(P, h, A, mine) {
  const C = A.C, g = geom(P, h, A), col = h.slot >= 0 ? A.COLS[h.slot % 4] : 0xffffff, grp = new THREE.Group();
  const wood = M(0xb9a68c, { roughness: 0.95 }), dark = M(0x9a876c, { roughness: 0.95 }), white = M(0xfaf3e6, { roughness: 0.7 });
  const ca = Math.cos(h.a), sa = Math.sin(h.a), px = P.cx + ca * (P.R + 0.3), pz = P.cz + sa * (P.R + 0.3), py = C.groundY(px, pz), top = g.board.y + BOARD_H * 0.3;
  mk(G.cyl(0.09, 0.12, top - py, 8), wood, px, py + (top - py) / 2, pz, grp);
  const armL = 0.8; const arm = mk(G.box(0.12, 0.12, armL), dark, P.cx + ca * (P.R - 0.1), top - 0.25, P.cz + sa * (P.R - 0.1), grp); arm.rotation.y = Math.atan2(ca, sa);
  const board = mk(G.box(BOARD_W, BOARD_H, 0.08), white, g.board.x, g.board.y, g.board.z, grp); board.rotation.y = Math.atan2(ca, sa);
  const sq = mk(G.box(0.62, 0.46, 0.02), M(col, { roughness: 0.6 }), g.board.x - ca * 0.05, g.rim.y + 0.32, g.board.z - sa * 0.05, grp); sq.rotation.y = board.rotation.y;
  const inner = mk(G.box(0.5, 0.34, 0.025), white, g.board.x - ca * 0.06, g.rim.y + 0.32, g.board.z - sa * 0.06, grp); inner.rotation.y = board.rotation.y;
  const rim = mk(G.tor(RIM, TUBE, 8, 28), M(col, { roughness: 0.4, metalness: 0.3 }), g.rim.x, g.rim.y, g.rim.z, grp); rim.rotation.x = Math.PI / 2;
  const brace = mk(G.box(0.08, 0.05, RIM_IN - BOARD_IN - RIM + 0.1), M(col, { roughness: 0.4 }), P.cx + ca * (P.R - (RIM_IN + BOARD_IN + RIM) / 2), g.rim.y, P.cz + sa * (P.R - (RIM_IN + BOARD_IN + RIM) / 2), grp); brace.rotation.y = board.rotation.y;
  _nt = _nt || netTex();
  const net = new THREE.Mesh(new THREE.CylinderGeometry(RIM, RIM * 0.6, 0.55, 18, 1, true), new THREE.MeshBasicMaterial({ map: _nt, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  net.position.set(g.rim.x, g.rim.y - 0.28, g.rim.z); grp.add(net); grp.userData.net = net;
  // the 2-point line, painted on the ground on the arena side of the hoop
  const arc = new THREE.RingGeometry(LINE - 0.07, LINE + 0.07, 40, 1, h.a + Math.PI - 1.15, 2.3); arc.rotateX(-Math.PI / 2);
  // RingGeometry runs counter-clockwise in its own plane; after the turn its angle maps to -z, so mirror z
  const pa = arc.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, -pa.getZ(i));
  const ay = A.conform(arc, g.gx, g.gz, 0.05);
  const am = new THREE.Mesh(arc, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })); am.position.set(g.gx, ay, g.gz); grp.add(am);
  const tag = C.nameTag(mine ? 'Your hoop' : h.name); tag.position.set(g.board.x, g.board.y + BOARD_H * 0.5 + 0.55, g.board.z); grp.add(tag);
  grp.traverse(o => { if (o.isMesh && o !== net && o !== am) o.castShadow = true; });
  return grp;
}

function build(P, A) {
  const C = A.C; _bt = _bt || ballTex();
  const m = new THREE.Mesh(new THREE.SphereGeometry(BR, 22, 16), new THREE.MeshStandardMaterial({ map: _bt, roughness: 0.6 }));
  m.castShadow = true; const obj = new THREE.Group(); obj.add(m); obj.userData.mesh = m; A.C.scene.add(obj);
  P.hb = { p: new THREE.Vector3(P.cx, C.groundY(P.cx, P.cz) + 2, P.cz), v: new THREE.Vector3(), obj, prevY: 0 };
  P.hoopObjs = []; P.hoopKey = ''; P.hold = 0; P.lh = ''; P.sf = null; P.lastLocal = -9; P.lastSend = 0; P.hitMe = 0;
  if (!P.stance) P.stance = C.S.equip === 'axe' ? 'drive' : 'scoop';
  syncHoops(P, A, true);
}
function clear(P, A) {
  for (const o of [P.hb && P.hb.obj, ...(P.hoopObjs || [])]) { if (!o) continue; A.C.scene.remove(o); o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }
  P.hoopObjs = []; P.hb = null;
}
function syncHoops(P, A, force) {
  if (!P.root && !force) return;
  const list = P.frozenHoops || hoopList(P), key = JSON.stringify(list.map(h => [h.a.toFixed(3), h.owner, h.name, P.R]));
  if (key === P.hoopKey && !force) return; P.hoopKey = key; P.hoops = list;
  for (const o of P.hoopObjs || []) { A.C.scene.remove(o); o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }
  P.hoopObjs = list.map(h => { const o = buildHoop(P, h, A, h.owner === A.myId()); A.C.scene.add(o); h.g = geom(P, h, A); return o; });
}
const myHoop = (P, id) => (P.hoops || []).find(h => h.owner === id);
function resetBall(P, A) { const b = P.hb, C = A.C; b.p.set(P.cx, C.groundY(P.cx, P.cz) + 3.4, P.cz); b.v.set(0, 0.5, 0); P.lh = ''; P.sf = null; }

function start(P, A) { P.frozenHoops = hoopList(P); syncHoops(P, A); resetBall(P, A); P.hold = 0; P.scoreLock = 0; }

/* ---------- the ball ---------- */
function stepBall(P, dt, A, host) {
  const b = P.hb, C = A.C, player = C.player; if (!b) return;
  if (P.hold > 0) { P.hold -= dt; if (P.hold <= 0) { if (host) { resetBall(P, A); A.broadcast(); } } }
  const prevY = b.p.y;
  // exact for a throw (no air drag, half-step gravity), so a shot lands where shotVel aimed it whatever the frame rate
  b.p.x += b.v.x * dt; b.p.z += b.v.z * dt; b.p.y += (b.v.y - GRAV * dt / 2) * dt; b.v.y -= GRAV * dt;
  const fy = C.groundY(b.p.x, b.p.z) + BR;
  if (b.p.y < fy) { b.p.y = fy; if (b.v.y < -1.6) { b.v.y *= -BOUNCE; if (A.near(b.p, 20) && b.v.y > 2) C.Snd.thunk(); } else b.v.y = 0; }
  if (b.p.y < fy + 0.05) { const f = Math.exp(-dt * 1.3); b.v.x *= f; b.v.z *= f; }
  // the rope keeps it in
  const dx = b.p.x - P.cx, dz = b.p.z - P.cz, d = Math.hypot(dx, dz) || 1e-6, nx = dx / d, nz = dz / d;
  if (d > P.R - BR) { const vr = b.v.x * nx + b.v.z * nz; if (vr > 0) { b.v.x -= nx * vr * 1.65; b.v.z -= nz * vr * 1.65; } b.p.x = P.cx + nx * (P.R - BR); b.p.z = P.cz + nz * (P.R - BR); }
  // rims and backboards
  for (const h of P.hoops || []) { const g = h.g; if (!g) continue;
    const rx = b.p.x - g.rim.x, rz = b.p.z - g.rim.z, rh = Math.hypot(rx, rz);
    if (Math.abs(b.p.y - g.rim.y) < BR + TUBE + 0.05 && rh > RIM - BR - TUBE - 0.05 && rh < RIM + BR + TUBE + 0.05) {
      const ux = rh > 1e-4 ? rx / rh : 1, uz = rh > 1e-4 ? rz / rh : 0, qx = g.rim.x + ux * RIM, qz = g.rim.z + uz * RIM;
      const ex = b.p.x - qx, ey = b.p.y - g.rim.y, ez = b.p.z - qz, e = Math.hypot(ex, ey, ez), lim = BR + TUBE;
      if (e < lim && e > 1e-5) { const kx = ex / e, ky = ey / e, kz = ez / e; b.p.x = qx + kx * lim; b.p.y = g.rim.y + ky * lim; b.p.z = qz + kz * lim;
        const vn = b.v.x * kx + b.v.y * ky + b.v.z * kz; if (vn < 0) { b.v.x -= kx * vn * 1.5; b.v.y -= ky * vn * 1.5; b.v.z -= kz * vn * 1.5; if (vn < -1.5 && A.near(b.p, 20)) C.Snd.thunk(); } } }
    const s = (b.p.x - g.board.x) * g.n.x + (b.p.z - g.board.z) * g.n.z, lat = (b.p.x - g.board.x) * g.t.x + (b.p.z - g.board.z) * g.t.z, up = b.p.y - g.board.y;
    if (s < BR + 0.04 && s > -0.3 && Math.abs(lat) < BOARD_W / 2 + BR * 0.5 && Math.abs(up) < BOARD_H / 2 + BR * 0.5) {
      const vn = b.v.x * g.n.x + b.v.z * g.n.z; b.p.x += g.n.x * (BR + 0.04 - s); b.p.z += g.n.z * (BR + 0.04 - s);
      if (vn < 0) { b.v.x -= g.n.x * vn * 1.6; b.v.z -= g.n.z * vn * 1.6; if (vn < -1.5 && A.near(b.p, 20)) C.Snd.thunk(); } }
    // through the hoop, from above
    if (host && P.ph === 'play' && !(P.hold > 0) && !(P.scoreLock > 0) && prevY > g.rim.y && b.p.y <= g.rim.y && b.v.y < 0 && Math.hypot(b.p.x - g.rim.x, b.p.z - g.rim.z) < IN_R) score(P, h, A); }
  if (P.hold > 0) { b.obj.position.copy(b.p); return; }
  // dribbling: walking into the low ball rolls it along in front of you
  if (!C.knockedDown() && !C.World.inside && A.inGame() && b.p.y - fy < 0.7) {
    const ex = b.p.x - player.pos.x, ez = b.p.z - player.pos.z, e = Math.hypot(ex, ez), R0 = BR + 0.4;
    if (e < R0 && e > 1e-4) { const ux = ex / e, uz = ez / e, vr = b.v.x * ux + b.v.z * uz, want = 0.8 + player.speedFrac * 5.6;
      if (vr < want) { b.v.x += ux * (want - vr); b.v.z += uz * (want - vr); b.v.y = Math.max(b.v.y, 2.4); }
      b.p.x = player.pos.x + ux * R0; b.p.z = player.pos.z + uz * R0;
      if (A.now - P.lastSend > 0.15) { P.lastSend = A.now; P.lastLocal = A.now; P.lh = A.myId(); sendBall(P, A); } } }
  // practice buddies dribble too, toward their own hoop
  for (const bt of P.bots || []) { if (bt.rag || b.p.y - fy > 0.7) continue; const ex = b.p.x - bt.pos.x, ez = b.p.z - bt.pos.z, e = Math.hypot(ex, ez), R0 = BR + 0.4;
    if (e < R0 && e > 1e-4) { const h = myHoop(P, bt.id), hx = h ? h.g.gx - b.p.x : ex, hz = h ? h.g.gz - b.p.z : ez, hl = Math.hypot(hx, hz) || 1;
      let ux = ex / e * 0.5 + hx / hl * 0.5, uz = ez / e * 0.5 + hz / hl * 0.5; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
      const vr = b.v.x * ux + b.v.z * uz, want = 3.4; if (vr < want) { b.v.x += ux * (want - vr); b.v.z += uz * (want - vr); b.v.y = Math.max(b.v.y, 2.4); }
      b.p.x = bt.pos.x + ex / e * R0; b.p.z = bt.pos.z + ez / e * R0; P.lh = bt.id; } }
  // a hard drive knocks people over (not whoever hit it)
  const sp = Math.hypot(b.v.x, b.v.z);
  if (sp > KNOCK && b.p.y - fy < 1.1) {
    for (const bt of P.bots || []) if (!bt.rag && P.lh !== bt.id && Math.hypot(bt.pos.x - b.p.x, bt.pos.z - b.p.z) < 0.7) { C.launchRag(bt, b.v.x / sp, b.v.z / sp, 0.7); b.v.x *= -0.35; b.v.z *= -0.35; }
    if (P.lh && P.lh !== A.myId() && !C.knockedDown() && A.now - P.hitMe > 1 && A.inGame() && Math.hypot(player.pos.x - b.p.x, player.pos.z - b.p.z) < 0.7) {
      P.hitMe = A.now; C.launchRag(C.meBody, b.v.x / sp, b.v.z / sp, 0.7); b.v.x *= -0.35; b.v.z *= -0.35; } }
  const hh = Math.hypot(b.v.x, b.v.z); if (hh > 0.01) { const ax = new THREE.Vector3(b.v.z, 0, -b.v.x).normalize(); b.obj.userData.mesh.rotateOnWorldAxis(ax, hh * dt / BR); }
  b.obj.position.copy(b.p);
}
function sendBall(P, A) { const b = P.hb; A.send({ k: 'xhb', id: P.id, b: [b.p.x, b.p.y, b.p.z, b.v.x, b.v.y, b.v.z].map(near0), sf: P.sf ? P.sf.map(near0) : 0 }); }
function applyBall(P, a) { const b = P.hb, f = (v, d) => Number.isFinite(+v) ? +v : d, cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  b.p.set(cl(f(a[0], b.p.x), P.cx - P.R, P.cx + P.R), f(a[1], b.p.y), cl(f(a[2], b.p.z), P.cz - P.R, P.cz + P.R));
  b.v.set(cl(f(a[3], 0), -30, 30), cl(f(a[4], 0), -30, 30), cl(f(a[5], 0), -30, 30)); }

function score(P, h, A) {
  const pts = P.sf && Math.hypot(P.sf[0] - h.g.gx, P.sf[1] - h.g.gz) >= LINE ? 2 : 1;
  // someone else's ball through your hoop is their own goal: it costs them the points (never below 0) and gives you nothing
  const shooter = P.lh && P.lh !== h.owner ? P.players.find(p => p.id === P.lh) : null;
  const who = shooter || P.players.find(p => p.id === h.owner); if (!who) return;
  const wrong = !!shooter;
  who.score = wrong ? Math.max(0, who.score - pts) : who.score + pts; P.scoreLock = 1; P.hold = SCORE_HOLD;
  A.send({ k: 'xhs', id: P.id, by: who.id, pts, a: +h.a.toFixed(3), w: wrong ? 1 : 0, ho: h.owner }); onScore(P, who.id, pts, A, wrong ? h.owner : null);
  if (!wrong && who.score >= HOOPS.win) setTimeout(() => { if (A.P === P && P.isHost && P.ph === 'play') A.endGame(); }, 900);
  A.broadcast();
}
function onScore(P, by, pts, A, intoOwner) {
  const C = A.C, h = myHoop(P, intoOwner || by), nm = by === A.myId() ? 'You' : ((P.players.find(p => p.id === by) || {}).name || 'Someone');
  P.hold = SCORE_HOLD;
  if (h && h.g) { const at = h.g.rim.clone(); C.sparkBurst(at, 20, 4, 0xfff0b0); for (const col of A.COLS) C.puff(at, col, 5, 0.8, 2.5, 0.8, 0.9); const net = P.hoopObjs[(P.hoops || []).indexOf(h)]; if (net) P.swish = { o: net.userData.net, t: 0.5 }; }
  if (intoOwner) { C.Snd.boing(); A.bigText(`Wrong hoop! -${pts} ${nm}`, 1.6, true); return; }
  C.Snd.fanfare(); A.bigText(`${pts === 2 ? 'Swish! +2' : 'Swish! +1'} ${nm}`, 1.6, true);
}

/* ---------- swinging ---------- */
function ballReach(P, A) { const b = P.hb, pl = A.C.player; if (!b || P.hold > 0) return 99; const d = Math.hypot(b.p.x - pl.pos.x, b.p.z - pl.pos.z); return b.p.y - A.C.groundY(b.p.x, b.p.z) > 2.2 ? 99 : d; }
function targetD(P, A) { return ballReach(P, A); }
// the velocity that drops the ball through a hoop, aimed off by a little (the spread)
export function shotVel(from, rim, spread) {
  const ox = gauss() * spread, oz = gauss() * spread, tx = rim.x + ox, tz = rim.z + oz;
  const D = Math.hypot(tx - from.x, tz - from.z), apex = Math.max(from.y, rim.y) + 1.0 + Math.min(1.3, 0.13 * D);
  const vy = Math.sqrt(2 * GRAV * Math.max(0.05, apex - from.y)), tUp = vy / GRAV, tDown = Math.sqrt(2 * Math.max(0.05, apex - rim.y) / GRAV), T = tUp + tDown;
  return new THREE.Vector3((tx - from.x) / T, vy, (tz - from.z) / T);
}
function swing(P, tg, A) {
  const C = A.C, pl = C.player, b = P.hb; if (!b || P.hold > 0) return false;
  const dx = b.p.x - pl.pos.x, dz = b.p.z - pl.pos.z, d = Math.hypot(dx, dz);
  if (d > REACH || b.p.y - C.groundY(b.p.x, b.p.z) > 2.2) return false;
  let a = Math.atan2(dx, dz) - pl.face; a = Math.atan2(Math.sin(a), Math.cos(a)); if (d > 1.2 && Math.abs(a) > 1.3) return false;
  if (tg && tg.d !== undefined && tg.d < d - 0.3) return false;   // a friend is closer: bonk them instead
  const moving = pl.speedFrac > 0.2, at = [pl.pos.x, pl.pos.z];
  C.swingAnim(Math.atan2(dx, dz));
  setTimeout(() => { if (A.P !== P || !P.hb || P.hold > 0) return;
    const h = myHoop(P, A.myId()), dir = d > 0.25 ? [dx / d, dz / d] : [Math.sin(pl.face), Math.cos(pl.face)];
    if (P.stance === 'scoop') {
      const D = h ? Math.hypot(h.g.rim.x - b.p.x, h.g.rim.z - b.p.z) : 99;
      if (h && D <= SHOT_MAX) { if (b.p.y < C.groundY(b.p.x, b.p.z) + BR + 0.1) b.p.y += 0.05; b.v.copy(shotVel(b.p, h.g.rim, shotSpread(D, moving))); C.floatText(D >= LINE ? 'Long shot!' : 'Shot!', b.p.clone().setY(b.p.y - 1.2)); }
      else { b.v.set(dir[0] * LOB_POW, LOB_UP, dir[1] * LOB_POW); C.floatText('Lob!', b.p.clone().setY(b.p.y - 1.2)); }
      P.sf = at; }
    else { b.v.set(dir[0] * DRIVE_POW, DRIVE_UP, dir[1] * DRIVE_POW); P.sf = null; C.floatText(['Drive!', 'Wham!', 'Thwack!'][Math.floor(Math.random() * 3)], b.p.clone().setY(b.p.y - 1.2)); }
    if (b.p.y < C.groundY(b.p.x, b.p.z) + BR + 0.1) b.p.y += 0.05;
    P.lastLocal = A.now; P.lh = A.myId(); sendBall(P, A); C.Snd.boing(); C.puff(b.p.clone(), 0xffffff, 8, 0.5, 2, 0.7, 0.4); }, 110);
  return true;
}
function act(P, A) {
  P.stance = P.stance === 'scoop' ? 'drive' : 'scoop'; const C = A.C;
  C.Snd.click(); C.floatText(P.stance === 'scoop' ? 'Shovel: scoop' : 'Axe: drive', C.player.pos.clone().setY(C.player.pos.y + 0.6));
  return true;
}

/* ---------- running it ---------- */
function hostTick(P, dt, A) { if (P.scoreLock > 0) P.scoreLock -= dt; }
function tick(P, dt, t, A) {
  if (!P.hb) return;
  if (P.ph === 'lobby' || P.ph === 'play' || P.ph === 'end') syncHoops(P, A);
  if (P.ph === 'count') { const b = P.hb; b.obj.visible = true; b.p.set(P.cx, A.C.groundY(P.cx, P.cz) + BR + Math.abs(Math.sin(t * 3)) * 0.8, P.cz); b.v.set(0, 0, 0); b.obj.position.copy(b.p); }
  else { P.hb.obj.visible = !(P.hold > 0 && P.hold < SCORE_HOLD - 0.7); stepBall(P, dt, A, P.isHost); }
  if (P.swish) { P.swish.t -= dt; const k = Math.max(0, P.swish.t); P.swish.o.scale.set(1 - k * 0.3, 1 + k * 0.8, 1 - k * 0.3); if (P.swish.t <= 0) { P.swish.o.scale.set(1, 1, 1); P.swish = null; } }
}
function state(P) {
  const b = P.hb, m = { lh: P.lh || '', hd: +(P.hold || 0).toFixed(2) };
  if (b) m.b = [b.p.x, b.p.y, b.p.z, b.v.x, b.v.y, b.v.z].map(near0);
  if (P.sf) m.sf = P.sf.map(near0);
  if (P.frozenHoops) m.fh = P.frozenHoops.map(h => [+h.a.toFixed(4), h.owner, h.name, h.slot]);
  return m;
}
function applyState(P, m, A) {
  const n = (v, d = 0) => Number.isFinite(+v) ? +v : d;
  P.frozenHoops = Array.isArray(m.fh) ? m.fh.slice(0, 4).map(h => ({ a: n(h[0]), owner: String(h[1] || ''), name: String(h[2] || '').slice(0, 30), slot: n(h[3], -1) | 0 })) : null;
  if (P.hb) syncHoops(P, A);
  if (!P.hb || !Array.isArray(m.b)) return;
  P.lh = String(m.lh || ''); P.sf = Array.isArray(m.sf) ? [n(m.sf[0]), n(m.sf[1])] : null;
  const hold = n(m.hd); if (hold > 0 && !(P.hold > 0)) P.hold = hold;
  if (A.now - P.lastLocal > 0.35) { const b = P.hb, t = new THREE.Vector3(n(m.b[0]), n(m.b[1]), n(m.b[2])); if (b.p.distanceTo(t) > 2.2) b.p.copy(t); else b.p.lerp(t, 0.35); b.v.set(n(m.b[3]), n(m.b[4]), n(m.b[5])); }
}
function net(P, from, d, A, isHost) {
  if (d.k === 'xhb' && P.hb && Array.isArray(d.b) && from !== A.myId() && !(P.hold > 0)) { applyBall(P, d.b); P.lh = from; P.sf = Array.isArray(d.sf) ? [+d.sf[0] || 0, +d.sf[1] || 0] : null; if (isHost) A.broadcast(); }
  else if (d.k === 'xhs' && !isHost && from === P.host) onScore(P, String(d.by || ''), d.pts === 2 ? 2 : 1, A, d.w ? String(d.ho || '') : null);
}
function spot(P, id, A) {
  const h = (P.hoops || hoopList(P)).find(q => q.owner === id), a = h ? h.a : Math.PI / 2, d = P.R - 3.2, x = P.cx + Math.cos(a) * d, z = P.cz + Math.sin(a) * d;
  return [x, z, Math.atan2(P.cx - x, P.cz - z)];
}
function sub(P) { return `first to ${HOOPS.win} · ${P.stance === 'drive' ? 'Axe: drive' : 'Shovel: scoop'} (Act swaps)`; }

/* ---------- practice buddies ---------- */
function bot(P, b, dt, t, A) {
  const B0 = P.hb, C = A.C; if (!B0) return;
  const h = myHoop(P, b.id); if (!h || !h.g) { A.botWalk(b, b.pos.x, b.pos.z, dt, t); return; }
  if (P.hold > 0) { const s = spot(P, b.id, A); A.botWalk(b, s[0], s[1], dt, t, 0.6); return; }
  const bx = B0.p.x, bz = B0.p.z, gy = C.groundY(bx, bz), high = B0.p.y - gy > 1.3, dBall = Math.hypot(bx - b.pos.x, bz - b.pos.z);
  if (high) { const lx = bx + B0.v.x * 0.45, lz = bz + B0.v.z * 0.45; A.botWalk(b, lx, lz, dt, t, 0.95); return; }
  const ux = h.g.gx - bx, uz = h.g.gz - bz, L = Math.hypot(ux, uz) || 1;
  if (dBall > 1.0) A.botWalk(b, bx - ux / L * 0.6, bz - uz / L * 0.6, dt, t, 1);
  else A.botWalk(b, bx + ux / L * 0.5, bz + uz / L * 0.5, dt, t, 0.85);
  if (dBall > 1.6 || b.cd > 0) return;
  const D = Math.hypot(h.g.rim.x - bx, h.g.rim.z - bz);
  const crowd = (!C.knockedDown() && Math.hypot(C.player.pos.x - bx, C.player.pos.z - bz) < 1.8) || (P.bots || []).some(o => o !== b && !o.rag && Math.hypot(o.pos.x - bx, o.pos.z - bz) < 1.8);
  if (D < 4.2 + (b.shotEdge ??= Math.random() * 2.2)) {   // shoot
    b.face = Math.atan2(bx - b.pos.x, bz - b.pos.z); b.swingT = 0.35; b.cd = 1.1 + Math.random() * 0.6; b.shotEdge = Math.random() * 2.2;
    if (B0.p.y < gy + BR + 0.1) B0.p.y += 0.05; B0.v.copy(shotVel(B0.p, h.g.rim, shotSpread(D, false, true))); P.lh = b.id; P.sf = [b.pos.x, b.pos.z]; C.Snd.boing(); C.puff(B0.p.clone(), 0xffffff, 6, 0.5, 2, 0.6, 0.35); }
  else if (crowd && Math.random() < 0.6) {   // drive it clear of whoever is crowding, toward home
    const spread = (Math.random() - 0.5) * 0.5, a0 = Math.atan2(uz, ux) + spread;
    b.face = Math.atan2(bx - b.pos.x, bz - b.pos.z); b.swingT = 0.35; b.cd = 1.2 + Math.random() * 0.7;
    B0.v.set(Math.cos(a0) * DRIVE_POW * 0.8, DRIVE_UP, Math.sin(a0) * DRIVE_POW * 0.8); P.lh = b.id; P.sf = null; C.Snd.boing(); }
  else b.cd = 0.3;
}


// party.js add-on api -> the helper kit these functions use
function kit(api) { const C = api.C; return { C, send: api.send, myId: api.myId, COLS: api.COLS, conform: api.conform, bigText: api.bigText,
  get P() { return api.P; }, get now() { return api.now(); }, inGame: api.inGame, posOf: api.posOf, botWalk: api.botWalk, endGame: api.endGame, broadcast: api.broadcast,
  botOf: id => ((api.P && api.P.bots) || []).find(b => b.id === id), near: (p, r) => Math.hypot(p.x - C.player.pos.x, p.z - C.player.pos.z) < r,
  addScore: (id, n) => { const p = api.scoreOf(id); if (p) p.score = Math.max(0, p.score + n); return p; } }; }
export const HOOPS = { name: 'Bonk-sket-ball', blurb: 'Scoop a little ball up through your own raised hoop.', R: 9.5, time: 180, win: 10, prize: 'hoopcup', go: 'Hoop!',
  how: ['Get the ball down through YOUR hoop (your color) to score. 1 point, or 2 from behind the painted line. First to 10.',
        'Walk into the ball to dribble. Swing with the shovel to scoop it up for a shot (closer is surer), or the axe to drive it low for a pass or a steal. Act swaps between them.',
        'Put the ball through someone else\'s hoop and you lose those points instead. They get nothing.'],
  practice: [{ label: '1 on 1', n: 1 }, { label: '3 way', n: 2 }] };
export default { key: 'hoops', def: HOOPS,
  make(api) { const P = api.P, A = kit(api);
    return { build: () => build(P, A), start: () => start(P, A), host: dt => hostTick(P, dt, A), bot: (b, dt, t) => bot(P, b, dt, t, A), update: (dt, t) => tick(P, dt, t, A),
      pack: () => state(P), unpack: x => { if (x && typeof x === 'object') applyState(P, x, A); }, net: (from, d, asHost) => net(P, from, d, A, asHost),
      swing: tg => swing(P, tg, A), act: () => act(P, A), sub: () => sub(P), spot: id => spot(P, id, A), result: () => ({}), teardown: () => clear(P, A) }; } };
export const _test = { hoopList, geom, LINE, HOOP_H, RIM, IN_R, BR, SHOT_MAX, GRAV };
