'use strict';
// Dunia: medan, jalan desa dengan tanjakan, rumah panggung, teras sawah, pepohonan.
const BX = -150, BZ = -520, BW = 480, BD = 600;            // batas medan (meter)
// dua hamparan sawah kerja; 'bidang' = kemiringan tanah di sekitarnya
const BLOK = [{ x0: 94, x1: 178, z0: -341, z1: -271, bidang: (x, z) => 16.45 - (z + 331) * .047 }, { x0: -30, x1: 32, z0: -288, z1: -226, bidang: x => 26 - (x + 23) * .109 }];
const jarakBlok = (b, x, z) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1)), diBlok = (x, z, m = 0) => BLOK.some(b => jarakBlok(b, x, z) <= m);
const RUMAH = { x: 0, z: -6 };
const PONDOK = { x: 122, z: -331.5, y: 16.4, r: -1.35 }, PONDOK2 = { x: -19.5, z: -228.2, y: 25, r: Math.PI };
const MASUK = [[96.4, -349.5, 17.35], [99, -343.5, 17], [103.9, -334.6, 16.42]];   // jalan tanah dari jalan raya ke petak 1
const MASUK2 = [[-43.4, -259, 27.2], [-36, -258, 26.7], [-26.5, -256, 26.05]];   // jalan masuk sawah bukit
const TITIK = [[-60, 18, .2], [0, 18, 0], [58, 13, .4], [110, -13, 1.6], [143, -65, 3.2], [130, -123, 6.5], [78, -156, 13], [26, -176, 21.5],
  [-26, -208, 26.6], [-45, -260, 27.3], [-13, -312, 24], [52, -331, 19.5], [110, -351, 17], [169, -377, 17.5], [240, -420, 21]];
const TERAS = .75;
const waktu = { value: 0 };
const dunia = { T: {}, siap: false };

/* ---------- Jalan ---------- */
const jalan = { p: [], n: 0, len: 0 };
(() => {
  const c = new THREE.CatmullRomCurve3(TITIK.map(t => V3(t[0], t[2], t[1])), false, 'centripetal');
  c.arcLengthDivisions = 1200; jalan.len = c.getLength(); jalan.n = Math.ceil(jalan.len / 2);
  const q = c.getSpacedPoints(jalan.n);
  q.forEach((v, i) => {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(jalan.n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z);
    jalan.p.push({ x: v.x, y: v.y, z: v.z, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l, s: i * jalan.len / jalan.n });
  });
})();
// Titik jalan terdekat: jarak, tinggi, sisi (+ kanan arah datang / selatan di sawah), jarak tempuh.
function dekatJalan(x, z, hint = -1) {
  const P = jalan.p; let b = 0, m = 1e9, i0 = 0, i1 = P.length, st = 4;
  if (hint >= 0) { i0 = Math.max(0, hint - 12); i1 = Math.min(P.length, hint + 13); st = 1; }
  for (let i = i0; i < i1; i += st) { const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < m) { m = d; b = i; } }
  if (hint < 0) for (let i = Math.max(0, b - 4); i <= Math.min(P.length - 1, b + 4); i++) { const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < m) { m = d; b = i; } }
  const A = P[b], t = (x - A.x) * A.tx + (z - A.z) * A.tz, B = P[clamp(b + Math.sign(t), 0, P.length - 1)], f = clamp(Math.abs(t) / 2);
  const c = A.tx * (z - A.z) - A.tz * (x - A.x);
  return { i: b, d: Math.abs(c) + (b === 0 || b === P.length - 1 ? Math.max(0, Math.abs(t) - 2) : 0), y: lerp(A.y, B.y, f), sisi: Math.sign(c), s: A.s + t, tx: A.tx, tz: A.tz };
}

