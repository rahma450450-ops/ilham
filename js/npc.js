// Modul NPC: siapa yang datang, jalan ke mana, mau apa, dan bagaimana mereka bertransaksi.
import { G, bus, rnd, rand, randi, pick, chance, clamp, weighted } from './state.js';
import { ELEMENTS, EKEYS, TIERS, CHARACTERS, FINISH, BODIES, makeKey, parseKey, defOf, cardName, rollPack } from './cards.js';
import { money, marketPrice, priceOf, rep, repLevel, soldOne, nice, rp, canPay } from './economy.js';
import { cardKeys, count, takeCard, addCard, itemName } from './inventory.js';
import { eventOf, isWeekend, makeTeam } from './events.js';
import { phase } from './time.js';

export const NPC = { list: [], n: 0, next: 2 };

// Bobot jam: pagi, siang, sore, malam. tiers = selera per tier, pack = selera paket.
export const TYPES = {
  bocah: { n: 'Bocah', h: [1.6, 1.0, 1.5, 0.2], bud: [5000, 60000], tol: 1.08, tiers: [5, 3, 0.6, 0, 0], pack: 6, pat: 48, size: 0.72 },
  pelajar: { n: 'Pelajar', h: [0.3, 1.1, 1.8, 1.2], bud: [12000, 140000], tol: 1.12, tiers: [3, 5, 2, 0.2, 0], pack: 4, pat: 55, size: 0.92 },
  kantoran: { n: 'Pekerja kantor', h: [1.5, 0.9, 0.5, 1.3], bud: [25000, 380000], tol: 1.3, tiers: [2, 4, 3, 1, 0.1], pack: 3, pat: 38, size: 1 },
  orangtua: { n: 'Orang tua', h: [2.0, 1.0, 0.6, 0.2], bud: [15000, 190000], tol: 1.2, tiers: [4, 4, 1, 0.2, 0], pack: 5, pat: 60, size: 1 },
  kolektor: { n: 'Kolektor', h: [0.2, 0.7, 0.7, 2.4], bud: [90000, 2600000], tol: 1.26, tiers: [0.3, 2, 5, 6, 5], pack: 1.2, pat: 62, size: 1, shiny: 2.5 },
  duelis: { n: 'Duelis', h: [0.1, 0.4, 1.0, 2.6], bud: [40000, 700000], tol: 1.16, tiers: [1, 4, 5, 3, 1.5], pack: 2, pat: 52, size: 1 },
  wisatawan: { n: 'Wisatawan', h: [0.9, 1.5, 0.8, 0.6], bud: [30000, 560000], tol: 1.42, tiers: [3, 3, 2, 1, 0.3], pack: 4, pat: 45, size: 1, own: 2.5 },
};
// kulit, rambut, baju, celana, gaya rambut, tambahan
export const PEOPLE = [
  { n: 'Bimo', t: 'bocah', l: ['#c98d5e', '#2a1a14', '#f2b632', '#3b5b8c', 'short', 'cap'] }, { n: 'Tika', t: 'bocah', l: ['#d9a273', '#3a2018', '#ef6f8e', '#6a4a8a', 'pigtail', ''] },
  { n: 'Ucup', t: 'bocah', l: ['#a86f45', '#17100c', '#4fb39a', '#7a4a2a', 'spiky', ''] }, { n: 'Rangga', t: 'pelajar', l: ['#c68a5a', '#1c1412', '#ffffff', '#5a6a72', 'spiky', 'bag'] },
  { n: 'Sekar', t: 'pelajar', l: ['#dba980', '#2b1712', '#ffffff', '#5a6a72', 'long', 'bag'] }, { n: 'Dito', t: 'pelajar', l: ['#b57a4c', '#33211a', '#5d8fd1', '#2d3644', 'short', 'glasses'] },
  { n: 'Pak Hendra', t: 'kantoran', l: ['#c18757', '#241a16', '#9fc3dc', '#2b3442', 'short', 'tie'] }, { n: 'Mbak Ayu', t: 'kantoran', l: ['#dba67c', '#2a1713', '#c25a5a', '#33304a', 'bun', ''] },
  { n: 'Bu Ratna', t: 'orangtua', l: ['#cf9767', '#5a4a44', '#7aa86a', '#8a5a3a', 'hijab', ''] }, { n: 'Pak Slamet', t: 'orangtua', l: ['#a9703f', '#9a9490', '#a8743a', '#40382f', 'short', 'peci'] },
  { n: 'Pak Wira', t: 'kolektor', l: ['#bd8453', '#cfcac4', '#5b2a35', '#2a2227', 'short', 'glasses'] }, { n: 'Nona Kirana', t: 'kolektor', l: ['#e2b48c', '#1f1418', '#e6d6b8', '#8a3a4a', 'long', ''] },
  { n: 'Gentar', t: 'duelis', l: ['#a86d42', '#d9582b', '#2c2f38', '#4a3a55', 'spiky', ''] }, { n: 'Laras', t: 'duelis', l: ['#d39c70', '#4b2b78', '#33283f', '#1f1c26', 'bun', ''] },
  { n: 'Mas Jaka', t: 'wisatawan', l: ['#b87c4d', '#2b1c15', '#f08a4a', '#c9b48a', 'short', 'cap'] }, { n: 'Wening', t: 'wisatawan', l: ['#dcab82', '#3a221a', '#4fb8c9', '#f0e4c8', 'hijab', 'bag'] },
];

