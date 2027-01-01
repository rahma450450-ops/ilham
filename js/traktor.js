'use strict';
// Traktor tangan satu kecepatan, tanpa gigi (seperti Quick G1000): kopling utama, dua tuas belok, gas.
// Kerangka lokal: +z depan, +x kiri, titik nol di tanah tepat di bawah as roda.
const RPM0 = 800, RPMX = 2200, BERAT = 450, DAYA = 3900, TANJAK = 1.5;
const LAJU0 = .55, LAJU1 = 3.1;                 // m/s pada gas kosong dan gas penuh
const geserNo = n => (3 - n) * .12;             // lubang 1 paling kiri, 3 di tengah, 6 paling kanan

function stikerTraktor() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 512, 96);
  [['#173f86', 0], ['#e2661b', 46], ['#f2b21c', 78], ['#c9281c', 104]].forEach(([k, x]) => { g.fillStyle = k; g.beginPath(); g.moveTo(x, 96); g.lineTo(x + 60, 0); g.lineTo(x + 60 + (x ? 26 : 46), 0); g.lineTo(x + (x ? 26 : 46), 96); g.fill(); });
  g.fillStyle = '#c9281c'; g.font = 'italic 64px Judul, "Arial Black", sans-serif'; g.textBaseline = 'middle'; g.fillText('UGI', 206, 52); g.fillStyle = '#173f86'; g.font = 'italic 40px Judul, "Arial Black", sans-serif'; g.fillText('B 1000', 338, 55);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Balok lurus dari A ke B, boleh mengecil di ujung B.