/* ---------- Tinggi medan ---------- */
const SUNGAI = { i: 0 };
const grid = { h: null, d: null, W: BW + 1, H: BD + 1 };
function bobotTeras(x, z, d) {
  const e = Math.hypot((x - 116) / 96, (z + 326) / 104);
  return smooth(1, .86, e) * smooth(5.5, 9, d);
}
const dasarTeras = (x, z, d, y, sisi) => y + (sisi < 0 ? (d - 5) * .125 : -(d - 5) * .052) + (fbm(x * .024 + 5, z * .03, 2) - .5) * 3.2;
function bikinTinggi() {
  const { W, H } = grid, K = 4, cw = BW / K + 1, ch = BD / K + 1, P = jalan.p;
  const hj = new Float32Array(cw * ch), dj = new Float32Array(cw * ch), sj = new Float32Array(cw * ch);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const x = BX + i * K, z = BZ + j * K; let a = 0, b = 0, m = 1e9, k = 0;
    for (let q = 0; q < P.length; q += 3) { const d = (P[q].x - x) ** 2 + (P[q].z - z) ** 2, w = 1 / (d * d + 30); a += w * P[q].y; b += w; if (d < m) { m = d; k = q; } }
    const o = j * cw + i, A = P[k]; hj[o] = a / b; dj[o] = Math.sqrt(m); sj[o] = Math.sign(A.tx * (z - A.z) - A.tz * (x - A.x));
  }
  const bil = (g, x, z) => {
    const u = clamp((x - BX) / K, 0, cw - 1.001), v = clamp((z - BZ) / K, 0, ch - 1.001), i = u | 0, j = v | 0, f = u - i, t = v - j, o = j * cw + i;
    return lerp(lerp(g[o], g[o + 1], f), lerp(g[o + cw], g[o + cw + 1], f), t);
  };
  // jembatan di dataran rendah
  let bi = 0, bm = 1e9; P.forEach((p, i) => { const d = Math.hypot(p.x - 130, p.z + 38); if (d < bm) { bm = d; bi = i; } });
  Object.assign(SUNGAI, { i: bi, x: P[bi].x, z: P[bi].z, tx: P[bi].tx, tz: P[bi].tz, y: P[bi].y - 1.55 });
  grid.h = new Float32Array(W * H); grid.d = new Float32Array(W * H); grid.w = new Float32Array(W * H); grid.f = new Float32Array(W * H).fill(-1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = BX + i, z = BZ + j, o = j * W + i; let d = bil(dj, x, z), y = bil(hj, x, z), s = sj[clamp(Math.round(j / K), 0, ch - 1) * cw + clamp(Math.round(i / K), 0, cw - 1)];
    if (d < 20) { const r = dekatJalan(x, z); d = r.d; s = r.sisi; y = lerp(r.y, y, smooth(3, 18, d)); }
    let h = y - .05 + (fbm(x * .06, z * .06, 3) - .5) * 1.7 * smooth(3, 15, d);
    h -= .16 * smooth(2.2, 3.4, d) * smooth(6, 4, d);                                        // parit tepi jalan
    h += smooth(20, 135, d) * (6 + 46 * fbm(x * .012 + 3, z * .012 - 7, 4)) * (1 - .8 * smooth(.95, .6, Math.hypot((x - 112) / 92, (z + 338) / 88))) * (1 - .93 * smooth(1.05, .55, Math.hypot((x - 165) / 130, (z + 238) / 92)));
    const tw = bobotTeras(x, z, d);
    if (tw > 0) {
      const k = dasarTeras(x, z, d, y, s) / TERAS, f = k - Math.floor(k);
      const ht = (Math.floor(k) + smooth(.84, 1, f)) * TERAS + .17 * smooth(.14, .05, f) * smooth(0, .02, f);
      h = lerp(h, ht, tw); grid.f[o] = tw > .9 ? f : -1;
    }
    for (const b of BLOK) { const q = smooth(26, 3, jarakBlok(b, x, z)) * smooth(3, 11, d); if (q > 0) { h = lerp(h, b.bidang(x, z) + (fbm(x * .07, z * .07, 2) - .5) * 1.2, q); if (q > .15) grid.f[o] = q > .97 || b === BLOK[1] ? -1 : grid.f[o]; } }
    const rs = Math.abs((x - SUNGAI.x) * SUNGAI.tx + (z - SUNGAI.z) * SUNGAI.tz), rl = Math.abs(-(x - SUNGAI.x) * SUNGAI.tz + (z - SUNGAI.z) * SUNGAI.tx);
    if (rs < 16 && rl < 130) h = Math.min(h, lerp(SUNGAI.y - .35, h, smooth(1.8, 6 + rl * .04, rs)));
    const mk = masukDi(x, z); if (mk.d < 3.4) h = lerp(mk.y, h, smooth(1.5, 3.4, mk.d)); if (mk.d < 2.5) grid.f[o] = -1;
    const r0 = Math.hypot(x - RUMAH.x, (z + 2) * 1.05);
    h = lerp(0, h, smooth(15, 25, r0)) + (r0 < 20 && d > 3 ? (noise(x * .7, z * .7) - .5) * .05 : 0);
    grid.h[o] = h; grid.d[o] = d; grid.w[o] = tw;
  }
}
function masukDi(x, z) { const a = jalurMasuk(x, z), b = jalurMasuk(x, z, MASUK2); return a.d < b.d ? a : b; }
function jalurMasuk(x, z, Q = MASUK) {
  let b = { d: 1e9, y: 0 };
  for (let i = 0; i < Q.length - 1; i++) { const A = Q[i], B = Q[i + 1], dx = B[0] - A[0], dz = B[1] - A[1], t = clamp(((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - A[0] - dx * t, z - A[1] - dz * t); if (d < b.d) b = { d, y: lerp(A[2], B[2], t) }; }
  return b;
}
function gridH(x, z, g = grid.h) {
  const u = clamp(x - BX, 0, BW - .001), v = clamp(z - BZ, 0, BD - .001), i = u | 0, j = v | 0, f = u - i, t = v - j, o = j * grid.W + i;
  return lerp(lerp(g[o], g[o + 1], f), lerp(g[o + grid.W], g[o + grid.W + 1], f), t);
}
function tinggi(x, z) {
  if (sawah.siap && diBlok(x, z)) return sawah.tinggi(x, z);
  const h = gridH(x, z);
  if (gridH(x, z, grid.d) < 4) { const r = dekatJalan(x, z); if (r.d < 2.3) return lerp(r.y, h, smooth(1.9, 2.3, r.d)); }
  return h;
}

/* ---------- Bahan ---------- */
function bahanTanah(T) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    s.uniforms.tG = { value: T.rumput }; s.uniforms.tS = { value: T.tanah };
    s.vertexShader = 'attribute float aS; varying float vS; varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS=aS; vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = 'uniform sampler2D tG,tS; varying float vS; varying vec3 vW;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec3 g1=texture2D(tG,vW.xz*.27).rgb, g2=texture2D(tG,vW.zx*.043).rgb, so=texture2D(tS,vW.xz*.33).rgb;
      float k=smoothstep(.3,.7,vS+(g1.g-.32)*.9);
      float l1=dot(g1,vec3(.3,.6,.1)), l2=dot(g2,vec3(.3,.6,.1));
      vec3 gr=mix(l1*vec3(1.08,1.,.72),g1,.35)*(.5+l2*2.6)*vec3(1.62,1.72,1.2);
      diffuseColor.rgb*=mix(gr,so*2.5,k);`);
  };
  return m;
}
function goyang(m, kuat) {
  m.alphaToCoverage = true; m.customProgramCacheKey = () => 'goyang' + kuat;   // tanpa ini dua bahan memakai kuat goyang yang sama
  m.onBeforeCompile = s => {
    s.uniforms.uT = waktu;
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.16,.17,.07);');
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 ip=instanceMatrix[3].xyz; float gy=position.y*position.y*${kuat};
      float w1=sin(uT*1.7+ip.x*.21+ip.z*.17)+.5*sin(uT*3.9+ip.x*.9+position.x*2.);
      transformed.x+=w1*gy; transformed.z+=w1*gy*.6;
      #endif`);
  };
  return m;
}

