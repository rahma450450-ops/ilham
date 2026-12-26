{
const $ = q => document.querySelector(q), rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rp = n => { n = Math.round(n); return n >= 1e6 ? 'Rp' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt' : n >= 1e3 ? 'Rp' + (n / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' rb' : 'Rp' + n; };
const bulat = n => { const s = n >= 1e6 ? 5e4 : n >= 1e5 ? 5e3 : n >= 2e4 ? 1e3 : 500; return Math.max(500, Math.round(n / s) * s); };
const ti = t => TK.indexOf(t), KOTAK = 48, KOL = 6, HN = 25e3, PETIK = 8, MODAL = 2e5, KEY = 'kios-kartu-v1';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, calm ? ms * .6 : ms));

// ---------- suara ----------
let ac; const nada = (fs, d = .09, type = 'triangle', v = .06) => { if (!G.suara) return; try { ac = ac || new AudioContext(); fs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * d; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d * 1.8); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d * 2); }); } catch { } };
const sfx = { koin: () => nada([880, 1320, 1760]), buka: () => nada([420], .06), hit: () => nada([150, 90], .05, 'square', .05), sedih: () => nada([330, 262, 196], .13), wow: () => nada([523, 659, 784, 1047, 1319], .09), klik: () => nada([620], .04) };

// ---------- keadaan ----------
let G, tab = 'kios', busy = false, token = 0, tanding = null, terbuka = {};
const NAMA1 = { E: ['Si Gemetar', 'Udin Kabur', 'Jaka Ngumpet', 'Popo Panik'], D: ['Sari Nekat', 'Boim Lantang', 'Dewi Tegak', 'Joko Maju'], C: ['Banteng Baja', 'Ratu Tinju', 'Gada Rimba', 'Tara Badai'], B: ['Kilat Jakarta', 'Nona Magnet', 'Arus Tinggi', 'Mata Laser'], A: ['Garuda Benua', 'Srikandi Samudra', 'Penjaga Khatulistiwa', 'Macan Asia'], S: ['Lunar Breaker', 'Palu Purnama', 'Gerhana Merah', 'Ratu Sabit'], SS: ['Vora Bintang', 'Mulut Nebula', 'Kala Rahu', 'Lapar Abadi'], X: ['Batara Cahaya', 'Dewi Semesta', 'Sang Awal', 'Maharaja Langit'], XX: ['Penulis Takdir', 'Nol Mutlak', 'Mimpi Segala Dunia', 'Cermin Terakhir'] };
const ks = o => pick(Object.keys(o));
function acakLook(t) {
  const i = ti(t), L = {}; for (const p in OPT) L[p] = ks(OPT[p]);
  L.kulit = pick(i > 4 ? SKIN : SKIN.slice(0, 4)); L.rc = pick(COLS); L.c1 = pick(COLS); do L.c2 = pick(COLS); while (L.c2 === L.c1);
  if (i < 2) Object.assign(L, { punggung: 'kosong', aura: 'kosong', senjata: 'kosong', kepala: pick(['kosong', 'topi']), muka: 'kosong', baju: pick(['kaos', 'jaket']), emo: i ? 'senang' : 'takut' });
  else if (i < 5) { if (L.aura === 'retak') L.aura = 'kosong'; if (L.baju === 'kosmik') L.baju = 'heroik'; if (L.punggung === 'roda') L.punggung = 'kain'; L.emo = pick(['netral', 'senang', 'marah']); }
  else { L.emo = pick(['marah', 'curiga', 'netral']); if (L.aura === 'kosong') L.aura = pick(['api', 'petir', 'bintang', 'es']); if (t === 'XX') L.aura = 'retak'; if (L.punggung === 'kosong') L.punggung = pick(['malaikat', 'naga', 'roda', 'kain']); }
  if (L.rambut === 'botak' && L.kepala === 'kosong' && rnd(2)) L.kepala = 'helm';
  return L;
}
const L0 = o => ({ badan: 'tegap', kulit: SKIN[1], rambut: 'pendek', rc: '#2a1c14', kepala: 'kosong', muka: 'kosong', baju: 'kaos', c1: '#59636e', c2: '#ffc93c', punggung: 'kosong', senjata: 'kosong', aura: 'kosong', lambang: 'kosong', emo: 'netral', ...o });
const AWAL = [
  ['e0', 'Si Gemetar', 'E', 6, { badan: 'ramping', emo: 'takut', c1: '#8a5a36' }],
  ['d0', 'Boim Lantang', 'D', 4, { emo: 'senang', baju: 'jaket', c1: '#3f9b57', kepala: 'topi', rambut: 'pendek' }],
  ['c0', 'Banteng Baja', 'C', 3, { badan: 'raksasa', kulit: SKIN[2], rambut: 'mohawk', rc: '#d6322f', baju: 'gi', c1: '#23242b', c2: '#d6322f', emo: 'marah', senjata: 'palu' }],
  ['b0', 'Kilat Jakarta', 'B', 2, { rambut: 'jabrik', rc: '#ffc93c', baju: 'heroik', c1: '#d6322f', c2: '#ffc93c', lambang: 'petir', aura: 'petir', muka: 'topeng', emo: 'senang' }],
  ['a0', 'Srikandi Samudra', 'A', 1, { badan: 'ramping', rambut: 'panjang', rc: '#23242b', baju: 'zirah', c1: '#2f6fd0', c2: '#ffc93c', punggung: 'kain', senjata: 'tombak', kepala: 'mahkota' }],
  ['s0', 'Ratu Sabit', 'S', 1, { kulit: SKIN[6], rambut: 'panjang', rc: '#f4efe6', baju: 'jubah', c1: '#23242b', c2: '#d6322f', punggung: 'naga', senjata: 'sabit', aura: 'es', emo: 'curiga' }]
];
function baru() {
  G = { v: 1, uang: 5e5, hari: 1, rep: 50, desain: {}, stok: {}, npc: {}, kotak: Array(KOTAK).fill(null), terbuka: {}, jenuh: {}, kabar: [], sisa: 6, cur: null, terakhir: null, up: {}, suara: true, no: 1, rival: null, jual: 0, tips: 1 };
  for (const [id, nama, tier, q, l] of AWAL) { G.desain[id] = { id, nama, tier, L: L0(l), q0: q }; G.stok[id] = q; }
  for (const w of WARGA) G.npc[w.id] = { uang: w.uang, rasa: { senang: 20, marah: 0, sedih: 0, curiga: 0 }, percaya: 50, kartu: [], ingat: null, janji: null };
  const bagi = (id, t) => G.npc[id].kartu.push(buat(t));
  bagi('dimas', 'D'); bagi('jago', 'C'); bagi('raka', 'B'); bagi('sinta', 'A'); bagi('lila', 'C'); bagi('kevin', 'B'); bagi('tono', 'D'); bagi('surya', 'S'); bagi('anom', 'S'); bagi('vega', 'SS'); bagi('ratna', 'C'); bagi('wati', 'D');
  G.draf = { tier: 'B', nama: 'Kilat Jakarta II', L: acakLook('B'), n: 2 };
  siapRival(); kabar('Kiosmu buka! Warga mulai berdatangan.');
}
const buat = (t, x = {}) => { const id = 'k' + G.no++; G.desain[id] = { id, nama: pick(NAMA1[t]), tier: t, L: acakLook(t), ...x }; return id; };
const kabar = t => { G.kabar.unshift({ h: G.hari, t }); G.kabar.length = Math.min(G.kabar.length, 30); };
const simpan = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch { } };
const W = id => WARGA.find(w => w.id === id), N = id => G.npc[id], D = id => G.desain[id];
const pasar = id => { const d = D(id); return TIER[d.tier].harga * (d.asli ? 1.4 : 1) / (1 + .1 * (G.jenuh[d.tier] || 0)); };
const tambah = (id, n) => { if (!D(id)) return; G.stok[id] = (G.stok[id] || 0) + n; if (G.stok[id] <= 0) delete G.stok[id]; };
const stok = () => Object.keys(G.stok).sort((a, b) => ti(D(b).tier) - ti(D(a).tier));

