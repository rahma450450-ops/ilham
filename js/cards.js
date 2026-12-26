// Modul kartu: elemen, tier, karakter, kemampuan, paket, dan kartu buatan pemain.
import { ROWS } from './cards-data.js';
import { G, hash, weighted, chance, pick, clamp } from './state.js';

export const ELEMENTS = {
  api: { n: 'Api', c: '#e8502e', d: '#8f2413', dot: 'Terbakar' },
  air: { n: 'Air', c: '#2f97cf', d: '#12496f', dot: 'Kuyup' },
  rimba: { n: 'Rimba', c: '#5d9e3e', d: '#264f20', dot: 'Keracunan' },
  petir: { n: 'Petir', c: '#eab011', d: '#6e4a06', dot: 'Tersetrum' },
  batu: { n: 'Batu', c: '#a3846a', d: '#4d3a2c', dot: 'Retak' },
  angin: { n: 'Angin', c: '#35b3a4', d: '#155a54', dot: 'Tersayat' },
  bayang: { n: 'Bayang', c: '#7a4fb0', d: '#2c1848', dot: 'Terkutuk' },
  cahaya: { n: 'Cahaya', c: '#f08aa8', d: '#8a3754', dot: 'Silau' },
};
export const EKEYS = Object.keys(ELEMENTS);

export const TIERS = [
  { n: 'Umum', c: '#7d8c8a', base: 4200, budget: 112, limit: 14 },
  { n: 'Langka', c: '#2b86c9', base: 15000, budget: 123, limit: 9 },
  { n: 'Epik', c: '#9a4fd0', base: 60000, budget: 134, limit: 5 },
  { n: 'Legendaris', c: '#e89a12', base: 220000, budget: 146, limit: 3 },
  { n: 'Mitos', c: '#e33d5c', base: 750000, budget: 158, limit: 2 },
];
export const FINISH = {
  n: { n: 'Biasa', mul: 1, st: 1 },
  f: { n: 'Foil', mul: 2.2, st: 1.04 },
  h: { n: 'Holo', mul: 5, st: 1.08 },
};

export const FLAWS = {
  lamban: ['Lamban', 'Selalu bertindak setelah lawan.'],
  rapuh: ['Rapuh', 'Menerima 15% kerusakan ekstra saat HP di bawah separuh.'],
  boros: ['Boros', 'Kemampuan butuh 1 energi lebih setelah pemakaian pertama.'],
  ceroboh: ['Ceroboh', 'Serangan biasa punya peluang 15% meleset.'],
  penakut: ['Penakut', 'ATK turun 20% saat HP di bawah 40%.'],
  ngantuk: ['Ngantuk', 'Tidak menambah energi di ronde pertamanya di arena.'],
  kaku: ['Kaku', 'Bertahan hanya meredam 25% kerusakan, bukan 50%.'],
  pelupa: ['Pelupa', 'Penguatan pada dirinya berakhir 1 ronde lebih cepat.'],
  sombong: ['Sombong', 'DEF turun 25% selama HP masih di atas 80%.'],
  kesepian: ['Kesepian', 'ATK turun 15% bila ia kartu terakhir di tim.'],
  mudahpanik: ['Mudah panik', 'Peluang terkena pusing naik 25%.'],
  lengket: ['Lengket', 'Menarik kartu ini dari arena butuh 1 energi.'],
};

const ST = { atk: 'ATK', def: 'DEF', spd: 'SPD' };
const pct = x => Math.round(x * 100) + '%';
const FXT = {
  dmg: m => `Kerusakan ${pct(m)} ATK`,
  multi: (n, m) => `${n} serangan beruntun, masing-masing ${pct(m)} ATK`,
  crit: (m, c) => `Kerusakan ${pct(m)} ATK, peluang kritis ${c}%`,
  pierce: (m, p) => `Kerusakan ${pct(m)} ATK, menembus ${p}% DEF`,
  exec: m => `Kerusakan ${pct(m)} ATK, menjadi 1,6 kali bila HP lawan di bawah 40%`,
  revenge: m => `Kerusakan ${pct(m)} ATK, makin besar (sampai +80%) saat HP sendiri menipis`,
  drainhit: (m, p) => `Kerusakan ${pct(m)} ATK dan menyerap ${p}%-nya jadi HP`,
  drain: p => `Menyerap ${p}% kerusakan yang diberikan jadi HP`,
  dot: t => `Luka elemen ${t} ronde (7% HP per ronde)`,
  stun: c => `Peluang ${c}% membuat lawan pusing dan kehilangan giliran`,
  heal: p => `Pulihkan ${p}% HP`,
  healall: p => `Pulihkan ${p}% HP seluruh tim`,
  shield: p => `Perisai ${p}% HP`,
  buff: (s, p, t) => `${ST[s]} naik ${p}% selama ${t} ronde`,
  debuff: (s, p, t) => `${ST[s]} lawan turun ${p}% selama ${t} ronde`,
  energy: n => `Tambah ${n} energi`,
  steal: n => `Curi ${n} energi lawan`,
  splash: m => `Cadangan lawan ikut terkena ${pct(m)} ATK`,
  recoil: p => `Kehilangan ${p}% HP sendiri`,
  reflect: (p, t) => `Memantulkan ${p}% kerusakan selama ${t} ronde`,
  cleanse: () => 'Hapus semua luka dan pelemahan',
};
export const describeFx = fx => fx.map(([k, ...a]) => FXT[k](...a)).join('. ') + '.';