/* ---------- Atlas daun (digambar sekali di kanvas) ---------- */
const AT = { daun: [0, 0, .5, .5], pelepah: [.5, 0, .5, .25], pisang: [.5, .25, .5, .125], kulit: [.5, .375, .25, .125], pohon: [0, .5, .5, .5], rumput: [.5, .5, .25, .25], padi: [.75, .5, .25, .25], padiKuning: [.5, .75, .25, .25], bambu: [.75, .75, .25, .25], jerami: [.75, .375, .25, .125] };
function bikinAtlas() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true }), R = acak(5), hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
  const daun = (x, y, a, p, l, h, s, t) => {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = hsl(h, s, t); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(p * .45, -l, p, 0); g.quadraticCurveTo(p * .45, l, 0, 0); g.fill();
    g.strokeStyle = hsl(h, s, t + 9, .55); g.lineWidth = 1; g.beginPath(); g.moveTo(2, 0); g.lineTo(p * .92, 0); g.stroke(); g.restore();
  };
  const blok = (k, f) => { const [x, y, w, h] = AT[k]; g.save(); g.beginPath(); g.rect(x * N + 2, y * N + 2, w * N - 4, h * N - 4); g.clip(); g.translate(x * N, y * N); f(w * N, h * N); g.restore(); };
  blok('daun', (w, h) => {
    for (let i = 0; i < 560; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 222, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r, t = 13 + i / 560 * 19 + R() * 8; daun(x, y, a + (R() - .5) * 2.4, 19 + R() * 17, 5 + R() * 3.4, 74 + R() * 24, 34 + R() * 16, t); }
  });
  blok('pelepah', (w, h) => {
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 58; i++) { const t = i / 58, x = 14 + t * (w - 50), L = h * (.43 + R() * .06) * Math.sin(Math.PI * (.14 + t * .8)) + 8; g.strokeStyle = hsl(70 + R() * 18, 34 + R() * 14, 24 + R() * 17); g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + L * .28, h / 2 + s * L * .55, x + L * .62, h / 2 + s * L * .98); g.stroke(); }
    g.strokeStyle = hsl(62, 42, 42); g.lineWidth = 6; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w - 24, h / 2); g.stroke();
  });
  blok('pisang', (w, h) => {
    g.fillStyle = hsl(88, 52, 33); g.beginPath(); g.moveTo(4, h / 2); g.bezierCurveTo(w * .15, -h * .12, w * .8, -h * .05, w - 8, h / 2); g.bezierCurveTo(w * .8, h * 1.05, w * .15, h * 1.12, 4, h / 2); g.fill();
    for (let i = 0; i < 74; i++) { const x = 20 + i / 74 * (w - 50); g.strokeStyle = hsl(84 + R() * 12, 50, 27 + R() * 17, .6); g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 20, h / 2 + s * h / 2); g.stroke(); } }
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 13; i++) { const x = 60 + R() * (w - 120), s = R() < .5 ? -1 : 1; g.beginPath(); g.moveTo(x, h / 2 + s * h * (.1 + R() * .2)); g.lineTo(x + 16, h / 2 + s * h * .6); g.lineTo(x + 25, h / 2 + s * h * .6); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = hsl(66, 48, 55); g.lineWidth = 5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w - 12, h / 2); g.stroke();
  });
  blok('kulit', (w, h) => { g.fillStyle = hsl(32, 16, 38); g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = hsl(30 + R() * 12, 14, 22 + R() * 32, .5); g.fillRect(R() * w, R() * h, 3 + R() * 30, 2 + R() * 3); } });
  blok('pohon', (w, h) => {
    g.strokeStyle = hsl(30, 18, 26); g.lineWidth = 15; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2 + 5, h * .5); g.stroke();
    const B = [...Array(15)].map(() => [w * (.25 + R() * .5), h * (.14 + R() * .46), 55 + R() * 48]).sort((a, b) => b[1] - a[1]);
    for (const [bx, by, br] of B) for (let i = 0; i < 120; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * br, x = bx + Math.cos(a) * r, y = by + Math.sin(a) * r * .8; daun(x, y, R() * 6.28, 12 + R() * 12, 5, 82 + R() * 26, 38 + R() * 16, 15 + (1 - (y - by + br) / (2 * br)) * 24 + R() * 6); }
  });
  const helai = (w, h, n, hu, sa, li, tebal, malai) => {
    for (let i = 0; i < n; i++) {
      const t = i / n, x = w * (.5 + (R() - .5) * .28), b = (R() - .5) * w * .86, H = h * (.62 + R() * .34);
      const gr = g.createLinearGradient(0, h, 0, h - H); gr.addColorStop(0, hsl(hu - 8, sa - 12, li * .5)); gr.addColorStop(1, hsl(hu + R() * 10, sa, li + R() * 13 + t * 6));
      g.strokeStyle = gr; g.lineWidth = tebal; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + b * .12, h - H * .8, x + b, h - H + Math.abs(b) * .28); g.stroke();
      if (malai && i % 2) { g.fillStyle = hsl(41 + R() * 7, 66, 47 + R() * 13); for (let k = 0; k < 13; k++) { const u = k / 13; g.beginPath(); g.ellipse(x + b * (.72 + u * .34), h - H + Math.abs(b) * .28 + u * 26 + (R() - .5) * 7, 4.4, 2.6, 1, 0, 7); g.fill(); } }
    }
  };
  blok('rumput', (w, h) => helai(w, h, 46, 82, 42, 32, 4.5)); blok('padi', (w, h) => helai(w, h, 54, 86, 56, 35, 4.2)); blok('padiKuning', (w, h) => helai(w, h, 48, 58, 54, 40, 4.2, true));
  blok('jerami', (w, h) => { for (let i = 0; i < 60; i++) { const x = w * (.12 + R() * .76), H = h * (.35 + R() * .6); g.strokeStyle = hsl(38 + R() * 12, 42 + R() * 14, 38 + R() * 26); g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, h); g.lineTo(x + (R() - .5) * 40, h - H); g.stroke(); } });
  blok('bambu', (w, h) => { for (let i = 0; i < 230; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 110; daun(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 1.2 + R() * 1.4, 24 + R() * 16, 3.6, 76 + R() * 18, 42, 24 + R() * 24); } });
  // DataTexture supaya tepi transparan tetap hijau (tidak ada pinggiran hitam)
  const d = g.getImageData(0, 0, N, N).data, u = new Uint8Array(d.length);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, a = d[i + 3], j = ((N - 1 - y) * N + x) * 4;
    if (a > 8) { u[j] = d[i]; u[j + 1] = d[i + 1]; u[j + 2] = d[i + 2]; } else { u[j] = 62; u[j + 1] = 82; u[j + 2] = 32; }
    u[j + 3] = a;
  }
  const t = new THREE.DataTexture(u, N, N); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const auv = (k, u, v) => { const a = AT[k]; return [a[0] + a[2] * clamp(u, .012, .988), 1 - (a[1] + a[3] * (1 - clamp(v, .012, .988)))]; };