// ---------- emosi ----------
function rasa(id, o) { const n = N(id), w = W(id); for (const k in o) { let v = o[k]; if (k === 'marah' && v > 0) v *= w.panas; n.rasa[k] = clamp(n.rasa[k] + v, 0, 100); } if (o.senang > 0) { n.rasa.marah = clamp(n.rasa.marah - o.senang * .5, 0, 100); n.rasa.sedih = clamp(n.rasa.sedih - o.senang * .5, 0, 100); } if (o.marah > 0) n.rasa.senang = clamp(n.rasa.senang - o.marah * .6, 0, 100); if (o.sedih > 0) n.rasa.senang = clamp(n.rasa.senang - o.sedih * .5, 0, 100); }
function emosi(id) { const e = Object.entries(N(id).rasa).sort((a, b) => b[1] - a[1])[0]; return e[1] < 28 ? 'netral' : e[0]; }
const EM = { netral: 'Biasa saja', senang: 'Senang', marah: 'Marah', sedih: 'Sedih', curiga: 'Curiga' };

// ---------- kartu ----------
function kartu(id, o = {}) { return kartuD(D(id), o); }
function kartuD(d, o = {}) {
  const t = TIER[d.tier], s = stat(d.L), kos = t.alam === 'Kosmik';
  return `<div class="kartu ${kos ? 'kos' : ''} t${d.tier}" style="--t:${t.c}"><div class="kin"><div class="ktop"><b>${esc(d.nama)}</b><i>${d.tier}</i></div>${svg(BG[d.tier] + `<g transform="translate(24 38) scale(.8)">${chr(d.L)}</g>`, 'kart')}<div class="kbot"><span>${t.nama}</span><span class="kst"><u style="--v:${s.s * 10}%">Serang</u><u style="--v:${s.t * 10}%">Tahan</u><u style="--v:${s.c * 10}%">Cepat</u></span></div></div>${kos ? '<div class="holo"></div>' : ''}${d.asli ? '<div class="asli">Langka</div>' : ''}${o.q ? `<div class="qty">×${o.q}</div>` : ''}</div>`;
}

