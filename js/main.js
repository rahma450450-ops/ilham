'use strict';
// Inti permainan: pemuatan, kamera, kendali, tugas, perintah keluarga, HUD, simpan.
const G = window.G = { fase: 'judul', mode: 'kaki', tpp: false, henti: false, waktu: 0, pilihIbu: 'ikut', musim: 1, rusak: 0, lihat: { a: 0, p: -.06, t: 9 }, stik: { x: 0, y: 0 }, tombol: {}, guncang: 0, bekal: 2, tempuh: 0, mutu: 'otomatis', pr: 1, engkol: null, tunjuk: '' };
const KUNCI = 'traktor-bugis-2', gerakPelan = matchMedia('(prefers-reduced-motion:reduce)').matches;
let R, S, K, sinar, t, bapak, ibu, ana, ayam = [], kuntul = [], partikel, bingkung, bekal, capIbu, capAna, engkolan, DT = 0; const ev = {};
const ambil = () => { try { return JSON.parse(localStorage.getItem(KUNCI)); } catch (e) { return null; } };

/* ---------- Muat ---------- */
async function muat() {
  let n = 0; const tx = ['rumput', 'tanah', 'lumpur', 'lumpur_n', 'aspal', 'batu', 'batu_n', 'papan', 'papan_n', 'papan2', 'seng', 'seng_n', 'seng_karat', 'bambu'], N = tx.length + 1 + 3 + suara.daftar.length + 3, maju = () => { $('muat').firstChild.style.width = (++n / N * 100) + '%'; };
  const T = {}, huruf = Promise.all([document.fonts.load('40px Judul', 'UGI'), document.fonts.load('20px Hud'), document.fonts.load('700 20px Hud'), document.fonts.load('20px Lontara', 'ᨔᨒᨁ')]).catch(() => 0);
  const orang = {}, kerja = [huruf, suara.mentah(maju).catch(e => console.warn(e)), ...tx.map(async k => { T[k] = await tekstur(`tex/${k}.jpg`, !/_n$/.test(k)); maju(); }), (async () => { T.langit = await tekstur('tex/langit.jpg', true, false); maju(); })()];
  for (const k of ['bapak', 'ibu', 'anak']) kerja.push(muatGLB(`orang/${k}.glb`).then(g => { orang[k] = g; maju(); }));
  await Promise.all(kerja); await new Promise(r => setTimeout(r, 30));
  R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .92; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  S = new THREE.Scene(); K = new THREE.PerspectiveCamera(66, 1, .06, 1100); K.rotation.order = 'YXZ';
  T.langit.mapping = THREE.EquirectangularReflectionMapping; S.background = T.langit; const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromEquirectangular(T.langit).texture; S.environmentIntensity = .55; S.fog = new THREE.Fog('#b3c3cb', 50, 480);
  S.add(new THREE.HemisphereLight('#d6e4f2', '#7d7150', 1.05)); sinar = new THREE.DirectionalLight('#fff0d2', 3.1); sinar.castShadow = true; sinar.shadow.mapSize.set(2048, 2048); Object.assign(sinar.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 130 }); sinar.shadow.bias = -.0004; sinar.shadow.normalBias = .035; S.add(sinar, sinar.target);
  maju(); await new Promise(r => setTimeout(r)); bikinDunia(S, T); susunPadat(); maju(); await new Promise(r => setTimeout(r));
  t = new Traktor(S, T); const M = { ...dunia.M, ...t.m.M, caping: new THREE.MeshStandardMaterial({ vertexColors: true, map: T.bambu, side: THREE.DoubleSide, roughness: .9 }) };
  bapak = new Orang(S, orang.bapak, { nama: "Ambo'", x: 4.1, z: 6.6, yaw: Math.PI + .25, t: 1.58 }); ibu = new Orang(S, orang.ibu, { nama: "Indo'", x: -3.4, z: 6, yaw: 1, t: 1.47 }); ana = new Orang(S, orang.anak, { nama: "Ana'", x: 5.1, z: 1.3, yaw: 0, t: 1.32 });
  bingkung = bikinBingkung(M); bekal = bikinBekal(M); capIbu = bikinCaping(M, .25); capAna = bikinCaping(M, .2, '#e6cd96'); for (const o of [bingkung, bekal, capIbu, capAna]) { o.visible = false; S.add(o); }
  { const b = new Bld(); b.pipa('krom', [[0, 0, 0], [.1, 0, 0], [.1, .17, 0], [.24, .17, 0]], .012, '#c9ccd0', 8); b.silinder('karet', .018, .018, .12, [.2, .17, 0], [0, 0, 1.57], '#1a1a1a', 10); engkolan = b.jadi(M); engkolan.position.set(.27, .735, .6); engkolan.visible = false; t.m.badan.add(engkolan); }
  { // bendera di jalan masuk sawah
    const b = new Bld(); [[94.6, -350.2, '#cf2418'], [98.5, -349.2, '#f2b21c'], [97.2, -343.9, '#17468f'], [100.9, -343.1, '#cf2418'], [-41.5, -256.3, '#cf2418'], [-41.2, -261.6, '#f2b21c'], [-34.2, -255.4, '#17468f']].forEach(([x, z, c]) => { const y = tinggi(x, z); b.batang('bambu', [x, y - .3, z], [x + .1, y + 3.4, z], .03, '#d8c08a'); b.kotak('kain', .42, 1.5, .012, [x + .3, y + 2.5, z], [0, .5, -.03], c); }); S.add(b.jadi(M)); }
  for (const [x, z, w, s] of [[-2, 8, '#a8431f', 1.15], [-5, 4, '#e9e2d2', 1], [6, 8, '#5a3320', 1], [-7, 9, '#c98a3a', .95], [7.5, 4.5, '#e9e2d2', .55], [7.9, 4.9, '#f0d890', .5], [7.2, 5.1, '#f0d890', .5]]) ayam.push(new Ayam(S, M, x, z, w, s)); for (let i = 0; i < 9; i++) { kuntul.push(new Kuntul(S, M, i)); kuntul[i].langkah(.01, t); }
  partikel = new Partikel(); atur(); foto(ana, $('bAna').firstChild); foto(ibu, $('bIndo').firstChild); maju();
  awal(); kendali(); R.compile(S, K); requestAnimationFrame(putar); G.siap = true;
  $('muat').hidden = true; $('pIndo').hidden = $('jTombol').hidden = false; const d = ambil(); $('bLanjut').hidden = !(d && d.v === 2);
  // versi baru halaman tidak menghapus permainan yang sedang berjalan
  const h = window.claude?.hot; h?.snapshot?.(() => ({ main: simpan() })); const lama = x => { if (x?.main?.v === 2 && G.fase === 'judul') { mulaiMain(x.main); jeda(true); } }; h?.ready ? h.ready(lama) : lama(h?.data);
}
// Potret kecil untuk tombol, diambil dari model 3D yang sama.
function foto(o, c) {
  const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(24, 1, .05, 50); s.background = new THREE.Color('#a9bd72'); s.environment = S.environment; s.environmentIntensity = .5; const l = new THREE.DirectionalLight('#fff0d2', 2.6), yaw = o.yaw; o.yaw = 0; s.add(l, new THREE.HemisphereLight('#dbe8f5', '#7d7150', 1.3), o.g); o.taruh(.4); o.g.updateMatrixWorld(true);
  const h = o.tulang.Head.getWorldPosition(V3()); k.position.set(h.x + .38, h.y + .16, h.z + .95); k.lookAt(h.x, h.y + .085, h.z); l.position.set(h.x + 1.5, h.y + 2, h.z + 2); l.target.position.copy(h); s.add(l.target);
  const a = R.getSize(new THREE.Vector2()), p = R.getPixelRatio(), b = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setPixelRatio(1); R.setSize(96, 96, false); R.render(s, k); c.getContext('2d').drawImage(R.domElement, 0, 0, 96, 96); R.setPixelRatio(p); R.setSize(a.x, a.y, false); R.shadowMap.enabled = b; S.add(o.g); o.yaw = yaw;
}

/* ---------- Partikel: lumpur, asap, debu ---------- */
class Partikel {
  constructor(n = 300) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ h: 0 })); const g = this.g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['warna', 4], ['uk', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { T: { value: 500 } }, vertexShader: 'attribute vec4 warna; attribute float uk; varying vec4 w; uniform float T; void main(){ w=warna; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(uk*T/max(.2,-p.z),T*.3); }', fragmentShader: 'varying vec4 w; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=w.a*smoothstep(1.,w.a>.8?.75:.1,d); if(a<.01) discard; gl_FragColor=vec4(w.rgb,a); }' });
    const p = this.p = new THREE.Points(g, this.m); p.frustumCulled = false; p.renderOrder = 5; S.add(p);
  }
  tambah(x, y, z, vx, vy, vz, o) { const q = this.d[this.i = (this.i + 1) % this.n]; Object.assign(q, { x, y, z, vx, vy, vz, h: o.h, h0: o.h, u: o.u, k: o.k || 0, g: o.g ?? 9.8, c: o.c, a: o.a ?? 1 }); }
  langkah(dt) {
    const P = this.g.attributes.position, W = this.g.attributes.warna, U = this.g.attributes.uk; this.d.forEach((q, i) => { if (q.h <= 0) { U.array[i] = 0; W.array[i * 4 + 3] = 0; return; } q.h -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.u += q.k * dt; if (q.g > 5 && q.vy < 0 && q.y < tinggi(q.x, q.z)) q.h = 0; P.array.set([q.x, q.y, q.z], i * 3); W.array.set([...q.c, q.a * Math.min(1, q.h / q.h0 * 1.6)], i * 4); U.array[i] = q.u; });
    P.needsUpdate = W.needsUpdate = U.needsUpdate = true;
  }
}
const LUMPUR = [.2, .125, .07], rd = a => (Math.random() - .5) * a;
function asapLumpur(dt) {
  if (t.hidup) { G.asap = (G.asap || 0) + dt * (7 + t.beban * 26); while (G.asap > 1) { G.asap--; const p = t.titik(-.1, 1.47, .5), b = clamp(t.beban); partikel.tambah(p.x, p.y, p.z, rd(.3) + .25, .9 + b, rd(.3), { h: .9 + b * .7, u: .07 + b * .05, k: .32, g: -.15, c: b > .55 ? [.1, .1, .11] : [.42, .43, .45], a: .16 + b * .34 }); } }
  const v = Math.abs(t.v) + t.selip; if (t.pid >= 0 && v > .15) { G.cip = (G.cip || 0) + dt * v * 16; while (G.cip > 1) { G.cip--; const s = Math.random() < .5 ? 1 : -1, [x, z] = t.datar(s * (.46 + rd(.3)), -.38), y = tinggi(x, z) + .12, [fx, fz] = t.maju(); partikel.tambah(x, y, z, -fx * (.3 + v * .5) + rd(.9), 1 + Math.random() * v * .9, -fz * (.3 + v * .5) + rd(.9), { h: .8, u: .018 + Math.random() * .035, c: LUMPUR }); } }
  if (t.gp && t.v > .1) { const bj = t.pasang === 'rakkala'; G.lmp = (G.lmp || 0) + dt * t.v * (bj ? 55 : 30); while (G.lmp > 1) { G.lmp--; const l = bj ? geserNo(t.noA) - .1 - Math.random() * .22 : rd(2), [x, z] = t.datar(l, -.98 - Math.random() * .35), k = bj ? .5 + Math.random() * .9 : rd(.5), c = Math.cos(t.yaw), sn = Math.sin(t.yaw), w = .75 + Math.random() * .6; partikel.tambah(x, tinggi(x, z) + .1, z, -c * k + sn * t.v * .4, .5 + Math.random() * (bj ? 1.1 : .5), sn * k + c * t.v * .4, { h: .7, u: .03 + Math.random() * (bj ? .07 : .025), c: LUMPUR.map(q => q * w * 1.25) }); } }
}

