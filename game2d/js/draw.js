// Menggambar karakter: manusia bergaya stik-anime, monster, rambut & kain yang berkibar.
import { solve, BONE, clamp } from './anim.js';

export const OUT = '#130e1a';
const css = new Map();
const rgb = n => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
// warna dengan peredupan k (<1 gelap, >1 terang) dan warna selimut (kena pukul / beku)
export function col(n, k = 1, tint) {
  const key = n + ':' + k + ':' + (tint || '');
  let v = css.get(key);
  if (v) return v;
  let c = rgb(n).map(x => clamp(k <= 1 ? x * k : x + (255 - x) * (k - 1), 0, 255));
  if (tint === 'hit') c = c.map((x, i) => x + ([255, 240, 230][i] - x) * 0.72);
  else if (tint === 'ice') c = c.map((x, i) => x + ([150, 225, 255][i] - x) * 0.62);
  else if (tint === 'off') c = c.map(x => x * 0.62);
  v = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  css.set(key, v);
  return v;
}

const TAU = Math.PI * 2;
function circle(g, x, y, r, fill, lw = 0) {
  g.beginPath(); g.arc(x, y, r, 0, TAU);
  if (lw) { g.lineWidth = lw; g.strokeStyle = OUT; g.stroke(); }
  g.fillStyle = fill; g.fill();
}
function ellipse(g, x, y, rx, ry, fill, lw = 0, rot = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (lw) { g.lineWidth = lw; g.strokeStyle = OUT; g.stroke(); }
  g.fillStyle = fill; g.fill();
}
function poly(g, pts, fill, lw = 0.05, close = true) {
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  if (close) g.closePath();
  if (lw) { g.lineWidth = lw; g.strokeStyle = OUT; g.lineJoin = 'round'; g.stroke(); }
  if (fill) { g.fillStyle = fill; g.fill(); }
}
function line(g, x0, y0, x1, y1, w, color, outline = 0.06) {
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1);
  if (outline) { g.lineWidth = w + outline; g.strokeStyle = OUT; g.stroke(); }
  g.lineWidth = w; g.strokeStyle = color; g.stroke();
}
// anggota badan dua ruas dengan lekukan mulus
function limb(g, a, j, b, w1, w2, c1, c2 = c1, o = 0.065) {
  line(g, a[0], a[1], j[0], j[1], w1, OUT, o);
  line(g, j[0], j[1], b[0], b[1], w2, OUT, o);
  line(g, a[0], a[1], j[0], j[1], w1, c1, 0);
  line(g, j[0], j[1], b[0], b[1], w2, c2, 0);
}
// helai yang melengkung: untuk rambut panjang, syal, ekor jubah
function strand(g, x, y, angle, len, sway, w0, w1, color, n = 5) {
  const pts = [[x, y]];
  let a = angle;
  for (let i = 1; i <= n; i++) {
    a += sway(i / n);
    const p = pts[i - 1];
    pts.push([p[0] + Math.cos(a) * len / n, p[1] + Math.sin(a) * len / n]);
  }
  for (const [grow, fill] of [[0.055, OUT], [0, color]]) for (let i = 0; i < n; i++) line(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w0 + (w1 - w0) * (i / n) + grow, fill, 0);
  return pts;
}

// ------------------------------------------------------------ kepala
const R = BONE.head;
function backHair(g, L, o, c, cd) {
  const H = L.hair, w = o.wind, t = o.t;
  const droop = s => i => (s * 0.14 - w * 0.17 + Math.sin(t * 7 - i * 4) * (0.03 + w * 0.05)) * -1;
  const down = -Math.PI / 2 + o.ang;
  if (H === 'long') for (const [x, y, l] of [[-R * 0.75, R * 0.2, 0.62], [-R * 0.45, -R * 0.1, 0.54], [-R * 0.9, R * 0.55, 0.52]]) strand(g, x, y, down - 0.12, l, droop(0.5), 0.2, 0.05, cd);
  else if (H === 'pony') { strand(g, -R * 0.75, R * 0.62, Math.PI - 0.5, 0.68, i => 0.33 - w * 0.2 + Math.sin(t * 8 - i * 5) * (0.04 + w * 0.08), 0.22, 0.04, cd, 6); }
  else if (H === 'twin') for (const s of [0, 1]) strand(g, -R * (0.85 - s * 0.3), R * (0.25 - s * 0.35), down - 0.4 + s * 0.15, 0.52, droop(0.4), 0.14, 0.04, s ? c : cd);
  else if (H === 'tied') { circle(g, -R * 0.85, R * 0.75, R * 0.42, cd, 0.05); strand(g, -R * 0.95, R * 0.55, down - 0.9, 0.36, droop(0.6), 0.11, 0.02, cd, 4); }
  else if (H === 'bob') poly(g, [-R * 1.15, R * 0.2, -R * 1.2, -R * 0.75 + w * 0.05, -R * 0.55, -R * 0.95, -R * 0.2, -R * 0.2, -R * 0.3, R * 0.8], cd);
  else if (H === 'shaggy' || H === 'messy') for (let i = 0; i < 3; i++) strand(g, -R * 0.75, R * (0.3 - i * 0.35), Math.PI + 0.45 + i * 0.3 + o.ang, H === 'shaggy' ? 0.28 : 0.22, k => 0.12 - w * 0.1 + Math.sin(t * 9 + i - k * 3) * 0.05 * (0.4 + w), 0.13, 0.01, cd, 3);
}

