// Paints jersey textures. UV layout: front of the shirt = left half, back = right half (flat T-shirt in T-pose).
import * as THREE from 'three';
export const PATTERNS = ['Polos', 'Garis dada', 'Petir', 'Gradasi', 'Diagonal', 'Belang', 'Batik', 'Bahu'];
const W = 1024, H = 512;
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
export const isDark = c => { const k = new THREE.Color(c); return k.r * .3 + k.g * .59 + k.b * .11 < .22; };
export function paintJersey(g, x, y, w, h, team, num, name, back) {
  const c1 = team.c1, c2 = team.c2, c3 = team.c3; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(w / 512, h / 512);
  g.fillStyle = c1; g.fillRect(0, 0, 512, 512);
  const p = team.pattern | 0; g.fillStyle = c2;
  if (p === 1) { g.fillRect(0, 196, 512, 54); g.fillStyle = c3; g.fillRect(0, 188, 512, 6); g.fillRect(0, 252, 512, 6); }
  if (p === 2) { g.beginPath(); for (const [a, b] of [[330, 0], [392, 0], [318, 210], [372, 210], [196, 512], [250, 280], [200, 280]]) g.lineTo(a, b); g.fill(); g.strokeStyle = c3; g.lineWidth = 5; g.stroke(); }
  if (p === 3) { const q = g.createLinearGradient(0, 120, 0, 440); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }
  if (p === 4) { for (let i = 0; i < 3; i++) { g.fillStyle = i === 1 ? c3 : c2; g.beginPath(); g.moveTo(-60 + i * 74, 512); g.lineTo(300 + i * 74, 0); g.lineTo(352 + i * 74, 0); g.lineTo(-8 + i * 74, 512); g.fill(); } }
  if (p === 5) for (let i = 0; i < 7; i++) g.fillRect(164 + i * 30, 0, 13, 512);
  if (p === 6) { g.globalAlpha = .55; g.strokeStyle = c2; g.lineWidth = 3; for (let r = 0; r < 12; r++) for (let k = 0; k < 12; k++) { const a = k * 46 + (r % 2) * 23, b = r * 46; for (const q of [20, 12, 5]) { g.beginPath(); g.ellipse(a, b, q, q * .55, Math.PI / 4 * (k % 2 ? 1 : -1), 0, 7); g.stroke(); } } g.globalAlpha = 1; }
  if (p === 7) { g.fillRect(0, 0, 130, 512); g.fillRect(382, 0, 130, 512); g.fillStyle = c3; g.fillRect(130, 0, 6, 512); g.fillRect(376, 0, 6, 512); }
  // number + name
  const ink = team.ink || (isDark(c1) ? '#ffffff' : '#14181f'); g.textAlign = 'center'; g.lineJoin = 'round';
  const nY = back ? 268 : 232, sz = back ? 168 : 104; g.font = `800 ${sz}px "Barlow Condensed","Arial Narrow",Impact,sans-serif`; g.lineWidth = sz * .1; g.strokeStyle = ink === '#ffffff' ? mix(c1, '#000000', .55) : '#ffffff'; g.strokeText(num, 256, nY); g.fillStyle = ink; g.fillText(num, 256, nY);
  if (back) { g.font = '700 38px "Barlow Condensed","Arial Narrow",Impact,sans-serif'; g.lineWidth = 5; const n = name.toUpperCase().slice(0, 12); g.strokeText(n, 256, 118, 190); g.fillText(n, 256, 118, 190); }
  else { g.font = '700 26px "Barlow Condensed","Arial Narrow",Impact,sans-serif'; g.lineWidth = 4; const n = team.name.toUpperCase(); g.strokeText(n, 256, 134, 170); g.fillText(n, 256, 134, 170); }
  g.restore();
}
export function jerseyTexture(team, num, name) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  paintJersey(g, 0, 0, 512, 512, team, num, name, false); paintJersey(g, 512, 0, 512, 512, team, num, name, true);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function kitPalette(team) {
  return { shorts: team.shorts || team.c2, stripe: team.c3, shoe: team.shoe || '#f4f4f2', sole: '#fbfbf8', pad: isDark(team.shorts || team.c2) ? '#1b1d22' : '#23262d', padEdge: team.c3, sock: '#f3f3ef', accent: team.c1 };
}
