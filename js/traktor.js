'use strict';
// Traktor tangan: model rinci + fisika mesin, kopling, gigi 1-8, kopling belok kiri/kanan.
// Kerangka lokal: +z depan, +x kiri, titik nol di tanah tepat di bawah as roda.
const GIGI = [.6, .95, 1.35, 1.85, 2.5, 3.3, 4.3, 5.5];   // m/s pada putaran penuh
const TANJAK = 2.5;   // beban tanjakan terasa: alat, lumpur di roda, dan pengemudi ikut terangkat
const RPM0 = 800, RPMX = 2200, BERAT = 450;

function stikerTraktor() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 512, 96);
  [['#173f86', 0], ['#e2661b', 46], ['#f2b21c', 78], ['#c9281c', 104]].forEach(([k, x]) => { g.fillStyle = k; g.beginPath(); g.moveTo(x, 96); g.lineTo(x + 60, 0); g.lineTo(x + 60 + (x ? 26 : 46), 0); g.lineTo(x + (x ? 26 : 46), 96); g.fill(); });
  g.fillStyle = '#c9281c'; g.font = 'italic 64px Judul, "Arial Black", sans-serif'; g.textBaseline = 'middle'; g.fillText('UGI', 206, 52); g.fillStyle = '#173f86'; g.font = 'italic 40px Judul, "Arial Black", sans-serif'; g.fillText('B 1000', 338, 55);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Permukaan singkal (bajak) yang melengkung.