function frontHair(g, L, o, c, cd) {
  const H = L.hair, j = Math.sin(o.t * 8) * 0.04 * (0.3 + o.wind) - o.wind * 0.08;
  const P = a => a.map((v, i) => v * R + (i % 2 ? 0 : 0));
  const S = (a, fill = c) => poly(g, P(a), fill, 0.05);
  switch (H) {
    case 'messy': S([-1.08, -0.3, -1.4 + j, 0.35, -1.0, 0.4, -1.25 + j, 1.05, -0.55, 0.92, -0.5 + j, 1.55, -0.05, 1.08, 0.35 + j, 1.5, 0.55, 0.98, 1.18 + j, 1.02, 0.98, 0.5, 1.2, 0.12, 0.72, 0.42, 0.6, 0.02, 0.34, 0.46, -0.05, 0.14, -0.22, 0.52, -0.55, 0.12, -0.7, -0.42]); break;
    case 'spiky': S([-1.05, -0.25, -1.6 + j, 0.45, -1.0, 0.5, -1.4 + j, 1.3, -0.62, 0.95, -0.55 + j, 1.85, -0.02, 1.1, 0.5 + j, 1.8, 0.6, 0.95, 1.4 + j, 1.25, 0.98, 0.52, 1.1, 0.25, 0.55, 0.5, 0.2, 0.3, -0.2, 0.55, -0.6, 0.2, -0.72, -0.35]); break;
    case 'shaggy': S([-1.18, -0.6 + j, -1.28, 0.35, -0.95, 0.98, -0.2, 1.28, 0.62, 1.15, 1.08, 0.68, 1.22 + j, -0.05, 0.8, 0.3, 0.7 + j, -0.12, 0.42, 0.35, 0.18 + j, -0.02, -0.06, 0.42, -0.4, 0.05, -0.5, 0.35, -0.72, -0.55]); break;
    case 'slick': S([-1.08, -0.4, -1.3 + j * 0.5, 0.3, -0.98, 0.95, -0.2, 1.26, 0.62, 1.16, 1.08, 0.68, 0.72, 0.62, 0.1, 0.66, -0.38, 0.38, -0.66, -0.2]); break;
    case 'buzz': S([-1.02, -0.2, -0.98, 0.55, -0.45, 1.05, 0.35, 1.1, 0.92, 0.66, 0.9, 0.5, 0.25, 0.68, -0.45, 0.5, -0.75, -0.1], cd); break;
    case 'bob': S([-1.18, -0.75, -1.24, 0.4, -0.85, 1.05, 0, 1.28, 0.78, 1.05, 1.15, 0.4, 1.1, 0.18, 0.75, 0.38, 0.4, 0.3, 0.1, 0.42, -0.2, 0.32, -0.35, -0.65]); break;
    default: // pony, twin, long, tied: belah samping dengan poni jatuh
      S([-1.08, -0.45, -1.18, 0.42, -0.78, 1.08, 0.05, 1.28, 0.8, 1.06, 1.14, 0.48, 1.2 + j, -0.15, 0.9, 0.28, 0.55, 0.62, 0.38 + j, 0.02, 0.15, 0.6, -0.3, 0.36, -0.52 + j, -0.5, -0.7, -0.05]);
  }
  g.lineCap = 'round'; g.lineWidth = 0.035; g.strokeStyle = 'rgba(255,255,255,.28)';
  g.beginPath(); g.arc(-R * 0.1, R * 0.05, R * 0.9, 1.35, 2.25); g.stroke();
}

function eyes(g, L, o, tint) {
  const xs = [R * 0.22, R * 0.7], iris = col(L.eye, 1, tint);
  g.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const x = xs[i], y = -R * 0.04, s = i ? 0.82 : 1;
    if (o.expr === 'dead') { line(g, x - .03, y - .03, x + .03, y + .03, 0.028, OUT, 0); line(g, x - .03, y + .03, x + .03, y - .03, 0.028, OUT, 0); continue; }
    if (o.expr === 'hurt') { poly(g, [x - .035, y + .03, x + .03, y, x - .035, y - .03], null, 0.03, false); continue; }
    ellipse(g, x, y, R * 0.17 * s, R * (L.female ? 0.27 : 0.22), '#fff');
    ellipse(g, x + R * 0.04, y - R * 0.02, R * 0.115 * s, R * (L.female ? 0.22 : 0.18), iris);
    circle(g, x + R * 0.05, y - R * 0.02, R * 0.06 * s, OUT);
    circle(g, x + R * 0.005, y + R * 0.07, R * 0.04, '#fff');
    const angry = o.expr === 'atk' || o.expr === 'ult' || o.angry;
    line(g, x - R * 0.2 * s, y + R * (angry ? 0.34 : 0.24), x + R * 0.2 * s, y + R * (angry ? 0.16 : 0.3), 0.034, OUT, 0);
  }
  if (o.expr === 'atk' || o.expr === 'ult') ellipse(g, R * 0.55, -R * 0.56, R * 0.15, R * 0.14, '#5a1420', 0.025);
  else if (o.expr === 'hurt') ellipse(g, R * 0.52, -R * 0.55, R * 0.09, R * 0.1, '#5a1420', 0.02);
  else line(g, R * 0.38, -R * 0.52, R * 0.66, -R * (L.female ? 0.48 : 0.52), 0.028, '#7a3a34', 0);
}

function wolfHead(g, o, tint) {
  const c = col(0x24202c, 1, tint);
  poly(g, [-.18, .12, -.26, .52, -.02, .24], c); poly(g, [.08, .24, .16, .55, .26, .14], c);
  poly(g, [-.26, -.04, -.14, .26, .18, .24, .5, -.02, .48, -.12, .18, -.1, .06, -.24, -.2, -.22], c);
  poly(g, [.18, -.12, .46, -.14 - (o.expr === 'atk' ? .12 : 0), .1, -.25 - (o.expr === 'atk' ? .08 : 0)], col(0x6a1830, 1, tint), 0.03);
  circle(g, .13, .07, .045, '#ff3a6a'); circle(g, .13, .07, .018, '#fff');
}