// ---------- pengunjung ----------
const FRASA = { senjata: { katana: 'pakai katana', tongkat: 'bawa tongkat sihir', palu: 'bawa palu', sabit: 'bawa sabit', tombak: 'bawa tombak', perisai: 'pakai perisai' }, punggung: { kain: 'berkain hero', malaikat: 'bersayap malaikat', naga: 'bersayap naga', tentakel: 'punya tentakel', roda: 'punya roda dewa' }, aura: { api: 'beraura api', petir: 'beraura petir', bintang: 'beraura bintang', es: 'beraura es' }, kepala: { tanduk: 'bertanduk', mahkota: 'bermahkota', helm: 'pakai helm perang', tudung: 'bertudung' }, muka: { topeng: 'bertopeng', oni: 'bertopeng oni', masker: 'bermasker ninja' } };
const wt = w => `tier ${w.tier}` + (w.p ? ` yang ${FRASA[w.p][w.v]}` : '');
function mauApa(id) {
  const n = N(id); let m = TK.filter(t => TIER[t].harga * 1.05 <= n.uang).length - 1; m = Math.max(0, m);
  if (id === 'vega' || id === 'surya') m = Math.max(5, m - rnd(3)); else m = Math.max(0, m - (Math.random() < .45 ? 0 : 1 + rnd(2)));
  if (n.ingat?.j === 'kalah') { const naik = Math.min(8, n.ingat.t + 1); if (TIER[TK[naik]].harga <= n.uang) m = Math.max(m, naik); }
  const w = { tier: TK[m] }; if (m > 1 && Math.random() < .55) { w.p = ks(FRASA); w.v = ks(FRASA[w.p]); }
  return w;
}
const isi = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k] ?? '');
const say = (k, o = {}) => bilang(isi(W(G.cur.id)[k], o));
const bilang = (t, me) => { G.cur.log.push({ me: !!me, t }); if (G.cur.log.length > 14) G.cur.log.shift(); };
function datang() {
  const janji = WARGA.filter(w => N(w.id).janji && N(w.id).janji.h <= G.hari && w.id !== G.terakhir), berat = WARGA.filter(w => w.id !== G.terakhir && N(w.id).percaya > 8);
  let w = janji.length ? janji[0] : pick(berat); if (!janji.length && G.up.neon && ti(TK[TK.filter(t => TIER[t].harga <= N(w.id).uang).length - 1]) < 4 && Math.random() < .45) w = pick(berat.filter(x => N(x.id).uang > 2e6)) || w;
  const n = N(w.id), j = n.janji;
  G.cur = { id: w.id, want: j ? j.w : mauApa(w.id), sabar: w.sabar + (G.up.kursi ? 2 : 0), log: [], f: .92 + Math.random() * .3, tolak: 0, janji: !!j, done: false }; n.janji = null;
  if (G.up.kasir) rasa(w.id, { senang: 10 });
  say('hi');
  if (n.ingat && G.hari - n.ingat.h <= 2) say(n.ingat.j, { n: n.ingat.n });
  if (j) bilang(`Kemarin kamu janji kartu ${wt(j.w)}. Sudah jadi, kan?`);
  else if (n.uang >= MODAL && hadiah() && ti(D(hadiah().id).tier) > 2 && Math.random() < .3) { G.cur.kotak = true; bilang(`Aku lihat hadiah ${D(hadiah().id).nama} di kotak nomormu. Boleh aku coba 200 ribu?`); }
  else say('ask', { w: wt(G.cur.want) });
}
const cocok = (id, w) => { const d = D(id); return { t: ti(d.tier) - ti(w.tier), p: !w.p || d.L[w.p] === w.v }; };
function nilai(id) {
  const c = G.cur, m = cocok(id, c.want), n = N(c.id), r = n.rasa;
  let v = pasar(id) * c.f * (m.p ? (c.want.p ? 1.3 : 1.05) : .8) * (m.t < 0 ? Math.max(.45, .8 + m.t * .12) : 1);
  v *= 1 + r.senang * .0025 - r.marah * .003 - r.curiga * .003 + (n.percaya - 50) * .002;
  return Math.min(v, n.uang);
}
function pergi(k) { const c = G.cur; if (k) say(k); c.done = true; G.sisa--; G.terakhir = c.id; G.tawaran = null; if (Math.random() < .5) dunia(); }
function kurangSabar(n = 1) { const c = G.cur; c.sabar -= n; if (c.sabar <= 0 && !c.done) { rasa(c.id, { marah: 20 }); N(c.id).percaya = clamp(N(c.id).percaya - 8, 0, 100); G.rep = clamp(G.rep - 2, 0, 100); bilang('Sudah, aku capek menunggu.'); pergi('bye'); return true; } }
function tawarkan(id, harga) {
  const c = G.cur, n = N(c.id), m = cocok(id, c.want), v = nilai(id), nm = D(id).nama; bilang(`Ini ${nm}, tier ${D(id).tier}. Harganya ${rp(harga)}.`, true);
  if (m.t < 0) { bilang(`Hmm, ini cuma tier ${D(id).tier}. Aku carinya ${c.want.tier}.`); rasa(c.id, { sedih: 6 }); } else if (!m.p) bilang(`Tier-nya pas, tapi aku maunya yang ${FRASA[c.want.p][c.want.v]}.`);
  if (harga > n.uang) { bilang(`Uangku cuma ${rp(n.uang)}. Nggak sampai segitu.`); rasa(c.id, { sedih: 10 }); G.tawaran = null; kurangSabar(); return; }
  if (harga <= v) return jadi(id, harga);
  if (harga <= v * 1.5) { const h = bulat(v * .93); G.tawaran = { id, harga, h }; say('tawar', { h: rp(h) }); rasa(c.id, { curiga: 6 }); kurangSabar(); }
  else { G.tawaran = null; say('hina'); rasa(c.id, { marah: 24, curiga: 18 }); n.percaya = clamp(n.percaya - 6, 0, 100); kurangSabar(1); }
}
function jadi(id, h) {
  if (!G.stok[id]) { G.tawaran = null; bilang('Lho, kartunya sudah tidak ada di etalase?'); rasa(G.cur.id, { curiga: 15 }); return kurangSabar(); }
  const c = G.cur, n = N(c.id), d = D(id), r = h / pasar(id); h = Math.min(h, n.uang); tambah(id, -1); G.uang += h; n.uang -= h; n.kartu.push(id); G.jual++; G.jenuh[d.tier] = (G.jenuh[d.tier] || 0) + 1;
  rasa(c.id, { senang: r < .8 ? 45 : 30, curiga: -20 }); n.percaya = clamp(n.percaya + (r < .9 ? 9 : 4), 0, 100); G.rep = clamp(G.rep + 2, 0, 100); if (n.ingat?.j === 'kalah') n.ingat = null;
  say('beli', { k: d.nama }); kabar(`${W(c.id).nama} membeli ${d.nama} (${d.tier}) seharga ${rp(h)}.`); sfx.koin(); pergi(); koin(h);
}
function maaf(sopan) {
  const c = G.cur, ada = stok().find(id => { const m = cocok(id, c.want); return m.t === 0 && m.p; });
  if (ada && !c.tuduh) { c.tuduh = 1; bilang(`Lho, itu ${D(ada).nama} di etalase apa? Kamu sembunyikan dariku?`); rasa(c.id, { curiga: 30, marah: 8 }); kurangSabar(); return; }
  c.tolak++; say('no'); rasa(c.id, sopan ? { sedih: 14, marah: W(c.id).panas > 1.2 ? 14 : 2 } : { marah: 20, sedih: 8 });
  if (c.janji) { bilang('Padahal kamu sudah janji. Aku susah percaya lagi.'); rasa(c.id, { marah: 25, curiga: 25 }); N(c.id).percaya -= 15; return pergi('bye'); }
  if (c.tolak === 1) { const t = ti(c.want.tier); c.want = c.want.p ? { tier: c.want.tier } : { tier: TK[Math.max(0, t - 1)] }; bilang(`Kalau ${wt(c.want)} saja, ada?`); }
  else { G.rep = clamp(G.rep - 1, 0, 100); pergi('bye'); }
}
// Pemain bisa mengetik bebas. Kata kunci menentukan bagaimana warga menanggapi.
function obrol(txt) {
  const c = G.cur, n = N(c.id), t = txt.toLowerCase(), k = r => r.test(t); bilang(txt, true);
  if (k(/bodoh|goblo|tolol|jelek|bego|pergi (sana|kau|lu)|usir|miskin|pelit|anjing|babi|norak|berisik|diam|payah|bangsat/)) { say('kesal'); rasa(c.id, { marah: 34 }); n.percaya = clamp(n.percaya - 12, 0, 100); G.rep = clamp(G.rep - 2, 0, 100); return kurangSabar(2); }
  if (k(/\b(besok|nanti|lusa|pesan|pre.?order|janji|buatkan|bikinin)\b/)) return janji();
  if (k(/sabar|semangat|jangan (sedih|marah|nangis)|turut|tenang|gapapa|nggak apa|tidak apa|kasihan|peluk/)) return hibur();
  if (k(/(tidak|nggak|enggak|gak|ga|ngga|tak|belum|kagak) (ada|punya|jual)|habis|kosong|sold/) || k(/^\s*maaf/)) return maaf(k(/maaf|sori|sorry/));
  if (k(/kotak|nomor|nomer|acak|gacha|undi/)) return keKotak();
  if (k(/diskon|murah|potong|korting|gratis|bonus/)) { if (G.tawaran) { const h = bulat(G.tawaran.harga * .85); return tawarkan(G.tawaran.id, h); } bilang('Diskon? Nah, telingaku langsung segar.'); c.f *= .98; rasa(c.id, { senang: 14 }); return; }
  if (k(/harga|berapa|budget|uang|duit|bayar|modal/)) { const b = Math.min(n.uang, TIER[c.want.tier].harga * c.f * (n.percaya > 55 ? 1 : .8)); bilang(n.rasa.curiga > 45 ? 'Kenapa tanya uangku? Tunjukkan dulu kartunya.' : `Untuk ${wt(c.want)}, aku siap sekitar ${rp(bulat(b))}.`); return; }
  if (k(/makasih|terima kasih|trims|thank/)) { bilang('Sama-sama. Kamu sopan juga.'); return rasa(c.id, { senang: 8 }); }
  if (k(/keren|ganteng|cantik|hebat|baik|pintar|mantap|bagus|suka|sayang|lucu/)) { c.puji = (c.puji || 0) + 1; if (c.puji > 2) { bilang('Pujianmu kebanyakan. Kamu mau naikkan harga, ya?'); return rasa(c.id, { curiga: 16 }); } bilang('Eh, bisa saja kamu. Jadi malu.'); return rasa(c.id, { senang: 14 }); }
  if (k(/tanding|arena|battle|lawan|duel|tarung|menang|kalah|juara/)) { bilang(n.ingat ? isi(W(c.id)[n.ingat.j], { n: n.ingat.n }) : 'Aku belum bertanding belakangan ini. Kartuku harus lebih kuat dulu.'); return; }
  if (k(/kabar|kenapa|gimana|bagaimana|cerita|sedih|marah|senang/)) return tanyaKabar();
  if (k(/koleksi|kartumu|punya apa/)) { const x = [...n.kartu].sort((a, b) => ti(D(b).tier) - ti(D(a).tier))[0]; bilang(x ? `Kartu terbaikku ${D(x).nama}, tier ${D(x).tier}. Total ada ${n.kartu.length}.` : 'Aku belum punya kartu satu pun. Makanya ke sini.'); return; }
  if (k(/siapa|nama/)) { bilang(`Aku ${W(c.id).nama}. ${W(c.id).kerja}.`); return; }
  if (k(/dewa|realitas|kosmik|tier|bulan|bintang/)) { bilang(n.uang > 25e6 ? 'Kartu kosmik? Sekarang kamu bicara bahasaku.' : n.uang > 12e5 ? 'Tier kosmik itu impianku. Yang S mungkin masih terjangkau.' : 'Kartu kosmik? Itu cuma ada di mimpiku. Dompetku tier E.'); return rasa(c.id, { senang: 5 }); }
  if (k(/\b(ada|ini|nih|jual|beli|mau|tawar|lihat|cari|punya)\b/)) { bilang('Mana? Coba tunjukkan kartunya.'); return bukaTawar(); }
  if (k(/\b(halo|hai|hi|hey|pagi|siang|sore|malam|selamat|permisi|welcome|datang)\b/)) { bilang({ marah: 'Ya, ya, halo. Cepat sedikit.', sedih: 'Hai... maaf, aku lagi kurang semangat.', curiga: 'Halo. Aku mengawasi harganya, ya.' }[emosi(c.id)] || `Halo juga! Jadi, ada ${wt(c.want)}?`); return rasa(c.id, { senang: 5 }); }
  bilang(pick(['Maksudnya bagaimana?', 'Aku kurang paham. Aku cuma cari kartu.', `Hmm? Aku ke sini untuk ${wt(c.want)}.`])); if (Math.random() < .3) kurangSabar();
}
function tanyaKabar() { const c = G.cur, n = N(c.id), e = emosi(c.id); if (n.ingat) say(n.ingat.j, { n: n.ingat.n }); else bilang({ senang: 'Baik banget! Hari ini rasanya hoki.', marah: 'Lagi panas. Jangan tanya-tanya dulu.', sedih: 'Kurang baik. Tapi terima kasih sudah bertanya.', curiga: 'Baik. Kenapa tanya? Mau naikkan harga?', netral: 'Biasa saja. Kartu bagus bisa bikin hariku cerah.' }[e]); if (!c.kabar) { c.kabar = 1; rasa(c.id, { senang: 8, curiga: -6 }); n.percaya = clamp(n.percaya + 2, 0, 100); } }
function hibur() { const c = G.cur; if (c.hibur) { bilang('Iya, iya. Aku sudah dengar.'); return; } c.hibur = 1; say('hibur'); rasa(c.id, { sedih: -35, marah: -28, curiga: -10, senang: 10 }); N(c.id).percaya = clamp(N(c.id).percaya + 5, 0, 100); c.sabar++; }
function janji() { const c = G.cur; bilang(`Janji ya, ${wt(c.want)}. Aku kembali besok.`); N(c.id).janji = { h: G.hari + 1, w: c.want }; rasa(c.id, { senang: 14 }); kabar(`Kamu berjanji menyiapkan kartu ${wt(c.want)} untuk ${W(c.id).nama} besok.`); pergi(); }