// ---------- Denah toko ----------
export const SPOT = { door: [2.4, 6.6], inn: [1.5, 2.9], mid: [1.5, -1.3], q: [[-2.45, 0.7], [-1.5, 1.05], [-0.6, 1.35], [0.25, 1.75], [0.4, 2.7], [-0.6, 2.9], [-1.6, 3.0], [-2.6, 3.0]] };
export const RACK_X = [-1.3, 1.5, 4.2, -4.1];
const slotSpot = i => [RACK_X[Math.floor(i / 6)] + ((i % 3) - 1) * 0.55, -2.25];

const SAY = {
  mahal: ['Waduh, kemahalan.', 'Harganya bikin mundur.', 'Nanti saja kalau turun.', 'Segini? Aku pikir-pikir dulu.'],
  kosong: ['Raknya kosong, ya.', 'Belum ada yang cocok.', 'Stoknya habis?'],
  lama: ['Kelamaan, aku pergi.', 'Antreannya tidak jalan.', 'Lain kali saja.'],
  senang: ['Terima kasih!', 'Mantap, langsung kubuka.', 'Senang belanja di sini.', 'Sampai jumpa lagi!'],
  buy: {
    bocah: ['Kak, aku mau {x}! Uang jajanku cukup, kok.', 'Yang ini, Kak! {x}! Temanku belum punya.'],
    pelajar: ['Ambil {x} ini, buat dek sekolah.', '{x}, ya. Patungan sama teman sebangku.'],
    kantoran: ['Saya ambil {x}, sekalian lewat.', '{x}, ya. Obat stres habis rapat.'],
    orangtua: ['{x} ini bagus untuk anak saya?', 'Anak saya minta {x}. Benar yang ini, kan?'],
    kolektor: ['{x}. Sudut kartunya masih tajam. Saya ambil.', 'Akhirnya ketemu juga {x}.'],
    duelis: ['{x}. Ini potongan terakhir dekku.', 'Aku butuh {x} untuk duel nanti malam.'],
    wisatawan: ['Oleh-oleh khas sini, ya? Bungkus {x}.', '{x} ini lucu, buat kenang-kenangan.'],
  },
};
const say = (c, k) => { c.say = pick(SAY[k]); c.sayT = 2.6; };
export const relOf = n => G.s.rel[n] || 0;
const addRel = (c, n) => { G.s.rel[c.name] = clamp(relOf(c.name) + n, -5, 30); };

export function resetNpcs() { NPC.list = []; NPC.next = 2; }
export const spawnRate = () => { // pelanggan per jam permainan
  const s = G.s, p = phase(s.min), ev = eventOf(s.day);
  return (1.25 + repLevel() * 0.3) * { pagi: 1, siang: 0.85, sore: 1.2, malam: 1.2 }[p] * (ev.crowd || 1) * (1 + s.up.dekor * 0.12);
};
const maxIn = () => Math.min(8, 4 + Math.floor(repLevel() / 2));