// kepala utuh pada bingkainya sendiri (pusat kepala di 0,0)
function head(g, L, o, back) {
  const tint = o.tint, c = col(L.hairColor || 0x222222, 1, tint), cd = col(L.hairColor || 0x222222, 0.72, tint);
  if (back) { if (!L.helmet && !L.wolfHead) backHair(g, L, o, c, cd); return; }
  if (L.wolfHead) { wolfHead(g, o, tint); return; }
  const skin = col(L.ordoMask ? 0xcfd2de : (L.skin ?? 0xffd7b8), 1, tint);
  circle(g, 0, 0, R, skin, 0.06);
  // telinga: cukup lengkung tipis supaya tidak terlihat seperti mata
  g.lineCap = 'round'; g.lineWidth = 0.026; g.strokeStyle = col(L.ordoMask ? 0x8a8ea0 : 0xc98a6c, 1, tint);
  g.beginPath(); g.ellipse(-R * 0.3, -R * 0.14, R * 0.12, R * 0.18, 0, 0.9, 5.4); g.stroke();
  if (L.ordoMask) {
    line(g, R * 0.46, R * 0.75, R * 0.5, -R * 0.82, 0.035, col(0x24222e, 1, tint), 0);
    const eye = col(L.eye, 1, tint);
    line(g, R * 0.1, R * 0.06, R * 0.34, -R * 0.04, 0.045, eye, 0); line(g, R * 0.64, -R * 0.04, R * 0.86, R * 0.06, 0.045, eye, 0);
  } else eyes(g, L, o, tint);
  if (L.scar) line(g, R * 0.78, R * 0.45, R * 0.62, -R * 0.55, 0.03, '#a8503f', 0);
  if (L.mouthMask || L.ninja) poly(g, [-R * 0.72, -R * 0.28, R * 0.98, -R * 0.24, R * 0.62, -R * 0.86, 0, -R * 1.02, -R * 0.55, -R * 0.82], col(L.ninja ? L.accent : 0x262630, 1, tint), 0.04);
  if (L.helmet) {
    poly(g, [-R * 1.22, R * 0.1, -R * 0.92, R * 0.95, -R * 0.1, R * 1.3, R * 0.78, R * 1.05, R * 1.18, R * 0.42, R * 1.35, R * 0.3], col(0x55663a, 1, tint), 0.055);
    line(g, -R * 1.24, R * 0.16, R * 1.34, R * 0.34, 0.05, col(0x333f22, 1, tint), 0);
  } else if (L.hair !== 'none') frontHair(g, L, o, c, cd);
  if (L.ninja) { line(g, -R * 0.95, R * 0.42, R * 0.95, R * 0.4, 0.09, col(L.accent, 1, tint), 0.03); for (const d of [0.12, -0.28]) strand(g, -R * 0.9, R * 0.4, Math.PI + d, 0.3, k => Math.sin(o.t * 10 - k * 4 + d * 9) * (0.08 + o.wind * 0.08), 0.06, 0.02, col(L.accent, 0.75, tint), 4); }
  if (L.glasses) { g.lineWidth = 0.028; g.strokeStyle = OUT; g.strokeRect(R * 0.02, -R * 0.3, R * 0.42, R * 0.46); g.strokeRect(R * 0.54, -R * 0.3, R * 0.36, R * 0.46); line(g, R * 0.44, -R * 0.06, R * 0.54, -R * 0.06, 0.025, OUT, 0); line(g, R * 0.02, -R * 0.06, -R * 0.3, -R * 0.08, 0.025, OUT, 0); }
  if (L.lolli) { line(g, R * 0.6, -R * 0.55, R * 1.45, -R * 0.35, 0.025, '#f4f0e8', 0); circle(g, R * 1.52, -R * 0.33, R * 0.18, '#ff5a7a', 0.03); }
}

// ------------------------------------------------------------ senjata
function weapon(g, kind, x, y, a, o) {
  const tint = o.tint;
  g.save(); g.translate(x, y); g.rotate(a);
  const S = (pts, c, lw = 0.045) => poly(g, pts, col(c, 1, tint), lw);
  switch (kind) {
    case 'sword': S([0.1, -0.09, 1.28, -0.1, 1.52, 0.02, 1.3, 0.1, 0.1, 0.09], 0x23232e); line(g, 0.14, 0.072, 1.3, 0.082, 0.022, '#b8c0d8', 0); S([0.04, -0.15, 0.13, -0.15, 0.13, 0.15, 0.04, 0.15], 0x6a6478); line(g, -0.16, 0, 0.06, 0, 0.06, col(0xd8d0c0, 1, tint), 0.04); break;
    case 'katana': S([0.08, -0.035, 0.85, -0.02, 0.98, 0.07, 0.8, 0.045, 0.08, 0.035], 0xd8dcec); line(g, -0.14, 0, 0.07, 0, 0.055, col(0x2a2228, 1, tint), 0.035); break;
    case 'iceblade': S([0.06, -0.06, 0.5, -0.085, 0.92, 0.0, 0.5, 0.085, 0.06, 0.06], 0xbfeaff); line(g, 0.1, 0, 0.82, 0, 0.022, '#fff', 0); line(g, -0.1, 0, 0.05, 0, 0.055, col(0x2a4a80, 1, tint), 0.035); break;
    case 'rifle': S([-0.34, -0.02, -0.3, 0.07, 0.2, 0.08, 0.2, 0.05, 0.62, 0.05, 0.62, 0, 0.14, -0.01, 0.06, -0.06, -0.04, -0.06, -0.16, -0.02], 0x2a2c34); S([0.02, -0.05, 0.12, -0.05, 0.16, -0.24, 0.07, -0.24], 0x1c1d24, 0.035); break;
    case 'pistol': S([-0.04, 0.0, 0.26, 0.0, 0.26, 0.09, -0.04, 0.09], 0x2a2c34, 0.035); S([-0.04, 0.01, 0.05, 0.01, 0.0, -0.12, -0.08, -0.12], 0x1c1d24, 0.035); break;
    case 'crossbow': S([-0.2, -0.03, 0.46, -0.03, 0.46, 0.06, -0.2, 0.06], 0xdfe6f5); g.lineWidth = 0.05; g.strokeStyle = col(0x6ae8ff, 1, tint); g.beginPath(); g.arc(0.22, 0, 0.24, -1.1, 1.1); g.stroke(); break;
    case 'staff': line(g, -0.62, 0, 0.62, 0, 0.06, col(0x6a4a34, 1, tint), 0.045); circle(g, 0.7, 0, 0.13, col(0xc89aff, 1, tint), 0.05); circle(g, 0.67, 0.04, 0.045, '#fff'); break;
    case 'pick': line(g, -0.14, 0, 0.6, 0, 0.055, col(0x8a5a32, 1, tint), 0.045); S([0.52, 0.3, 0.66, 0.12, 0.68, -0.12, 0.5, -0.3, 0.6, -0.05, 0.6, 0.06], 0xb8c0d0); break;
    case 'fan': S([0.02, 0, 0.5, -0.34, 0.66, -0.12, 0.66, 0.12, 0.5, 0.34], 0x35d8a0); for (const k of [-0.2, 0, 0.2]) line(g, 0.04, 0, 0.58, k, 0.018, '#0e5a48', 0); break;
    case 'blades': for (const s of [1, -1]) S([0.02, s * 0.02, 0.6, s * 0.09, 0.74, s * 0.02, 0.5, s * 0.02, 0.02, s * 0.06], 0x7a6aff); break;
    case 'kunai': S([0.06, -0.05, 0.4, 0, 0.06, 0.05], 0x3a3e4a, 0.035); g.lineWidth = 0.03; g.strokeStyle = OUT; g.beginPath(); g.arc(-0.06, 0, 0.045, 0, TAU); g.stroke(); break;
    case 'ball': circle(g, 0.12, 0, 0.15, col(0xe0482e, 1, tint), 0.05); g.lineWidth = 0.022; g.strokeStyle = '#7a1a10'; g.beginPath(); g.arc(0.12, 0, 0.09, 0.3, 2.4); g.stroke(); break;
    case 'tablet': S([0.0, -0.06, 0.28, -0.06, 0.28, 0.26, 0.0, 0.26], 0x2a3450); poly(g, [0.04, -0.02, 0.24, -0.02, 0.24, 0.22, 0.04, 0.22], '#8ae8ff', 0); break;
  }
  g.restore();
}

