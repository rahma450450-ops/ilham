// Modul kalender & acara: hari, acara akhir pekan, turnamen kartu, pameran kolektor, daftar lawan duel.
import { G, bus, pick, rand, randi, chance, seeded, hash } from './state.js';
import { ELEMENTS, EKEYS, CHARACTERS, TIERS, FINISH, makeKey, parseKey, defOf, powerOf, cardName } from './cards.js';
import { money, marketPrice, rep, repLevel, nice, rp } from './economy.js';
import { addCard, takeCard, count } from './inventory.js';
import { simulate } from './battle.js';

export const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const weekday = d => (d + 3) % 7; // hari ke-1 = Kamis
export const dayName = d => DAYS[weekday(d)];
export const isWeekend = d => weekday(d) === 6 || weekday(d) === 0;
const weekOf = d => Math.floor((d + 3) / 7);

const THEMES = [
  { t: 'Pesta Buka Paket', d: 'Pembeli paket dua kali lebih banyak.', packBoost: 2 },
  { t: 'Akhir Pekan Keluarga', d: 'Rombongan keluarga dan anak-anak memadati toko.', kids: 2.2 },
  { t: 'Bazar Pemasok', d: 'Semua paket dari pemasok diskon 15%.', packOff: 1 },
  { t: 'Festival Elemen', d: '', fest: 1 },
];
export function eventOf(d) {
  const w = weekday(d), th = THEMES[weekOf(d) % THEMES.length], fx = isWeekend(d) ? { ...th } : {};
  if (fx.fest) { fx.el = EKEYS[weekOf(d) % 8]; fx.d = `Kartu ${ELEMENTS[fx.el].n} bernilai 25% lebih tinggi.`; }
  if (w === 6) return { ...fx, id: 'turnamen', n: 'Turnamen Kartu', main: 'Delapan duelis, tiga babak, satu piala.', crowd: 1.5, theme: fx.t, themeD: fx.d };
  if (w === 0) return { ...fx, id: 'pameran', n: 'Pameran Kolektor', main: 'Pamerkan tiga kartu terbaikmu di depan juri.', crowd: 1.5, theme: fx.t, themeD: fx.d };
  if (w === 5) return { id: 'malamduel', n: 'Malam Duel', main: 'Banyak duelis datang malam hari, hadiah duel naik 50%.', crowd: 1.15, duelBoost: 1.5 };
  return { id: '', n: 'Hari biasa', main: 'Tidak ada acara khusus.', crowd: 1 };
}

// ---------- Tim lawan ----------
export function makeTeam(level, rng, el) { // level 1..10
  const top = Math.min(4, Math.floor((level + 1) / 2.4)), low = Math.max(0, top - 1), team = [], used = new Set();
  while (team.length < 3) {
    const t = team.length === 0 ? top : rng() < 0.35 + (level % 2) * 0.2 ? top : low;
    const pool = CHARACTERS.filter(c => c.tier === t && !used.has(c.id) && (!el || team.length > 1 || c.el === el));
    const c = pool.length ? pool[Math.floor(rng() * pool.length)] : CHARACTERS.filter(c => c.tier === t && !used.has(c.id))[0];
    used.add(c.id); team.push(makeKey(c.id));
  }
  return team;
}
export const RIVALS = [
  { id: 'bimo', n: 'Bimo', d: 'Bocah gang sebelah, baru belajar.', lvl: 1, rep: 1, ai: 0, prize: 9000, type: 'bocah', el: null },
  { id: 'tika', n: 'Tika', d: 'Suka kartu yang lucu, bukan yang kuat.', lvl: 1, rep: 1, ai: 1, prize: 12000, type: 'bocah', el: 'air' },
  { id: 'rangga', n: 'Rangga', d: 'Ketua klub kartu sekolah.', lvl: 2, rep: 2, ai: 2, prize: 22000, type: 'pelajar', el: 'api' },
  { id: 'sekar', n: 'Sekar', d: 'Tenang, selalu membaca kelemahanmu.', lvl: 3, rep: 3, ai: 3, prize: 38000, type: 'pelajar', el: 'rimba' },
  { id: 'gentar', n: 'Gentar', d: 'Duelis pasar malam, main cepat.', lvl: 4, rep: 4, ai: 3, prize: 65000, type: 'duelis', el: 'petir' },
  { id: 'kirana', n: 'Nona Kirana', d: 'Kolektor yang tak mau kalah gaya.', lvl: 6, rep: 5, ai: 4, prize: 120000, type: 'kolektor', el: 'cahaya' },
  { id: 'wira', n: 'Pak Wira', d: 'Juara provinsi dua kali.', lvl: 8, rep: 7, ai: 4, prize: 230000, type: 'kolektor', el: 'batu' },
  { id: 'laras', n: 'Laras Gulita', d: 'Konon belum pernah kalah setelah tengah malam.', lvl: 10, rep: 9, ai: 5, prize: 480000, type: 'duelis', el: 'bayang' },
];
export const rivalTeam = r => makeTeam(r.lvl, seeded(hash(r.id + G.s.day)), r.el);
export const duelPrize = r => nice(r.prize * (1 + G.s.up.arena * 0.25) * (eventOf(G.s.day).duelBoost || 1));