// Kumpulan segiempat dengan normal & warna bebas untuk tumbuhan.
class Daun {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(p, n, k, u, v, c) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(...auv(k, u, v)); this.c.push(c, c, c); return this.p.length / 3 - 1; }
  kartu(k, o, X, Y, n, c0 = 1, c1 = c0) {
    const P = (a, b) => o.clone().addScaledVector(X, a).addScaledVector(Y, b);
    const a = this.v(P(-.5, 0), n, k, 0, 0, c0), b = this.v(P(.5, 0), n, k, 1, 0, c0), c = this.v(P(.5, 1), n, k, 1, 1, c1), d = this.v(P(-.5, 1), n, k, 0, 1, c1);
    this.i.push(a, b, c, a, c, d);
  }
  // Pita melengkung (pelepah kelapa, daun pisang)
  pita(k, o, yaw, naik, L, w, seg, jatuh, c, lipat = .35) {
    const dir = V3(Math.cos(yaw), 0, Math.sin(yaw)), sd = V3(-dir.z, 0, dir.x); let p = o.clone(), e = naik, pr = null;
    for (let s = 0; s <= seg; s++) {
      const t = s / seg, n = V3(-Math.sin(e) * dir.x, Math.cos(e), -Math.sin(e) * dir.z).add(V3(0, .5, 0)).normalize(), q = c * (.75 + t * .35);
      const lb = w * (1 - lipat * .35), tr = w * lipat * (.45 + t * .3), a = this.v(p.clone().addScaledVector(sd, lb / 2).add(V3(0, -tr, 0)), n.clone().addScaledVector(sd, .5).normalize(), k, t, 0, q), m = this.v(p, n, k, t, .5, q), b = this.v(p.clone().addScaledVector(sd, -lb / 2).add(V3(0, -tr, 0)), n.clone().addScaledVector(sd, -.5).normalize(), k, t, 1, q);
      if (pr) this.i.push(pr[0], a, m, pr[0], m, pr[1], pr[1], m, b, pr[1], b, pr[2]);
      pr = [a, m, b]; p = p.clone().addScaledVector(dir, Math.cos(e) * L / seg).add(V3(0, Math.sin(e) * L / seg, 0)); e -= jatuh / seg;
    }
  }
  batang(pts, r0, r1, seg = 6, c = 1) {
    if (pts.length > 2 && seg > 5) pts = new THREE.CatmullRomCurve3(pts).getPoints(8);
    let pr = null; pts.forEach((p, s) => {
      const t = s / (pts.length - 1), r = lerp(r0, r1, t), row = [];
      for (let i = 0; i <= seg; i++) { const a = i / seg * 6.283, n = V3(Math.cos(a), 0, Math.sin(a)); row.push(this.v(p.clone().addScaledVector(n, r), n, 'kulit', i / seg, t, c)); }
      if (pr) for (let i = 0; i < seg; i++) this.i.push(pr[i], row[i], row[i + 1], pr[i], row[i + 1], pr[i + 1]);
      pr = row;
    });
  }
  jadi() {
    const g = new THREE.BufferGeometry(); const f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); g.setIndex(this.i); return g;
  }
}
function geoPohon(seed, jauh) {
  const R = acak(seed), d = new Daun(), c = V3(0, 5.5, 0);
  d.batang([V3(0, -.4, 0), V3(.1, 1.6, .05), V3(-.05, 3.4, .1), V3(.1, 5, 0)], .24, .11);
  if (!jauh) for (let i = 0; i < 4; i++) { const a = i * 1.6 + R(); d.batang([V3(0, 2.8 + i * .35, 0), V3(Math.cos(a) * 1.1, 4 + i * .3, Math.sin(a) * 1.1), V3(Math.cos(a) * 1.9, 5 + i * .2, Math.sin(a) * 1.9)], .09, .03, 4); }
  const N = jauh ? 18 : 40, bk = jauh ? 1.4 : 1;
  for (let i = 0; i < N; i++) {
    const a = i * 2.4, y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), n = V3(Math.cos(a) * r, y, Math.sin(a) * r), q = .72 + R() * .4;
    const o = c.clone().add(V3(n.x * 2.5 * q, n.y * 1.9 * q, n.z * 2.5 * q)), t = V3(R() - .5, R() - .5, R() - .5).add(n.clone().multiplyScalar(.6)).normalize();
    const X = V3().crossVectors(V3(0, 1, 0), t).normalize().multiplyScalar(2.3 * bk), Y = V3().crossVectors(t, X).normalize().multiplyScalar(2.1 * bk);
    d.kartu('daun', o.addScaledVector(Y, -.5), X, Y, n.clone().add(V3(0, .8, 0)).normalize(), lerp(.45, 1.08, (n.y + 1) / 2) * (.85 + R() * .3));
  }
  return d.jadi();
}
function geoKelapa(seed, jauh) {
  const R = acak(seed), d = new Daun(), l = .5 + R() * .9, top = V3(l, 8.6, .15);
  d.batang([V3(0, -.4, 0), V3(l * .05, .5, 0), V3(l * .25, 3, .02), V3(l * .6, 6, .08), top], .17, .1, 7, 1.15); d.batang([V3(0, -.3, 0), V3(.01, .15, 0), V3(.03, .6, 0)], .3, .17, 7, 1);
  const n = jauh ? 12 : 19; for (let i = 0; i < n; i++) d.pita('pelepah', top, i * 2.4 + R() * .4, 1.3 - i * 2.2 / n + R() * .14, 3.3 + R() * .6, jauh ? 1.5 : 1.25, jauh ? 3 : 5, 1.35 + R() * .55, .78 + R() * .34, .8);
  if (!jauh) for (let i = 0; i < 7; i++) { const a = i * .9; const o = top.clone().add(V3(Math.cos(a) * .2, -.3, Math.sin(a) * .2)); d.batang([o.clone().add(V3(0, -.13, 0)), o.clone().add(V3(0, .13, 0))], .1, .09, 5, .8); }
  return d.jadi();
}
function geoPisang(seed) {
  const R = acak(seed), d = new Daun();
  for (let b = 0; b < 3; b++) { const o = V3((R() - .5) * 1.1, 0, (R() - .5) * 1.1), h = 1.3 + R() * 1; d.batang([o.clone().add(V3(0, -.2, 0)), o.clone().add(V3(0, h, 0))], .13, .07, 6, 1.25); for (let i = 0; i < 6; i++) d.pita('pisang', o.clone().add(V3(0, h, 0)), i * 2.4 + R(), 1.25 - i * .13, 1.75 + R() * .5, .58, 4, 1.5 + R() * .5, .85 + R() * .35); }
  return d.jadi();
}
function geoBambu(seed) {
  const R = acak(seed), d = new Daun();
  for (let i = 0; i < 11; i++) {
    const a = R() * 6.28, r = R() * .7, h = 6 + R() * 3, l = .8 + R() * 1.6, P = t => V3(Math.cos(a) * (r + l * t * t), h * t, Math.sin(a) * (r + l * t * t));
    d.batang([P(0), P(.35), P(.7), P(1)], .045, .02, 4, 1.25);
    for (let k = 0; k < 4; k++) { const t = .42 + k * .18, n = V3(Math.cos(a + k), .6, Math.sin(a + k)).normalize(), X = V3(-Math.sin(a + k * 1.3), 0, Math.cos(a + k * 1.3)).multiplyScalar(1.9); d.kartu('bambu', P(Math.min(t, 1)).add(V3(0, -.9, 0)), X, V3(0, 1.7, 0), n, .75 + t * .35); }
  }
  return d.jadi();
}
function geoSilang(k, w, h, n, c0 = .6, c1 = 1.05) {
  const d = new Daun(); for (let i = 0; i < n; i++) { const a = i * Math.PI / n + .2; d.kartu(k, V3(Math.cos(a + 1.57) * w * .08, 0, Math.sin(a + 1.57) * w * .08), V3(Math.cos(a) * w, 0, Math.sin(a) * w), V3(0, h, 0), V3(0, 1, 0), c0, c1); }
  return d.jadi();
}
// Sebar: kelompokkan per sel supaya yang di belakang kamera tidak digambar.
function sebar(scene, geo, mat, L, sel, o = {}) {
  const C = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), out = [];
  for (const p of L) { const k = Math.floor(p.x / sel) + ',' + Math.floor(p.z / sel); (C.get(k) || C.set(k, []).get(k)).push(p); }
  for (const A of C.values()) {
    const m = new THREE.InstancedMesh(geo, mat, A.length);
    A.forEach((p, i) => { const s = p.s || 1; E.set(p.rx || 0, p.r || 0, 0); M.compose(V3(p.x, p.y, p.z), Q.setFromEuler(E), V3(s, s * (p.sy || 1), s)); m.setMatrixAt(i, M); m.setColorAt(i, p.c || new THREE.Color(1, 1, 1)); });
    m.castShadow = !!o.bayang; m.receiveShadow = !!o.terima; m.computeBoundingSphere(); m.userData.jauh = o.jauh || 0; if (o.ringan) { m.userData.geo = [geo, o.ringan]; dunia.lodGeo.push(m); } scene.add(m); out.push(m);
  }
  if (o.jauh) dunia.lod.push(...out);
  return out;
}