/* ---------- Mulai, simpan ---------- */
function taruhAlat(k, x, z, r) { const g = t.m.alat[k]; S.add(g); g.position.set(x, tinggi(x, z) + .62, z); g.rotation.set(0, r, 0); g.scale.setScalar(1); }
function awal(d) {
  Object.assign(t, { x: 2.2, z: -1.6, yaw: 0, v: 0, w: 0, rpm: 0, hidup: false, no: 3, noA: 3, kop: 1, kopA: 1, gas: .35, tl: 0, tr: 0, jl: 0, jr: 0, kl: 0, kr: 0, gp: null, macet: 0, pasang: null, muat: false, angkat: 1, angkatT: 1, tenaga: 100, naik: false, kondisi: { salaga: 100, rakkala: 100 }, hit: 0, y: 0 });
  Object.assign(G, { mode: 'kaki', waktu: 0, rusak: 0, bekal: 2, engkol: null, ibuM: G.pilihIbu, anaIkut: true, guncang: 0, puncak: false, sampaiIbu: false, kena: 0, upah: 0, beresP: [], blok: 0, kecil: 0, langkahJ: 0 }); document.body.className = 'kaki';
  taruhAlat('salaga', 6.1, 2.6, 2.5); taruhAlat('rakkala', 7, -.2, 2.1); Object.assign(bapak, { x: 4.6, z: 7.4, yaw: Math.PI + .28, y: 0 }); Object.assign(ana, { x: 5, z: 2.4, yaw: .1, y: 0, tuju: null, naik: 0, bawa: null }); Object.assign(ibu, { x: -2.6, z: 6.2, yaw: .9, y: 0, tuju: null, naik: 0 }); G.lihat.a = 0; G.lihat.p = -.06;
  ana.co = ana.tugas = null; ibu.co = null; ibu.gali = false; bekal.visible = bingkung.visible = capIbu.visible = capAna.visible = false;
  if (d) {
    G.pilihIbu = G.ibuM = d.ibu; G.musim = d.m; G.waktu = d.w; G.rusak = d.r; G.bekal = d.b; G.upah = d.up; G.beresP = d.bs; G.blok = d.bl; t.no = t.noA = d.no; sawah.ulang(d.m); if (d.st) sawah.muat(d.st); t.kondisi = d.k; t.tenaga = d.tn; Object.assign(t, { x: d.p[0], z: d.p[1], yaw: d.p[2] }); G.fase = d.f;
    if (d.al.salaga) taruhAlat('salaga', ...d.al.salaga); if (d.al.rakkala) taruhAlat('rakkala', ...d.al.rakkala); if (d.mu) t.muatRakkala(); if (d.pa) t.pasangAlat(d.pa);
    if (d.f !== 'rumah') { const a = t.datar(1.6, -2.4); ana.x = a[0]; ana.z = a[1]; if (d.ibu === 'ikut') ibuDiPondok(); pegangSetang(true); } else t.pose(.01);
  } else { sawah.ulang(G.musim); t.pose(.01); }
  t.y = tinggi(t.x, t.z);
}
function simpan() {
  if (!/rumah|jalan|sawah/.test(G.fase)) return null; const al = {}; for (const k of ['salaga', 'rakkala']) { const g = t.m.alat[k]; if (g.parent === S) al[k] = [g.position.x, g.position.z, g.rotation.y]; else if (ana.bawa === k) al[k] = [...t.datar(1.5, -1), 0]; }
  const d = { v: 2, no: t.no, up: G.upah, bs: G.beresP, bl: G.blok, f: G.fase, p: [t.x, t.z, t.yaw].map(v => +v.toFixed(3)), st: sawah.simpan(), k: t.kondisi, tn: t.tenaga, ibu: G.ibuM, m: G.musim, w: G.waktu, r: G.rusak, b: G.bekal, al, mu: t.muat, pa: t.pasang };
  try { localStorage.setItem(KUNCI, JSON.stringify(d)); } catch (e) { } return d;
}

