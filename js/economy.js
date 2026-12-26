// Modul ekonomi: uang, harga pasar, tren, reputasi, peningkatan toko, laporan harian.
import { G, bus, rand, rnd, clamp, freshToday } from './state.js';
import { TIERS, FINISH, PACKS, parseKey, defOf, EKEYS } from './cards.js';
import { eventOf } from './events.js';

export const rp = n => (n < 0 ? '-' : '') + 'Rp ' + Math.abs(Math.round(n)).toLocaleString('id-ID');
export const rpShort = n => { const a = Math.abs(n), s = n < 0 ? '-' : ''; return a >= 1e6 ? s + 'Rp ' + (a / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace('.', ',').replace(/,?0+$/, '') + ' jt' : a >= 1e4 ? s + 'Rp ' + Math.round(a / 1000) + ' rb' : rp(n); };
export const nice = n => { const st = n < 10000 ? 100 : n < 100000 ? 500 : n < 1e6 ? 1000 : 10000; return Math.max(st, Math.round(n / st) * st); };

export function money(amount, note, kind = 'lain') {
  const s = G.s; s.money += amount;
  if (amount >= 0) s.today.income += amount; else s.today.expense -= amount;
  s.log.unshift({ d: s.day, m: Math.floor(s.min), a: amount, n: note, k: kind });
  if (s.log.length > 80) s.log.length = 80;
  bus.emit('money', amount, note, kind);
}
export const canPay = n => G.s.money >= n;

// ---------- Reputasi ----------
export const REP = [0, 25, 70, 140, 240, 380, 560, 800, 1150, 1600];
export const REP_NAMES = ['Kios Baru', 'Lapak Kenalan', 'Kedai Kampung', 'Kedai Favorit', 'Toko Ternama', 'Pusat Kolektor', 'Ikon Kota', 'Rujukan Provinsi', 'Kebanggaan Negeri', 'Legenda Kartu'];
export const repLevel = (r = G.s.rep) => { let l = 1; REP.forEach((v, i) => { if (r >= v) l = i + 1; }); return l; };
export function rep(n) {
  const a = repLevel(); G.s.rep = Math.max(0, +(G.s.rep + n).toFixed(1)); const b = repLevel();
  bus.emit('rep', n); if (b > a) bus.emit('levelup', b);
}

// ---------- Harga ----------
export function marketPrice(key) {
  const { cid, fin } = parseKey(key), d = defOf(key), s = G.s, t = TIERS[d.tier], ev = eventOf(s.day);
  const sat = 1 - 0.5 * clamp((s.sat[cid] || 0) / t.limit, 0, 1);
  return nice(t.base * d.q * FINISH[fin].mul * s.trend[d.el] * (ev.el === d.el ? 1.25 : 1) * sat);
}
export const packCost = pid => nice(PACKS[pid].cost * (eventOf(G.s.day).packOff ? 0.85 : 1));
export const packMarket = pid => nice(PACKS[pid].cost * 1.4);
export const priceOf = it => it.kind === 'pack' ? packMarket(it.key) : marketPrice(it.key);
export const soldOne = (cid, n = 1) => { G.s.sat[cid] = (G.s.sat[cid] || 0) + n; };

export const MATS = { paper: ['Kertas kartu', 500], ink: ['Tinta cetak', 700], foil: ['Lembar foil', 6000] };
// Ongkos mencetak satu lembar per tier (kertas, tinta) dan biaya rancang.
export const PRINT = [
  { design: 8000, paper: 1, ink: 1, max: 20 }, { design: 35000, paper: 2, ink: 3, max: 12 },
  { design: 140000, paper: 4, ink: 8, max: 6 }, { design: 480000, paper: 8, ink: 20, max: 3 },
  { design: 1500000, paper: 15, ink: 45, max: 1 },
];

// ---------- Peningkatan ----------
export const UPGRADES = {
  rak: { n: 'Rak pajangan', max: 4, cost: [0, 120000, 450000, 1300000], d: l => `${l * 6} petak pajangan` },
  bengkel: { n: 'Mesin cetak', max: 5, cost: [0, 150000, 600000, 2200000, 6000000], d: l => `Bisa mencetak sampai tier ${TIERS[l - 1].n}` },
  kasir: { n: 'Kasir pembantu', max: 1, cost: [380000], d: l => l ? 'Melayani pembeli biasa otomatis, upah Rp 35.000 per hari' : 'Belum ada kasir' },
  dekor: { n: 'Dekorasi', max: 3, cost: [90000, 320000, 950000], d: l => l ? `Pelanggan ${l * 12}% lebih ramai dan lebih sabar` : 'Dinding masih polos' },
  arena: { n: 'Meja arena', max: 2, cost: [160000, 700000], d: l => `Hadiah duel ${l ? '+' + l * 25 + '%' : 'standar'}` },
};
export const upCost = k => { const u = UPGRADES[k], l = G.s.up[k]; return l >= u.max ? null : u.cost[l]; };
export function buyUpgrade(k) {
  const c = upCost(k), s = G.s;
  if (c == null || !canPay(c)) return false;
  money(-c, 'Peningkatan: ' + UPGRADES[k].n, 'toko'); s.up[k]++;
  if (k === 'rak') while (s.shelf.length < s.up.rak * 6) s.shelf.push(null);
  rep(3); bus.emit('upgrade', k); return true;
}
export const dailyCost = () => { const u = G.s.up; return { Sewa: 15000 + (u.rak - 1) * 15000, Listrik: 6000 + u.bengkel * 2000 + u.arena * 3000, ...(u.kasir ? { 'Upah kasir': 35000 } : {}) }; };

// ---------- Pergantian hari ----------
export function closeDay() {
  const s = G.s, costs = dailyCost(), t = s.today;
  for (const [n, v] of Object.entries(costs)) money(-v, n, 'biaya');
  const rec = { day: s.day, income: t.income, expense: t.expense, served: t.served, visitors: t.visitors, lost: t.lost, best: t.best, costs, rep: +(s.rep - (t.repStart ?? s.rep)).toFixed(1) };
  s.history.push(rec); if (s.history.length > 30) s.history.shift();
  bus.emit('dayclosed', rec); return rec;
}
export function nextDay() {
  const s = G.s;
  s.day++; s.min = 480; s.open = false; s.today = freshToday(); s.today.repStart = s.rep;
  for (const e of EKEYS) s.trend[e] = +clamp(s.trend[e] + rand(-0.13, 0.13) + (1 - s.trend[e]) * 0.18, 0.7, 1.45).toFixed(2);
  if (rnd() < 0.25) { const e = EKEYS[Math.floor(rnd() * 8)]; s.trend[e] = +clamp(s.trend[e] + 0.25, 0.7, 1.45).toFixed(2); }
  for (const k in s.sat) { s.sat[k] *= 0.72; if (s.sat[k] < 0.1) delete s.sat[k]; }
  s.duelDay = {};
  // Jaring pengaman: toko tak pernah buntu total.
  const empty = !Object.keys(s.cards).length && !Object.keys(s.packs).length && !s.shelf.some(Boolean);
  if (s.money < 38000 && empty) { s.packs.rintis = 3; s.money = Math.max(s.money, 20000); bus.emit('note', 'Bu Ratna menitipkan 3 Paket Rintis supaya kedaimu bisa jalan lagi.', 'gift'); }
  bus.emit('newday', s.day);
}
