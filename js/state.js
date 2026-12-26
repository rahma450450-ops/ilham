// Keadaan permainan bersama + bus peristiwa. Modul lain tidak saling memanggil UI langsung,
// cukup bus.emit(...), sehingga logika bisa diuji tanpa browser.
export const bus = {
  m: {},
  on(e, f) { (this.m[e] ??= []).push(f); return () => { this.m[e] = this.m[e].filter(x => x !== f); }; },
  emit(e, ...a) { for (const f of [...(this.m[e] || [])]) f(...a); },
};

export const G = { s: null, playing: false, panel: false, slot: 'auto' };

let rng = Math.random;
export const setRng = f => { rng = f || Math.random; };
export const rnd = () => rng();
export const rand = (a, b) => a + rng() * (b - a);
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = a => a[Math.floor(rng() * a.length)];
export const chance = p => rng() < p;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function weighted(list, w) {
  let t = 0; const ws = list.map((x, i) => { const v = Math.max(0, w(x, i)); t += v; return v; });
  if (t <= 0) return null;
  let r = rng() * t;
  for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r < 0) return list[i]; }
  return list[list.length - 1];
}
export function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export const SAVE_VERSION = 1;
export function newState(shop = 'Kedai Arkana', opt = {}) {
  return {
    v: SAVE_VERSION, shop, id: Date.now().toString(36),
    money: 250000, rep: 0, day: 1, min: 480, open: false, speed: 1,
    cards: { 'baraku~n': 1, 'tetesa~n': 1, 'tunasku~n': 1 },
    packs: {}, mats: { paper: 12, ink: 12, foil: 1 },
    customs: [], shelf: Array(6).fill(null),
    trend: { api: 1, air: 1, rimba: 1, petir: 1, batu: 1, angin: 1, bayang: 1, cahaya: 1 },
    sat: {}, seen: { baraku: 1, tetesa: 1, tunasku: 1 },
    up: { rak: 1, bengkel: 1, kasir: 0, dekor: 0, arena: 0 },
    deck: ['baraku~n', 'tetesa~n', 'tunasku~n'],
    orders: [], orderId: 1, rel: {}, duelDay: {}, joined: {},
    stats: { sold: 0, made: 0, packs: 0, wins: 0, losses: 0, revenue: 0, orders: 0, cups: 0 },
    today: freshToday(), history: [], log: [],
    tut: opt.tutorial === false ? -1 : 0,
    playSec: 0,
  };
}
export const freshToday = () => ({ income: 0, expense: 0, served: 0, visitors: 0, lost: 0, best: null, repStart: null });