/* ---------- Kendali ---------- */
function atur() {
  const w = innerWidth, h = innerHeight; G.pr = Math.min(devicePixelRatio || 1, G.mutu === 'halus' ? 2 : G.mutu === 'ringan' ? 1 : G.prA || 1.5); R.setPixelRatio(G.pr); R.setSize(w, h, false); K.aspect = w / h; K.updateProjectionMatrix(); partikel.m.uniforms.T.value = h * G.pr * .8;
}
function kendali() {
  addEventListener('resize', atur); const c = $('c'), P = new Map();
  c.addEventListener('pointerdown', e => { if (G.fase === 'judul') return; P.set(e.pointerId, [e.clientX, e.clientY]); try { c.setPointerCapture(e.pointerId); } catch (_) { } });
  c.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const k = 3.1 / Math.min(innerWidth, innerHeight * 1.6), dx = (e.clientX - a[0]) * k, dy = (e.clientY - a[1]) * k; P.set(e.pointerId, [e.clientX, e.clientY]); if (G.mode === 'kaki' && !G.engkol) bapak.yaw -= dx; else G.lihat.a = clamp(G.lihat.a - dx, -2.6, 2.6); G.lihat.p = clamp(G.lihat.p - dy, -1.15, .7); G.lihat.t = 0; });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => P.delete(e.pointerId));
  const joy = (id, k) => { const b = $(id); let p = null, tk = 0; const set = v => { v = Math.abs(v) < .14 ? 0 : v; if (Math.abs(v) > .5 && !tk) { tk = 1; suara.main('tuas', .5, .9 + Math.random() * .15); } if (Math.abs(v) < .3) tk = 0; t[k] = v; }, ge = e => { const r = b.getBoundingClientRect(); set(clamp(-(e.clientY - r.top - r.height / 2) / (r.height * .36), -1, 1)); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); p = e.pointerId; try { b.setPointerCapture(p); } catch (_) { } b.classList.add('tarik'); ge(e); }); b.addEventListener('pointermove', e => { if (e.pointerId === p) ge(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => { if (e.pointerId !== p) return; p = null; set(0); b.classList.remove('tarik'); }); b.addEventListener('contextmenu', e => e.preventDefault()); }; joy('kiri', 'tl'); joy('kanan', 'tr');
  $('utama').addEventListener('pointerdown', e => { e.preventDefault(); kopling(); }); $('alat').addEventListener('pointerdown', e => { e.preventDefault(); angkat(); });
  const g = $('gas'), sg = e => { const r = g.getBoundingClientRect(); setGas(1 - (e.clientY - r.top - 21) / (r.height - 64)); }; let gp = null; g.addEventListener('pointerdown', e => { gp = e.pointerId; try { g.setPointerCapture(gp); } catch (_) { } sg(e); }); g.addEventListener('pointermove', e => { if (e.pointerId === gp) sg(e); }); for (const n of ['pointerup', 'pointercancel']) g.addEventListener(n, () => gp = null);
  const s = $('stik'), ss = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } G.stik = { x, y }; s.firstChild.style.transform = `translate(${x * 42}px,${y * 42}px)`; }; let sp = null;
  s.addEventListener('pointerdown', e => { sp = e.pointerId; try { s.setPointerCapture(sp); } catch (_) { } ss(e); }); s.addEventListener('pointermove', e => { if (e.pointerId === sp) ss(e); }); for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => { sp = null; G.stik = { x: 0, y: 0 }; s.firstChild.style.transform = ''; });
  const gg = $('nomor'); gg.innerHTML = '<p>Rakkala pasang no</p>' + [1, 2, 3, 4, 5, 6].map(n => `<button data-n="${n}">${n}</button>`).join(''); gg.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); nomor(+b.dataset.n); } });
  $('kam').onclick = kamera; $('bJeda').onclick = () => jeda(true); $('bAna').onclick = () => menu('ana'); $('bIndo').onclick = () => menu('ibu'); $('menu').addEventListener('click', e => { if (e.target === $('menu')) menu(); });
  $('jLanjut').onclick = () => jeda(false); $('jSuara').onclick = () => { suara.bisu(suara.nyala); $('jSuara').textContent = 'Suara: ' + (suara.nyala ? 'nyala' : 'mati'); };
  $('jMutu').onclick = () => { G.mutu = { otomatis: 'halus', halus: 'ringan', ringan: 'otomatis' }[G.mutu]; $('jMutu').textContent = 'Gambar: ' + G.mutu; sinar.shadow.mapSize.setScalar(G.mutu === 'ringan' ? 1024 : 2048); sinar.shadow.map?.dispose(); sinar.shadow.map = null; atur(); };
  $('jLayar').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen(); await screen.orientation?.lock?.('landscape').catch(() => 0); } } catch (e) { $('jLayar').textContent = 'Layar penuh tidak didukung di sini'; } };
  $('jJalan').onclick = () => { jeda(false); kembali(); }; $('jPulang').onclick = () => { jeda(false); selesai(); }; $('jUlang').onclick = () => { jeda(false); mulaiMain(); }; $('sRumah').onclick = () => { G.musim = 1; mulaiMain(); }; $('sLagi').onclick = () => { G.musim++; mulaiMain(); };
  $('pIndo').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; G.pilihIbu = b.dataset.v; for (const q of $('pIndo').querySelectorAll('button')) q.classList.toggle('on', q === b); });
  $('bMulai').onclick = () => mulaiMain(); $('bLanjut').onclick = () => mulaiMain(ambil());
  $('cara').innerHTML = [['Jalan', 'Tuas jalan dilepas: traktor jalan sendiri. Atau dorong dua joystick ke depan'], ['Belok', 'Tarik joystick kiri ke belakang untuk ke kiri, joystick kanan untuk ke kanan'], ['Mundur', 'Tarik dua joystick ke belakang'], ['Rakkala 1–6', 'Nomor lubang pasang: 1 paling kiri, 3 di tengah, 6 paling kanan. Diganti saat rakkala terangkat'], ['Bajak', 'Bebas, petak mana saja. Kalau disalaga dulu, tanah jadi lunak dan rakkala lebih ringan'], ['Komputer', 'W dan S dua joystick, A dan D belok, Spasi tuas jalan, X dan Z gas, 1–6 nomor rakkala, F angkat, E tombol kuning, G Ana\', B Indo\', C kamera']].map(a => `<dt>${a[0]}</dt><dd>${a[1]}</dd>`).join('');
  addEventListener('keydown', e => { if (!/rumah|jalan|sawah/.test(G.fase)) return; const k = e.code; if (/^(Space|Arrow)/.test(k)) e.preventDefault(); if (k === 'Escape') { if (!$('menu').hidden) menu(); else jeda(!G.henti); return; } if (e.repeat || G.henti || e.ctrlKey || e.metaKey) return; G.tombol[k] = 1; const q = /^(?:Digit|Numpad)(\d)$/.exec(k); if (!$('menu').hidden) { if (q) $('mB').children[q[1] - 1]?.click(); return; }
    if (k === 'KeyC') kamera(); if (k === 'KeyG') menu('ana'); if (k === 'KeyB') menu('ibu'); if (k === 'KeyE' || k === 'Enter') { if (document.activeElement?.tagName !== 'BUTTON' || k === 'KeyE') $('aksi').firstChild?.click(); } if (G.mode === 'setir') { if (k === 'Space') kopling(); if (q && q[1] > 0 && q[1] < 7) nomor(+q[1]); if (k === 'KeyF') angkat(); if (/^(KeyA|KeyD|ArrowLeft|ArrowRight)$/.test(k)) suara.main('tuas', .5); } });
  addEventListener('keyup', e => { delete G.tombol[e.code]; }); addEventListener('blur', () => { G.tombol = {}; t.tl = t.tr = 0; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { simpan(); suara.c?.suspend(); } else if (!G.henti) suara.c?.resume(); }); document.addEventListener('click', e => { if (e.target.closest('button')) e.target.closest('button').blur(); });
}
const setGas = v => { t.gas = clamp(v); $('gas').style.setProperty('--g', t.gas); $('gas').setAttribute('aria-valuenow', Math.round(t.gas * 100)); };
function kopling() { t.kop = t.kop ? 0 : 1; suara.main('kopling', .7, t.kop ? 1 : 1.15); if (!t.kop && !t.hidup) pesan('Mesin masih mati. Engkol dulu'); }
function nomor(n) { if (t.pasang !== 'rakkala') return pesan("Nomor pasang hanya untuk rakkala"); if (n === t.no) return; if (t.angkatT < .5) return pesan('Angkat rakkala dulu, baru pindah lubang', 1); t.no = n; suara.main('palu', .6, 1.1); pesan(`Rakkala di lubang ${n}` + (n === 1 ? ', paling kiri' : n === 3 ? ', di tengah' : n === 6 ? ', paling kanan' : '')); }
function angkat() {
  if (!t.pasang) return pesan("Belum ada alat. Suruh Ana' pasang dulu"); const n = t.angkatT < .5 ? 1 : 0; if (!n && t.kondisi[t.pasang] <= 0) return pesan(`${nama(t.pasang)} rusak. Suruh Ana' perbaiki`, 1); if (!n && t.pid < 0 && sawah.petakDi(...t.datar(0, -1.1)) < 0) return pesan('Turunkan alat hanya di dalam petak', 1);
  const bantu = Math.hypot(ana.x - t.x, ana.z - t.z) < 3.4 && !ana.tugas && G.anaIkut; t.angkatT = n; if (n) { t.kec = bantu ? 2.2 : t.tenaga < 20 ? .55 : 1.25; if (!bantu) t.tenaga = Math.max(0, t.tenaga - 7); } suara.main('tuas', .7, .75);
}
const nama = k => k === 'salaga' ? 'Salaga' : 'Rakkala';
function kamera() { G.tpp = !G.tpp; G.lihat.a = 0; G.lihat.p = G.tpp ? 0 : -.06; G.posK = null; }
function jeda(b) { G.henti = b; $('jeda').hidden = !b; if (b) { simpan(); suara.c?.suspend(); } else suara.c?.resume(); }
function kembali() {
  t.v = t.w = 0; t.kop = t.kopA = 1; t.angkat = t.angkatT = 1;
  if (G.fase === 'rumah') Object.assign(t, { x: 2.2, z: 1.5, yaw: 0 }); else if (G.fase === 'sawah') { const Q = G.blok ? MASUK2 : MASUK, a = Q[1], b = Q[2]; Object.assign(t, { x: a[0], z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }); } else { const q = dekatJalan(t.x, t.z); let b = 0, m = 1e9; jalan.p.forEach((p, i) => { const d = Math.hypot(p.x - t.x, p.z - t.z); if (d < m) { m = d; b = i; } }); const p = jalan.p[b]; Object.assign(t, { x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz) }); }
  t.y = tinggi(t.x, t.z); if (G.mode === 'kaki') { const p = t.datar(1.3, -1); bapak.x = p[0]; bapak.z = p[1]; } pesan('Traktor sudah kembali ke jalan');
}
function mulaiMain(d) {
  suara.mulai(); awal(d); if (!d) G.fase = 'rumah'; $('judul').hidden = $('selesai').hidden = true; $('hud').hidden = false; G.posK = null; setGas(t.gas); if (!d) { suara.main('ayam_jago', .5); setTimeout(() => ana.kata("Iye', Ambo'! Siapka' mabbantu", "Ya, Ayah! Saya siap membantu", 5), 900); setTimeout(() => ibu.kata("Salama' ki'", 'Semoga selamat', 4), 3500); }
}
function pesan(s, awas) { const p = $('pesan'); p.textContent = s; p.className = 'kotak ada' + (awas ? ' awas' : ''); G.pesanT = 3.2; }
function tirai(f) { const e = $('tirai'); e.classList.add('ada'); setTimeout(() => { f(); e.classList.remove('ada'); }, gerakPelan ? 30 : 380); }

/* ---------- Naik dan turun dari setang, engkol ---------- */
function pegangSetang(langsung) { const f = () => { G.mode = 'setir'; G.engkol = null; engkolan.visible = false; t.naik = true; document.body.classList.remove('kaki'); G.lihat.a = 0; G.lihat.p = -.06; G.posK = null; }; langsung ? f() : tirai(f); }
function lepasSetang() { tirai(() => { G.mode = 'kaki'; t.kop = 1; t.tl = t.tr = 0; t.naik = Math.abs(t.v) > .1; document.body.classList.add('kaki'); const p = t.datar(1.15, -1.5); Object.assign(bapak, { x: p[0], z: p[1], yaw: t.yaw - .5 }); G.lihat.p = -.12; G.posK = null; }); }
function mulaiEngkol() { tirai(() => { if (G.mode === 'setir') { G.mode = 'kaki'; document.body.classList.add('kaki'); } t.kop = 1; t.tl = t.tr = 0; G.engkol = { n: 0, a: 0, v: 0, t: 0 }; engkolan.visible = true; const p = t.datar(1.02, .5); Object.assign(bapak, { x: p[0], z: p[1], yaw: t.yaw - Math.PI / 2 }); G.lihat.a = .05; G.lihat.p = -.52; G.posK = null; }); }
function engkolSekali() { const e = G.engkol; if (!e || e.jadi) return; e.n += 1; e.v = Math.min(e.v + 5.5, 22); e.t = 0; t.tenaga = Math.max(3, t.tenaga - 1); suara.main('engkol', .75, .85 + e.n * .05); if (e.n >= 7) { e.jadi = 1; suara.main('starter', .75); setTimeout(() => { t.hidup = true; t.rpm = 620; e.selesai = 1; for (let i = 0; i < 16; i++) { const p = t.titik(-.1, 1.47, .5); partikel.tambah(p.x, p.y, p.z, rd(.8), 1.2 + Math.random(), rd(.8), { h: 1.6, u: .12, k: .5, g: -.1, c: [.07, .07, .08], a: .5 }); } ana.kata('Makessing!', 'Bagus!'); }, 420); } }