// ---------- kotak nomor ----------
const jarak = (a, b) => Math.max(Math.abs(a % KOL - b % KOL), Math.abs((a / KOL | 0) - (b / KOL | 0)));
const suhu = j => j === 0 ? 'dapat' : j === 1 ? 'panas' : 'dingin';
function hadiah() { let b = null; G.kotak.forEach((id, i) => { if (id && !(i in G.terbuka) && (!b || ti(D(id).tier) > ti(D(b.id).tier))) b = { id, i }; }); return b; }
const calon = (buka) => [...Array(KOTAK).keys()].filter(i => !(i in buka) && Object.entries(buka).every(([k, s]) => suhu(jarak(+k, i)) === s));
function keKotak() {
  const c = G.cur, h = hadiah(), n = N(c.id);
  if (n.uang < MODAL) { bilang('Main nomor butuh 200 ribu. Uangku nggak cukup.'); return rasa(c.id, { sedih: 6 }); }
  if (!h || ti(D(h.id).tier) < 2) { bilang('Kotakmu isinya penakut semua. Percuma, dong. Taruh hadiah bagus dulu.'); return rasa(c.id, { curiga: 10 }); }
  bilang(`Hadiah utamanya ${D(h.id).nama}, tier ${D(h.id).tier}? Oke, 200 ribu. Ayo mulai!`); mainNpc();
}
async function mainNpc() {
  const c = G.cur, w = W(c.id), n = N(c.id), h = hadiah(), tk = ++token; busy = true; tab = 'nomor'; pilih = 'ku'; G.terbuka = {}; G.main = { id: c.id, sisa: MODAL, t: 'Hmm, mulai dari mana ya...' }; render(); scrollTo(0, 0);
  const top = h.i, dapat = []; let menang = false; await wait(900);
  for (let q = 0; q < PETIK && tk === token; q++) {
    const semua = [...Array(KOTAK).keys()].filter(i => !(i in G.terbuka)), ck = calon(G.terbuka), cerdas = Math.random() < w.iq ** 2 && ck.length, i = cerdas ? pick(ck) : pick(semua), id = G.kotak[i], s = suhu(jarak(i, top));
    G.terbuka[i] = s; G.uang += HN; n.uang -= HN; G.main.sisa -= HN; G.main.baru = i; if (id) { dapat.push(id); n.kartu.push(id); }
    const tr = id ? D(id).tier : 'E'; G.main.t = s === 'dapat' ? isi(w.dapat, { k: D(id).nama }) : tr !== 'E' ? `Nomor ${i + 1} dapat tier ${tr}. Lumayan!` : { panas: 'Penakut lagi, tapi nomornya PANAS. Sudah dekat!', dingin: pick(['E lagi! Dingin pula.', 'Penakut. Salah arah ini.', 'Zonk... jauh dari hadiah.']) }[s];
    rasa(c.id, s === 'dapat' ? { senang: 70 } : tr !== 'E' ? { senang: 8 } : { marah: 4, sedih: 4 }); s === 'dapat' ? sfx.wow() : sfx.buka(); render(); await wait(s === 'dapat' ? 1900 : 1050);
    if (s === 'dapat') { menang = true; break; }
  }
  if (tk !== token) return;
  dapat.forEach(id => { G.kotak.forEach((x, i) => { if (i in G.terbuka) G.kotak[i] = null; }); });
  const byr = MODAL - G.main.sisa;
  if (menang) { G.rep = clamp(G.rep + 5, 0, 100); n.percaya = clamp(n.percaya + 8, 0, 100); bilang(isi(w.dapat, { k: D(h.id).nama })); kabar(`${w.nama} memenangkan ${D(h.id).nama} (${D(h.id).tier}) dari kotak nomor dengan ${rp(byr)}.`); }
  else if (dapat.some(id => ti(D(id).tier) > 1)) { bilang('Hadiah utamanya lolos, tapi dapat kartu lumayan.'); kabar(`${w.nama} main nomor ${rp(byr)}, hadiah utama belum kena.`); }
  else { rasa(c.id, { marah: 26, sedih: 26, senang: -30 }); G.rep = clamp(G.rep - 2, 0, 100); n.percaya = clamp(n.percaya - 4, 0, 100); sfx.sedih(); G.main.t = w.zonk; say('zonk'); kabar(`${w.nama} habis 200 ribu di kotak nomor dan cuma dapat kartu E.`); }
  n.ingat = null; render(); await wait(1900); if (tk !== token) return; G.main = null; G.terbuka = {}; pergi(); busy = false; tab = 'kios'; render(); koin(byr);
}
function siapRival() {
  const t = Math.random() < .05 ? 'X' : Math.random() < .2 ? 'SS' : Math.random() < .6 ? 'S' : 'A', isiK = Array(KOTAK).fill(null), idx = [...Array(KOTAK).keys()].sort(() => Math.random() - .5);
  isiK[idx[0]] = buat(t, { asli: true });['B', 'C', 'C', 'D', 'D', 'D', 'D'].forEach((q, i) => isiK[idx[i + 1]] = buat(q, { asli: true })); G.rival = { isi: isiK, buka: {}, sisa: 0, top: idx[0], beli: false, selesai: false, dapat: 0, t: 'Bayar 200 ribu, pilih 8 nomor. Hati-hati, isinya kebanyakan penakut. Hahaha!' };
}
function bukaRival(i) {
  const r = G.rival; if (r.selesai || !r.sisa || i in r.buka) return; const id = r.isi[i], s = suhu(jarak(i, r.top)); r.buka[i] = s; r.sisa--; r.baru = i; if (id) { tambah(id, 1); r.dapat++; }
  if (s === 'dapat') { r.t = `Apa?! ${D(id).nama} tier ${D(id).tier}! Kamu mengintip ya?!`; r.selesai = true; sfx.wow(); kabar(`Kamu memenangkan ${D(id).nama} (${D(id).tier}) dari kotak Togar!`); }
  else { sfx.buka(); r.t = (id ? `Dapat ${D(id).nama}, tier ${D(id).tier}. ` : 'Cuma E, si penakut. ') + { panas: 'PANAS! Hadiahnya persis di sebelah.', dingin: 'Dingin. Jauh sekali, hahaha!' }[s]; if (!r.sisa) { r.selesai = true; r.t = r.dapat ? 'Habis! Hadiah utama tetap milik Togar.' : '200 ribu habis cuma dapat E! Percuma kan? Hahaha!'; sfx.sedih(); } }
}