function geoSingkal(sisi) {
  const nu = 12, nv = 9, p = [], uv = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, tw = v * v * .95;                       // u: panjang, v: tinggi
    const w = lerp(.04, .36, u) * (1 - .22 * (1 - v)), z = -.46 * u + .1 * v * u + .05 * v;
    p.push(sisi * (w * Math.cos(tw * .6) + .13 * tw * u), v * .36 - .06 * u * (1 - v) + .05 * u * v, z + .14 * Math.sin(v * 2.4) * (1 - u * .4) - .1 * tw); uv.push(u, v);
    if (i < nu && j < nv) { const a = j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function modelAlat(M) {
  // Salaga: batang panjang bergigi banyak
  const s = new Bld(), LB = 2.05;
  s.kotak('hitam', LB, .13, .014, [0, -.2, -.62], [.12, 0, 0], '#23262a'); s.kotak('hitam', LB, .012, .1, [0, -.14, -.66], [.12, 0, 0], '#2b2f33');
  for (const x of [-LB / 2, LB / 2]) s.kotak('hitam', .012, .13, .1, [x, -.2, -.655], [.12, 0, 0], '#23262a');
  for (let i = 0; i < 19; i++) { const x = (i - 9) * .111; s.kotak('besi', .026, .17, .011, [x, -.34, -.605], [-.18, 0, 0], '#4a4d50'); s.kotak('besi', .024, .12, .01, [x, -.475, -.56], [-.55, 0, 0], '#8d8a84'); }
  for (const q of [-1, 1]) s.batang('hitam', [q * .03, -.02, -.1], [q * .2, -.14, -.62], .02, '#2b2f33');
  s.kotak('hitam', .07, .05, .56, [0, -.08, -.36], [-.22, 0, 0], '#23262a'); s.kotak('hitam', .06, .34, .05, [0, .06, -.14], undefined, '#2b2f33'); s.silinder('hitam', .035, .035, .12, [0, .02, -.02], [0, 0, 1.57], '#3a3e42'); for (const y of [.02, .1, .18]) s.silinder('besi', .012, .012, .09, [0, y, -.14], [0, 0, 1.57], '#a8a39a', 8);
  // Rakkala: dua singkal
  const r = new Bld();
  for (const q of [-1, 1]) {
    r.add('singkal', geoSingkal(q), [q * .07, -.5, -.42]); r.kotak('karat', .05, .5, .07, [q * .1, -.2, -.5], [.12, 0, 0], '#6a4a36'); r.kotak('mata', .06, .02, .2, [q * .07, -.5, -.36], [.2, 0, 0], '#d4d2cc'); r.kotak('karat', .02, .1, .44, [q * .07, -.46, -.62], undefined, '#7a5a44');
    r.batang('karat', [q * .1, -.24, -.52], [q * .36, -.2, -.72], .016, '#6a4a36');
  }
  r.kotak('karat', .36, .06, .07, [0, .02, -.5], undefined, '#5e4434'); r.kotak('karat', .08, .07, .56, [0, .02, -.26], undefined, '#6a4a36'); r.silinder('hitam', .035, .035, .14, [0, .02, -.02], [0, 0, 1.57], '#3a3e42'); r.silinder('besi', .016, .016, .46, [0, .16, -.5], undefined, '#a8a39a', 8); r.silinder('merah', .045, .045, .03, [0, .4, -.5], undefined, '#c9281c', 10);
  return { salaga: s.jadi(M), rakkala: r.jadi(M) };
}
function modelTraktor(T) {
  const m = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const M = { merah: m({ roughness: .34, metalness: .1 }), biru: m({ roughness: .42, metalness: .15 }), hitam: m({ roughness: .55, metalness: .2 }), karet: m({ roughness: .9 }), besi: m({ roughness: .42, metalness: .65 }), krom: m({ roughness: .16, metalness: .95 }), karat: m({ roughness: .8, metalness: .3 }), mata: m({ roughness: .25, metalness: .9 }), singkal: m({ color: '#a8795a', roughness: .5, metalness: .45, side: THREE.DoubleSide }), stiker: new THREE.MeshStandardMaterial({ map: stikerTraktor(), roughness: .4 }), roda: m({ roughness: .6, metalness: .25 }), kaca: m({ roughness: .05, emissive: '#554', metalness: .1 }) };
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
  b.add('biru', RB(.28, .34, .34, .04), [0, .52, -.02], undefined, 1, MB); b.silinder('biru', .085, .085, .58, [0, .45, 0], [0, 0, 1.57], MB, 16); b.silinder('biru', .11, .11, .05, [.19, .45, 0], [0, 0, 1.57], '#123a78', 16); b.silinder('biru', .11, .11, .05, [-.19, .45, 0], [0, 0, 1.57], '#123a78', 16); b.add('merah', RB(.2, .2, .26, .03), [0, .76, -.06], undefined, 1, MR);
  for (const q of [-1, 1]) for (let i = 0; i < 6; i++) b.silinder('besi', .011, .011, .02, [q * .222, .45 + Math.sin(i * 1.047) * .085, Math.cos(i * 1.047) * .085], [0, 0, 1.57], '#c9ccd0', 6);
  // sabuk V, puli, pelindung
  b.silinder('hitam', .12, .12, .05, [.24, .66, .02], [0, 0, 1.57], '#2a2d30', 22); b.silinder('besi', .05, .05, .07, [.24, .66, .02], [0, 0, 1.57], '#a8abb0', 12); for (const x of [.232, .252]) { b.batang('karet', [x, .78, .04], [x, .815, .56], .008, '#17181a'); b.batang('karet', [x, .54, .04], [x, .655, .58], .008, '#17181a'); }
  b.pipa('merah', [[.3, .6, -.12], [.3, .78, -.1], [.3, .87, .06], [.3, .9, .3]], .018, MR, 6);
  // setang
  for (const q of [-1, 1]) {
    b.pipa('merah', [[q * .09, .7, -.12], [q * .11, .84, -.3], [q * .17, .93, -.7], [q * .25, .99, -1.12], [q * .28, 1, -1.3]], .026, MR, 10, 26);
    b.pipa('merah', [[q * .09, .8, -.02], [q * .12, .98, -.3], [q * .2, 1.03, -.72], [q * .27, 1.01, -1.2]], .016, MR, 8, 20);
    b.silinder('karet', .025, .025, .2, [q * .285, 1.002, -1.42], [1.57 + .01, 0, 0], '#141516', 14); b.silinder('karet', .03, .03, .012, [q * .285, 1.002, -1.318], [1.57, 0, 0], '#141516', 14);
    b.pipa('karet', [[q * .28, .95, -1.28], [q * .22, .86, -.9], [q * .15, .7, -.4], [q * .1, .6, -.16]], .006, '#17181a', 5, 18);
  }
  b.kotak('merah', .36, .035, .05, [0, .95, -.78], undefined, MR); b.kotak('merah', .25, .11, .012, [0, .88, -.46], [.9, 0, 0], MR); b.add('stiker', new THREE.PlaneGeometry(.26, .05), [0, .972, -.79], [-1.1, Math.PI, 0]);
  b.kotak('hitam', .09, .12, .12, [0, .4, -.24], undefined, '#26292c'); badan.add(b.jadi(M));
  // roda sangkar besi
  const roda = q => {
    const w = new Bld(), g = new THREE.Group(), R = .43;
    for (const x of [-.13, .13]) w.add('roda', new THREE.TorusGeometry(R - .03, .013, 6, 36), [x, 0, 0], [0, 1.5708, 0], 1, '#24406e');
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, c = Math.cos(a), s = Math.sin(a); w.kotak('roda', .32, .012, .105, [0, s * R, c * R], [-a + .55, 0, 0], '#2a2d31'); w.kotak('roda', .32, .035, .01, [0, s * (R + .025) + c * .03, c * (R + .025) - s * .03], [-a + .55, 0, 0], '#35393e'); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .2, x = i % 2 ? .13 : -.13; w.batang('roda', [x * .35, Math.sin(a) * .05, Math.cos(a) * .05], [x, Math.sin(a) * (R - .03), Math.cos(a) * (R - .03)], .013, '#24406e'); }
    w.silinder('roda', .055, .055, .13, [0, 0, 0], [0, 0, 1.57], '#24406e', 14); w.silinder('besi', .03, .03, .16, [0, 0, 0], [0, 0, 1.57], '#b0b3b8', 10); g.add(w.jadi(M)); g.position.set(q * .46, .45, 0); badan.add(g); return g;
  };
  const rodaL = roda(1), rodaR = roda(-1);
  // roda gila
  const f = new Bld(); f.silinder('krom', .205, .205, .06, [0, 0, 0], [0, 0, 1.57], '#d3d6da', 30); f.silinder('hitam', .1, .1, .075, [0, 0, 0], [0, 0, 1.57], '#2a2d30', 20); f.silinder('krom', .04, .04, .09, [0, 0, 0], [0, 0, 1.57], '#eee', 12); for (let i = 0; i < 4; i++) f.silinder('hitam', .026, .026, .064, [0, Math.sin(i * 1.57) * .15, Math.cos(i * 1.57) * .15], [0, 0, 1.57], '#17181a', 10);
  const gila = f.jadi(M); gila.position.set(.235, .735, .6); badan.add(gila);
  const tuas = (p, fn) => { const q = new Bld(); fn(q); const g = q.jadi(M); g.position.set(...p); badan.add(g); return g; };
  const kopL = tuas([.285, .965, -1.27], q => { q.pipa('krom', [[0, 0, 0], [.004, -.032, -.06], [.006, -.045, -.2]], .0085, '#e3e5e8', 8); q.silinder('merah', .012, .012, .05, [.006, -.045, -.2], [1.57, 0, 0], MR, 8); });
  const kopR = tuas([-.285, .965, -1.27], q => { q.pipa('krom', [[0, 0, 0], [-.004, -.032, -.06], [-.006, -.045, -.2]], .0085, '#e3e5e8', 8); q.silinder('merah', .012, .012, .05, [-.006, -.045, -.2], [1.57, 0, 0], MR, 8); });
  const utama = tuas([.065, .8, -.2], q => { q.pipa('krom', [[0, 0, 0], [0, .17, -.07], [.01, .36, -.19]], .0105, '#e3e5e8', 8); q.add('karet', new THREE.SphereGeometry(.026, 12, 10), [.01, .375, -.2], undefined, 1, '#15181c'); });
  const gigi = tuas([-.065, .8, -.18], q => { q.pipa('krom', [[0, 0, 0], [0, .14, -.06], [0, .27, -.14]], .009, '#e3e5e8', 8); q.add('merah', new THREE.SphereGeometry(.024, 12, 10), [0, .285, -.148], undefined, 1, '#e0a51c'); });
  const gas = tuas([-.2, .985, -1.02], q => { q.batang('krom', [0, 0, 0], [-.05, .05, -.015], .006, '#e3e5e8'); q.add('karet', new THREE.SphereGeometry(.014, 10, 8), [-.055, .056, -.016], undefined, 1, '#c9281c'); });
  const kaki = tuas([0, .5, .98], q => { q.pipa('hitam', [[.15, 0, 0], [.19, -.48, .06], [-.19, -.48, .06], [-.15, 0, 0]], .014, '#1d2023'); });
  const pasak = new THREE.Group(); pasak.position.set(0, .4, -.28); badan.add(pasak);
  return { G, badan, rodaL, rodaR, gila, kopL, kopR, utama, gigi, gas, kaki, pasak, M, alat: modelAlat(M) };
}

class Traktor {
  constructor(scene, T) {
    Object.assign(this, { x: 2.2, z: -1.6, yaw: 0, v: 0, w: 0, rpm: 0, hidup: false, gigi: 0, kop: 1, kopA: 1, gas: .15, kl: 0, kr: 0, tl: 0, tr: 0, pasang: null, angkat: 1, angkatT: 1, kec: 1.6, kondisi: { salaga: 100, rakkala: 100 }, selip: 0, beban: 0, pitch: 0, roll: 0, y: 0, tenaga: 100, jarak: 0, goyang: 0, muat: false, hit: 0, permukaan: 'tanah' });
    this.m = modelTraktor(T); scene.add(this.m.G); this.m.G.rotation.order = 'YXZ';
    for (const k of ['salaga', 'rakkala']) scene.add(this.m.alat[k]);
  }
  maju() { return [Math.sin(this.yaw), Math.cos(this.yaw)]; }
  titik(l, y, f) { return this.m.badan.localToWorld(V3(l, y, f)); }
  // dunia dari lokal datar (tanpa kemiringan)
  datar(l, f) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.x + l * c + f * s, this.z - l * s + f * c]; }
  pasangAlat(k) { if (this.pasang && this.pasang !== k) throw new Error('alat lama belum dilepas'); const g = this.m.alat[k]; this.m.pasak.add(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); this.pasang = k; this.angkat = this.angkatT = 1; if (k === 'rakkala') this.muat = false; }
  muatRakkala() { const g = this.m.alat.rakkala; this.m.badan.add(g); g.position.set(0, .74, 1.08); g.rotation.set(0, Math.PI, 0); this.muat = true; }
  lepasAlat() { const k = this.pasang; this.pasang = null; return k; }
  gantiGigi(n) { if (n === this.gigi) return 'sama'; if (this.kopA < .6 && this.hidup) return 'kasar'; this.gigi = n; return 'ok'; }

  langkah(dt, ev) {
    // tuas ditarik pelan: kawat koplingnya berat
    this.kl = damp(this.kl, this.tl, 7, dt); this.kr = damp(this.kr, this.tr, 7, dt); this.kopA = damp(this.kopA, this.kop, this.kop ? 9 : 3.2, dt);
    // kemiringan diukur di jalur kedua roda, bukan di tengah: batu boleh lewat di kolong
    const rt = f => (tinggi(...this.datar(.46, f)) + tinggi(...this.datar(-.46, f))) / 2, hf = rt(.7), hb = rt(-.7), wl = this.datar(.46, 0), wr = this.datar(-.46, 0), yl = tinggi(...wl), yr = tinggi(...wr);
    const lereng = Math.atan2(hf - hb, 1.4), pid = sawah.petakDi(this.x, this.z), dj = gridH(this.x, this.z, grid.d); this.pid = pid;
    this.permukaan = pid >= 0 ? 'lumpur' : dj < 3 ? 'aspal' : 'tanah';
    const turun = this.pasang && this.angkat < .5 ? 1 - this.angkat : 0, [ax, az] = this.datar(0, -.82), lum = sawah.petakDi(ax, az) >= 0;
    let seret = 0;
    if (turun) { const o = this.pasang === 'salaga'; seret = lum ? (o ? 620 : 1300) : (o ? 2100 : 2900); if (!o && lum && ev.mentah) seret *= 1.55; seret *= turun; }
    const guling = BERAT * 9.8 * (pid >= 0 ? .15 : dj < 3 ? .045 : .075), mu = pid >= 0 ? .72 : .85, Fmax = mu * 400 * 9.8;
    const gv = this.gigi > 0 ? GIGI[this.gigi - 1] : this.gigi < 0 ? -.75 : 0, N = 10, h = dt / N; let Fe = 0;
    for (let i = 0; i < N; i++) {
      let Tc = 0;
      if (gv && this.hidup) { const s = this.rpm - (this.v + this.selip * Math.sign(gv)) / gv * RPMX; Tc = clamp(s * .07, -36, 36) * clamp(1 - this.kopA * 1.25); }
      if (this.hidup) {
        const tg = RPM0 + this.gas * (RPMX - RPM0), kuat = 30 * smooth(250, 1100, this.rpm), Tm = clamp((tg - this.rpm) * .22 + 2, -7, kuat);
        this.rpm = Math.max(0, this.rpm + (Tm - 2 - Tc) / .42 * h * 9.55);
        if (this.rpm < 330) { this.hidup = false; ev.mati = true; }
      } else this.rpm = Math.max(0, this.rpm - 1400 * h);
      Fe = gv ? Tc * 230 / gv * .86 : 0;
      const F = clamp(Fe, -Fmax, Fmax), g = BERAT * 9.8 * Math.sin(lereng) * (lereng > 0 ? TANJAK : 1), rem = this.kopA > .8 ? (Math.abs(this.v) < .4 ? 2800 : 950) : !this.hidup && gv ? 2800 : 0, R = guling + seret + rem + Math.abs(this.w) * 260 * (1 + turun * 2);
      const a = (F - g) / BERAT, r = R / BERAT;
      if (Math.abs(this.v) < .03 && Math.abs(a) < r) this.v = 0; else { const v = this.v + a * h; this.v = Math.abs(v) < r * h ? 0 : v - Math.sign(v) * r * h; }
    }
    this.beban = damp(this.beban, clamp(Math.abs(Fe) / Fmax, 0, 1.4), 6, dt); this.selip = damp(this.selip, Math.abs(gv) * .55 * smooth(.72, 1.15, Math.abs(Fe) / Fmax) * (this.hidup ? 1 : 0), 5, dt);
    // belok: kopling kiri melepas roda kiri, roda kanan mendorong
    const tarik = this.kl - this.kr, lemah = this.tenaga < 12 ? .6 : 1, arah = tarik * clamp(Math.abs(this.v) * .95, 0, .82) * Math.sign(this.v) * lerp(1, .26, turun) * lemah * (Math.abs(this.v) > 3 ? .78 : 1);
    const liar = (noise(this.jarak * .55, 3) - .5) * Math.min(1, Math.abs(this.v)) * (pid >= 0 ? .13 : .045);
    this.w = damp(this.w, arah + liar, turun ? 1.5 : 2.4, dt); this.yaw += this.w * dt;
    const nx = this.x + Math.sin(this.yaw) * this.v * dt, nz = this.z + Math.cos(this.yaw) * this.v * dt; let bebasJ = true;
    for (const f of [.95, 0]) { const px = nx + Math.sin(this.yaw) * f, pz = nz + Math.cos(this.yaw) * f, ob = tabrakPadat(px, pz, .42); if (ob && (ob[0] - this.x) * Math.sin(this.yaw) * this.v + (ob[1] - this.z) * Math.cos(this.yaw) * this.v > 0) { bebasJ = false; if (Math.abs(this.v) > .35) ev.tabrak = Math.abs(this.v); this.v *= -.15; break; } }
    if (bebasJ) { this.x = nx; this.z = nz; this.jarak += Math.abs(this.v) * dt; }
    // angkat / turun alat
    const ka = this.angkatT > this.angkat ? this.kec : 2.2; this.angkat = clamp(this.angkat + Math.sign(this.angkatT - this.angkat) * Math.min(ka * dt, Math.abs(this.angkatT - this.angkat)));
    // garap tanah
    ev.mentah = 0;
    if (this.pasang && this.angkat < .35 && Math.abs(this.v) > .05) { const g = sawah.garap(ax, az, this.yaw, this.pasang === 'salaga' ? 2.05 : .95, .2, this.pasang); ev.garap = g; if (g.mentah > 1) ev.mentah = 1; if (this.hit <= 0) for (const b of sawah.batu) { const dx = b.x - ax, dz = b.z - az, f = dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw), l = dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw); if (Math.abs(f) < b.r + .1 && Math.abs(l) < (this.pasang === 'salaga' ? 1.02 : .45) + b.r * .8) { ev.batu = Math.abs(this.v); this.hit = 1.1; this.v *= .12; this.rpm *= .72; break; } } }
    this.hit -= dt; if (pid >= 0 && Math.abs(this.v) > .05) { sawah.jejak(...wl); sawah.jejak(...wr); }
    // sikap badan
    const e = 1 - Math.exp(-11 * dt); this.y = lerp(this.y, (yl + yr) / 2 - (pid >= 0 ? .05 : 0), e); this.pitch = lerp(this.pitch, -lereng * .9 + this.angkat * (this.pasang ? .055 : 0), 1 - Math.exp(-7 * dt)); this.roll = lerp(this.roll, Math.atan2(yl - yr, .92), e);
    this.pose(dt);
  }
  pose(dt) {
    const m = this.m; m.G.position.set(this.x, this.y, this.z); m.G.rotation.set(this.pitch, this.yaw, this.roll);
    const k = this.hidup ? clamp(1.25 - this.rpm / RPMX, .25, 1) * .0036 : 0; this.fase = (this.fase || 0) + this.rpm / 60 * 6.283 * dt; m.badan.position.set(Math.sin(this.fase * .5) * k * .5, Math.sin(this.fase) * k, Math.sin(this.fase * .5 + 1) * k);
    m.gila.rotation.x += this.rpm / 60 * 6.283 * dt * .31; const vr = (this.v + this.selip * Math.sign(this.gigi || 1)) / .45;
    m.rodaL.rotation.x += (vr * (1 - this.kl * .8) - this.w * .5) * dt; m.rodaR.rotation.x += (vr * (1 - this.kr * .8) + this.w * .5) * dt;
    m.kopL.rotation.x = this.kl * .2; m.kopR.rotation.x = this.kr * .2; m.utama.rotation.x = -.42 * this.kopA + .2; m.gas.rotation.y = this.gas * .9;
    const g = this.gigi; m.gigi.rotation.set(g ? (g % 2 ? .2 : -.2) : 0, 0, g > 0 ? (Math.ceil(g / 2) - 2.5) * .12 : g < 0 ? .34 : 0);
    m.kaki.rotation.x = damp(m.kaki.rotation.x, this.naik ? 1.75 : 0, 6, dt); m.pasak.rotation.x = this.angkat * .5 - .02; m.pasak.position.y = .4 + this.angkat * .05 - (1 - this.angkat) * .02;
    m.G.updateMatrixWorld(true);
  }
  setLumpur(a) { const r = this.m.M.roda; r.color.setRGB(1 + a * .9, 1 + a * .35, 1 - a * .1); r.roughness = .6 + a * .3; }
}
// Rintangan padat (pohon, tiang, rumah) memakai sel 8 m.
const selPadat = new Map();
function susunPadat() { selPadat.clear(); for (const p of dunia.padat) for (let i = Math.floor((p[0] - p[2] - 1) / 8); i <= Math.floor((p[0] + p[2] + 1) / 8); i++) for (let j = Math.floor((p[1] - p[2] - 1) / 8); j <= Math.floor((p[1] + p[2] + 1) / 8); j++) { const k = i + ',' + j; (selPadat.get(k) || selPadat.set(k, []).get(k)).push(p); } }
function tabrakPadat(x, z, r) { const L = selPadat.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)); if (L) for (const p of L) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < (p[2] + r) ** 2) return p; return null; }
