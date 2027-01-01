// Potret anime 2D (kartu, cut-in jurus, dan dialog). Digambar dengan canvas.
// Urutan lapisan: rambut belakang -> leher -> badan -> wajah -> poni (rambut tidak menutupi leher).
import { HEROES } from './data.js';

const hex = n => '#' + n.toString(16).padStart(6, '0');
const mix = (n, t, k) => {
  const f = s => Math.round(((n >> s) & 255) * (1 - k) + ((t >> s) & 255) * k);
  return (f(16) << 16) | (f(8) << 8) | f(0);
};
const dark = (n, k = 0.35) => hex(mix(n, 0x000000, k));
const light = (n, k = 0.35) => hex(mix(n, 0xffffff, k));

const EXTRA = {
  aoi: { color: 0x30c0d8, look: { hair: 'bob', hairColor: 0x15131c, eye: 0x35d0e0, coat: 0x23222a, accent: 0x30c0d8, female: true, smirk: true } },
  hayato: { color: 0x8a5adc, look: { hair: 'spiky', hairColor: 0x2c1712, eye: 0xd04040, coat: 0x281a36, accent: 0x8a6acc, scarJaw: true, smirk: true } },
  ryoji: { color: 0xb890ff, look: { hair: 'long', hairColor: 0xc9cfe2, eye: 0xb890ff, coat: 0x2a2040, accent: 0xb890ff } },
  kuroda: { color: 0x8890a0, look: { hair: 'slick', hairColor: 0x8a8a92, eye: 0x505868, coat: 0x2a2e38, accent: 0x8a2030, glasses: true } },
  staf: { color: 0x3ab8e8, look: { hair: 'shaggy', hairColor: 0x2c2018, eye: 0x503820, coat: 0x2a78b8, accent: 0xffd23a, smile: true } },
  warga: { color: 0xffc070, look: { hair: 'bob', hairColor: 0x5a3a24, eye: 0x7a4a2a, coat: 0xd87850, accent: 0xfff0d0, female: true, smile: true } },
  exec: { color: 0x70708c, look: { hair: 'slick', hairColor: 0x121218, eye: 0xff4050, coat: 0x14141a, accent: 0xb0b4c0, ordoMask: true } },
};
const SPEAKER = { Renji: 'renji', Kaito: 'kaito', Yuna: 'yuna', Genda: 'genda', Takeru: 'takeru', Qabu: 'qabu', Rukno: 'rukno', Riku: 'riku', Sora: 'sora', Kuro: 'kuro', Jiro: 'jiro', Sato: 'sato', Haruto: 'haruto', Shiori: 'shiori', Aoi: 'aoi', Hayato: 'hayato', Ryoji: 'ryoji', Kuroda: 'kuroda', Warga: 'warga' };

const cache = new Map();

export function portraitURL(id) {
  if (!cache.has(id)) cache.set(id, paint(id).toDataURL('image/png'));
  return cache.get(id);
}
export const speakerURL = name => portraitURL(SPEAKER[name] || 'sistem');

function path(g, pts, close = true) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.length === 2) g.lineTo(p[0], p[1]);
    else if (p.length === 4) g.quadraticCurveTo(...p);
    else g.bezierCurveTo(...p);
  }
  if (close) g.closePath();
}
function shape(g, pts, fill, stroke, lw = 2.5) {
  path(g, pts);
  g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
}
function ell(g, x, y, rx, ry, fill, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = fill; g.fill(); }

function background(g, color) {
  const bg = g.createLinearGradient(0, 0, 0, 400);
  bg.addColorStop(0, dark(color, 0.55)); bg.addColorStop(0.55, dark(color, 0.75)); bg.addColorStop(1, '#090a12');
  g.fillStyle = bg; g.fillRect(0, 0, 300, 400);
  const glow = g.createRadialGradient(150, 170, 10, 150, 170, 230);
  glow.addColorStop(0, hex(color) + 'aa'); glow.addColorStop(1, hex(color) + '00');
  g.fillStyle = glow; g.fillRect(0, 0, 300, 400);
  g.strokeStyle = light(color, 0.5);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2 + (i % 3) * 0.05, r = 150 + (i * 37) % 60;
    g.globalAlpha = 0.08 + (i % 4) * 0.05; g.lineWidth = 1 + (i % 3);
    g.beginPath(); g.moveTo(150 + Math.cos(a) * r, 185 + Math.sin(a) * r); g.lineTo(150 + Math.cos(a) * 330, 185 + Math.sin(a) * 330); g.stroke();
  }
  g.globalAlpha = 1;
}

