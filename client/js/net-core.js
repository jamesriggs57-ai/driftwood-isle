/* =====================================================================
   v1.124 FRIENDS MOVING SMOOTHLY: how your position goes out, and how friends' positions are drawn. No THREE and no DOM,
   so node tests can import it (online.js sends, main.js draws).

   Sending: friends keep you moving at the speed in your last message, so a new message is only needed when that
   guess goes wrong. posDue says when:
   - at once when you start, stop, sit, tumble or change rooms (the "flags")
   - when you turn or change speed enough that their guess is POS_ERR metres off, at most every POS_FAST ms
   - otherwise every POS_SLOW ms while anything changed (5 a second for steady walking, as before)
   So straight walking costs no more messages than before; turns and stops go out sooner.

   Drawing: a friend is placed where their last message says plus their speed times how old that message is
   (time since it arrived plus half the round trip), for at most REMOTE_AHEAD seconds. Between messages they keep
   moving at that speed, small misses are pulled out at REMOTE_PULL per second, and a big one (a door, a warp) snaps.
   ===================================================================== */
export const POS_POLL = 50, POS_FAST = 100, POS_SLOW = 200, POS_ERR = 0.25;
export const REMOTE_AHEAD = 0.3, REMOTE_PULL = 10, REMOTE_SNAP = 4, VMAX = 20;
const clampV = v => Math.max(-VMAX, Math.min(VMAX, +v || 0));

/* Your own speed from two position checks. prev: { x, z, in, t, vx, vz } or null. st: what playerState() gave.
   A jump of more than 3 m (door, warp), a change of room or stopping counts as standing still. Returns the new prev. */
export function ownVel(prev, st, now) {
  let vx = 0, vz = 0;
  if (prev && now > prev.t) {
    const dt = (now - prev.t) / 1000, dx = st.x - prev.x, dz = st.z - prev.z;
    const still = Math.hypot(dx, dz) > 3 || (st.in || null) !== (prev.in || null) || (!st.w && !st.rg && st.st !== 3);
    if (!still) { const k = Math.min(1, dt / 0.08); vx = prev.vx + (dx / dt - prev.vx) * k; vz = prev.vz + (dz / dt - prev.vz) * k; if (Math.hypot(vx, vz) < 0.3) vx = vz = 0; }
  }
  return { x: st.x, z: st.z, in: st.in || null, t: now, vx: clampV(+vx.toFixed(2)), vz: clampV(+vz.toFixed(2)) };
}
export const posFlags = st => [st.w ? 1 : 0, st.b ? 1 : 0, st.in || '', st.st | 0, st.rs ? 1 : 0, st.rg ? 1 : 0].join();

/* Should this position go out now? st: the state about to be sent (with vx, vz). sent: the last one sent
   ({ x, z, vx, vz, t, flags }) or null. */
export function posDue(st, sent, now) {
  if (!sent || posFlags(st) !== sent.flags) return true;
  const since = now - sent.t; if (since >= POS_SLOW - 5) return true; if (since < POS_FAST - 5) return false;
  if (st.rg && !st.rs) return true;   // v1.147 tumbling through the air: the spin changes every moment, so 10 a second
  const a = Math.min(REMOTE_AHEAD, since / 1000);
  return Math.hypot(st.x - (sent.x + sent.vx * a), st.z - (sent.z + sent.vz * a)) > POS_ERR;
}

/* A friend's message arrived (r: { tgt:{x,y,z}, vx, vz, tAt, in, seen }; now in seconds). Call before r.tgt is
   updated. Messages from an older copy of the game have no speed: it's worked out from the last two. */
export function remoteVel(r, st, now) {
  const x = +st.x || 0, z = +st.z || 0;
  if (st.vx !== undefined) { r.vx = clampV(st.vx); r.vz = clampV(st.vz); }
  else { const gap = now - (r.tAt || 0), d = Math.hypot(x - r.tgt.x, z - r.tgt.z);
    if (r.seen && st.w && gap > 0.05 && gap < 0.6 && d < 3) { r.vx = clampV((x - r.tgt.x) / gap); r.vz = clampV((z - r.tgt.z) / gap); } else r.vx = r.vz = 0; }
  if ((st.in || null) !== (r.in || null)) r.vx = r.vz = 0;
  r.tAt = now;
}

/* One frame of drawing a friend. pos is moved in place toward where they are now. lag: half the round trip, seconds. */
export function remoteStep(r, pos, dt, now, lag, pull = REMOTE_PULL) {
  const vx = r.vx || 0, vz = r.vz || 0, ahead = Math.min(REMOTE_AHEAD, Math.max(0, now - (r.tAt || 0)) + (lag || 0));
  const px = r.tgt.x + vx * ahead, pz = r.tgt.z + vz * ahead;
  if (Math.hypot(px - pos.x, pz - pos.z) > REMOTE_SNAP) { pos.x = px; pos.y = r.tgt.y; pos.z = pz; return; }
  if (ahead < REMOTE_AHEAD) { pos.x += vx * dt; pos.z += vz * dt; }
  const k = Math.min(1, dt * pull); pos.x += (px - pos.x) * k; pos.z += (pz - pos.z) * k; pos.y += (r.tgt.y - pos.y) * Math.min(1, dt * 12);
}