/* ---------- Perilaku keluarga (korutin) ---------- */
function* ke(o, x, z, kec = 1.5, anim = 'Walk', diam = 'Idle') { let w = 0; o.jalanKe(x, z, kec, anim); while (!o.gerak(DT, diam)) { w += DT; if (w > 30) { o.x = x; o.z = z; o.tuju = null; } yield; } }
function* tahan(o, d, klip, f) { while (d > 0) { d -= DT; o.gerak(DT, klip); f && f(); yield; } }
function* pindah(al, induk, pos, rot, lama = .55) { // pindahkan alat dengan halus dari tempat lama ke induk baru
  al.updateWorldMatrix(true, false); const A = V3(), Q = new THREE.Quaternion(), s = V3(); al.matrixWorld.decompose(A, Q, s); S.add(al); const B = V3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), L = new THREE.Matrix4().compose(V3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V3(1, 1, 1));
  for (let u = 0; u < 1;) { u = Math.min(1, u + DT / lama); induk.updateWorldMatrix(true, false); m.multiplyMatrices(induk.matrixWorld, L).decompose(B, q, s); al.position.lerpVectors(A, B, smooth(0, 1, u)); al.position.y += Math.sin(u * Math.PI) * .12; al.quaternion.slerpQuaternions(Q, q, smooth(0, 1, u)); al.scale.setScalar(1); ana.gerak(DT, 'Carry idle'); yield; }
  induk.add(al); al.position.set(...pos); al.rotation.set(...rot);
}
function* tungguDiam() { let s = 0; while (Math.abs(t.v) > .12) { if (!s) { ana.kata("Leppang ki' jolo, Ambo'", 'Berhenti dulu, Ayah'); pesan('Berhenti dulu: tekan tuas Jalan'); s = 1; } const p = t.datar(1.9, -1.2); ana.jalanKe(p[0], p[1], 3); ana.gerak(DT); yield; } t.kop = 1; }
const sisiAna = f => { const a = t.datar(1, f), b = t.datar(-1, f); return Math.hypot(a[0] - ana.x, a[1] - ana.z) < Math.hypot(b[0] - ana.x, b[1] - ana.z) + .3 ? a : b; }, diRumah = () => Math.hypot(t.x - 2.2, t.z + 1.6) < 3;
function* keBelakang(kec, an, di) { if (diRumah()) { if (ana.z > -2) yield* ke(ana, 5, -3.2, kec, an, di); yield* ke(ana, 3.1, -3, kec, an, di); } else { const p = sisiAna(-1.15); yield* ke(ana, p[0], p[1], kec, an, di); } const p = t.datar(0, -.6); for (let i = 0; i < 12; i++) { ana.hadap(p[0], p[1], DT); ana.gerak(DT, di); yield; } }
const BAWA = [0, 1, .97];
function* anaAngkat(k) {
  const al = t.m.alat[k]; if (ana.bawa === k) return;
  if (t.pasang === k) { yield* keBelakang(2.4); yield* tungguDiam(); t.angkat = t.angkatT = 1; yield* tahan(ana, .5, 'Squat'); t.lepasAlat(); suara.main('palu', .5); }
  else if (k === 'rakkala' && t.muat) { const p = t.datar(.05, 2.1); if (Math.abs(sudut(Math.atan2(ana.x - t.x, ana.z - t.z) - t.yaw)) > 1.6) { const q = sisiAna(.6), a = t.datar(0, 0), dx = q[0] - a[0], dz = q[1] - a[1]; yield* ke(ana, a[0] + dx * 1.35, a[1] + dz * 1.35, 2.2); } yield* ke(ana, p[0], p[1], 2); for (let i = 0; i < 12; i++) { ana.hadap(t.x, t.z, DT); ana.gerak(DT); yield; } t.muat = false; }
  else { const r = al.rotation.y, x = al.position.x - Math.sin(r) * .97, z = al.position.z - Math.cos(r) * .97; yield* ke(ana, x, z, 2.2); for (let i = 0; i < 14; i++) { ana.hadap(al.position.x, al.position.z, DT); ana.gerak(DT); yield; } yield* tahan(ana, .55, 'Squat'); }
  if (Math.random() < .5) ana.kata("Matane'!", 'Berat!'); suara.main('kopling', .5, .8); ana.bawa = k; yield* pindah(al, ana.g, BAWA, [0, 0, 0], .6);
}
function* anaPasang(k) { if (t.pasang === k) return; yield* anaAngkat(k); yield* keBelakang(1.25, 'Carry walk', 'Carry idle'); yield* tungguDiam(); t.angkat = t.angkatT = 1; yield* pindah(t.m.alat[k], t.m.pasak, [0, 0, 0], [0, 0, 0], .7); t.pasangAlat(k); ana.bawa = null; suara.main('palu', .8); yield* tahan(ana, .8, 'Squat'); ana.kata('Purani!', nama(k) + ' sudah terpasang'); suara.kecapi([0, 5, 7]); }
function* anaMuat() { yield* anaAngkat('rakkala'); if (diRumah()) { if (ana.z < -1) yield* ke(ana, 5, 1, 1.25, 'Carry walk', 'Carry idle'); } else { const s = sisiAna(.5); yield* ke(ana, s[0], s[1], 1.25, 'Carry walk', 'Carry idle'); } const p = t.datar(.05, 2.1); yield* ke(ana, p[0], p[1], 1.25, 'Carry walk', 'Carry idle'); for (let i = 0; i < 14; i++) { ana.hadap(t.x, t.z, DT); ana.gerak(DT, 'Carry idle'); yield; } yield* pindah(t.m.alat.rakkala, t.m.badan, [0, .82, 1.06], [0, Math.PI, 0], .7); t.muatRakkala(); ana.bawa = null; suara.main('palu', .6); ana.kata("Iye', purani", 'Ya, sudah diikat di depan'); suara.kecapi([0, 5, 7]); }
function* anaTaruh(k) { let b = null, m = 1e9; for (let r = 1.8; r < 13; r += .6) for (let a = 0; a < 16; a++) { const x = t.x + Math.sin(a * .3927) * r, z = t.z + Math.cos(a * .3927) * r, d = Math.hypot(x - ana.x, z - ana.z) + r * .4; if (d < m && sawah.luar(x, z) > .28 && !sawah.diRamp(x, z) && !tabrakPadat(x, z, .8)) { m = d; b = [x, z]; } } b ||= t.datar(2.4, -1); yield* ke(ana, b[0], b[1], 1.25, 'Carry walk', 'Carry idle'); const [x, z] = [ana.x + Math.sin(ana.yaw) * .97, ana.z + Math.cos(ana.yaw) * .97]; yield* pindah(t.m.alat[k], S, [x, tinggi(x, z) + .62, z], [0, ana.yaw, 0], .6); ana.bawa = null; suara.main('kopling', .5, .7); }
function* anaGanti(k) { if (t.pasang) { const l = t.pasang; yield* anaAngkat(l); yield* anaTaruh(l); } yield* anaPasang(k); }
function* anaTuas(n) { let w = 0; while (w < 9) { const p = t.datar(1.05, -.85), d = Math.hypot(p[0] - ana.x, p[1] - ana.z); if (d < .7) break; w += DT; ana.jalanKe(p[0], p[1], Math.max(3, Math.abs(t.v) + 1.6)); ana.gerak(DT); yield; } yield* tahan(ana, .35, 'Squat'); if (t.pasang && (n || t.kondisi[t.pasang] > 0)) { t.kec = 2.4; t.angkatT = n; suara.main('tuas', .7, .75); ana.kata(n ? "Iye', uakka'i!" : "Iye', upano'i!", n ? 'Ya, saya angkat!' : 'Ya, saya turunkan!', 2.5); } }
function* anaPerbaiki() { const k = t.pasang || 'rakkala'; yield* keBelakang(2.6); yield* tungguDiam(); t.angkatT = 1; ana.kata("Upedecengi jolo", 'Saya perbaiki dulu'); let n = 0; for (let w = 0; w < 6; w += DT) { const p = t.datar(0, -.8); ana.hadap(p[0], p[1], DT); ana.gerak(DT, 'Squat'); if (w > n * .55) { n++; suara.main('palu', .9, .92 + Math.random() * .16); } t.kondisi[k] = Math.min(100, t.kondisi[k] + DT * 10.5); yield; } ana.kata('Makessing ni!', 'Sudah bagus lagi!'); suara.kecapi([0, 5, 7]); }
function* anaBiasa() {
  for (;;) {
    if (G.fase === 'rumah' || G.fase === 'judul') { const s = ana.sapa; if (s > 0) { ana.sapa -= DT; ana.gerak(DT, 'Wave'); } else if (Math.abs(ana.x - 2.2) < 2 && ana.z > -6) { yield* ke(ana, 5.2, 3.6, 1.4); } else ana.gerak(DT, 'Idle'); ana.hadap(bapak.x, bapak.z, DT); yield; continue; }
    const ikut = G.fase === 'jalan' || G.anaIkut, p = ikut ? t.datar(1.75, -2.1) : titikP(-2.8, 2.96), d = Math.hypot(p[0] - ana.x, p[1] - ana.z);
    if (ikut && d > 26) { const q = t.datar(1.8, -9); ana.x = q[0]; ana.z = q[1]; ana.y = undefined; } if (d > (ikut ? 1 : .4)) { ana.jalanKe(p[0], p[1], ikut ? clamp(Math.abs(t.v) + (d - 1) * .9, .9, 6.4) : 2); ana.gerak(DT); } else { ana.tuju = null; ana.gerak(DT, ikut || d > .4 ? 'Idle' : 'Squat'); ana.hadap(t.x, t.z, DT); } yield;
  }
}
function suruhAna(g, kata = "Iye', Ambo'!", arti = 'Ya, Ayah!') { if (ana.tugas) { ana.kata('Tajengi jolo!', 'Tunggu dulu!'); return; } ana.kata(kata, arti); ana.tugas = g; ana.tuju = null; }
// Indo'
const pondokKu = () => G.blok ? PONDOK2 : PONDOK, titikP = (l, f) => { const P = pondokKu(), s = Math.sin(P.r), c = Math.cos(P.r); return [P.x + l * c + f * s, P.z - l * s + f * c]; }, POSISI_DUDUK = () => titikP(.5, 1.02);
function ibuDiPondok() { const p = POSISI_DUDUK(); Object.assign(ibu, { x: p[0], z: p[1], yaw: pondokKu().r, y: undefined, tuju: null, naik: .2 }); ibu.co = ibuSawah(); G.sampaiIbu = true; G.bawaKepala = false; }
function* ibuRumah() { yield* tahan(ibu, 3.2, 'Idle'); for (;;) { if (G.fase !== 'rumah' && G.fase !== 'judul' && !G.dadah) { G.dadah = 1; } const pergi = G.mode === 'setir' && Math.hypot(t.x - ibu.x, t.z - ibu.z) < 22; if (pergi) { ibu.hadap(t.x, t.z, DT); ibu.gerak(DT, 'Wave'); } else ibu.gerak(DT, 'Sweep'); yield; } }
function* ibuJalan() {
  yield* tahan(ibu, 3, 'Idle'); while (G.fase === 'rumah' && !t.hidup) { ibu.gerak(DT, 'Sweep'); yield; } G.bawaKepala = true; ibu.kata("Jokka na' jolo, bawa bekal", 'Saya jalan duluan bawa bekal', 4);
  const W = [[1, 12], [3, 15.4]]; for (let i = 32; i < jalan.p.length; i += 5) { const p = jalan.p[i]; if (p.z < -349.5 && p.x > 90) break; W.push([p.x + p.tz * 1.7, p.z - p.tx * 1.7]); } W.push(...MASUK.map(q => [q[0], q[1]]), [118.5, -335.2]);
  for (const w of W) { ibu.jalanKe(w[0], w[1], 1.35, 'Head-load walk'); while (!ibu.gerak(DT, 'Head-load walk')) { if (Math.hypot(ibu.x - t.x, ibu.z - t.z) > 75 && G.fase === 'jalan') return ibuDiPondok(); yield; } } ibuDiPondok();
}
function* ibuSawah() {
  bekal.visible = true; for (;;) {
    if (!ibu.gali) { const p = POSISI_DUDUK(); if (Math.hypot(ibu.x - p[0], ibu.z - p[1]) > .5) { ibu.naik = 0; const d = titikP(.5, 1.82); yield* ke(ibu, d[0], d[1], 1.4); ibu.x = p[0]; ibu.z = p[1]; } ibu.yaw = pondokKu().r; ibu.naik = .2; ibu.gerak(DT, 'Sit idle (chair)'); yield; continue; }
    ibu.naik = 0; const q = sawah.cariSudut(ibu.x, ibu.z, t); if (!q) { ibu.gali = false; ibu.kata('Purani!', 'Pinggirnya sudah habis digali'); yield; continue; }
    const a = Math.atan2(ibu.x - q.x, ibu.z - q.z), ex = q.x + Math.sin(a) * .95, ez = q.z + Math.cos(a) * .95; yield* ke(ibu, ex, ez, 1.3);
    for (let n = 0; n < 3 && ibu.gali; n++) { for (ibu.ayun = 0; ibu.ayun < 1;) { const l = ibu.ayun; ibu.ayun += DT / 1.35; if (l < .7 && ibu.ayun >= .7) { suara.main('cangkul', .8 * clamp(1.3 - Math.hypot(bapak.x - ibu.x, bapak.z - ibu.z) / 26), .92 + Math.random() * .16); sawah.garis('bingkung', q.x + rd(.3), q.z + rd(.3), ibu.yaw + rd(.4), true); for (let i = 0; i < 7; i++) partikel.tambah(q.x, tinggi(q.x, q.z) + .05, q.z, rd(1.6), 1 + Math.random() * 1.3, rd(1.6), { h: .7, u: .03, c: LUMPUR }); } ibu.hadap(q.x, q.z, DT); ibu.gerak(DT, 'Idle'); yield; } } ibu.ayun = null;
  }
}
function ayunBingkung() { // pose mencangkul: batang dipegang dua tangan
  const u = ibu.ayun ?? .1, k = u < .55 ? smooth(0, .55, u) : u < .7 ? 1 - smooth(.55, .7, u) ** 1.5 : 0, a = lerp(-.72, 1.25, k), D = ibu.arahB(0, Math.sin(a), Math.cos(a)), L = ibu.arahB(1, 0, 0), U = D.clone().cross(L).normalize(), B = ibu.lokal(0, lerp(.72, 1.02, k), lerp(.3, .2, k) - (u > .75 ? smooth(.75, 1, u) * .1 : 0));
  bingkung.position.copy(B); bingkung.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(L, U, D)); const n = U.clone().negate(); ibu.pegang('Left', B.clone().addScaledVector(D, .1).addScaledVector(L, .02), L.clone().negate(), n, ibu.arahB(.9, -.5, -.3)); ibu.pegang('Right', B.clone().addScaledVector(D, .5).addScaledVector(L, -.02), L, n, ibu.arahB(-.9, -.5, -.3));
}
const _h = new THREE.Vector3(), _hq = new THREE.Quaternion();
function diKepala(o, b, y, f = 0) { const h = o.tulang.Head; h.getWorldPosition(_h); h.getWorldQuaternion(_hq).multiply(h.userData.rw.clone().invert()); b.quaternion.copy(_hq); b.position.copy(_h).add(V3(0, y, f).applyQuaternion(_hq)); }

