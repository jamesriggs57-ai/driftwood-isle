/* Small shared pieces for the add-on party games (party-ext.js): icon sprites, picking what you face, cleanup. */
import * as THREE from 'three';

const TEX = {};
// a round badge with a simple picture: 'drop' (needs water), 'star' (ready), 'paw' (critter), 'q' (dig here?)
export function iconTex(kind) {
  if (TEX[kind]) return TEX[kind];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  if (!x) return TEX[kind] = new THREE.Texture();
  const bg = { drop: '#e8f6ff', star: '#fff6c8', paw: '#fff1e0', q: '#f4ead8', bone: '#fffaf0' }[kind] || '#ffffff';
  x.fillStyle = bg; x.strokeStyle = '#5b4332'; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 27, 0, Math.PI * 2); x.fill(); x.stroke();
  x.lineWidth = 3;
  if (kind === 'drop') { x.fillStyle = '#3a9ad8'; x.beginPath(); x.moveTo(32, 12); x.bezierCurveTo(44, 28, 46, 34, 46, 38); x.arc(32, 38, 14, 0, Math.PI); x.bezierCurveTo(18, 34, 20, 28, 32, 12); x.fill(); }
  else if (kind === 'star') { x.fillStyle = '#f2b928'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 20; x.lineTo(32 + Math.cos(a) * r, 33 + Math.sin(a) * r); } x.closePath(); x.fill(); }
  else if (kind === 'bone') { x.fillStyle = '#e8dcc0'; x.strokeStyle = '#8a7a5a'; x.save(); x.translate(32, 32); x.rotate(-0.6); x.fillRect(-14, -4, 28, 8); for (const s of [-1, 1]) for (const t of [-1, 1]) { x.beginPath(); x.arc(s * 15, t * 5, 6, 0, Math.PI * 2); x.fill(); } x.restore(); }
  else { x.fillStyle = '#5b4332'; x.font = 'bold 34px "Shantell Sans", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 32, 34); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return TEX[kind] = t; }
export function iconSprite(kind, s = 0.5) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex(kind), transparent: true, depthWrite: false, depthTest: false }));
  sp.scale.set(s, s, 1); sp.renderOrder = 5; return sp; }
// the thing in reach that the player is most nearly facing (things right underfoot always count)
export function facePick(list, posOf, me, face, reach = 1.6) {
  let best = null, bs = 1e9;
  for (const it of list) { const p = posOf(it); if (!p) continue; const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d > reach) continue;
    let a = Math.atan2(dx, dz) - face; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    if (d > 0.8 && a > 1.4) continue; const sc = d + a * 0.6; if (sc < bs) { bs = sc; best = it; } }
  return best; }
export function dispose(o) { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse(c => { if (c.geometry && !c.geometry.userData.shared) c.geometry.dispose(); }); }
export const rnd = (a, b) => a + Math.random() * (b - a);