// Statistik di ROWS ditulis pada skala lama, dirapatkan di sini agar tier rendah tetap punya peluang menang.
const SCALE = [1, 0.918, 0.87, 0.82, 0.782];
export const CHARACTERS = ROWS.map(([id, name, title, el, tier, st, body, look, an, cost, fx, weak, flaw, lore], i) =>
  ({ id, no: i + 1, name, title, el, tier, ...Object.fromEntries(['hp', 'atk', 'def', 'spd'].map((k, n) => [k, Math.round(st[n] * SCALE[tier])])), body, look, ab: { n: an, cost, fx }, weak, flaw, lore, q: 0.8 + (hash(id) % 51) / 100 }));
const BYID = Object.fromEntries(CHARACTERS.map(c => [c.id, c]));

export const getDef = cid => BYID[cid] || G.s?.customs.find(c => c.id === cid) || null;
export const makeKey = (cid, fin = 'n') => `${cid}~${fin}`;
export const parseKey = key => { const i = key.lastIndexOf('~'); return { cid: key.slice(0, i), fin: key.slice(i + 1) }; };
export const defOf = key => getDef(parseKey(key).cid);
export function statsOf(key) {
  const { fin } = parseKey(key), d = defOf(key), m = FINISH[fin].st;
  return { hp: Math.round(d.hp * m), atk: Math.round(d.atk * m), def: Math.round(d.def * m), spd: Math.round(d.spd * m) };
}
export const powerOf = key => { const s = statsOf(key); return Math.round(s.hp / 2.5 + s.atk + s.def + s.spd); };
export const cardName = key => { const { fin } = parseKey(key); return defOf(key).name + (fin === 'n' ? '' : ' ' + FINISH[fin].n); };

// ---------- Paket ----------
export const PACKS = {
  rintis: { n: 'Paket Rintis', c: '#e8693a', c2: '#ffd27a', lvl: 1, cost: 38000, el: null, odds: [77, 19, 3.2, 0.7, 0.1], foil: 7, holo: 1, d: 'Semua elemen, cocok untuk pemula.' },
  belantara: { n: 'Paket Belantara', c: '#3f8f4e', c2: '#d9f0a3', lvl: 2, cost: 62000, el: ['rimba', 'batu', 'air'], odds: [66, 27, 5.5, 1.3, 0.2], foil: 9, holo: 1.5, d: 'Hanya elemen Rimba, Batu, dan Air.' },
  badai: { n: 'Paket Badai', c: '#2f7fb8', c2: '#ffe45c', lvl: 3, cost: 78000, el: ['petir', 'angin', 'api'], odds: [61, 30, 7, 1.7, 0.3], foil: 10, holo: 2, d: 'Hanya elemen Petir, Angin, dan Api.' },
  purnama: { n: 'Paket Purnama', c: '#4b2b78', c2: '#ffd9e6', lvl: 5, cost: 150000, el: ['bayang', 'cahaya'], odds: [42, 40, 14, 3.4, 0.6], foil: 13, holo: 3, d: 'Hanya elemen Bayang dan Cahaya.' },
  mahkota: { n: 'Paket Mahkota', c: '#b3202f', c2: '#ffd76a', lvl: 7, cost: 420000, el: null, odds: [20, 46, 26, 6.8, 1.2], foil: 18, holo: 5, sure: 2, d: 'Kartu terakhir dijamin Epik atau lebih tinggi.' },
};
export const PACK_SIZE = 5;
export function rollPack(pid) {
  const p = PACKS[pid], out = [];
  for (let i = 0; i < PACK_SIZE; i++) {
    const sure = p.sure && i === PACK_SIZE - 1 ? p.sure : 0;
    const tier = weighted([0, 1, 2, 3, 4], t => (t < sure ? 0 : p.odds[t]));
    const c = pick(CHARACTERS.filter(c => c.tier === tier && (!p.el || p.el.includes(c.el))));
    const fin = chance(p.holo / 100) ? 'h' : chance(p.foil / 100) ? 'f' : 'n';
    out.push(makeKey(c.id, fin));
  }
  return out;
}