/* ---------- Menu perintah ---------- */
function menu(w) {
  const m = $('menu'); if (!w || !m.hidden) { m.hidden = true; return; } const L = []; const b = (s, k, f, off) => L.push({ s, k, f, off });
  if (w === 'ana') {
    const P = t.pasang, al = nama(P || 'rakkala'); $('mJ').textContent = "Suruh Ana'"; $('mP').textContent = ana.tugas ? "Ana' masih bekerja." : 'Traktor harus berhenti saat alat dipasang.';
    if (!P && !t.muat && G.fase === 'rumah' && !ana.bawa) b('Siapkan dua alat sekaligus', 'Salaga dipasang, rakkala diikat di depan', () => suruhAna((function* () { yield* anaPasang('salaga'); yield* anaMuat(); })()));
    if (P !== 'salaga') b('Angkat dan pasang salaga', P ? 'Rakkala dilepas dulu' : 'Garu untuk meratakan lumpur', () => suruhAna(anaGanti('salaga')));
    if (P !== 'rakkala') b('Angkat dan pasang rakkala', P ? 'Salaga dilepas dulu' : 'Bajak untuk membalik tanah', () => suruhAna(anaGanti('rakkala'))); if (!t.muat && P !== 'rakkala' && G.fase !== 'sawah') b('Ikat rakkala di depan traktor', 'Dibawa untuk dipasang di sawah', () => suruhAna(anaMuat()));
    if (P) b(t.angkatT > .5 ? `Turunkan ${al.toLowerCase()}` : `Angkat ${al.toLowerCase()}`, "Tenaga Ambo' tidak berkurang", () => suruhAna(anaTuas(t.angkatT > .5 ? 0 : 1)), t.angkatT > .5 && t.pid < 0); if (P && t.kondisi[P] < 90) b(`Perbaiki ${al.toLowerCase()}`, `Kondisi sekarang ${Math.round(t.kondisi[P])}%`, () => suruhAna(anaPerbaiki()));
    if (G.fase === 'sawah') b(G.anaIkut ? 'Tunggu di pondok' : 'Ikut di samping traktor', G.anaIkut ? '' : 'Membantu setiap kali alat diangkat', () => { G.anaIkut = !G.anaIkut; ana.kata("Iye', Ambo'!", 'Ya, Ayah!'); });
  } else {
    $('mJ').textContent = "Minta tolong Indo'"; const s = G.fase === 'sawah'; $('mP').textContent = s && G.ibuM === 'ikut' ? "Indo' ada di pondok sawah." : G.ibuM === 'ikut' ? "Indo' ikut ke sawah membawa bekal." : "Indo' tinggal di rumah.";
    if (s && G.sampaiIbu) { b(ibu.gali ? 'Berhenti menggali' : 'Gali pinggir petak pakai bingkung', ibu.gali ? 'Kembali ke pondok' : 'Sudut yang tidak terjangkau traktor', () => { ibu.gali = !ibu.gali; ibu.kata(ibu.gali ? "Iye', makkali na'" : "Iye', mappesau na'", ibu.gali ? 'Ya, saya menggali' : 'Ya, saya istirahat'); }); b('Siapkan bekal', G.bekal ? `Masih cukup untuk ${G.bekal} kali makan` : 'Bekal sudah habis', () => { ibu.gali = false; ibu.kata("Mai ki' manre", 'Mari makan. Lepas setang lalu datang ke pondok', 5); }, !G.bekal); }
    else if (G.fase === 'rumah') { b('Ikut ke sawah bawa bekal', 'Jalan kaki duluan ke pondok', () => { G.ibuM = 'ikut'; ibu.co = ibuJalan(); ibu.kata("Iye', maccoe na'", 'Ya, saya ikut'); }, G.ibuM === 'ikut'); b('Tinggal di rumah', "Bekal dibawa Ana'", () => { G.ibuM = 'rumah'; G.bawaKepala = false; ibu.co = ibuRumah(); ibu.kata("Iye', monro na' ri bola", 'Ya, saya tinggal di rumah'); }, G.ibuM === 'rumah'); }
    else b(G.ibuM === 'ikut' ? 'Jalan duluan' : 'Titip rumah', 'Ditemui lagi nanti', () => 0);
  }
  b('Batal', '', () => 0); const B = $('mB'); B.textContent = ''; for (const q of L) { const e = document.createElement('button'); e.className = 'tbl'; e.textContent = q.s; if (q.k) { const s = document.createElement('small'); s.textContent = q.k; e.append(s); } e.disabled = !!q.off; e.onclick = () => { m.hidden = true; q.f(); }; B.append(e); } m.hidden = false;
}

/* ---------- Tugas ---------- */
const sMasuk = (() => { let b = 0, m = 1e9; for (const p of jalan.p) { const d = Math.hypot(p.x - 96.4, p.z + 349.5); if (d < m) { m = d; b = p.s; } } return b; })();
const CUKUP = .7, lsg = i => Math.min(100, Math.floor(sawah.persen(i) / CUKUP * 100)), sHill = (() => { let b = 0, m = 1e9; for (const p of jalan.p) { const d = Math.hypot(p.x - MASUK2[0][0], p.z - MASUK2[0][1]); if (d < m) { m = d; b = p.s; } } return b; })();
function tugas() {
  const T = (a, b, p = 0) => ({ a, b, p }), m10 = d => Math.max(0, Math.round(d / 10) * 10) + ' m';
  if (G.fase === 'rumah') {
    if (!t.pasang) return T('Siapkan alat', ana.tugas ? "Ana' sedang mengangkat alat." : "Tekan tombol Ana', suruh pasang salaga dan ikat rakkala di depan.", t.muat * .5); if (!t.muat && t.pasang === 'salaga' && ana.tugas) return T('Siapkan alat', "Ana' sedang mengikat rakkala di depan.", .5);
    if (!t.hidup) return T('Hidupkan mesin', G.engkol ? 'Ketuk tombol Putar engkol berulang kali.' : 'Dekati mesin traktor, lalu tekan Engkol mesin.'); if (G.mode === 'kaki') return T('Pegang setang', 'Jalan ke belakang traktor.');
    if (Math.abs(t.v) < .1 && t.kop) return T('Jalankan traktor', 'Dorong dua joystick ke depan, atau tekan Tuas jalan supaya jalan sendiri.'); return T('Keluar ke jalan, belok kiri', 'Tarik joystick kiri ke belakang sampai traktor searah jalan.');
  }
  if (!t.hidup) return T('Mesin mati', 'Tekan Engkol mesin.');
  if (G.fase === 'jalan') { const q = (G.dj || { s: 0 }).s, a = sHill - q, b = sMasuk - q; if (a > 20) return T('Jalan ke sawah', `Sawah bukit ${m10(a)} lagi, sawah lembah ${m10(b)} lagi.`, q / sMasuk); if (a > -12) return T('Sawah bukit di kiri', 'Belok lewat bendera, atau terus ke sawah lembah.', q / sMasuk); return T(b > 20 ? `Sawah lembah ${m10(b)} lagi` : 'Belok masuk ke sawah', b > 20 ? 'Sawah bukit ada di belakang.' : 'Lewat jalan tanah di antara bendera.', q / sMasuk); }
  const n = G.beresP.length, i = t.pid; if (i < 0) return T('Bebas, bajak petak mana saja', `${n} dari ${PETAK.length} petak selesai. Petak lebar, panjang, atau sempit, terserah.`, n / PETAK.length);
  const P = PETAK[i], J = `Petak ${P.nama}, ${P.luas} m²`; if (!t.pasang) return T(J, "Belum ada alat. Suruh Ana' memasang rakkala atau salaga.", lsg(i) / 100); if (t.pasang === 'salaga') return T(J, `Disalaga ${Math.floor(sawah.persen(i, 1) * 100)}%, dibajak ${lsg(i)}%`, sawah.persen(i, 1)); return T(J, t.angkatT > .5 && !lsg(i) ? 'Pilih nomor pasang, turunkan rakkala, lalu jalan.' : `Sudah dibajak ${lsg(i)}%`, lsg(i) / 100);
}
function daftarAksi() {
  const A = [], j = (x, z) => Math.hypot(bapak.x - x, bapak.z - z); if (G.engkol) { A.push(G.engkol.selesai ? ['Pegang setang', () => pegangSetang()] : ['Putar engkol', engkolSekali, G.engkol.n / 7]); if (!G.engkol.jadi) A.push(['Batal', () => { G.engkol = null; engkolan.visible = false; }]); return A; }
  if (G.mode === 'setir') { if (!t.hidup && t.rpm < 100 && Math.abs(t.v) < .2) A.push(['Engkol mesin', mulaiEngkol]); if (Math.abs(t.v) < .1 && (t.kop || !t.hidup)) A.push(['Lepas setang', lepasSetang]); return A; }
  const d = j(t.x, t.z); if (d < 2.6) { if (!t.hidup) A.push(['Engkol mesin', mulaiEngkol]); A.push(['Pegang setang', () => pegangSetang()]); } if (G.fase === 'rumah' && !ana.tugas && (!t.pasang || t.pasang === 'salaga' && !t.muat)) A.push(["Suruh Ana' siapkan alat", () => menu('ana')]);
  if (G.fase === 'sawah' && j(pondokKu().x, pondokKu().z) < 3.6 && G.bekal && t.tenaga < 97) A.push(['Makan bekal', () => tirai(() => { G.bekal--; t.tenaga = 100; G.waktu += 600; suara.main('rantang', .8); (G.ibuM === 'ikut' ? ibu : ana).kata("Manre ki' maega", 'Makan yang banyak'); bapak.kata("Kurru sumange'", 'Terima kasih'); pesan('Tenaga pulih'); })]); return A;
}