// ---------- arena ----------
const JURUS = { katana: 'Tebasan Kilat', tongkat: 'Mantra Kuno', palu: 'Hantaman Gunung', sabit: 'Sabetan Malam', tombak: 'Tusukan Langit', perisai: 'Tabrakan Perisai', kosong: 'Pukulan Lurus' }, SPES = { api: 'Lautan Api', petir: 'Hujan Petir', bintang: 'Jatuh Bintang', es: 'Badai Es', retak: 'Lipat Realitas', kosong: 'Serangan Nekat' };
function adu(a, b) {
  const F = [a, b].map(x => { const d = D(x.kid), s = stat(d.L), i = ti(d.tier); return { ...x, d, s, max: Math.round(100 + i * 34 + s.t * 5), p: 20 + i * 7 + s.s * 1.6, sem: x.nid ? 1 + (N(x.nid).rasa.senang + N(x.nid).rasa.marah * .7 - N(x.nid).rasa.sedih) * .0015 : 1.04 }; });
  const hp = F.map(f => f.max), log = []; let g = F[0].s.c + Math.random() * 6 >= F[1].s.c + Math.random() * 6 ? 0 : 1;
  while (hp[0] > 0 && hp[1] > 0 && log.length < 40) { const f = F[g], o = F[1 - g], sp = Math.random() < .2, el = !sp && Math.random() < o.s.c * .012; let dm = el ? 0 : Math.round(f.p * (.65 + Math.random() * .6) * (sp ? 1.7 : 1) * f.sem); hp[1 - g] = Math.max(0, hp[1 - g] - dm); log.push({ g, dm, sp, el, j: sp ? SPES[f.d.L.aura] : JURUS[f.d.L.senjata], hp: [...hp] }); g = 1 - g; }
  return { F, log, win: hp[0] > 0 ? 0 : 1 };
}
function akhir(a, b, win) {
  const m = win ? b : a, k = win ? a : b; // pemenang mengambil kartu yang kalah
  const nm = x => x.nid ? W(x.nid).nama : 'kamu', lepas = x => x.nid ? N(x.nid).kartu.splice(N(x.nid).kartu.indexOf(x.kid), 1) : tambah(x.kid, -1);
  lepas(k); m.nid ? N(m.nid).kartu.push(k.kid) : tambah(k.kid, 1);
  if (m.nid) { rasa(m.nid, { senang: 40 }); N(m.nid).ingat = { j: 'menang', n: nm(k), t: ti(D(m.kid).tier), h: G.hari }; }
  if (k.nid) { rasa(k.nid, W(k.nid).panas > 1 ? { marah: 45, sedih: 12 } : { sedih: 45, marah: 10 }); N(k.nid).ingat = { j: 'kalah', n: nm(m), t: ti(D(k.kid).tier), h: G.hari }; }
  kabar(`Arena: ${D(m.kid).nama} (${nm(m)}) mengalahkan ${D(k.kid).nama} (${nm(k)}). Kartunya berpindah tangan.`);
}
const jagoan = id => [...N(id).kartu].sort((a, b) => ti(D(b).tier) - ti(D(a).tier))[0];
function pasangan() {
  const p = WARGA.filter(w => N(w.id).kartu.length && w.id !== G.cur?.id).sort(() => Math.random() - .5); let best = null;
  for (const a of p) for (const b of p) if (a !== b) { const ka = jagoan(a.id), kb = jagoan(b.id), s = Math.abs(ti(D(ka).tier) - ti(D(kb).tier)); if (!best || s < best.s) best = { s, a: { nid: a.id, kid: ka }, b: { nid: b.id, kid: kb } }; if (best?.s <= rnd(3)) return best; }
  return best;
}
function dunia() { const r = Math.random(); if (r < .75) { const p = pasangan(); if (p && (!tanding || !tanding.jalan)) { const z = adu(p.a, p.b); akhir(p.a, p.b, z.win); if (tanding && !tanding.jalan) tanding = null; } } else { const a = pick(WARGA), b = pick(WARGA); const k = N(b.id).kartu[0]; if (a !== b && k && N(a.id).uang > TIER[D(k).tier].harga) { const h = bulat(TIER[D(k).tier].harga * .9); N(a.id).uang -= h; N(b.id).uang += h; N(b.id).kartu.shift(); N(a.id).kartu.push(k); kabar(`${a.nama} membeli ${D(k).nama} dari ${b.nama} seharga ${rp(h)}.`); if (tanding && !tanding.jalan) tanding = null; } } }
async function mulaiTanding() {
  const T = tanding, tk = ++token; T.jalan = true; busy = true; const z = adu(T.a, T.b); T.z = z; T.hp = z.F.map(f => f.max); T.t = 'Pertandingan dimulai!'; render(); await wait(800);
  for (const l of z.log) { if (tk !== token) return; T.hp = l.hp; T.last = l; const f = z.F[l.g]; T.t = l.el ? `${f.d.nama} memakai ${l.j}, tapi meleset!` : `${f.d.nama}: ${l.j}! ${l.dm} kerusakan${l.sp ? ', serangan khusus!' : '.'}`; sfx.hit(); if (tab === 'arena') render(); await wait(T.cepat ? 160 : 950); }
  T.last = null; akhir(T.a, T.b, z.win); const m = z.win ? T.b : T.a, k = z.win ? T.a : T.b; T.sel = true; T.jalan = false; T.win = z.win; busy = false;
  T.t = (m.nid ? `${W(m.nid).nama}: "${isi(W(m.nid).menang, { n: k.nid ? W(k.nid).nama : 'kamu' })}"` : `Kamu menang dan mendapat ${D(k.kid).nama}!`) + ' ' + (k.nid ? `${W(k.nid).nama}: "${isi(W(k.nid).kalah, { n: m.nid ? W(m.nid).nama : 'kamu' })}"` : `Kamu kalah. ${D(k.kid).nama} hilang dari stok.`);
  if (T.dukung != null) { const d = T.dukung ? T.b : T.a; if (d.nid) { N(d.nid).percaya = clamp(N(d.nid).percaya + 6, 0, 100); T.t += ` ${W(d.nid).nama} ingat dukunganmu.`; } }
  sfx.wow(); render();
}
function hariBaru() {
  tanding = null; G.hari++; G.sisa = G.up.iklan ? 8 : 6; G.cur = null; G.terakhir = null; for (const t in G.jenuh) G.jenuh[t] = Math.floor(G.jenuh[t] * .4);
  for (const w of WARGA) { const n = N(w.id); n.uang += w.gaji; for (const k in n.rasa) n.rasa[k] *= .6; n.percaya += (50 - n.percaya) * .1; if (n.kartu.length > 14) n.kartu = n.kartu.sort((a, b) => ti(D(b).tier) - ti(D(a).tier)).slice(0, 14); if (!n.kartu.length) n.kartu.push(buat('E')); }
  siapRival(); dunia(); dunia(); kabar(`Hari ${G.hari} dimulai. Warga baru gajian.`);
  const pakai = new Set([...Object.keys(G.stok), ...G.kotak, ...G.rival.isi, ...Object.values(G.npc).flatMap(n => n.kartu)]); for (const id in G.desain) if (id[0] === 'k' && !G.desain[id].ku && !pakai.has(id)) delete G.desain[id];
}

