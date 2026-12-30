// Pemutar: suara adalah jam utama, gambar mengikuti. Satu MP3 per bab, dimuat bergantian.
import { Show } from './show.js';
import { find } from './film.js';
import { CAST } from './cast.js';
const $ = id => document.getElementById(id), root = $('pemutar'), au = $('suara'), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), jam = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, ingat = { get: k => { try { return localStorage.getItem('ssplus.' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('ssplus.' + k, v); } catch { /* mode privat */ } } };
const hp = matchMedia('(pointer: coarse)').matches, NAMA_ALAT = { narator: ['Narator', '#ffe9c4'], alarm: ['Alarm', '#ff8a7a'], monster: ['Suara asing', '#9dffc4'], hamhin: ['Ham & Hin', '#c8d4ff'] };
let show, F, t = 0, main = false, siap = false, tahan = '', jamT = 0, jamP = 0, bisu = false, cc = ingat.get('cc') !== '0', bab = null, rusak = false, sibuk = 0, seret = false;
// ---- suara ----
const B = new Map();
function muat(E, kemajuan) { // unduh satu bab sebagai blob, dengan angka kemajuan
  if (!B.has(E.id)) B.set(E.id, (async () => { for (let coba = 0; ; coba++) try { const r = await fetch(`audio/${E.id}.mp3`); if (!r.ok) throw new Error('HTTP ' + r.status); const n = +r.headers.get('content-length') || 0, L = [], rd = r.body.getReader(); let g = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; L.push(value); g += value.length; B.get(E.id).cb?.(g, n); } return URL.createObjectURL(new Blob(L, { type: 'audio/mpeg' })); } catch (e) { if (coba >= 2) { B.delete(E.id); throw e; } await new Promise(z => setTimeout(z, 600 * (coba + 1))); } })());
  const p = B.get(E.id); if (kemajuan) p.cb = kemajuan; return p;
}
function buang(E) { const i = F.eps.indexOf(E); for (const [id, p] of B) { const j = F.eps.findIndex(e => e.id === id); if (j < i - 1 || j > i + 1) { B.delete(id); p.then(u => URL.revokeObjectURL(u), () => {}); } } }
let tiket = 0;
function sumber(E, u) { // ganti berkas suara; tunggu sampai panjangnya diketahui
  if (au.dataset.id === E.id && au.readyState >= 1) return Promise.resolve();
  return new Promise((ok, no) => { const beres = f => { au.removeEventListener('loadedmetadata', a); au.removeEventListener('error', b); f(); }, a = () => beres(ok), b = () => { if (au.error) { au.dataset.id = ''; beres(() => no(new Error('suara tidak terbaca: ' + au.error.message))); } }; au.addEventListener('loadedmetadata', a); au.addEventListener('error', b); if (au.dataset.id !== E.id) { au.dataset.id = E.id; au.src = u; } });
}
async function pasang(E, off) { // pasang suara bab E pada posisi off detik
  const k = ++tiket; bab = E; siap = false; rusak = false; au.pause();
  for (let coba = 0; ; coba++) try {
    const u = await muat(E, (g, n) => { if (k === tiket && !siap) status(n ? `Memuat suara ${Math.round(g / n * 100)}%` : `Memuat suara ${(g / 1048576).toFixed(1)} MB`); }); if (k !== tiket) return;
    await sumber(E, u); if (k !== tiket) return; au.currentTime = clamp(off, 0, Math.max(0, (au.duration || 1e4) - .05)); break;
  } catch (e) { if (k !== tiket) return; if (coba < 1) { B.delete(E.id); continue; } console.warn(e); rusak = true; pesan('Suara bab ini gagal dimuat, filmnya tetap jalan tanpa suara.'); break; }
  siap = true; t = E.t0 + off; jamT = t; jamP = performance.now(); buang(E); status(''); if (main) bunyi();
}
function bunyi() { if (rusak || !siap) return; au.muted = bisu; au.play()?.catch(e => { if (e.name !== 'AbortError' && main) { jeda(); pesan('Ketuk tombol putar sekali lagi untuk menyalakan suara.'); } }); }
let direstui = false; function restu() { if (direstui) return; direstui = true; au.play()?.catch(() => {}); } // Safari: elemen audio harus dinyalakan langsung dari ketukan
// ---- kendali ----
function putar() { if (!F) return; direstui = true; if (t >= F.total - .1) lompat(0); main = true; root.classList.add('main'); document.body.classList.add('nonton'); $('mulai').hidden = true; tombol(); bunyi(); jamT = t; jamP = performance.now(); bangun(); }
function jeda() { main = false; root.classList.remove('main'); au.pause(); tombol(); ingat.set('t', t.toFixed(1)); }
const alih = () => main ? jeda() : putar();
function lompat(x) {
  x = clamp(x, 0, F.total - .05); const E = find(F.eps, x); t = x; jamT = x; jamP = performance.now(); tahan = ''; if (!main) status('');
  if (E === bab && au.dataset.id === E.id && siap) { if (!rusak) au.currentTime = x - E.t0; } else pasang(E, x - E.t0); kotor = true; ingat.set('t', x.toFixed(1)); if (main && siap) bunyi(); garis();
}
function tombol() { $('putar').textContent = main ? 'Jeda' : 'Putar'; $('putar').classList.toggle('jeda', main); $('putar').setAttribute('aria-label', main ? 'Jeda' : 'Putar'); }
let sT = ''; function status(s) { if (s !== sT) { sT = s; $('status').textContent = s; $('status').hidden = !s; } }
let pT; function pesan(s) { $('pesan').textContent = s; $('pesan').hidden = false; clearTimeout(pT); pT = setTimeout(() => $('pesan').hidden = true, 6000); }
// ---- subtitle: kalimat panjang dipecah, lamanya sebanding panjang ucapan ----
const berat = s => [...s].reduce((a, c) => a + (/[aiueo]/i.test(c) ? 1 : /[a-z]/i.test(c) ? .3 : /[…]/.test(c) ? 1.7 : /[.?!]/.test(c) ? 1.5 : /[,;:]/.test(c) ? .8 : /\d/.test(c) ? 2.5 : 0), 0);
function pecah(sh) {
  if (sh.sub) return sh.sub; const maks = 74, L = []; const potong = s => { if (s.length <= maks) return [s]; const c = s.length / 2; let b = -1, sk = 1e9; for (const m of s.matchAll(/\s+/g)) { const i = m.index, p = s[i - 1], d = Math.abs(i - c) - (/[.?!…]/.test(p) ? 34 : /[,;:—]/.test(p) ? 20 : 0); if (d < sk && i > 8 && i < s.length - 8) { sk = d; b = i; } } return b < 0 ? [s] : [...potong(s.slice(0, b)), ...potong(s.slice(b).trim())]; };
  const W = potong(sh.text), T = W.reduce((a, s) => a + berat(s), 0) || 1; let a = 0; for (const s of W) { const w = berat(s) / T * sh.ld; L.push([a, a + w, s]); a += w; } return sh.sub = L;
}
let subK = ''; function subtitle(r) {
  let nama = '', isi = '', warna = '', arti = ''; const E = r.E; if (cc) { if (r.intro) { const x = t - r.intro.lt; if (x > 0 && x < r.intro.d) { nama = ''; isi = ''; } } else { const sh = r.sh; if (sh.text && t >= sh.lt - .05 && t < sh.lt + sh.ld + .25) { const x = t - sh.lt, q = pecah(sh), p = q.find(z => x < z[1]) ?? q.at(-1); isi = p[2]; const c = CAST[sh.who], n = NAMA_ALAT[sh.who]; nama = c?.name ?? n?.[0] ?? ''; warna = c?.col ?? n?.[1] ?? '#fff'; if (sh.o.en) arti = 'Artinya: monster ini digolongkan sebagai Kartu C Tingkat Rendah.'; } } }
  const k = nama + '|' + isi; if (k !== subK) { subK = k; $('sub').hidden = !isi; $('siapa').textContent = nama; $('siapa').style.color = warna; $('kata').textContent = isi; $('arti').textContent = arti; $('arti').hidden = !arti; }
}
// ---- kualitas ----
const TK = [288, 360, 432, 540, 648, 720, 900, 1080]; let mode = ingat.get('mutu') ?? 'auto', lv = hp ? 3 : 4, atas = 99, ft = [], kotor = true;
function ukuran() { const dpr = Math.min(devicePixelRatio || 1, 3), H = Math.max(216, $('layar').clientHeight * dpr); let h = TK[lv]; if (mode === 'tinggi') h = Math.min(1080, Math.max(720, H)); if (mode === 'hemat') h = 360; h = Math.min(h, Math.max(288, Math.ceil(H / 36) * 36)); const o = Math.min(H, 1080); show.size(Math.round(h * 16 / 9), Math.round(h), 1, Math.round(o * 16 / 9), Math.round(o)); kotor = true; }
function ukur(dt, potong) { // turun cepat bila tersendat, naik pelan-pelan saat longgar
  if (mode !== 'auto' || dt > 2 || document.hidden) return; ft.push(dt); const n = ft.length, tot = ft.reduce((a, b) => a + b, 0); if (n < 8 || tot < 1.2) return; const m = [...ft].sort((a, b) => a - b)[n * .6 | 0];
  if (m > .038 && lv > 0) { atas = lv; lv = Math.max(0, lv - (m > .10 ? 2 : 1)); ft = []; ukuran(); return; }
  if (tot > 5) { if (m < .0185 && lv < TK.length - 1 && lv + 1 < atas && potong) { lv++; ft = []; ukuran(); } else if (tot > 8) ft = ft.slice(n >> 1); }
}
// ---- putaran utama ----
let lama = 0, shotL = null, putaran = false;
function maju(now) {
  if (!main || !siap || tahan) { jamT = t; jamP = now; return; } let x = jamT + (now - jamP) / 1000; if (!rusak) { const w = bab.t0 + au.currentTime, e = w - x; if (au.paused || au.seeking || au.readyState < 3) x = w; else x += Math.abs(e) > .18 ? e : e * .10; if (au.ended) x = bab.t1; } x = Math.max(x, Math.abs(x - t) < .25 ? t : 0); jamT = x; jamP = now;
  if (x >= bab.t1 - .008) { const i = F.eps.indexOf(bab); if (i === F.eps.length - 1) { t = F.total - .02; jeda(); $('mulai').hidden = false; $('tekan').textContent = 'Putar lagi'; $('lanjut').hidden = true; return; } const N = F.eps[i + 1]; t = N.t0; pasang(N, 0); return; } t = x;
  const N = F.eps[F.eps.indexOf(bab) + 1]; if (N && t > bab.t1 - Math.min(75, (bab.t1 - bab.t0) * .6) && !B.has(N.id)) muat(N).catch(() => {});
}
const kerja = { E: null, g: null }, beres = []; // dua bab terakhir yang asetnya sudah lengkap
function siapkan(E, budget) { // true bila aset bab lengkap
  if (beres.includes(E)) return true; if (kerja.E !== E) { kerja.E = E; kerja.g = show.prepare(E); } const a = performance.now(); let r; do { r = kerja.g.next(); } while (!r.done && performance.now() - a < budget); if (!r.done) return false; kerja.E = kerja.g = null; ft = []; beres.push(E); if (beres.length > 2) beres.shift(); return true;
}
function gambar(now) {
  requestAnimationFrame(gambar); if (!show || !F || hilang) return; const dt = (now - lama) / 1000; lama = now; maju(now); if (!main && !kotor && !tahan && !kerja.E) return;
  try {
    const E = find(F.eps, t), pembuka = E.intro && t < E.intro.t1 - .6; const ok = siapkan(E, pembuka ? 9 : 60); if (!ok && !pembuka) { if (!tahan) { tahan = 'siap'; au.pause(); } status('Menyiapkan adegan…'); return; } if (ok && tahan) { tahan = ''; status(''); jamT = t; jamP = performance.now(); if (main) bunyi(); } const N = F.eps[F.eps.indexOf(E) + 1]; if (ok && main && N && !N.intro && t > E.t1 - 5) siapkan(N, 5);
    const sm = show.st.r.shadowMap; sm.autoUpdate = false; sm.needsUpdate = !main || lv > 2 || mode === 'tinggi' || (putaran = !putaran) || find(F.shots, t) !== shotL; const r = show.frame(t); kotor = false; subtitle(r); garis(); const cut = r.sh !== shotL; shotL = r.sh; if (main && !kerja.E) ukur(dt, cut); sibuk = 0; if (main && now - simpan > 5000) { simpan = now; ingat.set('t', t.toFixed(1)); }
  } catch (e) { console.error(e); if (++sibuk > 3) { jeda(); kotor = false; tahan = ''; status(''); pesan('Ada adegan yang gagal digambar. Coba lompat sedikit ke depan.'); } }
}
let simpan = 0, hilang = false, gT = ''; function garis() { const k = jam(t); if (!seret) $('geser').value = t; $('isi').style.width = t / F.total * 100 + '%'; if (k !== gT) { gT = k; $('waktu').textContent = `${k} / ${jam(F.total)}`; $('geser').setAttribute('aria-valuetext', k); const E = find(F.eps, t); for (const b of document.querySelectorAll('[data-bab]')) b.classList.toggle('kini', b.dataset.bab === E.id); $('judulbab').textContent = E.no ? `${E.no}: ${E.title}` : E.title; } }
// ---- layar penuh, dengan cadangan untuk perangkat yang menolaknya ----
let tidurT; const penuh = () => document.fullscreenElement === root || document.webkitFullscreenElement === root || root.classList.contains('teater');
async function layarPenuh() { if (penuh()) { if (root.classList.contains('teater')) teater(false); else await (document.exitFullscreen ?? document.webkitExitFullscreen).call(document); return; } try { const f = root.requestFullscreen ?? root.webkitRequestFullscreen; if (!f) throw 0; await f.call(root); try { await screen.orientation?.lock?.('landscape'); } catch { /* tidak didukung */ } } catch { teater(true); } }
function teater(v) { root.classList.toggle('teater', v); document.documentElement.classList.toggle('kunci', v); ubah(); }
function ubah() { const p = penuh(); root.classList.toggle('penuh', p); $('layarpenuh').textContent = p ? 'Kecilkan' : 'Layar penuh'; $('layarpenuh').blur(); requestAnimationFrame(() => { ukuran(); bangun(); }); }
function bangun() { root.classList.remove('tidur'); clearTimeout(tidurT); tidurT = setTimeout(() => { if (main && penuh() && !root.contains(document.activeElement?.closest?.('.bar select'))) root.classList.add('tidur'); }, 2600); }
// ---- pasang semua tombol ----
{
  $('putar').onclick = alih; $('mundur').onclick = () => lompat(t - 10); $('majus').onclick = () => lompat(t + 10); $('tekan').onclick = () => { if (t >= F.total - .1) lompat(0); putar(); }; $('layarpenuh').onclick = layarPenuh;
  $('lanjut').onclick = () => { restu(); lompat(+$('lanjut').dataset.t); putar(); }; $('layar').onclick = e => { if (e.target.closest('#mulai')) return; if (penuh() && hp && root.classList.contains('tidur')) bangun(); else if ($('mulai').hidden) alih(); }; $('layar').ondblclick = layarPenuh;
  $('bisu').onclick = () => { bisu = !bisu; au.muted = bisu; $('bisu').textContent = bisu ? 'Suara mati' : 'Suara'; $('bisu').setAttribute('aria-pressed', !bisu); }; $('teks').onclick = () => { cc = !cc; ingat.set('cc', cc ? '1' : '0'); $('teks').setAttribute('aria-pressed', cc); kotor = true; subK = '?'; }; $('teks').setAttribute('aria-pressed', cc);
  $('mutu').value = mode; $('mutu').onchange = e => { mode = e.target.value; ingat.set('mutu', mode); ukuran(); e.target.blur(); }; const g = $('geser'); g.oninput = () => { seret = true; const x = +g.value, E = find(F.eps, x); $('waktu').textContent = `${jam(x)} ${E.no ?? E.title}`; gT = ''; }; g.onchange = () => { seret = false; lompat(+g.value); g.blur(); };
  for (const b of document.querySelectorAll('[data-bab]')) b.onclick = () => { if (!F) return; restu(); lompat(F.eps.find(e => e.id === b.dataset.bab).t0 + .01); putar(); root.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  addEventListener('keydown', e => { if (!F || e.ctrlKey || e.metaKey || e.altKey || /SELECT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(), f = { ' ': alih, k: alih, arrowleft: () => lompat(t - 5), arrowright: () => lompat(t + 5), j: () => lompat(t - 10), l: () => lompat(t + 10), f: layarPenuh, m: () => $('bisu').click(), c: () => $('teks').click(), escape: () => root.classList.contains('teater') && teater(false) }[k]; if (!f || (k === ' ' && e.target.closest('button'))) return; e.preventDefault(); if (!$('mulai').hidden && (k === ' ' || k === 'k')) $('tekan').click(); else f(); bangun(); });
  for (const n of ['pointermove', 'pointerdown', 'focusin']) root.addEventListener(n, bangun); for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, ubah); au.onended = () => { if (document.hidden && main) maju(performance.now()); }; au.onpause = () => { if (main && siap && !tahan && !au.ended && !document.hidden) setTimeout(() => { if (main && siap && !tahan && au.paused && !au.ended) jeda(); }, 250); };
  new ResizeObserver(() => show && F && ukuran()).observe($('layar')); addEventListener('pagehide', () => F && ingat.set('t', t.toFixed(1)));
}
try {
  const langkah = p => { $('muat').style.width = Math.round(p * 100) + '%'; $('muatkata').textContent = `Menyiapkan film ${Math.round(p * 100)}%`; }; langkah(.03);
  show = new Show($('gl'), $('atas'), { base: './', q: hp ? .6 : .8, shadow: hp ? 1024 : 2048, samples: 4 }); const cv = $('gl'); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); hilang = true; jeda(); status('Memulihkan gambar…'); }); cv.addEventListener('webglcontextrestored', () => { hilang = false; kotor = true; status(''); });
  const f = await show.load(langkah); const E = f.eps[0], sr = muat(E), n = E.scenes.length * 2 + 20; let i = 0; ukuran(); while (!siapkan(E, 0)) { langkah(Math.min(.97, .4 + .55 * ++i / n)); await new Promise(z => setTimeout(z)); } await sr.catch(() => {}); F = f;
  $('geser').max = F.total; await pasang(E, 0); t = 0; root.classList.add('siap'); $('memuat').hidden = true; $('tekan').hidden = false; for (const b of document.querySelectorAll('.bar button, .bar input, .bar select')) b.disabled = false; const L = +ingat.get('t'); if (L > 20 && L < F.total - 20) { $('lanjut').hidden = false; $('lanjut').dataset.t = L; $('lanjut').textContent = 'Lanjut dari ' + jam(L); } kotor = false; garis(); requestAnimationFrame(gambar); window.film = { get t() { return t; }, get main() { return main; }, lompat, putar, jeda, F, show, get lv() { return lv; }, au, get rusak() { return rusak; }, get tahan() { return tahan; }, get siap() { return siap; }, beres };
} catch (e) { console.error(e); $('muatkata').textContent = 'Film ini butuh WebGL 2. Coba buka di Chrome, Edge, Firefox, atau Safari versi terbaru.'; $('muat').parentElement.hidden = true; }