// ------------------------------------------------------------ manusia
export function drawHuman(g, J, L, o) {
  const tint = o.tint, bulk = L.bulk || 1, female = !!L.female;
  const coat = col(L.coat, 1, tint), coatD = col(L.coat, 0.66, tint), pants = col(L.pants, 1, tint), pantsD = col(L.pants, 0.66, tint);
  const skin = col(L.ordoMask ? 0xcfd2de : (L.skin ?? 0xffd7b8), 1, tint), accent = col(L.accent, 1, tint);
  const armC = L.blackArm ? col(0x201a24, 1, tint) : coat, handC = L.blackArm ? col(0x2a2230, 1, tint) : skin;
  const inHead = fn => { g.save(); g.translate(J.head[0], J.head[1]); g.rotate(-J.ang); if (o.mirror) g.scale(-1, 1); if (L.headK) g.scale(L.headK, L.headK); fn(); g.restore(); };
  o.ang = J.ang;
  const wa = o.wa ?? J.wa;
  const w = o.wind;

  // ekor jubah / syal di belakang badan
  if (L.cape) for (let i = 0; i < 3; i++) strand(g, J.neck[0] - 0.04 - i * 0.03, J.neck[1] - 0.04, -Math.PI / 2 - 0.25 - i * 0.1, 0.9 - i * 0.08, k => -w * 0.2 - Math.sin(o.t * 7 - k * 4 + i) * (0.02 + w * 0.05), 0.24, 0.17, col(L.cape, i === 1 ? 1 : 0.75, tint), 5);
  if (L.scarf) for (let i = 0; i < 2; i++) strand(g, J.neck[0] - 0.05, J.neck[1] + 0.01, Math.PI + 0.55 + i * 0.35 - w * 0.25, 0.62 - i * 0.14, k => 0.16 - w * 0.13 + Math.sin(o.t * 9 - k * 5 + i * 2) * (0.06 + w * 0.1), 0.12, 0.05, col(L.scarf, i ? 0.72 : 1, tint), 6);
  inHead(() => head(g, L, o, true));

  // lengan & kaki belakang
  limb(g, J.sh, J.elB, J.haB, 0.135 * bulk, 0.115 * bulk, coatD);
  circle(g, J.haB[0], J.haB[1], 0.072 * (L.fist || 1), col(L.glove || L.skin || (L.ordoMask ? 0xb8bccc : 0xffd7b8), 0.78, tint), 0.055);
  if (o.offhand) weapon(g, o.offhand, J.haB[0], J.haB[1], wa - 0.35, o);
  const shoe = (f, k) => ellipse(g, f[0] + 0.055, f[1] + 0.012, 0.125, 0.064, col(0x2a2430, k, tint), 0.05);
  limb(g, J.hip, J.knB, J.ftB, 0.16 * bulk, 0.13 * bulk, pantsD); shoe(J.ftB, 0.75);

  // ekor mantel
  const tail = L.coatTail || (L.robe ? 0.75 : 0);
  if (tail) for (let i = 0; i < 2; i++) strand(g, J.hip[0] - 0.04 + i * 0.09, J.hip[1] + 0.07, -Math.PI / 2 - 0.22 + i * 0.3, tail, k => -w * 0.16 * (1 - i * 0.4) - Math.sin(o.t * 8 - k * 3 + i) * (0.015 + w * 0.04), 0.24 * bulk, 0.16 * bulk, i ? coat : coatD, 4);
  limb(g, J.hip, J.knF, J.ftF, 0.17 * bulk, 0.135 * bulk, pants); shoe(J.ftF, 1);

  // badan
  const tw = (female ? 0.25 : 0.31) * bulk;
  line(g, J.hip[0], J.hip[1] + 0.03, J.chest[0], J.chest[1] - 0.02, tw, coat, 0.075);
  const dx = J.chest[0] - J.hip[0], dy = J.chest[1] - J.hip[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = uy, ny = -ux;
  const at = (a, b) => [J.hip[0] + ux * a * len + nx * b * tw, J.hip[1] + uy * a * len + ny * b * tw];
  line(g, ...at(0.04, -0.46), ...at(0.04, 0.46), 0.075, col(0x17141c, 1, tint), 0);
  line(g, ...at(0.98, 0.16), ...at(0.5, 0.27), 0.062, accent, 0);
  line(g, ...at(1.02, 0.4), ...at(0.72, 0.28), 0.045, col(L.coat, 1.28, tint), 0);
  line(g, J.neck[0] - 0.005, J.neck[1] - 0.04, J.neck[0] + 0.015, J.neck[1] + 0.07, 0.1, skin, 0);
  if (L.plate) { poly(g, [...at(0.95, -0.55), ...at(1.0, 0.55), ...at(0.55, 0.62), ...at(0.4, -0.4)], col(L.plate, 1, tint), 0.05); circle(g, ...at(0.74, 0.18), 0.05, col(L.eye, 1, tint)); }

  inHead(() => head(g, L, o, false));

  // lengan depan + senjata
  if (o.weapon === 'sword') weapon(g, o.weapon, J.haF[0], J.haF[1], wa, o);
  circle(g, J.sh[0], J.sh[1] - 0.01, 0.1 * bulk, armC, 0.05);
  limb(g, J.sh, J.elF, J.haF, 0.145 * bulk, 0.122 * bulk, armC);
  line(g, J.elF[0] + (J.haF[0] - J.elF[0]) * 0.68, J.elF[1] + (J.haF[1] - J.elF[1]) * 0.68, J.elF[0] + (J.haF[0] - J.elF[0]) * 0.76, J.elF[1] + (J.haF[1] - J.elF[1]) * 0.76, 0.13 * bulk, accent, 0);
  if (L.blackArm) for (const k of [0.25, 0.55]) line(g, J.sh[0] + (J.elF[0] - J.sh[0]) * k, J.sh[1] + (J.elF[1] - J.sh[1]) * k, J.elF[0] + (J.haF[0] - J.elF[0]) * k, J.elF[1] + (J.haF[1] - J.elF[1]) * k, 0.022, '#ff3a4a', 0);
  if (o.weapon && o.weapon !== 'sword') weapon(g, o.weapon, J.haF[0], J.haF[1], wa, o);
  const fist = 0.078 * (L.fist || 1);
  circle(g, J.haF[0], J.haF[1], fist, L.glove ? col(L.glove, 1, tint) : handC, 0.055);
  if (L.claws) for (const h of [J.haF, J.haB]) for (let i = -1; i <= 1; i++) line(g, h[0], h[1] + i * 0.04, h[0] + 0.22, h[1] + i * 0.09 - 0.04, 0.028, col(0xe8dcff, 1, tint), 0.02);
}

// ------------------------------------------------------------ monster
function leg(g, x, y, fx, fy, l1, l2, bend, w, c) {
  let d = Math.hypot(fx - x, fy - y); const a = Math.atan2(fy - y, fx - x); d = clamp(d, 0.05, l1 + l2 - 0.001);
  const j = a + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  limb(g, [x, y], [x + Math.cos(j) * l1, y + Math.sin(j) * l1], [x + Math.cos(a) * d, y + Math.sin(a) * d], w, w * 0.75, c);
}
const gait = (c, s, lift) => { c = ((c % 1) + 1) % 1; if (c < 0.5) return [s - c * 4 * s, 0]; const q = (c - 0.5) * 2; return [-s + q * q * (3 - 2 * q) * 2 * s, Math.sin(q * Math.PI) * lift]; };
// ayunan serangan: mundur sedikit lalu menerjang
const lunge = k => k < 0 ? 0 : k < 0.3 ? -k : k < 0.48 ? -0.3 + (k - 0.3) / 0.18 * 1.3 : Math.max(0, 1 - (k - 0.48) / 0.4);

function quadruped(g, s, cfg) {
  const { t, tint, phase, moving, atk } = s, c = col(cfg.fur, 1, tint), cd = col(cfg.fur, 0.65, tint), plate = col(cfg.plate, 1, tint);
  const L = lunge(atk), heavy = cfg.heavy;
  const bounce = moving ? Math.abs(Math.sin(phase * TAU)) * (heavy ? 0.04 : 0.1) : Math.sin(t * 3) * 0.015;
  const pitch = moving ? Math.sin(phase * TAU + 0.8) * (heavy ? 0.04 : 0.12) : -L * 0.12;
  const bx = L * 0.35, by = (heavy ? 0.74 : 0.64) + bounce;
  const legs = (back, color) => {
    for (const [hx, off, bend] of [[0.38, back ? 0.12 : 0, -1], [-0.4, back ? 0.62 : 0.5, 1]]) {
      const [fx, fy] = moving ? gait(phase + off, heavy ? 0.22 : 0.34, heavy ? 0.1 : 0.24) : [0, 0];
      const x = bx + hx + (back ? -0.08 : 0.06);
      leg(g, x, by - 0.06 + pitch * hx, hx + fx + (hx > 0 ? Math.max(0, L) * 0.45 : 0) + (back ? -0.08 : 0.06), fy + 0.05, heavy ? 0.34 : 0.36, heavy ? 0.36 : 0.38, bend, heavy ? 0.24 : 0.14, color);
    }
  };
  legs(true, cd);
  if (!heavy) strand(g, bx - 0.55, by + 0.1, Math.PI - 0.55, 0.65, k => -0.1 + Math.sin(t * (moving ? 12 : 4) - k * 4) * 0.14, 0.14, 0.03, c, 5);
  g.save(); g.translate(bx, by); g.rotate(pitch);
  ellipse(g, 0, 0, heavy ? 0.72 : 0.6, heavy ? 0.44 : 0.27, c, 0.07);
  ellipse(g, 0.3, 0.05, heavy ? 0.4 : 0.32, heavy ? 0.46 : 0.33, c);
  for (let i = 0; i < (heavy ? 5 : 4); i++) { const x = -0.45 + i * 0.22, h = heavy ? 0.34 : 0.2; poly(g, [x - 0.1, heavy ? 0.36 : 0.22, x - 0.06, (heavy ? 0.36 : 0.22) + h, x + 0.12, heavy ? 0.4 : 0.25], plate, 0.04); }
  if (cfg.crack) { g.lineWidth = 0.04; g.strokeStyle = cfg.crack; g.beginPath(); g.moveTo(-0.4, 0.16); g.lineTo(-0.2, -0.06); g.lineTo(-0.28, -0.24); g.moveTo(0.1, 0.24); g.lineTo(0.02, 0.0); g.lineTo(0.22, -0.18); g.stroke(); }
  g.restore();
  // kepala
  const hx = bx + (heavy ? 0.68 : 0.6) + Math.max(0, L) * 0.2, hy = by + (heavy ? 0.02 : 0.2) + (moving ? Math.sin(phase * TAU - 0.6) * 0.05 : 0) - Math.max(0, L) * 0.12;
  const jaw = atk >= 0 ? Math.max(0, Math.sin(Math.min(1, atk * 1.6) * Math.PI)) * 0.16 : 0;
  poly(g, [hx - 0.08, hy - 0.08, hx + 0.34, hy - 0.12 - jaw, hx + 0.08, hy - 0.22 - jaw], cd, 0.05);
  poly(g, [hx - 0.22, hy - 0.08, hx - 0.14, hy + 0.2, hx + 0.1, hy + 0.2, hx + 0.46, hy, hx + 0.4, hy - 0.1, hx - 0.02, hy - 0.16], c, 0.06);
  poly(g, [hx - 0.14, hy + 0.14, hx - 0.18, hy + 0.44, hx + 0.02, hy + 0.2], c, 0.05);
  for (let i = 0; i < 3; i++) poly(g, [hx + 0.14 + i * 0.09, hy - 0.08, hx + 0.18 + i * 0.09, hy - 0.16, hx + 0.21 + i * 0.09, hy - 0.08], '#eef', 0.015);
  circle(g, hx + 0.08, hy + 0.07, 0.045, cfg.eye); circle(g, hx + 0.09, hy + 0.07, 0.016, '#fff');
  legs(false, c);
}

function mantis(g, s) {
  const { t, tint, phase, moving, atk } = s, c = col(0x3f8a4a, 1, tint), cd = col(0x2c6036, 1, tint), blade = col(0xcfe86a, 1, tint);
  const L = lunge(atk), by = 0.62 + (moving ? Math.abs(Math.sin(phase * TAU * 2)) * 0.05 : Math.sin(t * 3) * 0.02), bx = L * 0.28;
  const legs = (back) => { for (const [hx, off] of [[0.16, 0], [-0.24, 0.5]]) { const [fx, fy] = moving ? gait(phase * 1.4 + off + (back ? 0.25 : 0), 0.24, 0.2) : [0, 0]; leg(g, bx + hx, by, hx * 2.4 + fx + (back ? -0.12 : 0.1), fy + 0.04, 0.5, 0.5, hx > 0 ? 1 : -1, 0.065, back ? cd : c); } };
  const arm = (back) => {
    const sw = atk < 0 ? Math.sin(t * 2.6 + (back ? 1 : 0)) * 0.05 : atk < 0.35 ? atk * 2.4 : atk < 0.5 ? 0.84 - (atk - 0.35) * 16 : Math.min(0, -1.56 + (atk - 0.5) * 3.4);
    const sx = bx + 0.34 - (back ? 0.1 : 0), sy = by + 0.42, a1 = 0.1 + sw * 0.6 + (back ? 0.15 : 0), ex = sx + Math.cos(a1) * 0.42, ey = sy + Math.sin(a1) * 0.42;
    line(g, sx, sy, ex, ey, 0.1, back ? cd : c);
    const a2 = 1.5 + sw * 1.3;
    poly(g, [ex, ey, ex + Math.cos(a2) * 0.36 + 0.06, ey + Math.sin(a2) * 0.36, ex + Math.cos(a2 - 0.35) * 0.7, ey + Math.sin(a2 - 0.35) * 0.7, ex + 0.1, ey + 0.02], back ? cd : blade, 0.045);
  };
  legs(true); arm(true);
  ellipse(g, bx - 0.42, by + 0.06 + Math.sin(t * 5) * 0.015, 0.46, 0.2, cd, 0.06, 0.22);
  line(g, bx - 0.1, by + 0.06, bx + 0.34, by + 0.5, 0.2, c);
  const hx = bx + 0.44, hy = by + 0.74;
  poly(g, [hx - 0.17, hy + 0.08, hx + 0.24, hy + 0.1, hx + 0.08, hy - 0.2], c, 0.06);
  ellipse(g, hx + 0.12, hy + 0.04, 0.08, 0.06, '#ffd23a', 0.03); ellipse(g, hx - 0.07, hy + 0.04, 0.06, 0.05, '#ffd23a', 0.03);
  for (const [dx, k] of [[-0.06, 1], [0.1, -1]]) strand(g, hx + dx, hy + 0.1, 1.9 - k * 0.3, 0.38, i => -0.15 + Math.sin(t * 6 + k - i * 3) * 0.07, 0.025, 0.012, cd, 4);
  legs(false); arm(false);
}

function larva(g, s) {
  const { t, tint, phase, moving, atk } = s, c = col(0x4a2466, 1, tint);
  const hop = moving ? Math.abs(Math.sin(phase * Math.PI * 2)) : 0, L = lunge(atk);
  const sq = moving ? 1 + (hop - 0.5) * 0.36 : 1 + Math.sin(t * 5) * 0.08 + Math.max(0, L) * 0.2;
  const y = 0.32 * sq + hop * 0.3, x = L * 0.35, rx = 0.34 / Math.sqrt(sq), ry = 0.32 * sq;
  poly(g, [x - rx * 0.6, y + ry * 0.6, x - rx * 0.7, y + ry + 0.22, x - rx * 0.15, y + ry * 0.9], '#e8dcc8', 0.05);
  poly(g, [x + rx * 0.2, y + ry * 0.9, x + rx * 0.75, y + ry + 0.2, x + rx * 0.7, y + ry * 0.6], '#e8dcc8', 0.05);
  for (const dx of [-0.16, 0.12]) ellipse(g, x + dx, y - ry * 0.95 + hop * -0.06, 0.08, 0.07, col(0x30143f, 1, tint), 0.04);
  ellipse(g, x, y, rx, ry, c, 0.065);
  ellipse(g, x - rx * 0.3, y + ry * 0.4, rx * 0.25, ry * 0.16, col(0x7a4aa0, 1, tint), 0, 0.5);
  for (const dx of [0.04, 0.22]) ellipse(g, x + dx, y + 0.06, 0.055, 0.075, '#ff4ac8', 0.025);
  line(g, x + 0.06, y - 0.1, x + 0.25, y - 0.09, atk >= 0 ? 0.09 : 0.035, '#ffb0e0', 0);
}

function soulless(g, s) {
  const { t, tint, atk, moving } = s, robe = col(0xe6e2da, 1, tint), robeD = col(0xbab4aa, 1, tint), skin = col(0xcfc8c0, 1, tint);
  const L = lunge(atk), f = Math.sin(t * 2.4) * 0.06 + 0.1, x = L * 0.4;
  const arm = (back) => {
    const a = atk < 0 ? -1.15 + Math.sin(t * 2 + (back ? 2 : 0)) * 0.12 : atk < 0.35 ? -1.15 + atk * 7 : atk < 0.5 ? 1.3 - (atk - 0.35) * 15 : -0.95 - (atk - 0.5) * 0.4;
    const sx = x + (back ? -0.14 : 0.12), sy = 1.55 + f, ex = sx + Math.cos(a) * 0.5, ey = sy + Math.sin(a) * 0.5, hx = ex + Math.cos(a + 0.5) * 0.5, hy = ey + Math.sin(a + 0.5) * 0.5;
    limb(g, [sx, sy], [ex, ey], [hx, hy], 0.14, 0.09, back ? robeD : robe, back ? robeD : skin);
    for (let i = -1; i <= 1; i++) line(g, hx, hy, hx + Math.cos(a + 0.6 + i * 0.4) * 0.22, hy + Math.sin(a + 0.6 + i * 0.4) * 0.22, 0.025, skin, 0.03);
  };
  arm(true);
  const wave = i => Math.sin(t * (moving ? 8 : 3) + i * 1.7) * 0.07 - (moving ? 0.12 : 0);
  poly(g, [x - 0.22, 1.66 + f, x + 0.2, 1.66 + f, x + 0.3, 1.0 + f, x + 0.34 + wave(0), 0.14 + f, x + 0.14, 0.32 + f, x + wave(1), 0.08 + f, x - 0.16, 0.3 + f, x - 0.4 + wave(2), 0.12 + f, x - 0.3, 1.0 + f], robe, 0.065);
  line(g, x - 0.22, 1.08 + f, x + 0.25, 1.06 + f, 0.1, col(0x201820, 1, tint), 0); line(g, x + 0.02, 1.05 + f, x + 0.06, 0.92 + f, 0.07, col(0xc02434, 1, tint), 0);
  g.lineWidth = 0.06; g.strokeStyle = col(0xe0b838, 1, tint); g.beginPath(); g.arc(x, 1.66 + f, 0.17, Math.PI + 0.15, -0.15); g.stroke();
  const hy = 2.03 + f + Math.sin(t * 1.3) * 0.03;
  ellipse(g, x + 0.03, hy, 0.19, 0.38, skin, 0.065);
  line(g, x + 0.02, hy + 0.05, x + 0.09, hy + 0.05, 0.035, OUT, 0); line(g, x + 0.14, hy + 0.05, x + 0.19, hy + 0.05, 0.035, OUT, 0);
  line(g, x + 0.1, hy - 0.17, x + 0.15, hy - 0.17, 0.02, OUT, 0);
  circle(g, x - 0.13, hy - 0.07 + Math.sin(t * 4) * 0.015, 0.045, '#e0303a', 0.02);
  arm(false);
}

function imp(g, s) {
  const { t, tint, atk } = s, c = col(0xff9fc4, 1, tint), cd = col(0xd8709c, 1, tint), wing = col(0x6a2048, 1, tint);
  const y = 1.05 + Math.sin(t * 3.4) * 0.09, x = lunge(atk) * 0.18, flap = Math.sin(t * 13) * 0.5;
  const w = (sx, k) => { const a = 2.5 + flap * k; poly(g, [x + sx, y + 0.08, x + sx + Math.cos(a) * 0.62, y + Math.sin(a) * 0.62, x + sx + Math.cos(a + 0.5) * 0.44, y + Math.sin(a + 0.5) * 0.44, x + sx + Math.cos(a + 0.75) * 0.52, y + Math.sin(a + 0.75) * 0.52, x + sx + Math.cos(a + 1.2) * 0.22, y - 0.02], wing, 0.05); };
  w(-0.02, 1);
  const tail = strand(g, x - 0.18, y - 0.22, Math.PI + 0.5, 0.55, k => -0.12 + Math.sin(t * 5 - k * 5) * 0.28, 0.07, 0.03, cd, 6);
  const e = tail[tail.length - 1]; poly(g, [e[0] - 0.1, e[1], e[0], e[1] + 0.09, e[0] + 0.02, e[1] - 0.07], wing, 0.03);
  for (const dx of [-0.08, 0.12]) ellipse(g, x + dx, y - 0.34 + Math.sin(t * 3.4 + dx * 9) * 0.02, 0.07, 0.09, cd, 0.045);
  ellipse(g, x, y - 0.12, 0.2, 0.22, c, 0.055); ellipse(g, x + 0.06, y - 0.15, 0.11, 0.14, col(0xffc8dc, 1, tint));
  circle(g, x + 0.05, y + 0.23, 0.29, c, 0.065);
  poly(g, [x - 0.14, y + 0.46, x - 0.2, y + 0.7, x - 0.01, y + 0.5], '#f0e4d0', 0.045); poly(g, [x + 0.18, y + 0.48, x + 0.32, y + 0.68, x + 0.3, y + 0.42], '#f0e4d0', 0.045);
  for (const dx of [0.1, 0.26]) { ellipse(g, x + dx, y + 0.25, 0.06, 0.085, '#ffd23a', 0.028); ellipse(g, x + dx + 0.01, y + 0.25, 0.018, 0.065, OUT); }
  ellipse(g, x + 0.18, y + 0.09, atk >= 0 ? 0.08 : 0.045, atk >= 0 ? 0.08 : 0.02, '#5a1430', 0.02);
  line(g, x + 0.14, y - 0.06, x + 0.3 + Math.max(0, lunge(atk)) * 0.2, y - 0.02, 0.09, c);
  w(0.06, 0.85);
}

export const BEASTS = { wolf: (g, s) => quadruped(g, s, { fur: 0x4a4e5c, plate: 0x9aa4b8, eye: '#ff3a3a' }), raksasa: (g, s) => quadruped(g, s, { fur: 0x363844, plate: 0xb0b8cc, eye: '#ff3a3a' }), abyssal: (g, s) => quadruped(g, s, { fur: 0x1c1018, plate: 0x5a1a2a, eye: '#ff2a2a', crack: '#ff2a3a' }), bear: (g, s) => quadruped(g, s, { fur: 0x2c2838, plate: 0x16131e, eye: '#ffc23a', crack: '#ff8a1a', heavy: true }), mantis, larva, soulless, imp };

// ------------------------------------------------------------ daftar tampilan
const agent = o => ({ ordoMask: true, hair: 'bob', hairColor: 0x1a171f, coat: 0x26242e, pants: 0x1a1820, accent: 0x545468, eye: 0xff3040, ...o });
const exec = (tint, hair) => agent({ accent: tint, eye: tint, hair, hairColor: tint, coatTail: 0.5, coat: 0x201e2a });
export const ENEMY_LOOKS = {
  agen: agent({}),
  elit: agent({ accent: 0xc8283c, eye: 0xffa020, coat: 0x321a26, scarf: 0xa81830 }),
  pemburu: { hair: 'slick', hairColor: 0xf0f4fc, eye: 0x20d8ff, coat: 0xe4e8f2, pants: 0xb8c0d2, accent: 0x20d8ff, skin: 0xf4e4dc, plate: 0xcfd8ea, coatTail: 0.55 },
  aoi: { hair: 'long', hairColor: 0x15121c, eye: 0x30e0f0, coat: 0x1e1c2c, pants: 0x14121c, accent: 0x30c0d8, female: true, scarf: 0x30c0d8 },
  hayato: { hair: 'spiky', hairColor: 0x4a141c, eye: 0xff3a4a, coat: 0x2c2240, pants: 0x181422, accent: 0x9a5aff, bulk: 1.28, coatTail: 0.65, scar: true },
  hayato50: { hair: 'spiky', hairColor: 0x7a1426, eye: 0xffd0ff, coat: 0x1c1430, pants: 0x120e1c, accent: 0xd05aff, bulk: 1.4, coatTail: 0.75, cape: 0x4a1a6a, scar: true, blackArm: true },
  ryoji: { hair: 'long', hairColor: 0xdcdcf4, eye: 0xb890ff, coat: 0x2a2246, pants: 0x181428, accent: 0xb890ff, coatTail: 0.8, cape: 0x3a2a66, bulk: 1.1 },
  kapten: { hair: 'slick', hairColor: 0xffffff, eye: 0x20d8ff, coat: 0xf0f2fa, pants: 0xc8cede, accent: 0xe0b838, skin: 0xf4e4dc, plate: 0xe0b838, cape: 0xe8ecf8, bulk: 1.15, coatTail: 0.7 },
  xriku: exec(0x3f7bff, 'spiky'), xsora: exec(0xa050e0, 'shaggy'), xkuro: exec(0x9090b0, 'slick'), xjiro: exec(0xe0c040, 'spiky'),
  mutan: { wolfHead: true, glow: 0xb040ff, hair: 'none', coat: 0x46325c, pants: 0x332644, accent: 0xd06aff, eye: 0xff3a6a, skin: 0x58406c, bulk: 1.65, claws: true, fist: 1.5, plate: 0x2c1c40, headK: 1.25 },
};
export const ENEMY_BEASTS = { serigala: 'wolf', raksasa: 'raksasa', abyssal: 'abyssal', juggernaut: 'bear', alpha: 'bear', mantis: 'mantis', larva: 'larva', tanpajiwa: 'soulless', jiwa: 'soulless' };
export const ENEMY_WEAPON = { elit: 'katana', pemburu: 'crossbow', kapten: 'crossbow', xkuro: 'blades' };

// senjata & ciri tiap anggota UPAE
export const HERO_GEAR = {
  staf: { style: 'pick', weapon: 'pick' },
  renji: { style: 'fist', look: { glove: 0xff8a2a }, fire: 0xff7a1a },
  qabu: { style: 'sword', weapon: 'sword', look: { coatTail: 0.62 } },
  kaito: { style: 'fist', weapon: 'iceblade', look: { scarf: 0x7fd4ff } },
  yuna: { style: 'fist', weapon: 'fan', look: { scarf: 0x45e0a0 } },
  genda: { style: 'fist', look: { fist: 1.75, glove: 0x9a7a52, plate: 0x6a5a38 } },
  takeru: { style: 'fist', look: { coatTail: 0.4 }, chain: true },
  rukno: { style: 'fist', weapon: 'kunai', look: { scarf: 0xd8303e } },
  riku: { style: 'fist', look: { glove: 0x3f7bff }, fire: 0x3f8bff },
  sora: { style: 'staff', weapon: 'staff', look: { coatTail: 0.5 } },
  kuro: { style: 'fist', weapon: 'blades', offhand: 'blades', look: { scarf: 0x5a4ac0 } },
  jiro: { style: 'fist', look: { fist: 1.3, glove: 0xffd84d } },
  iblis: { style: 'fist', beast: 'imp' },
  prajurit: { style: 'gun', weapon: 'rifle' },
  sato: { style: 'gun', weapon: 'pistol', look: { coatTail: 0.6 } },
  haruto: { style: 'fist', weapon: 'ball' },
  shiori: { style: 'fist', weapon: 'tablet' },
};
export const STAFF_LOOK = { hair: 'buzz', hairColor: 0x2c2018, eye: 0x503820, coat: 0x2a78b8, pants: 0x2c3850, accent: 0xffd23a, helmet: false, coatTail: 0 };

export { solve, strand, line, poly, circle, ellipse };