function backHair(g, L, fill, line) {
  switch (L.hair) {
    case 'long': shape(g, [[150, 60], [40, 62, 62, 200, 62, 220], [48, 330, 66, 396], [100, 370], [120, 400], [180, 400], [200, 370], [234, 396], [252, 330, 238, 220], [238, 200, 260, 62, 150, 60]], fill, line); break;
    case 'bob': shape(g, [[150, 66], [48, 66, 66, 190], [60, 244, 96, 268], [204, 268], [240, 244, 234, 190], [252, 66, 150, 66]], fill, line); break;
    case 'pony':
      shape(g, [[185, 88], [290, 40, 282, 180], [276, 260, 240, 320], [250, 240, 228, 200], [232, 130, 185, 110]], fill, line);
      shape(g, [[150, 72], [62, 76, 76, 220], [110, 240], [190, 240], [224, 220], [238, 76, 150, 72]], fill, line);
      break;
    case 'twin':
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
        const x = 150 + s * (74 + i * 4), y = 196 + i * 27;
        g.beginPath(); g.ellipse(x, y, 19 - i * 1.6, 20, s * 0.35, 0, 7); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = 2.5; g.stroke();
      }
      shape(g, [[150, 70], [60, 74, 78, 214], [222, 214], [240, 74, 150, 70]], fill, line);
      break;
    case 'tied':
      ell(g, 212, 92, 30, 28, fill); g.strokeStyle = line; g.lineWidth = 2.5; g.stroke();
      shape(g, [[150, 74], [66, 80, 74, 215], [96, 250], [110, 205], [190, 205], [208, 252], [228, 215], [236, 80, 150, 74]], fill, line);
      break;
    case 'shaggy': shape(g, [[150, 66], [54, 70, 70, 190], [56, 244], [88, 222], [84, 262], [120, 228], [180, 228], [216, 262], [212, 222], [244, 244], [230, 190], [246, 70, 150, 66]], fill, line); break;
    case 'messy': case 'spiky': shape(g, [[150, 66], [60, 72, 74, 180], [62, 222], [96, 206], [204, 206], [238, 222], [226, 180], [240, 72, 150, 66]], fill, line); break;
    default: break;
  }
}

function frontHair(g, L, fill, line, shine) {
  const cap = (bangs) => shape(g, bangs, fill, line);
  switch (L.hair) {
    case 'messy':
      cap([[80, 178], [64, 140], [46, 128], [72, 112], [56, 82], [92, 86], [90, 46], [124, 70], [148, 34], [166, 68], [208, 40], [206, 82], [248, 76], [228, 110], [256, 136], [228, 144], [220, 184], [206, 142], [190, 164], [184, 128], [164, 176], [156, 124], [130, 168], [128, 126], [104, 162], [102, 132]]);
      break;
    case 'spiky':
      cap([[82, 170], [62, 118], [80, 118], [54, 66], [96, 82], [92, 30], [128, 68], [150, 18], [170, 66], [212, 28], [204, 80], [250, 62], [222, 114], [238, 118], [218, 170], [204, 128], [184, 146], [172, 116], [148, 150], [134, 116], [114, 142], [98, 122]]);
      break;
    case 'shaggy':
      cap([[78, 206], [62, 140, 70, 104], [90, 54, 150, 52], [214, 52, 232, 104], [242, 150, 222, 208], [212, 150], [200, 178], [188, 130], [176, 170, 158, 180], [166, 128], [138, 186], [136, 130], [112, 176], [114, 128], [92, 168], [96, 136]]);
      break;
    case 'pony':
      cap([[78, 210], [60, 120, 90, 76], [120, 50, 170, 56], [236, 66, 228, 150], [224, 206], [212, 140], [196, 118, 170, 104], [176, 140, 150, 164], [150, 120], [128, 160, 98, 172], [110, 130], [92, 150, 88, 170]]);
      break;
    case 'bob':
      cap([[76, 222], [56, 110, 96, 74], [150, 44, 204, 74], [246, 110, 224, 222], [208, 150], [196, 140], [184, 154], [170, 138], [156, 156], [142, 140], [128, 156], [114, 140], [100, 154], [92, 150]]);
      break;
    case 'twin':
      cap([[80, 200], [62, 104, 100, 74], [150, 46, 200, 74], [238, 104, 220, 200], [210, 134], [182, 144, 156, 110], [158, 140, 148, 152], [146, 118], [120, 150, 96, 156]]);
      break;
    case 'long':
      cap([[84, 260], [62, 110, 96, 70], [150, 40, 204, 70], [238, 110, 216, 260], [208, 170], [192, 118, 156, 92], [150, 132, 118, 152], [120, 118], [96, 170]]);
      break;
    case 'tied':
      cap([[76, 216], [60, 118], [76, 96], [66, 76], [104, 74], [130, 48], [168, 60], [210, 58], [214, 88], [240, 100], [226, 132], [226, 196], [210, 138], [192, 154], [178, 112], [156, 164], [150, 110], [122, 150], [124, 110], [96, 158], [92, 204]]);
      break;
    case 'slick':
      cap([[84, 160], [68, 92, 110, 66], [160, 42, 210, 70], [236, 98, 218, 164], [208, 120], [186, 104], [170, 118], [156, 98], [120, 104], [98, 124]]);
      g.strokeStyle = line; g.lineWidth = 2;
      for (const [x, y] of [[118, 98], [142, 92], [172, 96]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 16, y - 34, x + 52, y - 20); g.stroke(); }
      break;
    case 'buzz':
      cap([[84, 150], [76, 82, 150, 74], [224, 82, 216, 150], [204, 112], [150, 100], [96, 112]]);
      break;
  }
  // kilau rambut
  g.strokeStyle = shine; g.lineWidth = 6; g.lineCap = 'round'; g.globalAlpha = 0.55;
  for (const [a, b] of [[3.55, 3.95], [4.1, 4.45], [4.62, 4.72]]) { g.beginPath(); g.ellipse(152, 150, 68, 64, 0, a, b); g.stroke(); }
  g.globalAlpha = 1;
}

