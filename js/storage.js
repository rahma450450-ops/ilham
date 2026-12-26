// Modul penyimpanan: IndexedDB, cadangan localStorage, lalu memori bila keduanya diblokir.
import { G, bus, SAVE_VERSION, newState } from './state.js';

import { ELEMENTS, TIERS, FLAWS, BODIES, ACCS, EYES, PATTERNS, STAT_LIM, FINISH, CHARACTERS, PACKS } from './cards.js';

const DB = 'kedai-kartu', LS = 'kedai-kartu:';
export const SLOTS = ['auto', '1', '2', '3'];
export const slotName = s => s === 'auto' ? 'Autosave' : 'Slot ' + s;
let db = null, mode = 'memori'; const mem = {};
export const storageMode = () => mode;

const lsOk = () => { try { localStorage.setItem(LS + 't', '1'); localStorage.removeItem(LS + 't'); return true; } catch { return false; } };
export async function initStorage() {
  try {
    db = await Promise.race([new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('save'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(); }), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 2500))]);
    mode = 'IndexedDB';
  } catch { db = null; mode = lsOk() ? 'localStorage' : 'memori'; }
}
const tx = (m, f) => new Promise((ok, no) => { const t = db.transaction('save', m), r = f(t.objectStore('save')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); });
async function put(k, v) { if (db) return tx('readwrite', s => s.put(v, k)); if (mode === 'localStorage') localStorage.setItem(LS + k, JSON.stringify(v)); else mem[k] = JSON.stringify(v); }
async function get(k) { if (db) return tx('readonly', s => s.get(k)); const x = mode === 'localStorage' ? localStorage.getItem(LS + k) : mem[k]; return x ? JSON.parse(x) : undefined; }
async function del(k) { if (db) return tx('readwrite', s => s.delete(k)); if (mode === 'localStorage') localStorage.removeItem(LS + k); else delete mem[k]; }

export async function save(slot) {
  if (!G.s) return false;
  try { await put(slot, { at: Date.now(), s: JSON.parse(JSON.stringify(G.s)) }); bus.emit('saved', slot); return true; }
  catch (e) { bus.emit('note', 'Gagal menyimpan: ' + (e?.message || 'penyimpanan penuh'), 'bad'); return false; }
}
export const readSlot = async slot => { try { return (await get(slot)) || null; } catch { return null; } };
export const removeSlot = slot => del(slot);
export async function listSlots() { const o = {}; for (const s of SLOTS) o[s] = await readSlot(s); return o; }
export async function latest() { const a = Object.entries(await listSlots()).filter(x => x[1]).sort((a, b) => b[1].at - a[1].at)[0]; return a ? { slot: a[0], ...a[1] } : null; }