// ---------- Kartu buatan sendiri ----------
export const BODIES = {
  quad: 'Hewan berkaki empat', bird: 'Burung', lizard: 'Kadal', serpent: 'Ular', dragon: 'Naga', fish: 'Ikan',
  blob: 'Gumpalan', golem: 'Raksasa', insect: 'Serangga', turtle: 'Kura-kura', jelly: 'Ubur-ubur', mushroom: 'Jamur',
  spider: 'Laba-laba', cloud: 'Awan', bat: 'Kelelawar', crab: 'Kepiting', mask: 'Topeng', eye: 'Mata gaib',
};
export const ACCS = { none: 'Tanpa hiasan', crown: 'Mahkota', horns: 'Tanduk', leaf: 'Daun', udeng: 'Udeng', halo: 'Lingkar cahaya' };
export const EYES = { bulat: 'Bulat', tajam: 'Tajam', sayu: 'Sayu', nyala: 'Menyala' };
// pola kemampuan untuk kartu buatan sendiri, [nama, energi, efek, tier minimal]
export const PATTERNS = {
  hantam: ['Hantaman kuat', 1, [['dmg', 1.3]], 0],
  obati: ['Pemulihan', 1, [['heal', 15]], 0],
  perisai: ['Perisai', 1, [['shield', 18]], 0],
  bakar: ['Luka elemen', 1, [['dmg', 0.9], ['dot', 2]], 0],
  semangat: ['Semangat', 1, [['buff', 'atk', 30, 2]], 0],
  ganda: ['Serangan ganda', 2, [['multi', 2, 0.85]], 1],
  tembus: ['Penembus', 2, [['pierce', 1.4, 60]], 1],
  serap: ['Penyerap', 2, [['drainhit', 1.25, 50]], 1],
  pusing: ['Pembuat pusing', 2, [['dmg', 1.1], ['stun', 35]], 1],
  kritis: ['Tebasan kritis', 2, [['crit', 1.45, 45]], 2],
  tim: ['Penyembuh tim', 3, [['healall', 18], ['shield', 10]], 2],
  sapu: ['Sapuan', 3, [['dmg', 1.6], ['splash', 0.5]], 2],
  balas: ['Pembalasan', 3, [['revenge', 1.9]], 3],
  hujan: ['Serangan beruntun', 3, [['multi', 5, 0.46], ['dot', 1]], 3],
  akhir: ['Pukulan pamungkas', 4, [['dmg', 2.5], ['stun', 35]], 4],
};
export const STAT_LIM = { hp: [50, 170], atk: [15, 60], def: [8, 50], spd: [5, 45] };
export const statCost = s => s.hp / 2.5 + s.atk + s.def + s.spd;

// Daya tarik desain 0.75..1.45: mengikuti tren elemen, keunikan, dan keseimbangan statistik.
export function designAppeal(d) {
  const s = G.s; let q = 0.95; const why = [];
  const t = s.trend[d.el] - 1;
  if (t > 0.05) { q += 0.15; why.push(`Elemen ${ELEMENTS[d.el].n} sedang naik`); }
  if (t < -0.05) { q -= 0.1; why.push(`Elemen ${ELEMENTS[d.el].n} sedang lesu`); }
  const same = s.customs.filter(c => c.body === d.body && c.el === d.el).length;
  if (same) { q -= Math.min(0.15, same * 0.07); why.push('Mirip desainmu sebelumnya'); }
  else { q += 0.1; why.push('Kombinasi bentuk dan elemen baru'); }
  if (d.look.acc && d.look.acc !== 'none') { q += 0.05; why.push('Punya hiasan khas'); }
  const used = statCost(d) / TIERS[d.tier].budget;
  if (used < 0.9) { q -= 0.1; why.push('Poin statistik belum terpakai penuh'); }
  if (s.stats.cups) { q += 0.05; why.push('Namamu dikenal sebagai juara turnamen'); }
  return { q: clamp(q, 0.75, 1.45), why };
}
export function makeCustom(d) {
  const n = G.s.customs.length + 1;
  return { id: `karya${n}_${Date.now().toString(36)}`, no: 'K' + n, custom: 1, name: d.name, title: d.title || 'Karya ' + G.s.shop, el: d.el, tier: d.tier, hp: d.hp, atk: d.atk, def: d.def, spd: d.spd,
    body: d.body, look: d.look, ab: { n: d.abName || PATTERNS[d.pattern][0], cost: PATTERNS[d.pattern][1], fx: PATTERNS[d.pattern][2] }, weak: d.weak, flaw: d.flaw,
    lore: d.lore || `Dirancang di ${G.s.shop}, hari ke-${G.s.day}.`, q: designAppeal(d).q, day: G.s.day, printed: 0 };
}