function eyes(g, L) {
  const fem = L.female, col = L.eye;
  for (const s of [-1, 1]) {
    const x = 150 + s * 32, y = 180;
    const w = fem ? 20 : 19, h = fem ? 18 : 12.5;
    const outline = [[x - s * w * 0.9, y - h * 0.15], [x - s * w * 0.4, y - h * 1.15, x + s * w * 0.8, y - h * 1.0, x + s * w, y - h * 0.45], [x + s * w * 0.75, y + h * 0.85, x + s * w * 0.2, y + h * 0.9], [x - s * w * 0.7, y + h * 0.8, x - s * w * 0.9, y - h * 0.15]];
    g.save();
    path(g, outline); g.fillStyle = '#fbfbff'; g.fill(); g.clip();
    const ir = g.createLinearGradient(0, y - h, 0, y + h);
    ir.addColorStop(0, dark(col, 0.75)); ir.addColorStop(0.55, hex(col)); ir.addColorStop(1, light(col, 0.6));
    ell(g, x, y + 1, w * 0.56, h * 1.12, ir);
    ell(g, x, y, w * 0.22, h * 0.52, dark(col, 0.85));
    ell(g, x - 4.5, y - h * 0.42, 4.4, 4.6, '#fff');
    ell(g, x + 4.5, y + h * 0.45, 2.2, 2.2, '#ffffffcc');
    g.fillStyle = 'rgba(30,20,50,.28)'; g.fillRect(x - w - 2, y - h * 1.3, w * 2 + 4, h * 0.6);
    g.restore();
    g.strokeStyle = '#15101c'; g.lineCap = 'round';
    g.lineWidth = fem ? 6 : 5;
    g.beginPath(); g.moveTo(x - s * w, y - h * 0.1); g.bezierCurveTo(x - s * w * 0.4, y - h * 1.18, x + s * w * 0.8, y - h * 1.05, x + s * (w + 3), y - h * 0.45); g.stroke();
    if (fem) {
      g.lineWidth = 3;
      for (const [dx, dy, ex, ey] of [[w, -h * 0.5, w + 9, -h * 0.75], [w * 0.75, -h * 0.85, w + 5, -h * 1.3]]) { g.beginPath(); g.moveTo(x + s * dx, y + dy); g.lineTo(x + s * ex, y + ey); g.stroke(); }
    }
    g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x - s * w * 0.35, y + h * 0.92); g.lineTo(x + s * w * 0.6, y + h * 0.75); g.stroke();
    // alis
    g.strokeStyle = dark(L.hairColor, 0.45); g.lineWidth = fem ? 3 : 5;
    const angry = fem || L.smile ? 0 : 7;
    g.beginPath(); g.moveTo(x - s * 19, y - h - 13 + angry); g.quadraticCurveTo(x, y - h - 20 + angry * 0.3, x + s * 20, y - h - 17); g.stroke();
  }
}