/* ---------- Putaran utama ---------- */
function gerakPemain(dt) {
  const q = G.tombol, L = G.lihat; L.t += dt;
  if (G.mode === 'setir') {
    const ka = q.KeyA || q.ArrowLeft, kb = q.KeyD || q.ArrowRight, mj = q.KeyW || q.ArrowUp, md = q.KeyS || q.ArrowDown, ada = ka || kb || mj || md; if (ada || G.kA) { const d = mj ? 1 : md ? -1 : 0; t.tl = ka ? (md ? 0 : -1) : d; t.tr = kb ? (md ? 0 : -1) : d; if (ka && !mj && !md && t.kop) t.tr = 1; if (kb && !mj && !md && t.kop) t.tl = 1; } G.kA = ada; if (q.KeyX) setGas(t.gas + dt * .7); if (q.KeyZ) setGas(t.gas - dt * .7);
    if (L.t > 2.2) { L.a = damp(L.a, 0, 2.2, dt); L.p = damp(L.p, G.tpp ? 0 : -.06, 2.2, dt); }
    const p = t.datar(t.w * .18, -1.93); bapak.x = p[0]; bapak.z = p[1]; bapak.yaw = t.yaw; const v = Math.abs(t.v); if (v < .07) bapak.main('Idle', .25); else bapak.main(v > 2.7 ? 'Run' : 'Walk', .25, v / (v > 2.7 ? 2.95 : 1.23) * (t.v < 0 ? -1 : 1)); bapak.bungkuk = damp(bapak.bungkuk, .1 + clamp(t.beban) * .16 + (t.kl + t.kr) * .05, 4, dt);
    let r = .9; const turun = t.pasang && t.angkat < .5; if (turun) r -= 1.05 + Math.abs(t.w) * 1.5; if (v > 2.7) r -= 1.1; if (t.pitch < -.07) r -= .8; t.tenaga = clamp(t.tenaga + r * dt, 0, 100); if (t.tenaga < 15 && !G.letih) { G.letih = 1; bapak.kata("Matekko na'", 'Saya lelah', 3); pesan('Tenaga hampir habis. Berhenti sebentar atau makan bekal', 1); } if (t.tenaga > 35) G.letih = 0;
  } else if (G.engkol) {
    const e = G.engkol; e.t += dt; e.v = Math.max(0, e.v - dt * (e.jadi ? 30 : 9)); e.a += e.v * dt; if (!e.jadi && e.t > 1.6 && e.n > 0) { e.n = Math.max(0, e.n - dt * 1.2); } t.m.gila.rotation.x -= e.v * dt * .6; engkolan.rotation.x = -e.a; engkolan.visible = !e.selesai; bapak.main('Idle'); bapak.bungkuk = damp(bapak.bungkuk, .62, 6, dt); const p = t.datar(1.02, .5); bapak.x = p[0]; bapak.z = p[1]; bapak.yaw = t.yaw - Math.PI / 2;
  } else {
    bapak.bungkuk = damp(bapak.bungkuk, 0, 6, dt); let x = G.stik.x + (q.KeyD || q.ArrowRight ? 1 : 0) - (q.KeyA || q.ArrowLeft ? 1 : 0), y = -G.stik.y + (q.KeyW || q.ArrowUp ? 1 : 0) - (q.KeyS || q.ArrowDown ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const kec = (sawah.petakDi(bapak.x, bapak.z) >= 0 ? 1.5 : 2.5) * Math.min(1, l); bapak.v = damp(bapak.v, kec, 8, dt); L.a = damp(L.a, 0, 6, dt);
    if (l > .08) { const s = Math.sin(bapak.yaw), c = Math.cos(bapak.yaw), dx = (s * y - c * x) * bapak.v * dt / Math.max(l, .001), dz = (c * y + s * x) * bapak.v * dt / Math.max(l, .001); const bisa = (a, b) => !tabrakPadat(a, b, .24) && !hindarTraktor(a, b); if (bisa(bapak.x + dx, bapak.z)) bapak.x += dx; if (bisa(bapak.x, bapak.z + dz)) bapak.z += dz; }
    if (bapak.v < .12) bapak.main('Idle'); else bapak.main('Walk', .2, bapak.v / 1.23 * (y < -.3 ? -1 : 1));
  }
  const vj = G.mode === 'setir' ? Math.abs(t.v) : bapak.v; G.langkahJ += vj * dt; if (G.langkahJ > (vj > 2.7 ? 1.15 : .7)) { G.langkahJ = 0; if (sawah.petakDi(bapak.x, bapak.z) < 0) suara.tapak(.55); }
}
// Kotak badan traktor supaya pemain tidak menembusnya.
function hindarTraktor(x, z) { const dx = x - t.x, dz = z - t.z, s = Math.sin(t.yaw), c = Math.cos(t.yaw), l = dx * c - dz * s, f = dx * s + dz * c; if (Math.abs(l) > .72 || f > 1.45 || f < -1.5) return false; const ax = bapak.x - t.x, az = bapak.z - t.z, l0 = ax * c - az * s, f0 = ax * s + az * c; return Math.hypot(l, f) < Math.hypot(l0, f0); }
function tanganSetang() {
  const B = (l, y, f) => bapak.arahB(l, y, f); for (const s of ['Left', 'Right']) { const q = s === 'Left' ? 1 : -1, p = t.titik(q * .286, 1.066, -1.45); bapak.pegang(s, p, B(-q * .72, -.22, .62), B(-q * .12, -1, 0), B(q * .75, -.55, -.4), .9); }
}
function kameraMain(dt) {
  if (G.kamD) return G.kamD();
  const L = G.lihat, seg = K.aspect; let x, y, z, a, p; G.guncang = Math.max(0, G.guncang - dt * 1.6); const gs = gerakPelan ? 0 : G.guncang * G.guncang * .12, gt = performance.now() / 1000;
  if (G.fase === 'judul') { const w = -.1 + (gerakPelan ? 0 : Math.sin(gt * .09) * .3), r = seg < 1 ? 6.4 : 5; K.position.set(2.2 + Math.sin(w) * r, 1.5, -1 + Math.cos(w) * r); K.lookAt(seg < 1 ? 2.1 : 1.9, seg < 1 ? .75 : 1.02, -1); fov(seg < 1 ? 64 : 50); return; }
  const gy = bapak.g.position.y; if (G.tpp) {
    const st = G.mode === 'setir', j = st ? 4.9 : 3.1, c = st ? [t.x, t.z] : [bapak.x, bapak.z], A = (st ? t.yaw : bapak.yaw) + L.a, pp = clamp(.3 - L.p, .06, 1.35), tx = c[0] - Math.sin(A) * j * Math.cos(pp), tz = c[1] - Math.cos(A) * j * Math.cos(pp), ty = Math.max((st ? t.y : gy) + .9 + j * Math.sin(pp), tinggi(tx, tz) + .5); const P0k = Math.abs(tx - RUMAH.x) < 4.6 && tz < RUMAH.z + 6 && tz > RUMAH.z - 6 ? Math.min(ty, 1.75) : ty, P = G.posK ||= V3(tx, P0k, tz), e = 1 - Math.exp(-7 * dt); P.x = lerp(P.x, tx, e); P.y = lerp(P.y, P0k, e); P.z = lerp(P.z, tz, e); K.position.copy(P); K.position.y += Math.sin(gt * 47) * gs; K.lookAt(c[0], (st ? t.y : gy) + 1, c[1]); fov(seg < 1 ? 72 : 56); return;
  }
  G.tunduk = damp(G.tunduk || 0, G.mode === 'setir' && t.pasang && t.angkatT < .5 ? 1 : 0, 2.2, dt); const st = G.mode === 'setir', v = st ? Math.abs(t.v) : bapak.v, o = G.posK ||= { y: gy, f: 0 }; o.y = damp(o.y, gy, 9, dt); o.f += v * dt * 4.5; const ay = gerakPelan ? 0 : Math.min(1, v) * .012, B = bapak.lokal(Math.sin(o.f) * ay, 0, st ? .06 : G.engkol ? .22 : .1);
  a = bapak.yaw + L.a; p = L.p + (st ? (seg < 1 ? -.2 : -.27) - G.tunduk * (seg < 1 ? .26 : .2) + t.pitch * .5 : 0); x = B.x; z = B.z; y = o.y + 1.5 - (G.engkol ? .22 : 0) - bapak.bungkuk * .1 + Math.abs(Math.cos(o.f)) * ay * 1.5; const gm = st && t.hidup && !gerakPelan ? .0009 : 0;
  K.position.set(x + Math.sin(gt * 53) * gs, y + Math.sin(gt * 47) * gs + Math.sin(gt * 71) * gm, z); K.rotation.set(p + Math.sin(gt * 39) * gs * .4, a + Math.PI, (st ? -t.roll * .6 : 0) + Math.sin(gt * 31) * gs * .3); fov(seg < 1 ? 84 : 70);
}
const fov = f => { if (Math.abs(K.fov - f) > .1) { K.fov = f; K.updateProjectionMatrix(); } };
function kejadian(dt) {
  if (ev.mati) { suara.main('gigi_kasar', .4, .6); pesan('Mesin mati, rakkala tersangkut di pematang. Angkat dulu', 1); }
  if (ev.tabrak) { suara.main('batu', Math.min(1, ev.tabrak * .5), .7); G.guncang = Math.min(1, .3 + ev.tabrak * .2); }
  if (ev.batu !== undefined) { const k = t.pasang, r = k === 'rakkala' ? 8 + ev.batu * 13 : 4 + ev.batu * 6; t.kondisi[k] = Math.max(0, t.kondisi[k] - r); t.angkatT = 1; t.kec = 1.4; G.kena++; suara.main('batu', 1); G.guncang = 1; try { navigator.vibrate?.(160); } catch (e) { } bapak.kata('Engka batu!', 'Ada batu!', 2.5); if (ana.ucapT <= 0) ana.kata("Atutu ki', Ambo'!", 'Hati-hati, Ayah!', 3); pesan(t.kondisi[k] > 0 ? `${nama(k)} kena batu, kondisi turun jadi ${Math.round(t.kondisi[k])}%` : `${nama(k)} rusak. Berhenti dan suruh Ana' perbaiki`, 1); const p = t.datar(0, -.8); for (let i = 0; i < 18; i++) partikel.tambah(p[0], tinggi(...p) + .1, p[1], rd(3), 1.5 + Math.random() * 2, rd(3), { h: .9, u: .04, c: LUMPUR }); }
  if (t.pasang && t.angkatT < .5 && t.v < -.15 && !(G.mdT > G.waktu)) { G.mdT = G.waktu + 20; pesan('Mundur dengan alat di tanah. Angkat dulu supaya ringan'); }
  if (Math.abs(t.v) > .2 && G.fase === 'sawah') { G.pmT = (G.pmT || 0) - dt; if (G.pmT <= 0 && [[.46, 0], [-.46, 0]].some(w => sawah.diPematang(...t.datar(...w)))) { G.pmT = 3; G.rusak++; G.guncang = .5; if (G.waktu - (G.pmP ?? -99) > 15) { G.pmP = G.waktu; pesan('Pematang terlindas. Belok lebih awal di ujung petak', 1); } suara.main('lumpur', .8); } }
  // tahap
  G.dj = dekatJalan(t.x, t.z); if (G.fase === 'rumah' && Math.hypot(t.x - 2.2, t.z + 1.6) > 15) { G.fase = 'jalan'; suara.kecapi(); bapak.kata("Laoki' ri galungnge", 'Ayo ke sawah', 4); simpan(); }
  const B = BLOK.findIndex(b => jarakBlok(b, t.x, t.z) <= 0); if (G.fase === 'jalan' && B >= 0) { const baru = B !== G.blok || !G.sampaiIbu; G.fase = 'sawah'; G.blok = B; suara.kecapi([0, 4, 7, 12]); pesan(B ? 'Sampai di sawah bukit. Petaknya sempit-sempit' : 'Sampai di sawah lembah'); if (G.ibuM === 'ikut') { if (baru) { ibu.gali = false; ibuDiPondok(); } ibu.kata("Engka manni Ambo'!", "Ambo' sudah sampai!", 4); } simpan(); }
  if (G.fase === 'sawah' && !BLOK.some(b => jarakBlok(b, t.x, t.z) < 14)) G.fase = 'jalan';
  G.cek = (G.cek || 0) - dt; if (G.fase === 'sawah' && G.cek < 0) { G.cek = .5; for (const i of [t.pid, G.ibuP ?? -1]) if (i >= 0 && !G.beresP.includes(i) && sawah.persen(i) >= CUKUP) { G.beresP.push(i); const u = Math.max(15, Math.round(PETAK[i].luas * .45 / 5) * 5); G.upah += u; suara.kecapi([0, 4, 7, 12]); pesan(`Petak ${PETAK[i].nama} selesai. Upah Rp ${u}.000`); ana.kata('Makessing!', 'Bagus!'); simpan(); } if (G.beresP.length === PETAK.length) selesai(); }
}
function selesai() {
  G.fase = 'selesai'; t.kop = 1; t.angkatT = 1; suara.kecapi([0, 4, 7, 12, 16, 12, 19]); ana.kata('Purani!', 'Selesai!', 6); const m = Math.round(G.waktu / 60), n = G.beresP.length, pot = G.rusak * 2, upah = Math.max(0, G.upah - pot); try { localStorage.removeItem(KUNCI); } catch (e) { }
  $('sP').textContent = `Musim ${G.musim}. ${n} dari ${PETAK.length} petak selesai dibajak.`; $('sU').textContent = 'Rp ' + (upah ? upah.toLocaleString('id-ID') + '.000' : '0'); $('sD').innerHTML = [['Waktu kerja', m + ' menit'], ['Luas selesai', G.beresP.reduce((a, i) => a + PETAK[i].luas, 0).toLocaleString('id-ID') + ' m²'], ['Kondisi rakkala', Math.round(t.kondisi.rakkala) + '%'], ['Kena batu', G.kena + ' kali'], ['Pematang terlindas', G.rusak + ' kali']].map(a => `<dt>${a[0]}</dt><dd>${a[1]}</dd>`).join(''); setTimeout(() => { $('selesai').hidden = false; $('hud').hidden = true; $('label').textContent = ''; }, 2200);
}
function langkahMain(dt) {
  DT = dt; waktu.value += dt; if (sawah.riak) { sawah.riak.offset.x += dt * .012; sawah.riak.offset.y += dt * .008; } const judul = G.fase === 'judul'; if (!judul && G.fase !== 'selesai') G.waktu += dt;
  ev.mati = ev.tabrak = 0; ev.garap = null; ev.batu = undefined;
  if (!judul) { if (G.fase !== 'selesai') gerakPemain(dt); else { bapak.main('Idle'); t.tl = t.tr = 0; } t.langkah(dt, ev); if (G.fase !== 'selesai') kejadian(dt); } else { t.pose(dt); bapak.main('Idle'); }
  bapak.ucapT -= dt; bapak.taruh(dt); bapak.g.visible = !judul; if (G.mode === 'setir') tanganSetang(); else if (G.engkol && !G.engkol.selesai) { const p = engkolan.localToWorld(V3(.2, .17, 0)), B = (l, y, f) => bapak.arahB(l, y, f); bapak.pegang('Right', p, B(.1, -.35, .9), B(.2, -1, 0), B(-.8, -.6, -.2)); bapak.pegang('Left', t.titik(.2, 1.06, .74), B(-.2, -.3, .9), B(0, -1, 0), B(.8, -.5, -.3), .2); }
  const hd = bapak.tulang.Neck; hd.scale.setScalar(!judul && !G.tpp ? .001 : 1);
  if (ana.tugas) { if (ana.tugas.next().done) { ana.tugas = null; simpan(); } } else { ana.co ||= anaBiasa(); ana.co.next(); } ibu.co ||= G.ibuM === 'ikut' ? ibuJalan() : ibuRumah(); { const c = ibu.co; if (c.next().done && ibu.co === c) ibu.co = null; }
  ibu.bungkuk = damp(ibu.bungkuk, ibu.ayun != null ? .5 : 0, 5, dt); ana.taruh(dt); ibu.taruh(dt); if (ana.bawa) { const al = t.m.alat[ana.bawa], sl = ana.bawa === 'salaga'; al.updateWorldMatrix(true, false); for (const [h, q] of [['Left', 1], ['Right', -1]]) ana.pegang(h, al.localToWorld(V3(q * (sl ? .3 : .15), sl ? -.13 : .05, sl ? -.62 : -.5)), ana.arahB(-q * .15, -.25, 1), ana.arahB(0, -1, 0), ana.arahB(q * .8, -.6, -.3), .8); } const di = G.fase === 'sawah' && ibu.gali; bingkung.visible = di; if (di) { if (ibu.ayun != null) ayunBingkung(); else { const A = ibu.arahB(.1, .55, -.8).normalize(), L = ibu.arahB(1, 0, 0), U = A.clone().cross(L).normalize(); bingkung.position.copy(ibu.lokal(-.16, .95, .38)); bingkung.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(U.clone().cross(A), U, A)); ibu.pegang('Right', bingkung.position.clone().addScaledVector(A, .12), ibu.arahB(.3, .2, .9), ibu.arahB(.6, -.8, 0), ibu.arahB(-.7, -.7, 0)); } }
  capIbu.visible = di; if (di) diKepala(ibu, capIbu, .15, .0); capAna.visible = G.fase === 'sawah'; if (capAna.visible) diKepala(ana, capAna, .135); if (G.bawaKepala) { bekal.visible = true; diKepala(ibu, bekal, .2, .01); } else if (G.fase === 'sawah' || G.fase === 'selesai') { bekal.visible = G.bekal > 0; bekal.rotation.set(0, 0, 0); bekal.position.set(pondokKu().x, pondokKu().y + .65, pondokKu().z); } else bekal.visible = false;
  const dr = Math.hypot(bapak.x, bapak.z); if (dr < 70) for (const a of ayam) a.langkah(dt, judul ? 99 : bapak.x, judul ? 99 : bapak.z); const ds = Math.min(Math.hypot(bapak.x - 130, bapak.z + 308), Math.hypot(bapak.x, bapak.z + 257)); if (Math.hypot(bapak.x - 130, bapak.z + 308) < 110) for (const k of kuntul) k.langkah(dt, t); asapLumpur(dt); partikel.langkah(dt);
  // suara lingkungan
  if (suara.siap) { const jm = Math.hypot(K.position.x - t.x, K.position.z - t.z); suara.mesin(t.rpm, t.beban, clamp(1.15 - jm / 40, 0, 1)); const sw = smooth(150, 40, ds), v = Math.abs(t.v); suara.vol('suasana_sawah', .25 + sw * .35); suara.vol('suasana_desa', .5 * smooth(110, 30, dr)); suara.vol('lumpur', t.pid >= 0 ? clamp(v * .55 + t.selip) * (t.pasang && t.angkat < .5 ? 1.3 : .8) : 0, .8 + v * .12); suara.vol('langkah_lumpur', sawah.petakDi(bapak.x, bapak.z) >= 0 ? clamp((G.mode === 'setir' ? v : bapak.v) * .9) : 0); G.ktT = (G.ktT ?? 8) - dt; if (G.ktT < 0) { G.ktT = 9 + Math.random() * 20; if (dr < 60) suara.main(Math.random() < .3 ? 'ayam_jago' : 'ayam', .35 * (1 - dr / 70)); } }
}
let kini = 0, hitung = 0, lama = 0, uiT = 0, simT = 0;
function putar(ms) {
  requestAnimationFrame(putar); const raw = Math.min(.25, (ms - kini) / 1000 || .016); kini = ms; if (G.manual) return; const dt = Math.min(.05, raw); if (!G.henti && $('menu').hidden) langkahMain(dt); gambar(dt);
  // resolusi otomatis mengikuti kemampuan perangkat
  hitung++; lama += raw; if (lama > 2.5) { const f = G.fps = hitung / lama; hitung = lama = 0; if (G.mutu === 'otomatis' && !document.hidden) { const mx = Math.min(devicePixelRatio || 1, 2), q = G.prA || Math.min(mx, 1.5); const n = f < 27 ? q * .82 : f < 38 ? q * .92 : f > 56 ? q * 1.06 : q; const b = clamp(n, .6, mx); if (Math.abs(b - q) > .03) { G.prA = b; atur(); } if (f < 24 && b < .75 && sinar.shadow.mapSize.x > 1024) { sinar.shadow.mapSize.setScalar(1024); sinar.shadow.map?.dispose(); sinar.shadow.map = null; } } }
}
function gambar(dt) {
  kameraMain(dt); { const o = G.mode === 'setir' || G.fase === 'judul' ? t : bapak; sawah.ikuti(o.x, o.z); sawah.cap(R); } const f = G.fase === 'judul' ? V3(2, 0, 2) : V3(G.mode === 'setir' ? t.x : bapak.x, t.y, G.mode === 'setir' ? t.z : bapak.z), s = 48 / 2048 * 8; if (G.fase !== 'judul') { const d = K.getWorldDirection(V3()); f.x += d.x * 11; f.z += d.z * 11; f.y = tinggi(f.x, f.z); } f.x = Math.round(f.x / s) * s; f.z = Math.round(f.z / s) * s; f.y = Math.round(f.y * 2) / 2; sinar.target.position.copy(f); sinar.position.set(f.x + .57 * 60, f.y + .707 * 60, f.z + .42 * 60);
  uiT -= dt; if (uiT <= 0) { uiT = .16; for (const m of dunia.lod) { const b = m.boundingSphere; m.visible = b.center.distanceTo(K.position) - b.radius < m.userData.jauh; } for (const m of dunia.lodGeo) { const b = m.boundingSphere, j = b.center.distanceTo(K.position) - b.radius > (m.userData.batas || 28) ? 1 : 0; if (m.userData.j !== j) { m.userData.j = j; m.geometry = m.userData.geo[j]; if (m.isInstancedMesh) m.castShadow = !j; } } if (G.fase !== 'judul') hud(); } if (G.fase !== 'judul') { balon(); tuasUI(); } simT += dt; if (simT > 10) { simT = 0; simpan(); } if (G.pesanT > 0 && (G.pesanT -= dt) <= 0) $('pesan').className = 'kotak'; R.render(S, K);
}