export function spawn(force = {}) {
  const s = G.s, pi = ['pagi', 'siang', 'sore', 'malam'].indexOf(phase(s.min)), ev = eventOf(s.day);
  const inside = new Set(NPC.list.map(c => c.name));
  const who = force.name ? PEOPLE.find(p => p.n === force.name) : weighted(PEOPLE.filter(p => !inside.has(p.n)), p => {
    const T = TYPES[p.t]; let w = T.h[pi] * (1 + Math.max(0, relOf(p.n)) * 0.03);
    if (ev.kids && (p.t === 'bocah' || p.t === 'orangtua')) w *= ev.kids;
    if (ev.id === 'malamduel' && p.t === 'duelis') w *= 2; if (ev.id === 'pameran' && p.t === 'kolektor') w *= 2.5; if (ev.id === 'turnamen' && p.t === 'duelis') w *= 2;
    if (p.t === 'kolektor') w *= Math.min(1, 0.35 + repLevel() * 0.13);
    return w;
  });
  if (!who) return null;
  const T = TYPES[who.t], lv = repLevel(), r = Math.pow(rnd(), 1.7);
  const c = { id: ++NPC.n, name: who.n, type: who.t, look: who.l, size: T.size, x: SPOT.door[0] + rand(-0.3, 0.3), z: SPOT.door[1], dir: Math.PI, path: [], st: 'walk',
    budget: nice((T.bud[0] + (T.bud[1] - T.bud[0]) * r) * (0.75 + lv * 0.07) * (1 + Math.max(0, relOf(who.n)) * 0.015)), tol: T.tol * rand(0.94, 1.08) + Math.max(0, relOf(who.n)) * 0.004,
    pat: T.pat * (1 + s.up.dekor * 0.12), t: 0, looks: 0, deal: null, moving: false };
  c.pat0 = c.pat;
  c.kind = force.kind || weighted(['buy', 'seek', 'sell', 'order', 'duel'], k => ({
    buy: 7, seek: cardKeys().length ? 1.4 : 0, sell: 1.1, order: s.orders.length < 4 && s.day > 1 ? 0.9 : 0,
    duel: who.t === 'duelis' ? 2.6 : who.t === 'pelajar' ? 0.7 : 0,
  })[k]);
  c.then = c.kind === 'buy' ? 'browse' : 'queue';
  c.path = [SPOT.inn.slice()]; NPC.list.push(c); s.today.visitors++; bus.emit('npcin', c); return c;
}

// Perkiraan peminat 0..1 untuk suatu barang pada harga tertentu, dipakai isi otomatis dan label di rak.
export function demand(kind, key, price) {
  const lv = 0.75 + repLevel() * 0.07, d = kind === 'card' ? defOf(key) : null; let a = 0, b = 0;
  for (const T of Object.values(TYPES)) {
    const h = T.h.reduce((x, y) => x + y) / 4, p = price / lv, r = (p - T.bud[0]) / (T.bud[1] - T.bud[0]);
    const afford = r <= 0 ? 1 : r >= 1 ? 0 : 1 - Math.pow(r, 1 / 1.7), w = kind === 'pack' ? T.pack : T.tiers[d.tier];
    a += h * w * afford; b += h * 6;
  }
  return clamp(a / b * 2, 0, 1);
}