// ---------- Turnamen ----------
const FIGHTERS = ['Bagas', 'Citra', 'Damar', 'Elok', 'Fajar', 'Gita', 'Hanif', 'Intan', 'Joko', 'Kinan', 'Lintang', 'Mega', 'Nanda', 'Okta'];
export const tourFee = () => 15000 + repLevel() * 8000;
export const tourPrizes = () => { const f = tourFee(); return [f * 9, f * 4, Math.round(f * 1.8), 0]; };
export const canJoin = () => { const e = eventOf(G.s.day).id; return (e === 'turnamen' || e === 'pameran') && !G.s.joined[G.s.day]; };
export function startTour() {
  const s = G.s, fee = tourFee(); if (!canJoin() || s.money < fee) return null;
  money(-fee, 'Biaya daftar turnamen', 'acara'); s.joined[s.day] = 1;
  const lv = repLevel(), names = [...FIGHTERS].sort(() => rand(-1, 1)).slice(0, 7);
  const ps = [{ n: 'Kamu', you: 1 }, ...names.map((n, i) => { const l = Math.max(1, Math.min(10, lv + [-1, -1, 0, 0, 0, 1, 1][i])); return { n, team: makeTeam(l, Math.random, chance(0.5) ? pick(EKEYS) : null), ai: Math.min(5, 1 + Math.floor(l / 2) + (i > 4 ? 1 : 0)) }; })];
  const order = [ps[0], ...ps.slice(1).sort(() => rand(-1, 1))];
  return { rounds: [order], round: 0, done: false, place: null };
}
export const tourFoe = t => { const r = t.rounds[t.round], i = r.findIndex(p => p.you); return r[i ^ 1]; };
export const ROUND_NAMES = ['Perempat final', 'Semifinal', 'Final'];
export function tourResult(t, won) {
  const r = t.rounds[t.round], next = [];
  for (let i = 0; i < r.length; i += 2) {
    const a = r[i], b = r[i + 1];
    next.push(a.you || b.you ? (won ? (a.you ? a : b) : a.you ? b : a) : simulate(a.team, b.team, a.ai, b.ai) === 0 ? a : b);
  }
  t.rounds.push(next); t.round++;
  const prizes = tourPrizes();
  if (!won) { t.done = true; t.place = [8, 4, 2][t.round - 1]; }
  else if (next.length === 1) { t.done = true; t.place = 1; }
  if (t.done) {
    const pz = t.place === 1 ? prizes[0] : t.place === 2 ? prizes[1] : t.place === 4 ? prizes[2] : 0; t.prize = pz;
    if (pz) money(pz, 'Hadiah turnamen, peringkat ' + t.place, 'acara');
    rep(t.place === 1 ? 18 : t.place === 2 ? 10 : t.place === 4 ? 5 : 2);
    if (t.place === 1) { G.s.stats.cups++; const tier = Math.min(4, 1 + Math.floor(repLevel() / 3)); t.card = makeKey(pick(CHARACTERS.filter(c => c.tier === tier)).id, 'f'); addCard(t.card); }
    bus.emit('tourend', t);
  }
  return t;
}

// ---------- Pameran ----------
export function expoTheme(day = G.s.day) {
  const r = seeded(day * 77 + 5), k = Math.floor(r() * 4), el = EKEYS[Math.floor(r() * 8)];
  return [
    { t: `Kejayaan ${ELEMENTS[el].n}`, d: `Kartu elemen ${ELEMENTS[el].n} mendapat nilai 60% lebih tinggi.`, f: key => defOf(key).el === el },
    { t: 'Kilau Istimewa', d: 'Kartu Foil dan Holo mendapat nilai 60% lebih tinggi.', f: key => parseKey(key).fin !== 'n' },
    { t: 'Karya Sendiri', d: 'Kartu rancanganmu sendiri mendapat nilai 60% lebih tinggi.', f: key => !!defOf(key).custom },
    { t: 'Kecil Itu Indah', d: 'Kartu tier Umum dan Langka mendapat nilai 60% lebih tinggi.', f: key => defOf(key).tier < 2 },
  ][k];
}
export const expoScore = (key, th) => Math.round((Math.log2(marketPrice(key) / 1000 + 1) * 9 + powerOf(key) / 12) * (th.f(key) ? 1.6 : 1));
export function runExpo(keys) {
  const s = G.s; if (!canJoin() || !keys.length) return null; s.joined[s.day] = 1;
  const th = expoTheme(), rows = keys.map(k => ({ key: k, score: expoScore(k, th) }));
  const els = new Set(keys.map(k => defOf(k).el)).size, bonus = keys.length === 3 && els === 3 ? 12 : 0;
  const total = rows.reduce((a, r) => a + r.score, 0) + bonus, lv = repLevel();
  const foes = ['Koleksi Pak Wira', 'Galeri Kirana', 'Lemari Bu Ratna'].map((n, i) => ({ n, v: Math.round(62 + lv * 13 + [18, 4, -16][i] + rand(-14, 14)) }));
  const board = [...foes, { n: s.shop, v: total, you: 1 }].sort((a, b) => b.v - a.v), place = board.findIndex(b => b.you) + 1;
  const prize = nice([60000, 30000, 14000, 5000][place - 1] * (0.7 + lv * 0.45));
  money(prize, 'Hadiah pameran, peringkat ' + place, 'acara'); rep([14, 8, 4, 2][place - 1]);
  const best = [...rows].sort((a, b) => b.score - a.score)[0].key;
  const offer = chance(0.8) ? { key: best, price: nice(marketPrice(best) * rand(1.25, 1.6)), n: pick(['Nona Kirana', 'Pak Wira', 'Kolektor luar kota']) } : null;
  bus.emit('expoend', place); return { th, rows, bonus, total, board, place, prize, offer };
}
export function acceptOffer(o) { if (!count(o.key)) return false; takeCard(o.key); money(o.price, `${o.n} membeli ${cardName(o.key)}`, 'jual'); G.s.stats.sold++; G.s.stats.revenue += o.price; return true; }
export { FINISH, TIERS, randi, rp };