/* ---------- Rumah panggung Bugis ---------- */
function rumahPanggung(M, o = {}) {
  const b = new Bld(), W = 7, D = 9, L = 2.15, TH = 2.35, kayu = o.kayu || '#8d7460', dd = o.dinding || '#c8a987', tr = o.list || '#f2ecdd', dn = o.daun || '#2f6e8a';
  const ZF = D / 2, atap = L + TH, punc = atap + 2.55;
  for (const x of [-3.3, -1.1, 1.1, 3.3]) for (const z of [-4.3, -2.15, 0, 2.15, 4.3]) { b.kotak('kayu', .2, L + .1, .2, [x, L / 2, z], undefined, kayu); b.silinder('batu', .2, .26, .22, [x, .08, z], undefined, '#b8b2a6', 8); }
  for (const z of [-4.3, -2.15, 0, 2.15, 4.3]) b.kotak('kayu', W + .5, .2, .12, [0, L - .22, z], undefined, kayu);
  for (const x of [-3.3, -1.1, 1.1, 3.3]) b.kotak('kayu', .1, .14, D + .4, [x, 1.05, 0], undefined, kayu);
  b.kotak('papan2', W + .2, .1, D + .2, [0, L - .06, 0], undefined, '#a08a74');
  // dinding papan
  const dinding = (w, p, r) => b.kotak('papan', w, TH, .07, p, r, dd, 2.2);
  dinding(W, [0, L + TH / 2, ZF - .02]); dinding(W, [0, L + TH / 2, -ZF + .02]); dinding(D, [W / 2 - .02, L + TH / 2, 0], [0, Math.PI / 2, 0]); dinding(D, [-W / 2 + .02, L + TH / 2, 0], [0, Math.PI / 2, 0]);
  for (const x of [-W / 2, W / 2]) for (const z of [-ZF, ZF]) b.kotak('cat', .15, TH + .1, .15, [x, L + TH / 2, z], undefined, tr);
  for (const s of [-1, 1]) { b.kotak('cat', W + .2, .1, .1, [0, L + .02, s * ZF], undefined, tr); b.kotak('cat', .1, .1, D, [s * W / 2, L + .02, 0], undefined, tr); }
  // jendela tinggi khas: kusen, dua daun terbuka, terali kayu
  const jendela = (x, z, r) => {
    const c = Math.cos(r), s = Math.sin(r), P = (a, y, f) => [x + a * c + f * s, L + y, z - a * s + f * c];
    b.kotak('gelap', .84, 1.5, .05, P(0, 1.2, .03), [0, r, 0], '#1c1612');
    for (const q of [-1, 1]) { b.kotak('cat', .08, 1.66, .1, P(q * .46, 1.2, .07), [0, r, 0], tr); b.kotak('cat', .44, 1.5, .045, P(q * .68, 1.2, .2), [0, r + q * .55, 0], dn); b.kotak('cat', .3, .5, .06, P(q * .68, 1.55, .205), [0, r + q * .55, 0], tr); }
    b.kotak('cat', 1.06, .09, .14, P(0, 2.02, .08), [0, r, 0], tr); b.kotak('cat', 1.06, .09, .16, P(0, .42, .08), [0, r, 0], tr); b.kotak('cat', .92, .05, .06, P(0, .98, .1), [0, r, 0], tr);
    for (let i = -3; i <= 3; i++) b.kotak('cat', .03, .5, .03, P(i * .12, .7, .1), [0, r, 0], tr);
  };
  for (const x of [.75, 2.5]) jendela(x, ZF, 0);
  for (const z of [-3, 0, 3]) { jendela(W / 2, z, Math.PI / 2); jendela(-W / 2, z, -Math.PI / 2); }
  // pintu dan lego-lego (serambi) + tangga
  b.kotak('cat', 1.06, 2.06, .1, [-1.6, L + 1.02, ZF + .03], undefined, tr); b.kotak('cat', .84, 1.9, .12, [-1.6, L + .97, ZF + .04], undefined, dn); b.kotak('gelap', .3, 1.9, .125, [-1.2, L + .97, ZF + .045], undefined, '#1c1612');
  const px = -1.9, pw = 3.2, pz = ZF + .95; b.kotak('papan2', pw, .09, 1.9, [px, L - .2, pz], undefined, '#a08a74');
  for (const x of [px - pw / 2 + .1, px + pw / 2 - .1]) { b.kotak('kayu', .14, atap - .5, .14, [x, (atap - .5) / 2, ZF + 1.8], undefined, kayu); for (let i = 0; i < 9; i++) b.kotak('cat', .04, .66, .04, [x, L + .14, ZF + .2 + i * .19], undefined, tr); b.kotak('cat', .07, .07, 1.8, [x, L + .5, pz], undefined, tr); }
  for (let i = 0; i < 9; i++) b.kotak('cat', .04, .66, .04, [px + .42 + i * .125, L + .14, ZF + 1.82], undefined, tr);
  b.kotak('cat', 1.2, .07, .07, [px + .95, L + .5, ZF + 1.82], undefined, tr);
  for (const s of [-1, 1]) { const g = Math.atan2(.72, 1.9); b.kotak('seng', 2.02, .035, 2.3, [px + s * .94, L + 2.05, pz + .12], [0, 0, -s * g], '#fff', 1.2); }
  b.kotak('papan', pw * .55, .5, .05, [px, L + 2, ZF + 1.95], undefined, dd);
  const tx = px - .75; for (let i = 0; i < 9; i++) b.kotak('papan2', .95, .05, .25, [tx, .22 + i * .2, ZF + 3.9 - i * .24], undefined, '#a89278');
  for (const s of [-1, 1]) { b.kotak('kayu', .07, .16, 2.95, [tx + s * .5, 1.02, ZF + 2.92], [.69, 0, 0], kayu); b.kotak('cat', .06, .07, 2.9, [tx + s * .5, 1.85, ZF + 2.86], [.69, 0, 0], tr); b.kotak('kayu', .07, 1, .07, [tx + s * .5, .55, ZF + 4], undefined, kayu); }
  // atap pelana + timpa' laja (sambulayang bersusun)
  const sl = Math.hypot(W / 2 + .75, 2.55 * (W / 2 + .75) / (W / 2)), ang = Math.atan2(2.55, W / 2);
  for (const s of [-1, 1]) b.kotak(o.karat ? 'sengKarat' : 'seng', sl, .04, D + 2, [s * (W / 2 + .75) / 2, punc - Math.sin(ang) * sl / 2 + .02, 0], [0, 0, -s * ang], o.atap || '#fff', 1.3);
  b.kotak('seng', .34, .05, D + 2.05, [0, punc + .03, 0], undefined, '#cfd3d6');
  for (const s of [-1, 1]) for (let t = 0; t < 3; t++) {
    const y0 = atap + t * .82 - .02, y1 = Math.min(punc - .08, y0 + .98), w = y => (punc - y) / 2.55 * W / 2 - .04, S = new THREE.Shape([[-w(y0), 0], [w(y0), 0], [w(y1), y1 - y0], [-w(y1), y1 - y0]].map(a => new THREE.Vector2(...a)));
    const g = new THREE.ExtrudeGeometry(S, { depth: .05, bevelEnabled: false }); b.add('papan', g, [0, y0, s * (ZF + .12 + t * .16) - (s < 0 ? .05 : 0)], [-s * .1, 0, 0], 1, t % 2 ? dn : dd);
    b.kotak('cat', w(y0) * 2 + .1, .08, .1, [0, y0 + .02, s * (ZF + .2 + t * .16)], undefined, tr);
  }
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) b.kotak('cat', sl + .05, .2, .05, [q * (W / 2 + .75) / 2, punc - Math.sin(ang) * sl / 2 - .04, s * (D / 2 + 1)], [0, 0, -q * ang], tr);
    // anjong: ukiran menyilang di puncak atap
    for (const q of [-1, 1]) b.pipa('cat', [[-q * .1, punc - .1, s * (D / 2 + 1)], [q * .16, punc + .3, s * (D / 2 + 1.02)], [q * .2, punc + .62, s * (D / 2 + 1.05)], [q * .42, punc + .78, s * (D / 2 + 1.08)]], .045, tr, 6);
  }
  return b.jadi(M);
}