function chooseItem(c) {
  const T = TYPES[c.type], ev = eventOf(G.s.day), cand = [];
  G.s.shelf.forEach((x, i) => {
    const left = x ? x.qty - NPC.list.reduce((a, o) => a + (o !== c && o.deal?.slot === i ? o.deal.qty : 0), 0) : 0; if (left < 1) return;
    const mk = priceOf(x), r = x.price / mk; let w;
    if (x.kind === 'pack') w = T.pack * (ev.packBoost || 1);
    else { const { fin } = parseKey(x.key), d = defOf(x.key); w = T.tiers[d.tier] * (fin === 'n' ? 1 : T.shiny || 1.4) * (d.custom ? T.own || 1.3 : 1) * (G.s.trend[d.el] || 1); }
    cand.push({ i, x, r, mk, left, w: w / Math.pow(Math.max(0.4, r), 2.2) });
  });
  if (!cand.length) return { why: 'kosong' };
  const ok = cand.filter(k => k.x.price <= c.budget && k.r <= c.tol * 1.22 && k.w > 0);
  if (!ok.length) return { why: cand.some(k => k.w > 0 && k.mk <= c.budget && k.r > c.tol * 1.22) ? 'mahal' : 'kosong' };
  return weighted(ok, k => k.w);
}
const leave = (c, k) => { if (k) say(c, k); c.st = 'walk'; c.then = 'gone'; c.path = [[c.x, Math.max(c.z, 2.2)], SPOT.inn.slice(), [SPOT.door[0], SPOT.door[1]]]; if (c.z < 0) c.path[0] = SPOT.mid.slice(); c.deal = null; };
export const queue = () => NPC.list.filter(c => c.st === 'queue' || c.then === 'queue').sort((a, b) => (a.qn || 1e9) - (b.qn || 1e9));
export const atCounter = () => { const q = queue()[0]; return q && q.st === 'queue' && !q.path.length ? q : null; };
let qn = 1;

export function updateNpcs(dt) {
  const s = G.s;
  if (s.open) {
    NPC.next -= dt;
    if (NPC.next <= 0 && !G.scripted) {
      if (NPC.list.length < maxIn()) spawn();
      NPC.next = (60 / 3.2) / spawnRate() * rand(0.55, 1.5);
    }
  }
  for (const c of [...NPC.list]) {
    c.sayT = Math.max(0, (c.sayT || 0) - dt); c.moving = false;
    if (c.path.length) {
      const [tx, tz] = c.path[0], dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz), st = 2.1 * dt * (c.size < 0.8 ? 1.15 : 1);
      if (d <= st) { c.x = tx; c.z = tz; c.path.shift(); } else { c.x += dx / d * st; c.z += dz / d * st; c.dir = Math.atan2(dx, dz); }
      c.moving = true; if (c.path.length) continue;
      if (c.st === 'queue') { c.dir = -Math.PI / 2; continue; }
      if (c.then === 'gone') { NPC.list = NPC.list.filter(x => x !== c); continue; }
      if (c.then === 'queue') { c.st = 'queue'; c.qn ||= qn++; continue; }
      if (c.then === 'browse') {
        c.st = 'browse'; c.t = rand(1.6, 3.4); c.dir = Math.PI;
        if (!c.looks) { c.looks = randi(1, 2); c.st = 'walk'; c.path = [SPOT.mid.slice(), slotSpot(randi(0, s.shelf.length - 1))]; }
        continue;
      }
    }
    if (c.st === 'browse') {
      c.t -= dt; c.dir = Math.PI;
      if (c.t <= 0) {
        if (--c.looks > 0) { c.st = 'walk'; const p = slotSpot(randi(0, s.shelf.length - 1)); c.path = [[p[0], p[1]]]; continue; }
        const it = chooseItem(c);
        if (it.why) { if (it.why === 'mahal') { s.today.lost++; rep(-0.3); } leave(c, it.why); continue; }
        const most = Math.min(it.left, Math.floor(c.budget / it.x.price), 3), qty = most > 1 && chance(0.45) ? randi(2, most) : 1;
        c.deal = { slot: it.i, key: it.x.key, kind: it.x.kind, qty, price: it.x.price * qty, mk: it.mk * qty, r: it.r };
        if (it.r > c.tol) c.deal.offer = nice(c.deal.mk * rand(0.95, 1.05) * Math.min(1.1, c.tol));
        c.st = 'walk'; c.then = 'queue'; c.qn = qn++; c.path = [[c.x, -1.3], SPOT.q[3].slice()];
      }
    }
    if (c.st === 'queue') {
      const i = queue().indexOf(c), [qx, qz] = SPOT.q[Math.min(i, SPOT.q.length - 1)];
      if (Math.hypot(qx - c.x, qz - c.z) > 0.05) c.path = [[qx, qz]];
      else c.dir = -Math.PI / 2;
      if (c.hold) continue;
      c.pat -= dt * (i ? 0.7 : 1);
      if (c.pat <= 0) { s.today.lost++; rep(-1); addRel(c, -1); leave(c, 'lama'); bus.emit('note', `${c.name} pergi karena terlalu lama menunggu.`, 'bad'); continue; }
      if (i === 0 && s.up.kasir && c.kind === 'buy' && !c.path.length) { c.auto = (c.auto || 0) + dt; if (c.auto > 2.2) { const d = c.deal; choose(c, d.offer ? (d.offer >= d.mk * 0.9 ? 'deal' : 'no') : 'sell', true); } }
    }
  }
}
export function sendHome() { for (const c of NPC.list) if (c.then !== 'gone') leave(c); }