// ---------- tampilan ----------
let pilih = 'ku', tawar = null, slot = 0;
const PANGKAT = [[0, 'Pedagang baru'], [3e6, 'Pedagang ramai'], [15e6, 'Juragan kartu'], [6e7, 'Raja kartu'], [25e7, 'Legenda realitas']];
function koin(n) { if (!n) return; const e = document.createElement('div'); e.className = 'naik'; e.textContent = '+' + rp(n); $('#uang').append(e); setTimeout(() => e.remove(), 1500); }
const btn = (a, t, x = '', c = '') => `<button type="button" data-a="${a}" ${x} class="${c}">${t}</button>`;
const KOTA = `<svg class="kota" viewBox="0 0 1200 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#ff8a5c" d="M0 0H1200V520H0Z"/><path fill="#ff9f63" d="M0 150H1200V520H0Z"/><path fill="#ffb873" d="M0 250H1200V520H0Z"/><path fill="#ffd08a" d="M0 330H1200V520H0Z"/><circle cx="880" cy="170" r="96" fill="#fff0c9"/><path d="M880 74L866 130L892 168L862 206L884 266" fill="none" stroke="#ff9f63" stroke-width="9"/><path d="M978 118l20-10l10 20l-22 8zM986 190l14 4l-6 14l-12-4z" fill="#fff0c9"/><path fill="#d9654f" d="M0 340H70V260H150V320H210V220H300V350H380V280H440V240H520V360H640V270H720V330H800V290H900V350H980V230H1060V310H1130V270H1200V520H0Z"/><path fill="#7c3a44" d="M0 400H90V340H180V390H260V310H340V410H470V350H560V400H690V330H770V420H880V370H990V400H1070V320H1150V390H1200V520H0Z"/>${[...Array(46)].map((_, i) => `<path d="M${(i * 97) % 1180 + 8} ${420 + (i * 37) % 80}h9v11h-9z" fill="#ffd98a"/>`).join('')}<path d="M0 60Q300 150 600 70T1200 60" fill="none" stroke="#4a2028" stroke-width="3"/>${[...Array(17)].map((_, i) => { const x = 40 + i * 70, u = x / 600 * Math.PI, y = 72 + 34 * Math.abs(Math.sin(u)) * (x < 600 ? 1 : .1); return `<circle cx="${x}" cy="${y + 12}" r="20" fill="#fff3c0" opacity=".35"/><circle cx="${x}" cy="${y + 12}" r="8" fill="#fff3c0"/>`; }).join('')}</svg>`;
function vKios() {
  const c = G.cur, pj = stok().slice(0, 6), rak = pj.map(id => `<div class="mini">${kartu(id, { q: G.stok[id] })}</div>`).join('');
  let orang = '', chat = '', aksi = '';
  if (c) {
    const w = W(c.id), n = N(c.id), e = emosi(c.id), akhirT = [...c.log].reverse().find(l => !l.me);
    orang = `<div class="orang ${c.done ? 'pulang' : ''} e-${e}">${svg(chr(w.look, e), '', w.nama + ', ' + EM[e])}</div><div class="balon"><p>${esc(akhirT?.t || '')}</p></div>`;
    chat = `<div class="siapa"><h2>${w.nama}</h2><p>${w.kerja}</p><div class="rasa">${Object.entries(n.rasa).map(([k, v]) => `<div class="r-${k}"><span>${EM[k]}</span><i><b style="width:${v}%"></b></i></div>`).join('')}</div><p class="info">Sabar <b>${Math.max(0, c.sabar)}</b> · Percaya padamu <b>${Math.round(n.percaya)}%</b> · Mencari <b>${wt(c.want)}</b></p></div><div class="log" id="log" aria-live="polite">${c.log.map(l => `<p class="${l.me ? 'me' : ''}">${esc(l.t)}</p>`).join('')}</div>`;
    if (c.done) aksi = G.sisa > 0 ? btn('datang', `Panggil pengunjung berikutnya (${G.sisa} lagi)`, '', 'utama') : btn('hari', 'Tutup kios, lanjut ke hari berikutnya', '', 'utama');
    else {
      if (G.tawaran) aksi = `<div class="nego"><p>${w.nama} menawar <b>${rp(G.tawaran.h)}</b> untuk ${esc(D(G.tawaran.id).nama)} (kamu minta ${rp(G.tawaran.harga)}).</p>${btn('deal', 'Sepakat ' + rp(G.tawaran.h), '', 'utama')}${btn('tengah', 'Ambil tengah ' + rp(bulat((G.tawaran.h + G.tawaran.harga) / 2)))}${btn('tahan', 'Harga pas, tidak turun')}</div>`;
      aksi += `<div class="pilihan">${btn('tawar', 'Tunjukkan kartu', '', G.tawaran ? '' : 'utama')}${btn('maaf', 'Maaf, kartunya tidak ada')}${btn('bengkel', 'Tunggu, aku rakit dulu')}${btn('janji', 'Besok aku siapkan')}${btn('kotak', c.kotak ? 'Silakan coba kotak nomor' : 'Mau coba kotak nomor?')}${btn('kabar', 'Apa kabar?')}${btn('hibur', 'Sabar ya, semangat!')}</div><form id="fchat"><label class="sr" for="chat">Ketik ucapanmu</label><input id="chat" autocomplete="off" maxlength="120" placeholder="Ketik bebas, misalnya: maaf kartu tidak ada"><button>Kirim</button></form>`;
    }
  } else { orang = `<div class="balon sepi"><p>Hari ${G.hari}. Etalase siap, ${G.sisa} orang sudah antre di luar.</p></div>`; aksi = btn('datang', 'Buka kios dan panggil pengunjung', '', 'utama'); chat = `<div class="siapa"><h2>Buka kios</h2><p>Bikin kartu gratis di Bengkel, lalu jual ke warga. Mereka punya uang, emosi, dan ingatan sendiri. Kartu yang terlalu sering dijual akan turun harganya.</p></div>`; }
  const UP = [['neon', 'Lampu neon', 6e5, 'Orang kaya lebih sering mampir'], ['kursi', 'Kursi empuk', 4e5, 'Pengunjung lebih sabar'], ['kasir', 'Permen gratis', 35e4, 'Pengunjung datang lebih senang'], ['iklan', 'Papan iklan', 12e5, '8 pengunjung per hari']];
  return `<section class="scene">${KOTA}<div class="atap"></div><div class="papan">Kios Kartu Semesta</div>${orang}<div class="meja"><div class="rak">${rak || '<p class="kosong">Etalase kosong. Rakit kartu dulu di Bengkel.</p>'}</div></div></section>
  <section class="bawah"><div class="panel obrol">${chat}<div class="aksi">${aksi}</div></div>
  <div class="panel kabar"><h2>Kabar kampung</h2><ul>${G.kabar.slice(0, 7).map(k => `<li><span>Hari ${k.h}</span>${esc(k.t)}</li>`).join('')}</ul><h2>Percantik kios</h2><div class="ups">${UP.map(([k, n, h, t]) => `<div><b>${n}</b><span>${t}</span>${G.up[k] ? '<em>Terpasang</em>' : btn('up', rp(h), `data-v="${k}" data-h="${h}" ${G.uang < h ? 'disabled' : ''}`)}</div>`).join('')}</div></div></section>`;
}
const SLOT = [['badan', 'Badan'], ['emo', 'Ekspresi'], ['rambut', 'Rambut'], ['kepala', 'Kepala'], ['muka', 'Wajah'], ['baju', 'Kostum'], ['lambang', 'Lambang dada'], ['punggung', 'Punggung'], ['senjata', 'Senjata'], ['aura', 'Aura']];
let bag = 'baju';
function vBengkel() {
  const d = G.draf, c = G.cur && !G.cur.done ? G.cur : null, t = TIER[d.tier], w = (k, n, a) => `<div class="warna"><span>${n}</span><div>${a.map(x => `<button type="button" data-a="warna" data-k="${k}" data-v="${x}" class="${d.L[k] === x ? 'on' : ''}" style="background:${x}" aria-label="${n} ${x}"></button>`).join('')}</div></div>`;
  const milik = stok();
  return `<section class="bengkel"><div class="pajang" style="--t:${t.c}"><div class="besar">${kartuD(d)}</div><div class="cetak">${btn('acak', 'Acak kostum')}<div class="step">${btn('nmin', '−', 'aria-label="Kurangi cetakan"')}<b>${d.n}</b>${btn('nplus', '+', 'aria-label="Tambah cetakan"')}</div>${btn('cetak', `Cetak ${d.n} kartu gratis`, '', 'utama')}</div><p class="info">Harga pasar tier ${d.tier}: <b>${rp(t.harga / (1 + .1 * (G.jenuh[d.tier] || 0)))}</b>${G.jenuh[d.tier] ? ' (sedang turun karena banyak terjual)' : ''}. Maksimal ${t.cetak} cetakan.</p></div>
  <div class="panel rakit"><h1>Rakit kartumu</h1>${c ? `<p class="pesan"><b>${W(c.id).nama}</b> sedang menunggu kartu <b>${wt(c.want)}</b>.</p>` : ''}
  <label for="nama">Nama karakter</label><input id="nama" maxlength="22" value="${esc(d.nama)}" autocomplete="off">
  ${['Bumi', 'Kosmik'].map(a => `<h2>Tier ${a}</h2><div class="tiers">${TK.filter(x => TIER[x].alam === a).map(x => `<button type="button" data-a="tier" data-v="${x}" class="${d.tier === x ? 'on' : ''}" style="--t:${TIER[x].c}"><b>${x}</b><span>${TIER[x].nama}</span><small>${rp(TIER[x].harga)}</small></button>`).join('')}</div>`).join('')}
  <h2>Kostum rakit</h2><div class="slots">${SLOT.map(([k, n]) => btn('bag', n, `data-v="${k}"`, bag === k ? 'on' : '')).join('')}</div>
  <div class="opsi">${Object.entries(OPT[bag]).map(([v, n]) => `<button type="button" data-a="opsi" data-v="${v}" class="${d.L[bag] === v ? 'on' : ''}">${svg(chr({ ...d.L, [bag]: v }), bag === 'badan' || bag === 'baju' || bag === 'punggung' || bag === 'aura' || bag === 'senjata' || bag === 'lambang' ? '' : 'zoom')}<span>${n}</span></button>`).join('')}</div>
  ${w('kulit', 'Kulit', SKIN)}${w('rc', 'Rambut', COLS)}${w('c1', 'Kostum utama', COLS)}${w('c2', 'Kostum kedua', COLS)}</div></section>
  <section class="panel lebar"><h2>Stok kartu (${milik.reduce((a, i) => a + G.stok[i], 0)})</h2><div class="grid">${milik.map(id => `<div class="slotk">${kartu(id, { q: G.stok[id] })}<div>${btn('tiru', 'Ubah', `data-v="${id}"`)}${btn('buang', 'Buang 1', `data-v="${id}"`)}</div></div>`).join('') || '<p>Belum ada kartu. Tekan tombol cetak di atas.</p>'}</div></section>`;
}
const papanN = (isiK, buka, baruI, klik, lihat) => `<div class="papann">${isiK.map((id, i) => { const b = i in buka, s = buka[i]; return `<button type="button" data-a="${klik}" data-v="${i}" class="${b ? 'buka ' + s : lihat && id ? 'isi' : ''} ${i === baruI ? 'baru' : ''}" ${lihat && id && !b ? `style="--t:${TIER[D(id).tier].c}"` : ''} aria-label="Nomor ${i + 1}${b ? ', ' + s : ''}"><b>${b ? (id ? D(id).tier : 'E') : i + 1}</b><small>${b ? s : lihat && id ? D(id).tier : ''}</small></button>`; }).join('')}</div>`;
function vNomor() {
  const h = hadiah(), r = G.rival, m = G.main;
  const pil = `<div class="tabs2">${btn('sisi', 'Kotak milikku', 'data-v="ku"', pilih === 'ku' ? 'on' : '')}${btn('sisi', 'Kotak Bang Togar', 'data-v="rv"', pilih === 'rv' ? 'on' : '')}</div>`;
  const TG = lk('raksasa', 1, 'botak', '#222', 'jaket', '#8a5a36', '#d6322f', { muka: 'topeng', emo: 'curiga' });
  if (pilih === 'ku') return `<section class="nomor"><div class="panel">${m ? '' : pil}<h1>${m ? W(m.id).nama + ' memilih nomor' : 'Kotak nomor milikku'}</h1>${papanN(G.kotak, G.terbuka, m?.baru, 'slot', !m)}</div><div class="panel samping">${m ? `<div class="pemain">${svg(chr(W(m.id).look, emosi(m.id)))}<p class="kata">${esc(m.t)}</p></div><p class="sisa">Sisa uang main <b>${rp(m.sisa)}</b></p>` : `<h2>Hadiah utama</h2>${h ? `<div class="hadiah">${kartu(h.id)}</div>` : '<p>Belum ada hadiah. Sentuh nomor mana saja untuk menaruh kartu dari stokmu.</p>'}<div class="aksi">${btn('isiacak', 'Taruh kartu terbaik di nomor acak', stok().length ? '' : 'disabled', 'utama')}${btn('kosongkan', 'Ambil semua kartu kembali')}</div>`}<p class="info">Satu nomor ${rp(HN)}, jadi 200 ribu dapat 8 nomor. Nomor kosong berisi kartu E. Warga yang pintar membaca petunjuk suhu, yang ceroboh asal tebak.</p></div></section>`;
  return `<section class="nomor"><div class="panel">${pil}<h1>Tebak nomor Bang Togar</h1>${papanN(r.isi, r.buka, r.baru, 'rival')}<ul class="suhu"><li class="panas">Panas: persis di sebelah hadiah</li><li class="dingin">Dingin: 2 kotak atau lebih dari hadiah</li></ul></div><div class="panel samping"><div class="pemain">${svg(chr(TG, r.selesai && !(r.top in r.buka) ? 'senang' : r.top in r.buka ? 'marah' : 'curiga'))}<p class="kata">${esc(r.t)}</p></div><h2>Hadiah utama tier ${D(r.isi[r.top])?.tier || '?'}</h2><div class="aksi">${r.selesai ? (r.beli = true, `<p>Togar mengisi kotak baru besok.</p>`) : r.beli ? `<p class="sisa">Sisa <b>${r.sisa}</b> nomor</p>` : btn('rbeli', 'Bayar 200 ribu, pilih 8 nomor', G.uang < MODAL ? 'disabled' : '', 'utama')}</div><p class="info">Kartu dari Togar berlabel Langka dan laku 40% lebih mahal. Satu kotak per hari.</p></div></section>`;
}
const sah = x => D(x.kid) && (x.nid ? N(x.nid).kartu.includes(x.kid) : G.stok[x.kid]);
function vArena() {
  if (tanding && !tanding.jalan && !tanding.sel && !(sah(tanding.a) && sah(tanding.b))) tanding = null;
  if (!tanding) { const p = pasangan(); tanding = p && { a: p.a, b: p.b }; } const T = tanding; if (!T) return '<section class="panel lebar"><h1>Arena</h1><p>Belum ada penantang.</p></section>';
  const s = (x, i) => { const d = D(x.kid), max = T.z ? T.z.F[i].max : 1, hp = T.hp ? T.hp[i] : 1, l = T.last, kena = l && l.g !== i; return `<div class="petarung p${i} ${l && l.g === i ? 'serang' : ''} ${kena && !l.el ? 'kena' : ''} ${T.sel && T.win !== i ? 'kalah' : ''}"><div class="hp"><b>${esc(d.nama)}</b><span>${d.tier} · milik ${x.nid ? W(x.nid).nama : 'kamu'}</span><i><b style="width:${hp / max * 100}%"></b></i></div>${svg(chr(d.L))}${kena ? `<strong class="dmg ${l.sp ? 'sp' : ''}">${l.el ? 'Meleset' : '−' + l.dm}</strong>` : ''}</div>`; };
  const st = stok();
  return `<section class="arena"><div class="ring">${KOTA}<div class="lantai"></div>${s(T.a, 0)}${s(T.b, 1)}</div><div class="panel komen"><h1>${T.sel ? 'Pemenang: ' + esc(D((T.win ? T.b : T.a).kid).nama) : 'Taruhannya kartu'}</h1><p aria-live="polite">${esc(T.t || 'Pemenang mengambil kartu yang kalah. Suasana hati pemilik ikut memengaruhi tenaga kartunya.')}</p><div class="aksi">${T.jalan ? btn('cepat', 'Percepat') : T.sel ? btn('lagi', 'Pertandingan berikutnya', '', 'utama') : btn('tanding', 'Mulai pertandingan', '', 'utama') + (T.a.nid ? btn('dukung', (T.dukung === 0 ? 'Mendukung ' : 'Dukung ') + W(T.a.nid).nama, 'data-v="0"', T.dukung === 0 ? 'on' : '') : '') + (T.b.nid ? btn('dukung', (T.dukung === 1 ? 'Mendukung ' : 'Dukung ') + W(T.b.nid).nama, 'data-v="1"', T.dukung === 1 ? 'on' : '') : '') + btn('lagi', 'Ganti pasangan')}</div></div></section>
  <section class="panel lebar"><h2>Tantang warga dengan kartumu</h2><p class="info">Pilih kartu dari stok. Lawan dicarikan yang tier-nya paling dekat. Kalau kalah, kartumu diambil.</p><div class="grid">${st.map(id => `<div class="slotk">${kartu(id, { q: G.stok[id] })}<div>${btn('tantang', 'Turunkan', `data-v="${id}" ${busy ? 'disabled' : ''}`)}</div></div>`).join('') || '<p>Stok kosong.</p>'}</div></section>`;
}
function vWarga() { return `<section class="panel lebar"><h1>Warga kampung</h1><p class="info">Mereka ingat perlakuanmu. Yang marah atau curiga menawar lebih rendah, yang percaya mau bayar lebih.</p><div class="warga">${WARGA.map(w => { const n = N(w.id), e = emosi(w.id), b = jagoan(w.id); return `<article class="e-${e}">${svg(chr(w.look, e), 'zoom')}<div><h2>${w.nama}</h2><p>${w.kerja}</p><p><b class="em">${EM[e]}</b> · Uang ${rp(n.uang)}</p><p>Pintar nomor ${Math.round(w.iq * 100)}% · Percaya ${Math.round(n.percaya)}%</p><p>${n.kartu.length} kartu${b ? `, terbaik ${esc(D(b).nama)} (${D(b).tier})` : ''}</p>${n.janji ? `<p class="pesan">Janjimu: kartu ${wt(n.janji.w)}</p>` : ''}</div></article>`; }).join('')}</div><div class="aksi">${btn('ulang', 'Mulai permainan dari awal')}</div></section>`; }
function render() {
  const y = scrollY, f = document.activeElement?.id, pk = PANGKAT.filter(p => G.uang >= p[0]).pop()[1];
  $('#uang b').textContent = rp(G.uang); $('#hari').textContent = `Hari ${G.hari} · ${pk} · Nama baik ${Math.round(G.rep)}`; $('#suara').textContent = G.suara ? 'Suara nyala' : 'Suara mati';
  document.querySelectorAll('nav button').forEach(b => { const on = b.dataset.v === tab; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  const sc = $('.slots')?.scrollLeft; $('main').innerHTML = { kios: vKios, bengkel: vBengkel, nomor: vNomor, arena: vArena, warga: vWarga }[tab](); if (sc && $('.slots')) $('.slots').scrollLeft = sc;
  scrollTo(0, y); const l = $('#log'); if (l) l.scrollTop = l.scrollHeight; if (f === 'chat') $('#chat')?.focus({ preventScroll: true }); simpan();
}
const dlg = $('#dlg'), tutup = () => { dlg.close(); dlg.innerHTML = ''; }; dlg.addEventListener('close', () => { dlg.innerHTML = ''; });
function bukaTawar(id) {
  const c = G.cur; if (!stok().length) { bilang('Etalasemu kosong. Kamu jualan apa?'); return render(); }
  const sk = i => { const m = cocok(i, c.want); return Math.abs(m.t) * 2 + (m.t < 0 ? 1 : 0) + (m.p ? 0 : 1); }, a = stok().sort((x, y) => sk(x) - sk(y)); tawar = id || a[0]; const p = bulat(pasar(tawar));
  dlg.innerHTML = `<h2>Tawarkan ke ${W(c.id).nama}</h2><p>Mencari kartu <b>${wt(c.want)}</b>.</p><div class="deret">${a.map(i => `<button type="button" data-a="ptawar" data-v="${i}" class="${i === tawar ? 'on' : ''}">${kartu(i, { q: G.stok[i] })}${sk(i) === 0 ? '<span>Cocok</span>' : ''}</button>`).join('')}</div><p>Harga pasar <b>${rp(p)}</b></p><label for="harga">Harga yang kamu minta: <b id="hv">${rp(p)}</b></label><input type="range" id="harga" min="40" max="220" value="100" data-p="${p}"><div class="aksi">${btn('kirimtawar', 'Tawarkan', '', 'utama')}${btn('tutup', 'Batal')}</div>`;
  if (!dlg.open) dlg.showModal();
}
const hargaKini = () => { const e = $('#harga'); return bulat(e.dataset.p * e.value / 100); };
function bukaSlot(i) { slot = i; const ada = G.kotak[i]; dlg.innerHTML = `<h2>Nomor ${i + 1}</h2>${ada ? `<p>Berisi ${esc(D(ada).nama)}, tier ${D(ada).tier}.</p><div class="aksi">${btn('cabut', 'Ambil kembali', '', 'utama')}${btn('tutup', 'Biarkan')}</div>` : stok().length ? `<p>Pilih kartu yang disembunyikan di sini.</p><div class="deret">${stok().map(x => `<button type="button" data-a="taruh" data-v="${x}">${kartu(x, { q: G.stok[x] })}</button>`).join('')}</div><div class="aksi">${btn('tutup', 'Batal')}</div>` : `<p>Stokmu kosong. Rakit kartu dulu di Bengkel.</p><div class="aksi">${btn('tutup', 'Tutup')}</div>`}`; dlg.showModal(); }

const A = {
  datang() { datang(); }, hari() { hariBaru(); }, tawar() { bukaTawar(); return 1; }, ptawar(b) { const v = b.dataset.v, x = $('.deret').scrollLeft; bukaTawar(v); $('.deret').scrollLeft = x; return 1; },
  kirimtawar() { const h = hargaKini(), id = tawar; tutup(); tawarkan(id, h); }, tutup() { tutup(); return 1; },
  maaf() { bilang('Maaf, kartunya tidak ada.', true); G.tawaran = null; maaf(true); }, janji() { bilang('Besok aku siapkan, ya.', true); janji(); }, kabar() { bilang('Apa kabar?', true); tanyaKabar(); }, hibur() { bilang('Sabar ya, semangat!', true); hibur(); },
  kotak() { bilang('Coba kotak nomorku, siapa tahu hoki.', true); keKotak(); },
  bengkel() { const w = G.cur.want; bilang('Tunggu sebentar, aku rakit dulu.', true); bilang('Oke, aku tunggu. Jangan lama.'); G.draf.tier = w.tier; if (!G.cur.rakit) { G.cur.rakit = 1; G.draf.L = acakLook(w.tier); if (w.p) G.draf.L[w.p] = 'kosong'; G.draf.nama = pick(NAMA1[w.tier]); G.draf.n = 1; } tab = 'bengkel'; scrollTo(0, 0); },
  deal() { const t = G.tawaran; bilang(`Oke, ${rp(t.h)}. Sepakat!`, true); jadi(t.id, t.h); },
  tengah() { const t = G.tawaran; tawarkan(t.id, bulat((t.h + t.harga) / 2)); },
  tahan() { const t = G.tawaran, c = G.cur, n = N(c.id); bilang(`Harga pas, ${rp(t.harga)}.`, true); if (Math.random() < .25 + n.rasa.senang * .004 + (n.percaya - 50) * .006 + (nilai(t.id) / t.harga - .8)) { bilang('Hhh... ya sudah. Aku terlanjur suka.'); jadi(t.id, t.harga); } else { rasa(c.id, { marah: 14, sedih: 6 }); bilang(pick(['Keras kepala juga kamu. Tetap kemahalan.', 'Nggak bisa segitu. Turunkan sedikit.'])); kurangSabar(); } },
  up(b) { const h = +b.dataset.h; if (G.uang >= h) { G.uang -= h; G.up[b.dataset.v] = 1; sfx.koin(); } },
  tier(b) { G.draf.tier = b.dataset.v; G.draf.n = Math.min(G.draf.n, TIER[G.draf.tier].cetak); }, bag(b) { bag = b.dataset.v; }, opsi(b) { G.draf.L[bag] = b.dataset.v; }, warna(b) { G.draf.L[b.dataset.k] = b.dataset.v; },
  acak() { G.draf.L = acakLook(G.draf.tier); G.draf.nama = pick(NAMA1[G.draf.tier]); }, nmin() { G.draf.n = Math.max(1, G.draf.n - 1); }, nplus() { G.draf.n = Math.min(TIER[G.draf.tier].cetak, G.draf.n + 1); },
  cetak() { const d = G.draf, id = 'k' + G.no++; G.desain[id] = { id, nama: d.nama.trim() || pick(NAMA1[d.tier]), tier: d.tier, L: { ...d.L }, ku: 1 }; tambah(id, d.n); sfx.koin(); toast(`${d.n} kartu ${G.desain[id].nama} masuk etalase`); if (G.cur && !G.cur.done && G.cur.rakit) { bilang('Wah, sudah jadi? Mana, coba lihat.'); tab = 'kios'; scrollTo(0, 0); } },
  tiru(b) { const d = D(b.dataset.v); G.draf = { tier: d.tier, nama: d.nama, L: { ...d.L }, n: 1 }; scrollTo(0, 0); }, buang(b) { tambah(b.dataset.v, -1); },
  sisi(b) { pilih = b.dataset.v; }, slot(b) { if (G.main) return 1; bukaSlot(+b.dataset.v); return 1; }, taruh(b) { G.kotak[slot] = b.dataset.v; tambah(b.dataset.v, -1); tutup(); sfx.klik(); }, cabut() { tambah(G.kotak[slot], 1); G.kotak[slot] = null; tutup(); },
  isiacak() { const k = [...G.kotak.keys()].filter(i => !G.kotak[i]), id = stok()[0]; if (id && k.length) { const i = pick(k); G.kotak[i] = id; tambah(id, -1); toast(`${D(id).nama} disembunyikan di nomor ${i + 1}`); } }, kosongkan() { G.kotak.forEach((id, i) => { if (id) { tambah(id, 1); G.kotak[i] = null; } }); },
  rbeli() { if (G.uang < MODAL) return; G.uang -= MODAL; G.rival.beli = true; G.rival.sisa = PETIK; G.rival.t = 'Terima kasih uangnya. Silakan pilih nomor pertamamu.'; }, rival(b) { if (!G.rival.beli) { toast('Bayar 200 ribu dulu ke Togar'); return 1; } bukaRival(+b.dataset.v); },
  tanding() { mulaiTanding(); return 1; }, dukung(b) { tanding.dukung = +b.dataset.v; }, lagi() { tanding = null; }, cepat() { tanding.cepat = true; return 1; },
  tantang(b) { const id = b.dataset.v, c = WARGA.filter(w => N(w.id).kartu.length).map(w => { const k = [...N(w.id).kartu].sort((x, y) => Math.abs(ti(D(x).tier) - ti(D(id).tier)) - Math.abs(ti(D(y).tier) - ti(D(id).tier)))[0]; return { nid: w.id, kid: k, s: Math.abs(ti(D(k).tier) - ti(D(id).tier)) + Math.random() * .5 }; }).sort((x, y) => x.s - y.s)[0]; if (c) tanding = { a: { nid: null, kid: id }, b: { nid: c.nid, kid: c.kid } }; scrollTo(0, 0); },
  suara() { G.suara = !G.suara; }, ulang() { dlg.innerHTML = `<h2>Mulai dari awal?</h2><p>Semua kartu, uang, dan hubungan dengan warga akan hilang.</p><div class="aksi">${btn('ulangya', 'Ya, mulai lagi', '', 'utama')}${btn('tutup', 'Batal')}</div>`; dlg.showModal(); return 1; }, ulangya() { tutup(); token++; tanding = null; baru(); tab = 'kios'; },
  nav(b) { if (busy) { toast('Tunggu sampai permainan ini selesai'); return 1; } tab = b.dataset.v; scrollTo(0, 0); }
};
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2200); }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = A[b.dataset.a]; if (f && !f(b)) { if (!['cetak', 'up', 'rival'].includes(b.dataset.a)) sfx.klik(); render(); } });
document.addEventListener('submit', e => { e.preventDefault(); const v = $('#chat').value.trim(); if (v && G.cur && !G.cur.done) { $('#chat').value = ''; obrol(v); render(); } });
document.addEventListener('input', e => { if (e.target.id === 'harga') $('#hv').textContent = rp(hargaKini()); if (e.target.id === 'nama') { G.draf.nama = e.target.value; $('.besar .ktop b').textContent = e.target.value; simpan(); } });
document.addEventListener('keydown', e => { if (e.target.id === 'nama' && e.key === 'Enter') e.target.blur(); });

function start(d) {
  let s = d?.G; if (!s) try { s = JSON.parse(localStorage.getItem(KEY)); } catch { }
  if (s?.v === 1) { G = s; if (d?.tab) tab = d.tab; G.main = null; G.terbuka = {}; } else { baru(); datang(); }
  render(); window.__G = () => G;
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ G, tab })); hot?.ready ? hot.ready(start) : start(hot?.data);
}