/* ---------- HUD ---------- */
const isi = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; }; let tandaA = '';
function hud() {
  const q = tugas(); isi('tj', q.a); isi('ti', q.b); $('tp').style.width = clamp(q.p) * 100 + '%'; $('tp').parentNode.hidden = !q.p && G.fase !== 'sawah';
  isi('km', (Math.abs(t.v) * 3.6).toFixed(1).replace('.', ',')); isi('rpm', t.hidup ? Math.round(t.rpm / 10) * 10 + ' rpm' : 'mesin mati'); const w = v => v < 25 ? '#e2402f' : v < 50 ? '#f2b21c' : '#8ec63f'; $('mT').style.cssText = `width:${t.tenaga}%;background:${w(t.tenaga)}`; const k = t.pasang || (t.muat ? 'rakkala' : 'salaga'); isi('nA', nama(k)); $('mA').style.cssText = `width:${t.kondisi[k]}%;background:${w(t.kondisi[k])}`;
  $('nomor').hidden = t.pasang !== 'rakkala' || t.angkatT < .5; for (const b of $('nomor').querySelectorAll('button')) b.classList.toggle('on', +b.dataset.n === t.no); isi('aT', t.angkatT > .5 ? 'Turunkan' : 'Angkat'); isi('aN', t.pasang ? nama(t.pasang) + (t.pasang === 'rakkala' ? ' no ' + t.no : '') : 'Tanpa alat'); $('alat').classList.toggle('turun', t.angkatT > .5); $('alat').disabled = !t.pasang; $('bIndo').hidden = G.fase === 'jalan' || G.fase === 'sawah' && !G.sampaiIbu;
  const A = G.fase === 'selesai' ? [] : daftarAksi(), s = A.map(a => a[0]).join('|'); if (s !== tandaA) { tandaA = s; const e = $('aksi'); e.textContent = ''; A.forEach((a, i) => { const b = document.createElement('button'); b.textContent = a[0]; b.append(document.createElement('u')); b.onclick = () => daftarAksi()[i]?.[1](); e.append(b); }); } A.forEach((a, i) => { const u = $('aksi').children[i]?.lastChild; if (u) u.style.width = (a[2] || 0) * 100 + '%'; }); peta();
}
function tuasUI() { $('kiri').style.setProperty('--j', t.jl.toFixed(2)); $('kanan').style.setProperty('--j', t.jr.toFixed(2)); $('utama').style.setProperty('--t', t.kopA.toFixed(2)); isi('uS', t.kop ? 'Berhenti' : 'Jalan'); $('utama').classList.toggle('tarik', !t.kop); }
const _p = new THREE.Vector3();
function balon() {
  const L = $('label'); let atasnya = 0; [bapak, ana, ibu].forEach((o, i) => { let e = L.children[i]; if (!e) { e = document.createElement('div'); L.append(e); } const on = o.ucapT > 0 && !G.henti && Math.hypot(o.x - bapak.x, o.z - bapak.z) < 32; if (e.hidden === on) e.hidden = !on; if (!on) return; const s = o.ucap + '|' + o.arti; if (e.dataset.s !== s) { e.dataset.s = s; e.textContent = (o === bapak ? '' : o.nama + ': ') + o.ucap; const m = document.createElement('small'); m.textContent = o.arti; e.append(m); }
    const w = innerWidth, h = innerHeight, bw = e.offsetWidth, bh = e.offsetHeight; let x, y; if (o === bapak && !G.tpp) { x = w / 2; y = h * .42; } else { _p.set(o.x, o.g.position.y + o.tinggiB + .22, o.z).project(K); const bl = _p.z > 1; x = (bl ? (_p.x > 0 ? 0 : 1) : _p.x * .5 + .5) * w; y = bl ? h * .45 : (.5 - _p.y * .5) * h; } const lebar = w > 620; let X = clamp(x - bw / 2, lebar ? 186 : 8, w - bw - (lebar ? 196 : 8)), Y = clamp(y - bh, lebar ? 96 : 196, Math.max(lebar ? 100 : 200, (G.mode === 'setir' ? $('setir').offsetTop : h * .62) - bh - 8)); if (atasnya && Math.abs(atasnya.X - X) < 200 && Math.abs(atasnya.Y - Y) < bh + 6) Y = atasnya.Y + atasnya.h + 6; atasnya = { X, Y, h: bh }; e.style.transform = `translate(${X}px,${Y}px)`; });
}
const petaS = []; let petaN = 0;
function peta() {
  const c = $('peta'), g = c.getContext('2d'), W = 168, H = 224, b = G.fase === 'sawah' && BLOK[G.blok] && sawah.blok[G.blok]; if (b) {
    let q = petaS[b.no]; if (!q) { const e = document.createElement('canvas'); e.width = b.W; e.height = b.H; q = petaS[b.no] = { e, d: e.getContext('2d').createImageData(b.W, b.H) }; petaN = 0; } if (petaN-- <= 0) { petaN = 5; const d = new Uint32Array(q.d.data.buffer), C = [0xff62a0c4, 0xff345270, 0xff3e803e], L = 0xff2c5c46; for (let o = 0; o < d.length; o++) d[o] = b.id[o] < 0 ? L : C[b.st[o]]; q.e.getContext('2d').putImageData(q.d, 0, 0); }
    const o = G.mode === 'setir' ? t : bapak, k = 3.6, hx = W / k / 2, hz = H / k / 2, cx = clamp(o.x, b.r.x0 + hx, b.r.x1 - hx), cz = clamp(o.z, Math.min(b.r.z0 + hz, (b.r.z0 + b.r.z1) / 2), Math.max(b.r.z1 - hz, (b.r.z0 + b.r.z1) / 2)), X = x => (x - cx) * k + W / 2, Y = z => (z - cz) * k + H / 2; g.fillStyle = '#465c2c'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.drawImage(q.e, X(b.r.x0), Y(b.r.z0), b.W * k / 4, b.H * k / 4); g.fillStyle = '#ece8dc'; for (const r of sawah.batu) { g.beginPath(); g.arc(X(r.x), Y(r.z), 2.6, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(246,240,225,.6)'; g.lineWidth = 3; for (const r of RAMP) { g.beginPath(); r.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.stroke(); } panah(g, X(t.x), Y(t.z), t.yaw, 11); return;
  }
  const k = .47, X = x => (x + 92) * k, Y = z => (z + 448) * k; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(62,84,40,.5)'; g.fillRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round'; for (const [w, s] of [[9, '#1d140c'], [5, '#f6f0e1']]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); jalan.p.forEach((p, i) => i % 3 ? 0 : i ? g.lineTo(X(p.x), Y(p.z)) : g.moveTo(X(p.x), Y(p.z))); g.stroke(); }
  g.fillStyle = '#f2b21c'; for (const b of BLOK) g.fillRect(X(b.x0), Y(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); g.fillStyle = '#cf2418'; g.beginPath(); g.moveTo(X(0), Y(-22)); g.lineTo(X(0) + 9, Y(-2)); g.lineTo(X(0) - 9, Y(-2)); g.fill(); panah(g, X(t.x), Y(t.z), t.yaw, 10);
}
function panah(g, x, y, a, r) { g.save(); g.translate(x, y); g.rotate(Math.PI - a); g.fillStyle = '#cf2418'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .7, r * .8); g.lineTo(0, r * .4); g.lineTo(-r * .7, r * .8); g.closePath(); g.fill(); g.stroke(); g.restore(); }

muat().catch(e => { console.error(e); const p = document.createElement('p'); p.textContent = 'Permainan gagal dimuat: ' + e.message + '. Muat ulang halaman ini, atau coba peramban lain yang mendukung WebGL.'; $('muat').replaceWith(p); });