function balok(b, mat, A, B, w, h, col, w2 = w, h2 = h) {
  const a = V3(...A), d = V3(...B).sub(a), L = d.length(), g = new THREE.BoxGeometry(1, 1, L), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = q.getZ(i) > 0; q.setX(i, q.getX(i) * (k ? w2 : w)); q.setY(i, q.getY(i) * (k ? h2 : h)); }
  g.computeVertexNormals(); const z = d.clone().normalize(), x = V3(0, 1, 0).cross(z).normalize(), m = new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z); g.applyMatrix4(m.setPosition(a.addScaledVector(d, .5))); b.add(mat, g, undefined, undefined, 1, col);
}
// Singkal: lidah melengkung dari mata bajak naik ke belakang, melempar tanah ke kanan. Titik diukur dari foto rakkala.
function geoSingkal() {
  const C = q => new THREE.CatmullRomCurve3(q.map(v => V3(...v))), E = (z, y, x) => [x, y, z];
  const atas = C([E(-.17, -.612, .012), E(-.33, -.575, -.012), E(-.43, -.48, -.03), E(-.5, -.385, -.06), E(-.6, -.285, -.12), E(-.69, -.225, -.2)]), bawah = C([E(-.17, -.612, .012), E(-.35, -.6, -.115), E(-.52, -.53, -.19), E(-.65, -.41, -.25), E(-.72, -.295, -.27), E(-.69, -.225, -.2)]);
  const nu = 26, nv = 10, p = [], uv = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, a = atas.getPoint(u), b = bawah.getPoint(u), c = a.lerp(b, v), k = Math.sin(v * Math.PI) * Math.sin(u * Math.PI); c.x += k * .045; c.z -= k * .03; p.push(c.x, c.y, c.z); uv.push(u, v); if (i < nu && j < nv) { const q = i * (nv + 1) + j; ix.push(q, q + nv + 1, q + 1, q + 1, q + nv + 1, q + nv + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function modelAlat(M) {
  // Salaga: batang panjang bergigi banyak
  const s = new Bld(), LB = 2.05;
  s.kotak('hitam', LB, .13, .014, [0, -.2, -.62], [.12, 0, 0], '#23262a'); s.kotak('hitam', LB, .012, .1, [0, -.14, -.66], [.12, 0, 0], '#2b2f33');
  for (const x of [-LB / 2, LB / 2]) s.kotak('hitam', .012, .13, .1, [x, -.2, -.655], [.12, 0, 0], '#23262a');
  for (let i = 0; i < 19; i++) { const x = (i - 9) * .111; s.kotak('besi', .026, .17, .011, [x, -.34, -.605], [-.18, 0, 0], '#4a4d50'); s.kotak('besi', .024, .12, .01, [x, -.475, -.56], [-.55, 0, 0], '#8d8a84'); }
  for (const q of [-1, 1]) s.batang('hitam', [q * .03, .06, -.1], [q * .2, -.14, -.62], .02, '#2b2f33');
  s.kotak('hitam', .07, .05, .58, [0, -.03, -.35], [-.32, 0, 0], '#23262a'); s.kotak('hitam', .06, .3, .05, [0, .1, -.1], undefined, '#2b2f33'); s.silinder('hitam', .035, .035, .12, [0, .1, -.02], undefined, '#3a3e42'); for (const y of [.02, .1, .18]) s.silinder('besi', .012, .012, .09, [0, y, -.1], [0, 0, 1.57], '#a8a39a', 8);
  // Rakkala satu singkal, semua besi hitam: lubang pasak di depan, pelat baut, batang lengkung, engkol penyetel di belakang
  const r = new Bld(), H = '#1b1d20', P = (x, y) => [(x - 965) * .00088, (150 - y) * .00088];
  const sh = new THREE.Shape(), L = [[585, 212], [375, 212], [300, 235], [240, 290], [212, 360], [208, 470], [285, 680], [335, 820], [455, 820], [405, 610], [357, 520], [355, 375], [378, 325], [430, 300], [585, 298]]; L.forEach((q, i) => sh[i ? 'lineTo' : 'moveTo'](...P(...q)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: .034, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }); g.rotateY(-Math.PI / 2); r.add('cat', g, [.022, 0, 0], undefined, 1, H);
  const B = (x0, x1, y0, y1, w, x = 0, c = H, m = 'cat') => { const [za, ya] = P(x0, y0), [zb, yb] = P(x1, y1); r.kotak(m, w, Math.abs(ya - yb), Math.abs(zb - za), [x, (ya + yb) / 2, (za + zb) / 2], undefined, c); };
  B(552, 660, 78, 345, .014, .036); B(552, 660, 78, 345, .014, -.036); B(560, 575, 85, 340, .07); B(640, 945, 112, 212, .046);
  for (const y of [100, 228]) { const [z, v] = P(600, y); r.silinder('besi', .019, .019, .108, [0, v, z], [0, 0, 1.57], '#3b3f45', 6); r.silinder('besi', .01, .01, .125, [0, v, z], [0, 0, 1.57], '#8f959b', 8); }
  r.silinder('cat', .03, .03, .105, [0, 0, 0], undefined, H, 16); r.silinder('besi', .014, .014, .2, [0, .02, 0], undefined, '#b9bdc2', 10); r.pipa('besi', [[0, .12, 0], [.03, .135, 0], [.05, .115, 0]], .006, '#b9bdc2', 6);
  { const a = P(675, 300), b = P(825, 195); r.batang('cat', [0, a[1], a[0]], [0, b[1], b[0]], .008, '#4a5a5e'); }
  B(300, 375, 145, 225, .034); { const a = P(238, 135), b = P(560, 135); r.batang('besi', [0, a[1], a[0]], [0, b[1], b[0]], .0085, '#4d5258', 8); r.batang('cat', [0, a[1], P(280, 0)[0]], [0, a[1], P(390, 0)[0]], .02, H, 12); r.batang('cat', [0, a[1], P(460, 0)[0]], [0, a[1], P(560, 0)[0]], .014, H, 12); }
  r.pipa('cat', [[145, 70], [228, 70], [237, 85], [238, 205], [228, 218], [145, 225]].map(q => { const [z, y] = P(...q); return [0, y, z]; }), .0075, H, 8, 40);
  B(130, 560, 818, 888, .016, .022); balok(r, 'cat', [.02, P(0, 855)[1], P(540, 0)[0]], [.012, P(0, 846)[1], P(740, 0)[0]], .03, .06, H, .006, .014); B(240, 530, 884, 948, .012, .026);
  r.add('singkal', geoSingkal()); { const q = P(330, 600); r.batang('cat', [0, q[1], q[0]], [-.13, q[1] + .02, q[0] - .03], .012, H); }
  return { salaga: s.jadi(M), rakkala: r.jadi(M) };
}
function papanNomor() {
  const c = document.createElement('canvas'); c.width = 720; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 720, 96); g.fillStyle = '#17191c'; g.font = '700 76px Hud, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let n = 1; n < 7; n++) g.fillText(n, n * 120 - 60, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function modelTraktor(T) {
  const m = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const M = { merah: m({ roughness: .34, metalness: .1 }), biru: m({ roughness: .42, metalness: .15 }), hitam: m({ roughness: .55, metalness: .2 }), karet: m({ roughness: .9 }), besi: m({ roughness: .42, metalness: .65 }), krom: m({ roughness: .16, metalness: .95 }), karat: m({ roughness: .8, metalness: .3 }), mata: m({ roughness: .25, metalness: .9 }), cat: m({ roughness: .36, metalness: .25 }), singkal: m({ color: '#6a6a68', roughness: .38, metalness: .4, side: THREE.DoubleSide }), nomor: new THREE.MeshStandardMaterial({ map: papanNomor(), roughness: .5 }), stiker: new THREE.MeshStandardMaterial({ map: stikerTraktor(), roughness: .4 }), roda: m({ roughness: .6, metalness: .25 }), kaca: m({ roughness: .05, emissive: '#554', metalness: .1 }) };
  const MR = '#cf2418', MB = '#17468f', G = new THREE.Group(), badan = new THREE.Group(); G.add(badan);
  const RB = (w, h, d, r = .03) => new THREE.RoundedBoxGeometry(w, h, d, 3, r), b = new Bld();
  // rangka dan bemper
  for (const x of [-.15, .15]) b.kotak('biru', .05, .09, 1.35, [x, .5, .42], undefined, MB);
  for (const z of [.12, .9]) b.kotak('biru', .32, .06, .06, [0, .5, z], undefined, MB); b.pipa('hitam', [[-.17, .5, 1.02], [-.17, .52, 1.2], [0, .52, 1.25], [.17, .52, 1.2], [.17, .5, 1.02]], .02, '#1d2023');
  for (const q of [-1, 1]) { const g = new THREE.PlaneGeometry(.78, .115); b.add('stiker', g, [q * .178, .505, .5], [0, q * Math.PI / 2, 0]); }
  // mesin diesel satu silinder
  b.add('merah', RB(.34, .32, .5), [0, .73, .56], undefined, 1, MR); b.add('merah', RB(.36, .17, .5, .05), [0, .96, .58], undefined, 1, MR); b.add('merah', RB(.3, .08, .26, .03), [0, 1.06, .68], undefined, 1, MR);
  b.silinder('krom', .035, .035, .03, [.07, 1.11, .7], undefined, '#e8e8ea', 14); b.silinder('hitam', .03, .03, .03, [-.08, 1.11, .72], undefined, '#1a1a1a', 12);
  b.add('besi', RB(.27, .26, .17, .02), [0, .7, .87], undefined, 1, '#b9bcc0'); b.add('krom', RB(.31, .19, .05, .02), [0, .93, .85], undefined, 1, '#eef0f2'); for (let i = 0; i < 6; i++) b.kotak('hitam', .22, .012, .012, [0, .88 + i * .021, .878], undefined, '#33363a');
  for (const x of [-.09, .09]) { b.silinder('hitam', .047, .05, .05, [x, .84, .97], [1.57, 0, 0], '#202326', 16); b.silinder('kaca', .04, .04, .012, [x, .84, 1], [1.57, 0, 0], '#fff6d8', 16); }
  for (let i = 0; i < 5; i++) b.kotak('besi', .3, .009, .1, [0, .6 + i * .035, .965], undefined, '#8d9196');
  b.silinder('besi', .05, .05, .11, [0, .68, .99], [1.57, 0, 0], '#c9ccd0', 12); b.silinder('kuning', .02, .02, .05, [.1, .62, .97], [1.57, 0, 0], '#e8b020', 8); M.kuning = M.biru;
  // knalpot, saringan udara, pipa solar
  b.silinder('krom', .055, .055, .24, [-.1, 1.21, .46], undefined, '#d9dbde', 16); b.silinder('krom', .03, .045, .05, [-.1, 1.355, .46], undefined, '#c9ccd0', 14); b.pipa('hitam', [[-.1, 1.36, .46], [-.1, 1.43, .46], [-.1, 1.47, .5]], .02, '#26292c'); b.silinder('besi', .028, .028, .1, [-.1, 1.05, .46], undefined, '#77706a', 10);
  b.silinder('hitam', .055, .06, .1, [.1, 1.11, .44], undefined, '#1c1e20', 16); b.silinder('hitam', .065, .065, .025, [.1, 1.17, .44], undefined, '#26292c', 16); b.pipa('kuning', [[.17, .95, .7], [.21, .88, .76], [.16, .78, .82]], .007, '#d9c27a', 5);
  // gardan dan gerbang gigi
  b.add('biru', RB(.28, .34, .34, .04), [0, .52, -.02], undefined, 1, MB); b.silinder('biru', .085, .085, .58, [0, .47, 0], [0, 0, 1.57], MB, 16); b.silinder('biru', .11, .11, .05, [.19, .47, 0], [0, 0, 1.57], '#123a78', 16); b.silinder('biru', .11, .11, .05, [-.19, .47, 0], [0, 0, 1.57], '#123a78', 16); b.add('merah', RB(.2, .2, .26, .03), [0, .76, -.06], undefined, 1, MR);
  for (const q of [-1, 1]) for (let i = 0; i < 6; i++) b.silinder('besi', .011, .011, .02, [q * .222, .47 + Math.sin(i * 1.047) * .085, Math.cos(i * 1.047) * .085], [0, 0, 1.57], '#c9ccd0', 6);
  // sabuk V, puli, pelindung
  b.silinder('hitam', .12, .12, .05, [.24, .66, .02], [0, 0, 1.57], '#2a2d30', 22); b.silinder('besi', .05, .05, .07, [.24, .66, .02], [0, 0, 1.57], '#a8abb0', 12); for (const x of [.232, .252]) { b.batang('karet', [x, .78, .04], [x, .815, .56], .008, '#17181a'); b.batang('karet', [x, .54, .04], [x, .655, .58], .008, '#17181a'); }
  b.pipa('merah', [[.3, .6, -.12], [.3, .78, -.1], [.3, .87, .06], [.3, .9, .3]], .018, MR, 6);
  // setang: satu kotak lebar dari gardan, bercabang dua, lalu rata di pegangan; palang pelindung melintang di atas
  balok(b, 'merah', [0, .68, .06], [0, .94, -.5], .2, .11, MR, .22, .075); balok(b, 'merah', [0, .62, -.1], [0, .78, -.3], .12, .1, '#b81e13', .1, .05);
  for (const q of [-1, 1]) {
    balok(b, 'merah', [q * .065, .925, -.44], [q * .272, 1.092, -1.13], .07, .072, MR, .05, .052); balok(b, 'merah', [q * .271, 1.088, -1.1], [q * .285, 1.07, -1.36], .046, .05, MR, .034, .036);
    b.silinder('karet', .0235, .0235, .2, [q * .286, 1.064, -1.455], [1.57 - .07, 0, 0], '#141516', 16); b.silinder('karet', .029, .029, .014, [q * .286, 1.071, -1.355], [1.57, 0, 0], '#141516', 16); for (let i = 0; i < 7; i++) b.silinder('karet', .0255, .0255, .006, [q * .286, 1.07 - i * .0019, -1.38 - i * .025], [1.57, 0, 0], '#1d1f21', 16);
    b.kotak('merah', .03, .07, .05, [q * .282, 1.025, -1.33], [.25, 0, 0], MR); b.kotak('merah', .05, .07, .04, [q * .262, 1.04, -1.06], [.3, 0, 0], MR);
    b.pipa('besi', [[q * .283, .99, -1.33], [q * .2, .84, -.8], [q * .12, .66, -.2]], .0042, '#a9adb2', 5, 16);
  }
  b.pipa('merah', [[.272, 1.09, -1.2], [.262, 1.19, -1.15], [.225, 1.215, -1.13], [-.225, 1.215, -1.13], [-.262, 1.19, -1.15], [-.272, 1.09, -1.2]], .0125, MR, 8, 60);
  b.add('stiker', new THREE.PlaneGeometry(.18, .05), [0, .895, -.27], [-1.13, Math.PI, 0]);
  b.pipa('besi', [[.245, 1.03, -1.08], [.16, .88, -.7], [.1, .66, -.05]], .0045, '#a9adb2', 5, 16);
  // palang pasak: enam lubang bernomor untuk rakkala
  b.kotak('biru', .1, .13, .32, [0, .5, -.33], undefined, MB); b.kotak('cat', .78, .02, .085, [geserNo(3.5), .565, -.54], undefined, '#1d2023'); b.kotak('cat', .78, .02, .085, [geserNo(3.5), .435, -.54], undefined, '#1d2023'); b.kotak('cat', .78, .15, .016, [geserNo(3.5), .5, -.496], undefined, '#17191c');
  for (let n = 1; n < 7; n++) for (const y of [.576, .424]) b.silinder('besi', .019, .019, .004, [geserNo(n), y, -.545], undefined, '#8f959b', 12);
  b.add('nomor', new THREE.PlaneGeometry(.72, .096), [geserNo(3.5), .628, -.51], [.85, Math.PI, 0]); b.kotak('cat', .74, .008, .11, [geserNo(3.5), .62, -.505], [-.72, 0, 0], '#17191c');
  badan.add(b.jadi(M));
  // roda sangkar besi
  const roda = q => {
    const w = new Bld(), g = new THREE.Group(), R = .47, K = '#1f2226';
    for (const x of [-.13, .13]) w.add('roda', new THREE.TorusGeometry(R - .035, .0115, 7, 48), [x, 0, 0], [0, 1.5708, 0], 1, K);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, c = Math.cos(a), s = Math.sin(a), P = (u, v) => [0, s * (R + u) + c * v, c * (R + u) - s * v]; w.kotak('roda', .34, .008, .088, P(-.012, 0), [-a + .5, 0, 0], K); w.kotak('roda', .34, .008, .05, P(.012, .042), [-a + 1.95, 0, 0], '#2b2f34'); for (const x of [-.168, .168]) w.kotak('roda', .006, .035, .085, [x, ...P(0, .01).slice(1)], [-a + .5, 0, 0], K); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .2, x = i % 2 ? .13 : -.13; w.batang('roda', [x * .3, Math.sin(a) * .07, Math.cos(a) * .07], [x, Math.sin(a) * (R - .035), Math.cos(a) * (R - .035)], .0125, K); }
    w.silinder('roda', .105, .105, .03, [q * .035, 0, 0], [0, 0, 1.57], '#17191c', 20); w.silinder('roda', .05, .05, .15, [0, 0, 0], [0, 0, 1.57], '#1d4f9a', 14); for (let i = 0; i < 5; i++) w.silinder('besi', .012, .012, .05, [q * .035, Math.sin(i * 1.257) * .075, Math.cos(i * 1.257) * .075], [0, 0, 1.57], '#c9b27a', 6); g.add(w.jadi(M)); g.position.set(q * .46, .47, 0); badan.add(g); return g;
  };
  const rodaL = roda(1), rodaR = roda(-1);
  // roda gila
  const f = new Bld(); f.silinder('krom', .205, .205, .06, [0, 0, 0], [0, 0, 1.57], '#d3d6da', 30); f.silinder('hitam', .1, .1, .075, [0, 0, 0], [0, 0, 1.57], '#2a2d30', 20); f.silinder('krom', .04, .04, .09, [0, 0, 0], [0, 0, 1.57], '#eee', 12); for (let i = 0; i < 4; i++) f.silinder('hitam', .026, .026, .064, [0, Math.sin(i * 1.57) * .15, Math.cos(i * 1.57) * .15], [0, 0, 1.57], '#17181a', 10);
  const gila = f.jadi(M); gila.position.set(.235, .735, .6); badan.add(gila);
  const tuas = (p, fn) => { const q = new Bld(); fn(q); const g = q.jadi(M); g.position.set(...p); badan.add(g); return g; };
  const kait = q => tuas([q * .284, 1.0, -1.335], w => { w.pipa('krom', [[0, .012, .012], [0, -.006, -.05], [0, -.022, -.12], [0, -.06, -.175], [0, -.085, -.185]], .0085, '#d8c48a', 8, 22); w.silinder('besi', .011, .011, .05, [0, 0, 0], [0, 0, 1.57], '#b9bdc2', 10); });
  const kopL = kait(1), kopR = kait(-1);
  const utama = tuas([.235, 1.1, -1.08], q => { q.batang('krom', [0, 0, 0], [0, .17, -.012], .007, '#e3e5e8', 8); q.add('karet', new THREE.SphereGeometry(.026, 14, 12), [0, .19, -.013], undefined, [1, 1.25, 1], '#101113'); q.silinder('karet', .012, .016, .03, [0, .155, -.011], undefined, '#101113', 10); });
  const gas = tuas([-.235, 1.115, -1.06], q => { q.batang('krom', [0, 0, 0], [-.05, .05, -.015], .006, '#e3e5e8'); q.add('karet', new THREE.SphereGeometry(.014, 10, 8), [-.055, .056, -.016], undefined, 1, '#c9281c'); });
  const kaki = tuas([0, .5, .98], q => { q.pipa('hitam', [[.15, 0, 0], [.19, -.48, .06], [-.19, -.48, .06], [-.15, 0, 0]], .014, '#1d2023'); });
  const pasak = new THREE.Group(); pasak.position.set(0, .5, -.545); badan.add(pasak);
  return { G, badan, rodaL, rodaR, gila, kopL, kopR, utama, gas, kaki, pasak, M, alat: modelAlat(M) };
}

class Traktor {
  constructor(scene, T) {
    Object.assign(this, { x: 2.2, z: -1.6, yaw: 0, v: 0, w: 0, rpm: 0, hidup: false, no: 3, noA: 3, kop: 1, kopA: 1, gas: .3, kl: 0, kr: 0, jl: 0, jr: 0, tl: 0, tr: 0, gp: null, macet: 0, pasang: null, angkat: 1, angkatT: 1, kec: 1.6, kondisi: { salaga: 100, rakkala: 100 }, selip: 0, beban: 0, pitch: 0, roll: 0, y: 0, tenaga: 100, jarak: 0, goyang: 0, muat: false, hit: 0, permukaan: 'tanah' });
    this.m = modelTraktor(T); scene.add(this.m.G); this.m.G.rotation.order = 'YXZ';
    for (const k of ['salaga', 'rakkala']) scene.add(this.m.alat[k]);
  }
  maju() { return [Math.sin(this.yaw), Math.cos(this.yaw)]; }
  titik(l, y, f) { return this.m.badan.localToWorld(V3(l, y, f)); }
  // dunia dari lokal datar (tanpa kemiringan)
  datar(l, f) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.x + l * c + f * s, this.z - l * s + f * c]; }
  pasangAlat(k) { if (this.pasang && this.pasang !== k) throw new Error('alat lama belum dilepas'); const g = this.m.alat[k]; this.m.pasak.add(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); this.pasang = k; this.angkat = this.angkatT = 1; if (k === 'rakkala') this.muat = false; }
  muatRakkala() { const g = this.m.alat.rakkala; this.m.badan.add(g); g.position.set(0, .82, 1.06); g.rotation.set(0, Math.PI, 0); this.muat = true; }
  lepasAlat() { const k = this.pasang; this.pasang = null; return k; }
  // tl, tr: joystick -1 (tarik ke belakang) .. 1 (dorong ke depan)
  langkah(dt, ev) {
    this.jl = damp(this.jl, this.tl, 11, dt); this.jr = damp(this.jr, this.tr, 11, dt); this.kl = clamp(-this.jl); this.kr = clamp(-this.jr); this.kopA = damp(this.kopA, this.kop, 9, dt); this.noA = damp(this.noA, this.no, 9, dt);
    // kemiringan diukur di jalur kedua roda, bukan di tengah: batu boleh lewat di kolong
    const rt = f => (tinggi(...this.datar(.46, f)) + tinggi(...this.datar(-.46, f))) / 2, hf = rt(.7), hb = rt(-.7), wl = this.datar(.46, 0), wr = this.datar(-.46, 0), yl = tinggi(...wl), yr = tinggi(...wr);
    const lereng = Math.atan2(hf - hb, 1.4), pid = sawah.petakDi(this.x, this.z), dj = gridH(this.x, this.z, grid.d); this.pid = pid; this.permukaan = pid >= 0 ? 'lumpur' : dj < 3 ? 'aspal' : 'tanah';
    const bajak = this.pasang === 'rakkala', gs = bajak ? geserNo(this.noA) : 0, turun = this.pasang && this.angkat < .5 ? 1 - this.angkat : 0, [ax, az] = this.datar(gs, -1.1), lum = sawah.petakDi(ax, az) >= 0;
    // sasaran laju tiap roda: kopling utama membuat jalan sendiri, joystick menambah, menahan, atau memundurkan
    const gerak = this.hidup ? 1 : 0, jalan = this.kop ? 0 : 1, f = j => Math.abs(j) < .04 ? jalan : j > 0 ? lerp(jalan, 1.2, j) : lerp(jalan, -.6, -j), fl = f(this.jl), fr = f(this.jr), V = lerp(LAJU0, LAJU1, this.gas) * gerak, lemah = this.tenaga < 12 ? .7 : 1;
    let seret = 0; if (turun) { seret = (bajak ? (lum ? 1250 : 2600) : lum ? 640 : 1900) * turun; if (bajak && lum && !sawah.sudah(...this.datar(gs, -.62))) seret *= 1.4; }
    let vt = (fl + fr) / 2 * V; if (pid >= 0) vt *= .78; const R = BERAT * 9.8 * (pid >= 0 ? .15 : dj < 3 ? .045 : .07) + seret + Math.max(0, Math.sin(lereng) * Math.sign(vt) * BERAT * 9.8) * TANJAK, mx = DAYA / R * lerp(.45, 1, this.gas); this.beban = damp(this.beban, clamp(Math.abs(vt) / mx, 0, 1.4) * (vt ? 1 : 0), 5, dt); vt = clamp(vt, -mx, mx); if (turun) vt = clamp(vt, -.7, bajak ? 1.35 : 1.7);
    const ak = (Math.abs(vt) < Math.abs(this.v) ? 4.2 : 1.9) * dt; this.v += clamp(vt - this.v, -ak, ak); if (!gerak && !vt && lereng) this.v = damp(this.v, 0, 5, dt); if (Math.abs(this.v) < .004 && !vt) this.v = 0;
    const tg = this.hidup ? (RPM0 + this.gas * (RPMX - RPM0)) * (1 - .24 * clamp(this.beban)) : 0; this.rpm = this.hidup ? damp(this.rpm, tg, 3.2, dt) : Math.max(0, this.rpm - 1400 * dt);
    this.macet = this.hidup && turun && !lum && Math.abs(vt) > .1 && bajak ? this.macet + dt : 0; if (this.macet > 5) { this.hidup = false; this.macet = 0; ev.mati = true; }
    this.selip = damp(this.selip, this.hidup && vt ? .5 * smooth(.9, 1.3, this.beban) : 0, 5, dt);
    // belok dari beda laju roda kiri dan kanan
    const beda = (fr - fl) * Math.max(V, .9) * gerak * .42, liar = (noise(this.jarak * .5, 3) - .5) * Math.min(1, Math.abs(this.v)) * (pid >= 0 ? .025 : .012), tarikan = bajak && turun ? gs * -.03 * clamp(this.v) : 0;
    this.w = damp(this.w, clamp(beda, -.95, .95) * lerp(1, .55, turun) * lemah * (Math.abs(this.v) > 2.2 ? .7 : 1) + liar + tarikan, 6.5, dt); this.yaw += this.w * dt;
    const nx = this.x + Math.sin(this.yaw) * this.v * dt, nz = this.z + Math.cos(this.yaw) * this.v * dt; let bebasJ = true;
    for (const f of [.95, 0]) { const px = nx + Math.sin(this.yaw) * f, pz = nz + Math.cos(this.yaw) * f, ob = tabrakPadat(px, pz, .42); if (ob && (ob[0] - this.x) * Math.sin(this.yaw) * this.v + (ob[1] - this.z) * Math.cos(this.yaw) * this.v > 0) { bebasJ = false; if (Math.abs(this.v) > .35) ev.tabrak = Math.abs(this.v); this.v *= -.15; break; } }
    if (bebasJ) { this.x = nx; this.z = nz; this.jarak += Math.abs(this.v) * dt; }
    // angkat / turun alat
    const ka = this.angkatT > this.angkat ? this.kec : 2.2; this.angkat = clamp(this.angkat + Math.sign(this.angkatT - this.angkat) * Math.min(ka * dt, Math.abs(this.angkatT - this.angkat)));
    // garap tanah
    if (this.pasang && this.angkat < .35 && this.v > .05 && lum) {
      if (!this.gp || Math.hypot(ax - this.gp[0], az - this.gp[1]) > .12) { sawah.garis(this.pasang, ax, az, this.yaw, !this.gp); this.gp = [ax, az]; }
      if (this.hit <= 0) for (const b of sawah.batuDekat(ax, az)) { const dx = b.x - ax, dz = b.z - az, f = dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw), l = dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw); if (Math.abs(f) < b.r + .12 && Math.abs(l) < (bajak ? .17 : 1.02) + b.r * .8) { ev.batu = Math.abs(this.v); this.hit = 1.6; this.v *= .1; this.rpm *= .72; break; } }
    } else if (!lum || this.angkat >= .35 || this.v < -.05) this.gp = null;
    this.hit -= dt; if (pid >= 0 && Math.abs(this.v) + Math.abs(this.w) * .4 > .05) { sawah.jejak(...wl, this.yaw, 1); sawah.jejak(...wr, this.yaw, -1); }
    // sikap badan
    const e = 1 - Math.exp(-11 * dt); this.y = lerp(this.y, (yl + yr) / 2 - (pid >= 0 ? .05 : 0), e); this.pitch = lerp(this.pitch, -lereng * .9 + this.angkat * (this.pasang ? .055 : 0), 1 - Math.exp(-7 * dt)); this.roll = lerp(this.roll, Math.atan2(yl - yr, .92), e);
    this.pose(dt);
  }
  pose(dt) {
    const m = this.m; m.G.position.set(this.x, this.y, this.z); m.G.rotation.set(this.pitch, this.yaw, this.roll);
    const k = this.hidup ? clamp(1.25 - this.rpm / RPMX, .25, 1) * .0036 : 0; this.fase = (this.fase || 0) + this.rpm / 60 * 6.283 * dt; m.badan.position.set(Math.sin(this.fase * .5) * k * .5, Math.sin(this.fase) * k, Math.sin(this.fase * .5 + 1) * k);
    m.gila.rotation.x += this.rpm / 60 * 6.283 * dt * .31; const sl = this.selip * Math.sign(this.v || 1); m.rodaL.rotation.x += (this.v + sl - this.w * .46) / .47 * dt; m.rodaR.rotation.x += (this.v + sl + this.w * .46) / .47 * dt;
    m.kopL.rotation.x = -this.jl * .3; m.kopR.rotation.x = -this.jr * .3; m.utama.rotation.x = .55 - 1.0 * this.kopA; m.gas.rotation.y = this.gas * .9;
    m.kaki.rotation.x = damp(m.kaki.rotation.x, this.naik ? 1.75 : 0, 6, dt); m.pasak.rotation.x = this.angkat * .5 - .02; m.pasak.position.y = .5 + this.angkat * .03 - (1 - this.angkat) * .02; m.pasak.position.x = this.pasang === 'rakkala' ? geserNo(this.noA) : 0;
    m.G.updateMatrixWorld(true);
  }
  setLumpur(a) { const r = this.m.M.roda; r.color.setRGB(1 + a * .9, 1 + a * .35, 1 - a * .1); r.roughness = .6 + a * .3; }
}
// Rintangan padat (pohon, tiang, rumah) memakai sel 8 m.
const selPadat = new Map();
function susunPadat() { selPadat.clear(); for (const p of dunia.padat) for (let i = Math.floor((p[0] - p[2] - 1) / 8); i <= Math.floor((p[0] + p[2] + 1) / 8); i++) for (let j = Math.floor((p[1] - p[2] - 1) / 8); j <= Math.floor((p[1] + p[2] + 1) / 8); j++) { const k = i + ',' + j; (selPadat.get(k) || selPadat.set(k, []).get(k)).push(p); } }
function tabrakPadat(x, z, r) { const L = selPadat.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)); if (L) for (const p of L) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < (p[2] + r) ** 2) return p; return null; }