// Melengkapi simpanan lama dengan kolom baru dan menolak data rusak.
export function migrate(s) {
  if (!s || typeof s !== 'object' || typeof s.money !== 'number' || !s.cards || !Array.isArray(s.shelf) || !Array.isArray(s.customs)) throw new Error('Data simpanan tidak dikenali');
  if (s.v > SAVE_VERSION) throw new Error('Simpanan berasal dari versi game yang lebih baru');
  const base = newState(); for (const k in base) if (!(k in s)) s[k] = base[k];
  for (const k of ['up', 'stats', 'trend', 'mats', 'today']) s[k] = { ...base[k], ...s[k] };
  // Kode simpanan bisa datang dari orang lain, jadi isinya dibersihkan sebelum dipakai.
  const txt = (v, n) => String(v ?? '').slice(0, n), num = (v, d = 0) => Number.isFinite(+v) ? +v : d, col = c => /^#[0-9a-f]{3,6}$/i.test(c) ? c : '#888888';
  s.shop = txt(s.shop, 18) || 'Kedai Arkana'; s.money = num(s.money); s.rep = Math.max(0, num(s.rep)); s.day = Math.max(1, Math.floor(num(s.day, 1))); s.min = Math.min(1320, Math.max(480, num(s.min, 480))); s.speed = [1, 2, 3].includes(s.speed) ? s.speed : 1;
  s.customs = s.customs.filter(c => c && /^karya[\w]+$/.test(c.id) && ELEMENTS[c.el] && ELEMENTS[c.weak] && TIERS[c.tier] && FLAWS[c.flaw] && BODIES[c.body] && c.look && c.ab).map(c => {
    const pat = Object.values(PATTERNS).find(p => JSON.stringify(p[2]) === JSON.stringify(c.ab.fx)) || PATTERNS.hantam;
    return { ...c, no: txt(c.no, 6), name: txt(c.name, 16), title: txt(c.title, 40), lore: txt(c.lore, 120), ...Object.fromEntries(Object.entries(STAT_LIM).map(([k, [a, b]]) => [k, Math.min(b, Math.max(a, num(c[k], a)))])), look: { c: [0, 1, 2].map(i => col(c.look.c?.[i])), eye: EYES[c.look.eye] ? c.look.eye : 'bulat', acc: ACCS[c.look.acc] ? c.look.acc : 'none' }, ab: { n: txt(c.ab.n, 24), cost: pat[1], fx: pat[2] }, q: Math.min(1.45, Math.max(0.75, num(c.q, 1))), printed: num(c.printed) };
  });
  const ok = k => { const i = String(k).lastIndexOf('~'), id = k.slice(0, i); return FINISH[k.slice(i + 1)] && (CHARACTERS.some(c => c.id === id) || s.customs.some(c => c.id === id)); }, cnt = (o, f) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => f(k) && v > 0).map(([k, v]) => [k, Math.floor(num(v))]));
  s.cards = cnt(s.cards, ok); s.packs = cnt(s.packs, k => PACKS[k]); s.shelf = s.shelf.map(x => x && num(x.qty) > 0 && num(x.price) > 0 && (x.kind === 'card' ? ok(x.key) : x.kind === 'pack' && PACKS[x.key]) ? { kind: x.kind, key: x.key, qty: Math.floor(+x.qty), price: +x.price } : null);
  for (const k in base.up) s.up[k] = Math.min(5, Math.max(base.up[k], Math.floor(num(s.up[k])))); s.up.rak = Math.min(4, s.up.rak); s.up.kasir = Math.min(1, s.up.kasir); s.up.dekor = Math.min(3, s.up.dekor); s.up.arena = Math.min(2, s.up.arena); s.shelf.length = s.up.rak * 6; for (let i = 0; i < s.shelf.length; i++) s.shelf[i] ??= null;
  for (const o of ['mats', 'stats', 'trend']) for (const k in s[o]) s[o][k] = num(s[o][k], base[o][k] ?? 0);
  s.deck = [0, 1, 2].map(i => (s.deck?.[i] && ok(s.deck[i]) ? s.deck[i] : null)); s.orders = (Array.isArray(s.orders) ? s.orders : []).filter(o => o?.want && (o.want.k === 'cid' ? CHARACTERS.some(c => c.id === o.want.cid) : ELEMENTS[o.want.el]) && Number.isFinite(o.id) && Number.isFinite(o.reward)).slice(0, 5);
  for (const o of s.orders) { o.n = txt(o.n, 20); o.due = num(o.due); if (o.want.k === 'el') o.want.tier = TIERS[o.want.tier] ? o.want.tier : 0; if (!BODIES[o.want.body]) o.want.body = null; }
  s.log = (Array.isArray(s.log) ? s.log : []).slice(0, 80).map(l => ({ d: num(l.d), m: num(l.m), a: num(l.a), n: txt(l.n, 90), k: txt(l.k, 10) })); s.history = (Array.isArray(s.history) ? s.history : []).slice(-30).map(h => ({ ...h, day: num(h.day), income: num(h.income), expense: num(h.expense) }));
  s.v = SAVE_VERSION; return s;
}

const b64 = u => { let r = ''; for (let i = 0; i < u.length; i += 8192) r += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(r); };
export const exportCode = s => 'KKA1.' + b64(new TextEncoder().encode(JSON.stringify(s)));
export function importCode(t) {
  t = t.trim().replace(/\s+/g, ''); if (!t.startsWith('KKA1.')) throw new Error('Kode harus diawali KKA1.');
  let o; try { o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.slice(5)), c => c.charCodeAt(0)))); } catch { throw new Error('Kode rusak atau tidak lengkap'); }
  return migrate(o);
}

// ---------- Pengaturan (terpisah dari simpanan) ----------
export const CFG = { quality: 'sedang', music: 45, sfx: 70, fx: 'penuh', autosave: 'menit' };
export function loadCfg() { try { Object.assign(CFG, JSON.parse(localStorage.getItem(LS + 'cfg') || '{}')); } catch { /* pakai bawaan */ } }
export function saveCfg() { try { localStorage.setItem(LS + 'cfg', JSON.stringify(CFG)); } catch { /* tidak apa-apa */ } bus.emit('cfg'); }