function impPortrait(g, L) {
  for (const s of [-1, 1]) {
    shape(g, [[150 + s * 60, 250], [150 + s * 150, 130], [150 + s * 128, 210], [150 + s * 146, 232], [150 + s * 112, 244], [150 + s * 122, 280], [150 + s * 70, 286]], '#6a1f4a', '#2a0818');
    shape(g, [[150 + s * 46, 122], [150 + s * 108, 60, 150 + s * 84, 30], [150 + s * 66, 80, 150 + s * 20, 104]], '#f2e6d2', '#3a1a10');
  }
  shape(g, [[95, 300], [150, 268, 205, 300], [225, 400], [75, 400]], '#d86a98', '#3a0820');
  ell(g, 150, 185, 92, 86, hex(L.skin)); g.strokeStyle = '#6a1838'; g.lineWidth = 3; g.stroke();
  for (const s of [-1, 1]) {
    const x = 150 + s * 36;
    ell(g, x, 188, 25, 29, '#2a0a14'); ell(g, x, 189, 20, 24, hex(L.eye)); ell(g, x, 190, 5, 18, '#2a0a14');
    ell(g, x - 7, 176, 7, 8, '#fff'); ell(g, x + 7, 200, 3, 3, '#fff');
    ell(g, 150 + s * 64, 222, 16, 8, '#ff5a8a88');
  }
  shape(g, [[126, 228], [150, 262, 174, 228]], '#5a0a20', '#3a0010');
  shape(g, [[132, 231], [138, 242], [143, 232]], '#fff'); shape(g, [[157, 232], [162, 242], [168, 231]], '#fff');
  shape(g, [[150, 60], [128, 104], [150, 96], [172, 108], [166, 82]], '#8a2458', '#3a0820');
}