/* ---------- Susun dunia ---------- */
function bikinMedan(scene, T) {
  const { W, h: HG, d: DG, w: WG, f: FG } = grid, S = 60, mat = bahanTanah(T), C = (c, v = 1) => new THREE.Color(c).multiplyScalar(v);
  const c1 = C('#a3ab66', 1), c2 = C('#82964f', 1), c3 = C('#c2b679', 1), hut = C('#5d6f3c', 1), tn = C('#fff', 1), pd = C('#9cba4e', 1.25), ku = C('#dcb648', 1.45), ai = C('#8796a0', .7), cc = new THREE.Color();
  dunia.padi = [];
  for (let cj = 0; cj < BD / S; cj++) for (let ci = 0; ci < BW / S; ci++) {
    let near = false; for (let j = 0; j <= S && !near; j += 5) for (let i = 0; i <= S; i += 5) { const o = (cj * S + j) * W + ci * S + i; if (DG[o] < 24 || WG[o] > 0 || diBlok(BX + ci * S + i, BZ + cj * S + j)) { near = true; break; } }
    const bentuk = st => {
    const n = S / st, V = n + 3, pos = new Float32Array(V * V * 3), nor = new Float32Array(V * V * 3), col = new Float32Array(V * V * 3), as = new Float32Array(V * V), idx = [];
    for (let b = 0; b < V; b++) for (let a = 0; a < V; a++) {
      const rok = a === 0 || b === 0 || a === V - 1 || b === V - 1, i = clamp(a - 1, 0, n) * st + ci * S, j = clamp(b - 1, 0, n) * st + cj * S, o = j * W + i, k = b * V + a, x = BX + i, z = BZ + j, y = HG[o];
      pos.set([x, y - (rok ? 2.2 : 0), z], k * 3);
      const L = HG[i > 0 ? o - 1 : o], Rr = HG[i < BW ? o + 1 : o], U = HG[j > 0 ? o - W : o], Dn = HG[j < BD ? o + W : o], nl = Math.hypot(L - Rr, 2, U - Dn), ny = 2 / nl;
      nor.set([(L - Rr) / nl, ny, (U - Dn) / nl], k * 3);
      const d = DG[o], v = fbm(x * .05, z * .05, 2); let s = smooth(3.6, 2.4, d) * .8 + smooth(.86, .7, ny) * .55;
      cc.copy(c1).lerp(c2, smooth(.35, .65, v)).lerp(c3, smooth(.6, .8, fbm(x * .09 + 40, z * .09, 2)) * .5).lerp(hut, smooth(40, 110, d) * .9);
      const r0 = Math.hypot(x - RUMAH.x, z + 1); s += smooth(17, 11, r0 + v * 5) * .9 + smooth(2, 1.1, masukDi(x, z).d) * .9;
      const rs = Math.abs((x - SUNGAI.x) * SUNGAI.tx + (z - SUNGAI.z) * SUNGAI.tz); if (d < 130 && Math.hypot(x - SUNGAI.x, z - SUNGAI.z) < 120) s += smooth(5, 2.5, rs) * .9;
      const f = FG[o];
      if (f >= 0) {
        const lev = Math.round((y - TERAS * smooth(.84, 1, f)) / TERAS), jn = jenisPadi(x, z, lev);
        if (f > .13 && f < .82) { cc.copy(jn === 2 ? ai : jn === 1 ? ku : pd).multiplyScalar(.8 + v * .4); s = jn === 2 ? 1 : 0; } else { s = .35; }
      }
      cc.lerp(tn, clamp(s) * .75); col.set([cc.r, cc.g, cc.b], k * 3); as[k] = clamp(s);
      if (a < V - 1 && b < V - 1) { const xx = BX + (ci * S + (a - 1) * st), zz = BZ + (cj * S + (b - 1) * st); if (!(BLOK.some(q => xx >= q.x0 && xx < q.x1 && zz >= q.z0 && zz < q.z1) && a > 0 && b > 0 && a < V - 2 && b < V - 2)) idx.push(k, k + V, k + 1, k + 1, k + V, k + V + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aS', new THREE.BufferAttribute(as, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g; };
    const g = bentuk(near ? 1 : 4), m = new THREE.Mesh(g, mat), x0 = BX + ci * S, z0 = BZ + cj * S; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
    // petak medan jauh memakai jaring renggang (kecuali yang berlubang untuk sawah kerja)
    if (near && !BLOK.some(q => x0 < q.x1 && x0 + S > q.x0 && z0 < q.z1 && z0 + S > q.z0)) { m.boundingSphere = g.boundingSphere; m.userData.geo = [g, bentuk(3)]; m.userData.batas = 42; dunia.lodGeo.push(m); }
  }
  dunia.matTanah = mat;
}
const jenisPadi = (x, z, lev) => { const q = hash2(lev * 7 + Math.floor(x / 46), lev + 3); return q < .2 ? 2 : fbm(x * .013 + 9, z * .013, 2) + q * .2 > .53 ? 1 : 0; };

function bikinJalan(scene, T) {
  const P = jalan.p, lat = [-2.35, -2, -1, 0, 1, 2, 2.35], pos = [], uv = [], col = [], idx = [];
  P.forEach((p, i) => lat.forEach((l, k) => {
    const g = l + (Math.abs(l) > 1.5 ? (noise(i * .6, k * 9) - .5) * .5 : 0);
    pos.push(p.x - p.tz * g, p.y + .035 - Math.abs(l) * .018, p.z + p.tx * g); uv.push(l / 2.6, p.s / 2.6);
    const q = .82 + .3 * noise(p.s * .11, l * .7) - (Math.abs(l) === 1 ? .1 : 0); col.push(q, q, q * .97, Math.abs(l) > 2.1 ? 0 : 1);
    if (i < P.length - 1 && k < 6) { const a = i * 7 + k; idx.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); }
  }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: T.aspal, vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
}

function bikinDunia(scene, T) {
  dunia.T = T; dunia.lod = []; dunia.lodGeo = []; bikinTinggi();
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, ...o });
  const M = dunia.M = {
    kayu: std({ map: T.papan2 }), papan: std({ map: T.papan, normalMap: T.papan_n }), papan2: std({ map: T.papan2 }), cat: std({ roughness: .6 }), gelap: std({ roughness: 1 }), batu: std({ map: T.batu, normalMap: T.batu_n }),
    seng: std({ map: T.seng, normalMap: T.seng_n, metalness: .35, roughness: .5 }), sengKarat: std({ map: T.seng_karat, normalMap: T.seng_n, metalness: .2, roughness: .75 }), bambu: std({ map: T.bambu }), kain: std({ side: THREE.DoubleSide, roughness: .95 })
  };
  bikinMedan(scene, T); bikinJalan(scene, T); sawah.bikin(scene, T); for (const p of [PONDOK, PONDOK2]) p.y = tinggi(p.x, p.z);
  const taruh = (g, x, z, r, y = tinggi(x, z)) => { g.position.set(x, y, z); g.rotation.y = r; g.traverse(o => { o.updateMatrix(); }); scene.add(g); return g; };
  // rumah sendiri dan tetangga
  taruh(rumahPanggung(M), RUMAH.x, RUMAH.z, 0, 0);
  const v1 = rumahPanggung(M, { dinding: '#8fa9b5', daun: '#7a2f2a', karat: true }), v2 = rumahPanggung(M, { dinding: '#b9c39a', daun: '#3c5a34', atap: '#c9d2d6' });
  for (const [g, s, sisi, jr] of [[v1, 108, 1, 15], [v2, 158, -1, 16], [v1, 205, 1, 16], [v2, 400, 1, 15], [v1, 432, -1, 15], [v2, 30, -1, 17]]) {
    const p = P0(s), x = p.x - p.tz * jr * sisi, z = p.z + p.tx * jr * sisi; const c = g.clone(); taruh(c, x, z, Math.atan2(p.x - x, p.z - z), tinggi(x, z) + .1); dunia.bangunan.push([x, z, 9]); dunia.padat.push([x, z, 4.6]);
  }
  hiasRumah(scene, M, T, taruh); bikinJembatan(scene, M, T, taruh); bikinPondok(scene, M, taruh); tiangListrik(scene, M); tanamPohon(scene); latarBukit(scene);
  dunia.siap = true;
}
dunia.bangunan = [[0, -4, 12], [121, -333, 4]]; dunia.padat = [];
for (const x of [-3.3, -1.1, 1.1, 3.3]) for (const z of [-4.3, -2.15, 0, 2.15, 4.3]) dunia.padat.push([x + RUMAH.x, z + RUMAH.z, .16]);
for (const [x, z, r] of [[-2.7, 1.2, .8], [-3.9, -2.4, .35], [PONDOK.x, PONDOK.z, 1.3], [PONDOK2.x, PONDOK2.z, 1.3]]) dunia.padat.push([x, z, r]);
const P0 = s => jalan.p[clamp(Math.round(s / 2), 0, jalan.p.length - 1)];
function teksLipa(w1 = '#6d1838', w2 = '#1f4a3a', w3 = '#d9b45a') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = w1; g.fillRect(0, 0, 128, 128);
  for (const [o, w, k, a] of [[6, 40, w2, .65], [18, 5, w3, .85], [30, 5, w3, .85], [70, 20, '#c04a62', .5], [98, 4, '#efe2b0', .8]]) { g.globalAlpha = a; g.fillStyle = k; g.fillRect(o, 0, w, 128); g.fillRect(0, o, 128, w); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function hiasRumah(scene, M, T, taruh) {
  const b = new Bld();
  // bale-bale di kolong, karung gabah, drum air, pagar bambu
  b.kotak('papan2', 1.9, .06, 1.1, [-2.2, .5, -6], undefined, '#b79a78'); for (const x of [-3, -1.4]) for (const z of [-6.4, -5.6]) b.kotak('kayu', .07, .5, .07, [x, .25, z], undefined, '#7d6650');
  const kr = new THREE.RoundedBoxGeometry(.5, .3, .8, 3, .13); for (const [x, y, z, r] of [[2.9, .16, -8.2, .1], [2.35, .16, -8.3, -.1], [2.65, .44, -8.2, .25], [1.8, .16, -8.5, .2]]) b.add('kain', kr, [x, y, z], [0, r, 0], 1, '#d8d0b8');
  b.silinder('cat', .29, .29, .88, [-3.9, .44, -2.4], undefined, '#2f6fb0', 18); for (const y of [.25, .62]) b.silinder('cat', .305, .305, .05, [-3.9, y, -2.4], undefined, '#2a62a0', 18); b.silinder('gelap', .26, .26, .02, [-3.9, .885, -2.4], undefined, '#26404e', 18);
  for (let i = 0; i < 15; i++) { const x = -15 + i * .9; if (x < -2.2 - 1.2) { b.batang('bambu', [x, 0, 12.8], [x, 1 + (i % 3) * .05, 12.8], .03, '#d8c08a'); } }
  for (const y of [.35, .75]) b.batang('bambu', [-15.2, y, 12.84], [-3.2, y + .03, 12.84], .025, '#cdb27a'); for (let i = 0; i < 10; i++) { const x = 5.5 + i * .9; b.batang('bambu', [x, 0, 12.8], [x, 1.02, 12.8], .03, '#d8c08a'); } for (const y of [.35, .75]) b.batang('bambu', [5.3, y, 12.84], [13.8, y, 12.84], .025, '#cdb27a');
  // jemuran
  for (const x of [-10.5, -6.5]) b.batang('bambu', [x, 0, -1], [x, 1.9, -1], .035, '#cdb27a'); b.batang('bambu', [-10.7, 1.85, -1], [-6.3, 1.85, -1], .022, '#d8c08a');
  const pot = (x, z, c) => { b.silinder('cat', .17, .12, .26, [x, .13, z], undefined, '#a5563a', 12); for (let i = 0; i < 9; i++) b.add('cat', new THREE.IcosahedronGeometry(.07, 0), [x + Math.cos(i * 2.4) * .13, .36 + (i % 3) * .08, z + Math.sin(i * 2.4) * .13], undefined, 1, i % 3 ? '#4f8a3a' : c); };
  pot(-1.1, 3.4, '#e0506a'); pot(-.5, 3.1, '#f0b73a'); pot(-4.6, 3.2, '#e8e2ee'); pot(4.4, -.6, '#e0506a');
  const g = b.jadi(M); scene.add(g);
  const kg = (x, w, t) => { const p = new THREE.PlaneGeometry(w, 1.15, 10, 4), q = p.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 7) * .04 * (1 - q.getY(i))); p.computeVertexNormals(); const m = new THREE.Mesh(p, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); m.position.set(x, 1.27, -1); m.castShadow = true; scene.add(m); };
  kg(-9.6, 1.2, teksLipa()); kg(-8.25, 1.1, teksLipa('#24406e', '#7c2338', '#e2c46a')); kg(-7.05, .9, teksLipa('#2f5a3a', '#6d1838', '#efe2b0'));
}
function bikinJembatan(scene, M, T, taruh) {
  const b = new Bld(), y = SUNGAI.y + 1.55, L = 11;
  for (const s of [-1, 1]) { b.kotak('batu', .28, .5, L, [s * 2.55, .3, 0], undefined, '#d9d6cc'); b.kotak('batu', .34, 2.4, L, [s * 2.5, -1.15, 0], undefined, '#a8a498'); for (let i = -2; i <= 2; i++) b.kotak('cat', .34, .72, .3, [s * 2.55, .38, i * 2.6], undefined, i % 2 ? '#e9e5d8' : '#c8412f'); }
  b.kotak('batu', 5, .35, 7, [0, -.24, 0], undefined, '#8e8b82');
  const r = Math.atan2(SUNGAI.tx, SUNGAI.tz); taruh(b.jadi(M), SUNGAI.x, SUNGAI.z, r, y);
  dunia.air = new THREE.MeshStandardMaterial({ color: '#6f7a5c', roughness: .12, metalness: 0, transparent: true, opacity: .82 });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(200, 7).rotateX(-Math.PI / 2), dunia.air); w.position.set(SUNGAI.x, SUNGAI.y, SUNGAI.z); w.rotation.y = r; scene.add(w);
}
function bikinPondok(scene, M, taruh) {
  const b = new Bld(), k = '#8a7460';
  for (const x of [-1.35, 1.35]) for (const z of [-.95, .95]) b.kotak('kayu', .11, z > 0 ? 2.1 : 2.45, .11, [x, (z > 0 ? 1.05 : 1.22), z], undefined, k);
  b.kotak('papan2', 2.9, .06, 2, [0, .62, 0], undefined, '#b79a78'); for (const z of [-.95, .95]) b.kotak('kayu', 2.9, .1, .07, [0, .55, z], undefined, k);
  b.kotak('kayu', 2.9, .06, .06, [0, 1.05, -.97], undefined, k); for (const x of [-1.38, 1.38]) b.kotak('kayu', .05, .05, 1.9, [x, 1.05, 0], undefined, k);
  b.kotak('sengKarat', 3.7, .035, 3, [0, 2.38, .05], [.19, 0, 0], '#c9b8a8', 1.3);
  for (const z of [-1, .95]) b.kotak('kayu', 3.3, .08, .07, [0, z < 0 ? 2.46 : 2.1, z], undefined, k);
  b.kotak('bambu', 2.7, .62, .03, [0, 1.38, -1], undefined, '#d8c49a');
  const g = dunia.pondok = b.jadi(M); for (const p of [PONDOK, PONDOK2]) taruh(p === PONDOK ? g : g.clone(), p.x, p.z, p.r, p.y);
}
function tiangListrik(scene, M) {
  const b = new Bld(), K = []; 
  for (let s = 16; s < jalan.len - 20; s += 38) { const p = P0(s), x = p.x + p.tz * 4.4, z = p.z - p.tx * 4.4, y = gridH(x, z), a = Math.atan2(p.tx, p.tz); b.silinder('kayu', .085, .12, 7.6, [x, y + 3.5, z], undefined, '#9a9288', 8); b.kotak('kayu', 1.5, .1, .1, [x, y + 6.9, z], [0, a, 0], '#7d766c'); dunia.padat.push([x, z, .18]); K.push([-1, 1].map(q => V3(x + Math.cos(a) * .65 * q, y + 7, z - Math.sin(a) * .65 * q))); }
  scene.add(b.jadi(M)); const v = [];
  for (let i = 0; i < K.length - 1; i++) for (const q of [0, 1]) { const A = K[i][q], B = K[i + 1][q]; for (let t = 0; t < 8; t++) for (const u of [t / 8, (t + 1) / 8]) v.push(lerp(A.x, B.x, u), lerp(A.y, B.y, u) - Math.sin(u * Math.PI) * .7, lerp(A.z, B.z, u)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#23262a' })));
}
function bebas(x, z, r = 2) {
  if (diBlok(x, z, r > 1 ? 3 : 1)) return false;
  const rs = Math.abs((x - SUNGAI.x) * SUNGAI.tx + (z - SUNGAI.z) * SUNGAI.tz); if (rs < 4 && Math.hypot(x - SUNGAI.x, z - SUNGAI.z) < 110) return false;
  return dunia.bangunan.every(b => Math.hypot(b[0] - x, b[1] - z) > b[2] + r);
}
function tanamPohon(scene) {
  const R = acak(77), at = dunia.atlas = bikinAtlas();
  const mat = goyang(new THREE.MeshLambertMaterial({ map: at, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true }), '.0011'), matP = goyang(new THREE.MeshLambertMaterial({ map: at, alphaTest: .36, side: THREE.DoubleSide, vertexColors: true }), '.13');
  dunia.matDaun = mat; dunia.matPadi = matP;
  const L = { pohon: [], pohon2: [], kelapa: [], kelapa2: [], pisang: [], bambu: [], jauh: [], rumput: [], semak: [], padi: [], kuning: [] }, wr = (a, b) => new THREE.Color().setHSL(.2 + R() * .07, .12 + R() * .1, a + R() * b);
  for (let i = 0; i < 5200; i++) {
    const x = BX + 8 + R() * (BW - 16), z = BZ + 8 + R() * (BD - 16), d = gridH(x, z, grid.d), tw = gridH(x, z, grid.w); if (!bebas(x, z) || d < 5.2) continue;
    const y = gridH(x, z) - .1, p = { x, y, z, r: R() * 6.28, s: .8 + R() * .55, c: wr(.72, .25) }, q = R();
    if (tw > .02) { if (q < .018) L.kelapa.push(p); continue; }
    if (d < 46) { if (q < .1) L[q < .05 ? 'pohon' : 'pohon2'].push(p); else if (q < .2) L[q < .15 ? 'kelapa' : 'kelapa2'].push(p); else if (q < .28 && d < 30) L.pisang.push(p); else if (q < .305) L.bambu.push(p); else if (q < .55 && d < 30) L.semak.push({ ...p, s: .6 + R() * .7 }); }
    else if (q < .72) { p.s = 1 + R() * .8; if (R() < .1) L[R() < .5 ? 'kelapa' : 'kelapa2'].push(p); else L.jauh.push(p); }
  }
  for (const [x, z, k] of [[9.5, -9, 'pisang'], [11, -6, 'pisang'], [-9, -10, 'pohon'], [8, -14, 'kelapa'], [-13, 4, 'kelapa2'], [13.5, 5, 'pohon2'], [-6, -15, 'pisang'], [-16, -6, 'kelapa'], [90, -322, 'kelapa2'], [88, -306, 'pohon'], [90, -290, 'kelapa'], [182, -320, 'kelapa2'], [184, -300, 'pohon2'], [-20, -221, 'kelapa'], [14, -292, 'kelapa2'], [37, -250, 'pisang'], [38, -270, 'kelapa']]) L[k].push({ x, y: gridH(x, z) - .1, z, r: R() * 6, s: 1, c: wr(.8, .15) });
  for (const k of ['pohon', 'pohon2', 'kelapa', 'kelapa2', 'pisang', 'bambu']) for (const p of L[k]) dunia.padat.push([p.x, p.z, k === 'bambu' ? .7 : k === 'pisang' ? .45 : .3]);
  for (const [k, f, b] of [['pohon', geoPohon, 1], ['pohon2', geoPohon, 9], ['kelapa', geoKelapa, 2], ['kelapa2', geoKelapa, 6]]) sebar(scene, f(b), mat, L[k], 50, { bayang: 1, ringan: f(b, 1) });
  sebar(scene, geoPisang(3), mat, L.pisang, 90, { bayang: 1, jauh: 130 }); sebar(scene, geoBambu(4), mat, L.bambu, 60, { bayang: 1, jauh: 220 }); sebar(scene, geoSilang('pohon', 7, 7.5, 3, .7, 1.05), mat, L.jauh, 120); sebar(scene, geoSilang('daun', 1.9, 1.5, 3), mat, L.semak, 90, { jauh: 120 });
  // rumput tepi jalan dan halaman, padi di teras
  for (let i = 0; i < jalan.p.length; i++) for (let k = 0; k < 13; k++) { const p = jalan.p[i], s = R() < .5 ? -1 : 1, l = 2.5 + R() * R() * 7, x = p.x - p.tz * l * s + R() * 2, z = p.z + p.tx * l * s + R() * 2; if (gridH(x, z, grid.d) < 2.3 || gridH(x, z, grid.w) > .6 || Math.hypot(x, z) < 13 || diBlok(x, z, 1) || masukDi(x, z).d < 2.2) continue; L.rumput.push({ x, y: gridH(x, z) - .04, z, r: R() * 3, s: .6 + R() * .8, c: wr(.74, .3) }); }
  for (let j = 0; j < grid.H - 1; j++) for (let i = 0; i < grid.W - 1; i++) {
    const f = grid.f[j * grid.W + i]; if (f < .14 || f > .8) continue; const x0 = BX + i, z0 = BZ + j; if (diBlok(x0, z0, 2)) continue; if (Math.hypot(x0 - 112, z0 + 330) > 78) continue;
    const y = gridH(x0 + .5, z0 + .5), jn = jenisPadi(x0, z0, Math.round(y / TERAS)); if (jn === 2) continue;
    for (let k = 0; k < 2; k++) L[jn ? 'kuning' : 'padi'].push({ x: x0 + R(), y: y - .05, z: z0 + R(), r: R() * 3, s: .85 + R() * .35, c: wr(.8, .2) });
  }
  sawah.jerami(scene, matP, geoSilang('jerami', .36, .2, 2, .55, 1.15)); for (const b of sawah.blok) { sebar(scene, geoSilang('rumput', .62, .36, 2), matP, b.rp, 13, { jauh: 34, terima: 1 }); b.rp = null; }
  sebar(scene, geoSilang('rumput', .75, .42, 2), matP, L.rumput, 30, { jauh: 55, terima: 1 }); sebar(scene, geoSilang('padi', .95, .66, 2), matP, L.padi, 24, { jauh: 75, terima: 1 }); sebar(scene, geoSilang('padiKuning', .95, .7, 2), matP, L.kuning, 24, { jauh: 75, terima: 1 });
  dunia.jumlah = Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v.length]));
}
function latarBukit(scene) {
  for (const [r, h0, h1, c, s] of [[400, 14, 62, '#6f8a78', 1], [520, 30, 115, '#8fa6ae', 2]]) {
    const v = [], ix = [], N = 120; for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, q = fbm(Math.cos(a) * 2.6 + s * 9, Math.sin(a) * 2.6, 4); v.push(90 + Math.cos(a) * r, -30, -220 + Math.sin(a) * r, 90 + Math.cos(a) * r, h0 + h1 * q * q * 1.9, -220 + Math.sin(a) * r); if (i < N) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false })); m.renderOrder = -1; scene.add(m);
  }
}