// ---------- Percakapan & transaksi ----------
export const wantText = w => w.k === 'cid' ? `kartu ${CHARACTERS.find(c => c.id === w.cid).name}` : w.k === 'custom' ? `kartu ${ELEMENTS[w.el].n} buatanmu sendiri${w.body ? ' berwujud ' + BODIES[w.body].toLowerCase() : ''}`
  : w.k === 'fin' ? `kartu ${ELEMENTS[w.el].n} Foil atau Holo` : `kartu ${ELEMENTS[w.el].n} tier ${TIERS[w.tier].n}${w.tier < 4 ? ' ke atas' : ''}`;
export function matches(key, w) {
  const d = defOf(key); if (!d) return false;
  if (w.k === 'cid') return d.id === w.cid; if (d.el !== w.el) return false;
  if (w.k === 'custom') return !!d.custom && (!w.body || d.body === w.body); if (w.k === 'fin') return parseKey(key).fin !== 'n';
  return d.tier >= w.tier;
}
function newOrder(c) {
  const lv = repLevel(), k = weighted(['el', 'cid', 'custom', 'fin'], x => ({ el: 3, cid: 3, custom: 2.4, fin: lv > 1 ? 1.2 : 0 })[x]), tier = Math.min(4, weighted([0, 1, 2, 3], t => [0, 4, lv, lv > 5 ? lv / 2 : 0][t])), el = pick(EKEYS);
  let w, val;
  if (k === 'cid') { const ch = pick(CHARACTERS.filter(x => x.tier <= Math.min(3, 1 + Math.floor(lv / 4)))); w = { k, cid: ch.id }; val = marketPrice(makeKey(ch.id)) * 1.8 + 6000; }
  else if (k === 'custom') { w = { k, el, body: chance(0.5) ? pick(['quad', 'bird', 'dragon', 'blob', 'fish', 'golem']) : null }; val = 26000 + lv * 9000 + (w.body ? 12000 : 0); }
  else if (k === 'fin') { w = { k, el }; val = 24000 + lv * 5000; }
  else { w = { k, el, tier }; val = TIERS[tier].base * 1.7; }
  return { id: G.s.orderId++, n: c.name, t: c.type, l: c.look, want: w, reward: nice(val), due: G.s.day + randi(3, 5) };
}
// Menyusun isi percakapan. Setiap pilihan punya id yang diproses choose().
export function talk(c) {
  const s = G.s, T = c.type;
  if (c.kind === 'buy') {
    const d = c.deal, nm = (d.qty > 1 ? d.qty + ' ' : '') + itemName(d), t = pick(SAY.buy[T]).replace('{x}', nm);
    c.line ||= t.charAt(0).toUpperCase() + t.slice(1);
    if (d.offer) return { text: `${c.line} Tapi ${rp(d.price)} agak berat. Boleh ${rp(d.offer)}?`, item: d, choices: [
      { id: 'deal', t: `Setuju, ${rp(d.offer)}`, good: 1 }, { id: 'firm', t: `Harga pas, ${rp(d.price)}`, sub: 'Bisa batal beli' }, { id: 'no', t: 'Maaf, belum bisa' }] };
    return { text: c.line, item: d, choices: [{ id: 'sell', t: `Terima ${rp(d.price)}`, good: 1 }, { id: 'disc', t: `Beri diskon 10%, ${rp(nice(d.price * 0.9))}`, sub: 'Hubungan & reputasi naik' }, { id: 'no', t: 'Batalkan penjualan' }] };
  }
  if (c.kind === 'seek') {
    if (!c.want) { const tier = weighted([0, 1, 2, 3], t => TYPES[T].tiers[t] * (TIERS[t].base * 0.8 < c.budget ? 1 : 0)) ?? 0, own = cardKeys(), base = own.length && chance(0.7) ? defOf(pick(own)) : null; c.want = { k: 'el', el: base ? base.el : pick(EKEYS), tier: base ? Math.min(tier, base.tier) : tier }; c.budget = Math.max(c.budget, nice(TIERS[c.want.tier].base * 1.3)); }
    const m = cardKeys().filter(k => matches(k, c.want) && marketPrice(k) <= c.budget * 1.05).sort((a, b) => marketPrice(b) - marketPrice(a)).slice(0, 4);
    return { text: `Aku cari ${wantText(c.want)}. Budgetku ${rp(c.budget)}. Ada?`, cards: m.map(k => ({ key: k, price: Math.min(c.budget, nice(marketPrice(k) * Math.min(1.12, c.tol))) })), choices: [{ id: 'none', t: m.length ? 'Tidak kutawarkan' : 'Belum ada, maaf' }] };
  }
  if (c.kind === 'sell') {
    if (!c.deal) { const pid = repLevel() > 4 && chance(0.4) ? 'purnama' : 'rintis', key = rollPack(pid).sort((a, b) => marketPrice(b) - marketPrice(a))[randi(0, 1)]; c.deal = { key, kind: 'card', ask: nice(marketPrice(key) * rand(0.55, 0.85)) }; }
    const d = c.deal, low = nice(d.ask * 0.8);
    return { text: `Mau beli ${cardName(d.key)} punyaku? Kulepas ${rp(d.ask)}.`, item: d, market: marketPrice(d.key), choices: [
      { id: 'take', t: `Beli ${rp(d.ask)}`, good: 1, off: !canPay(d.ask) }, ...(c.hag ? [] : [{ id: 'haggle', t: `Tawar ${rp(low)}`, sub: 'Bisa ditolak', off: !canPay(low) }]), { id: 'none', t: 'Tidak dulu' }] };
  }
  if (c.kind === 'order') {
    c.order ||= newOrder(c); const o = c.order;
    return { text: `Aku punya permintaan khusus: ${wantText(o.want)}. Kubayar ${rp(o.reward)} kalau siap sebelum tutup toko hari ke-${o.due}.`, choices: [{ id: 'accept', t: 'Terima pesanan', good: 1, off: s.orders.length >= 5 }, { id: 'none', t: 'Tidak sanggup' }] };
  }
  c.bet ||= nice(rand(6000, 14000) * (0.6 + repLevel() * 0.5)); c.team ||= makeTeam(Math.min(10, repLevel() + (chance(0.4) ? 1 : 0)), Math.random, null);
  return { text: `Berani duel sekarang? Taruhan ${rp(c.bet)}, yang kalah bayar.`, team: c.team, choices: [{ id: 'duel', t: 'Terima tantangan', good: 1, off: !canPay(c.bet) }, { id: 'none', t: 'Lain kali' }] };
}
function finish(c, price, auto) {
  const s = G.s, d = c.deal, q = d.qty || 1, nm = (q > 1 ? q + ' ' : '') + itemName(d);
  if (d.slot != null) { const x = s.shelf[d.slot]; if (!x || x.key !== d.key || x.qty < q) { leave(c, 'kosong'); bus.emit('note', `${nm} sudah tidak ada di rak, ${c.name} batal membeli.`, 'bad'); return false; } x.qty -= q; if (!x.qty) s.shelf[d.slot] = null; bus.emit('shelf', d.slot); bus.emit('stock'); }
  else if (!takeCard(d.key)) return false;
  if (d.kind === 'card') soldOne(parseKey(d.key).cid, q);
  money(price, `${c.name} membeli ${nm}`, 'jual');
  s.stats.sold += q; s.stats.revenue += price; s.today.served++;
  if (!s.today.best || price > s.today.best.p) s.today.best = { n: nm, p: price };
  const r = price / (d.mk || priceOf(d)); rep(r <= 0.92 ? 2 : r <= 1.1 ? 1.2 : 0.6); addRel(c, r <= 0.92 ? 2 : 1);
  leave(c, 'senang'); bus.emit('sold', c, price, auto); return true;
}
export function choose(c, id, x) {
  const s = G.s, d = c.deal; c.hold = false;
  if (!NPC.list.includes(c) || c.then === 'gone') return { end: true, text: 'Pelanggan sudah pergi.' };
  if (id === 'sell') return { end: true, ok: finish(c, d.price, x) };
  if (id === 'disc') return { end: true, ok: finish(c, nice(d.price * 0.9)) };
  if (id === 'deal') return { end: true, ok: finish(c, d.offer, x) };
  if (id === 'firm') { if (chance(clamp(1.5 - (d.r / c.tol - 1) * 5 - 0.6, 0.12, 0.8))) return { end: true, ok: finish(c, d.price), text: 'Ya sudah, kuambil.' }; s.today.lost++; leave(c, 'mahal'); return { end: true, text: 'Kalau begitu tidak jadi.' }; }
  if (id === 'no') { s.today.lost++; rep(-0.3); leave(c); return { end: true }; }
  if (id === 'offer') { c.deal = { key: x.key, kind: 'card', mk: marketPrice(x.key) }; const ok = finish(c, x.price); if (ok) { rep(1); addRel(c, 1); } return { end: true, ok }; }
  if (id === 'take' || id === 'haggle') {
    let p = d.ask;
    if (id === 'haggle') { p = nice(d.ask * 0.8); if (!chance(0.5 + relOf(c.name) * 0.02)) { c.hag = 1; return { text: 'Wah, belum bisa segitu.' }; } }
    if (!canPay(p)) return { text: 'Uangmu tidak cukup.' };
    money(-p, `Beli ${cardName(d.key)} dari ${c.name}`, 'beli'); addCard(d.key); s.today.served++; rep(0.5); addRel(c, 1); leave(c, 'senang'); return { end: true, ok: true };
  }
  if (id === 'accept') { s.orders.push(c.order); s.today.served++; addRel(c, 1); leave(c, 'senang'); bus.emit('order', c.order); return { end: true, ok: true }; }
  if (id === 'none') { if (c.kind === 'seek') { s.today.lost++; } leave(c); return { end: true }; }
  if (id === 'duel') { c.hold = true; return { duel: true }; }
  return { end: true };
}
export function duelDone(c, won) {
  if (won) { money(c.bet, `Menang taruhan dari ${c.name}`, 'duel'); rep(2); addRel(c, 1); } else { money(-c.bet, `Kalah taruhan dari ${c.name}`, 'duel'); rep(0.5); }
  c.hold = false; G.s.today.served++; if (NPC.list.includes(c)) leave(c, 'senang');
}

// ---------- Pesanan ----------
export function deliver(id, key) {
  const s = G.s, o = s.orders.find(o => o.id === id); if (!o || !matches(key, o.want) || !takeCard(key)) return false;
  s.orders = s.orders.filter(x => x !== o); money(o.reward, `Pesanan ${o.n} selesai`, 'pesanan'); s.stats.orders++; rep(6); s.rel[o.n] = clamp(relOf(o.n) + 4, -5, 30); bus.emit('orderdone', o); return true;
}
export function expireOrders() { // dipanggil saat hari berganti
  const s = G.s; for (const o of s.orders.filter(o => o.due < s.day)) { rep(-2); s.rel[o.n] = relOf(o.n) - 1; bus.emit('note', `Pesanan ${o.n} lewat tenggat. Reputasi turun.`, 'bad'); }
  s.orders = s.orders.filter(o => o.due >= s.day);
}
export { FINISH, count };