function paint(id) {
  const c = document.createElement('canvas');
  c.width = 300; c.height = 400;
  const g = c.getContext('2d');
  if (id === 'sistem') {
    background(g, 0x3fd8ff);
    g.strokeStyle = '#7fe8ff'; g.lineWidth = 3; g.strokeRect(45, 95, 210, 180);
    g.fillStyle = '#0b2b3ccc'; g.fillRect(45, 95, 210, 180);
    g.fillStyle = '#bff4ff'; g.font = 'bold 110px sans-serif'; g.textAlign = 'center'; g.fillText('!', 150, 225);
    return c;
  }
  const def = HEROES[id] || EXTRA[id] || EXTRA.warga;
  const L = def.look;
  background(g, def.color);
  if (L.imp) { impPortrait(g, L); return c; }

  const hair = hex(L.hairColor), line = dark(L.hairColor, 0.65), shine = light(L.hairColor, 0.6);
  const skin = '#ffd9bd', shade = '#eab196', skinLine = '#7a4438';
  if (L.sword) { g.save(); g.translate(240, 250); g.rotate(0.5); shape(g, [[-13, -190], [0, -215], [13, -190], [13, 90], [-13, 90]], '#191a20', '#8a90a0'); g.fillStyle = '#d8d0c0'; g.fillRect(-9, 90, 18, 60); g.restore(); }
  backHair(g, L, dark(L.hairColor, 0.18), line);

  // leher
  const nw = L.bulk ? 32 : L.female ? 19 : 25;
  shape(g, [[150 - nw, 218], [150 - nw, 290], [150 + nw, 290], [150 + nw, 218]], skin, skinLine);
  shape(g, [[150 - nw + 1, 228], [150, 268, 150 + nw - 1, 228], [150 + nw - 1, 252], [150, 282, 150 - nw + 1, 252]], shade);

  // badan
  const bw = L.bulk ? 150 : L.female ? 104 : 128;
  shape(g, [[150 - nw - 4, 274], [150 - bw * 0.72, 290, 150 - bw, 330], [150 - bw - 10, 400], [150 + bw + 10, 400], [150 + bw, 330], [150 + bw * 0.72, 290, 150 + nw + 4, 274], [150, 310]], hex(L.coat), dark(L.coat, 0.65), 3);
  shape(g, [[150 + 30, 292], [150 + bw * 0.75, 300, 150 + bw, 336], [150 + bw + 8, 400], [196, 400]], dark(L.coat, 0.22));
  shape(g, [[150 - nw - 4, 272], [150, 312], [150 - 16, 340], [150 - nw - 30, 288]], light(L.coat, 0.14), dark(L.coat, 0.65));
  shape(g, [[150 + nw + 4, 272], [150, 312], [150 + 16, 340], [150 + nw + 30, 288]], light(L.coat, 0.14), dark(L.coat, 0.65));
  shape(g, [[143, 310], [157, 310], [163, 400], [137, 400]], hex(L.accent), dark(L.accent, 0.5));

  // telinga & wajah
  for (const s of [-1, 1]) { ell(g, 150 + s * 68, 188, 11, 18, skin); g.strokeStyle = skinLine; g.lineWidth = 2; g.stroke(); }
  const jaw = L.bulk ? 30 : 12;
  const face = [[150, 88], [224, 90, 218, 176], [214, 214, 190, 234], [150 + jaw, 262], [150, 268, 150 - jaw, 262], [110, 234], [86, 214, 82, 176], [76, 90, 150, 88]];
  shape(g, face, skin, skinLine);
  g.save(); path(g, face); g.clip();
  g.fillStyle = shade;
  path(g, [[80, 90], [220, 90], [220, 160], [190, 150], [165, 168], [140, 148], [115, 166], [80, 150]]); g.fill();
  path(g, [[220, 150], [204, 200, 196, 226], [168, 262], [230, 250]]); g.fill();
  g.restore();

  eyes(g, L);
  g.strokeStyle = skinLine; g.lineWidth = 2.5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(153, 203); g.lineTo(148, 213); g.lineTo(153, 214); g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  if (L.smirk) { g.moveTo(134, 235); g.quadraticCurveTo(152, 242, 170, 227); }
  else if (L.smile || L.female) { g.moveTo(135, 231); g.quadraticCurveTo(150, 244, 165, 231); }
  else { g.moveTo(136, 235); g.quadraticCurveTo(150, 232, 165, 234); }
  g.stroke();
  if (L.female) for (const s of [-1, 1]) ell(g, 150 + s * 46, 209, 13, 6, '#ff7a8a55');

  if (L.scar) { g.strokeStyle = '#b05a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(190, 150); g.lineTo(175, 216); g.stroke(); }
  if (L.scarJaw) { g.fillStyle = '#b8644ecc'; path(g, [[84, 196], [110, 214], [104, 230], [128, 250], [108, 244], [90, 222]]); g.fill(); }
  if (L.glasses) {
    g.strokeStyle = '#1a1a24'; g.lineWidth = 3.5; g.fillStyle = '#bfe8ff33';
    for (const x of [118, 182]) { g.beginPath(); g.roundRect(x - 27, 162, 54, 38, 10); g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo(145, 176); g.lineTo(155, 176); g.stroke();
    g.strokeStyle = '#ffffffaa'; g.lineWidth = 3; g.beginPath(); g.moveTo(100, 188); g.lineTo(116, 168); g.stroke();
  }
  if (L.mouthMask || L.ninja) {
    shape(g, [[84, 206], [150, 196, 216, 206], [206, 238, 176, 258], [150, 280, 124, 258], [94, 238, 84, 206]], L.ninja ? hex(L.accent) : '#1c1c26', '#000');
    if (L.ninja) shape(g, [[200, 252], [270, 286], [252, 300], [276, 330], [210, 300]], hex(L.accent), dark(L.accent, 0.5));
  }
  if (L.ordoMask) {
    shape(g, [[84, 150], [150, 132, 216, 150], [210, 222, 150, 262], [90, 222, 84, 150]], '#c9ccd6', '#15151c', 3);
    shape(g, [[150, 134], [166, 180], [150, 262], [134, 180]], '#16161e');
    for (const s of [-1, 1]) shape(g, [[150 + s * 16, 172], [150 + s * 52, 164], [150 + s * 40, 188], [150 + s * 20, 186]], hex(L.eye), '#000');
  }
  if (L.lolli) {
    g.strokeStyle = '#f4efe6'; g.lineWidth = 5; g.beginPath(); g.moveTo(160, 234); g.lineTo(198, 250); g.stroke();
    ell(g, 204, 253, 13, 13, '#ff5a7a'); ell(g, 200, 249, 4, 4, '#ffd0da');
  }

  frontHair(g, L, hair, line, shine);

  if (L.helmet) {
    shape(g, [[68, 150], [62, 56, 150, 50], [238, 56, 232, 150], [214, 132], [150, 122], [86, 132]], '#5c6a3a', '#1e2410', 3);
    g.fillStyle = '#c9d68a'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('UPAE', 150, 104);
  }
  if (L.ninja) {
    shape(g, [[78, 128], [150, 112, 222, 128], [222, 150], [150, 136, 78, 150]], hex(L.accent), '#300');
    shape(g, [[128, 120], [172, 120], [170, 140], [130, 140]], '#b8c0cc', '#333');
  }
  // bayangan bawah
  const v = g.createLinearGradient(0, 300, 0, 400);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
  g.fillStyle = v; g.fillRect(0, 300, 300, 100);
  return c;
}
