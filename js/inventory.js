// Modul inventaris: kartu, paket, bahan, petak rak, dan dek.
import { G, bus } from './state.js';
import { PACKS, makeKey, parseKey, defOf, cardName, rollPack, makeCustom, powerOf } from './cards.js';
import { demand } from './npc.js';
import { MATS, PRINT, money, canPay, marketPrice, packCost, priceOf, nice, repLevel, rep } from './economy.js';

export const SLOT_CAP = { card: 5, pack: 8 };
export const count = key => G.s.cards[key] || 0;
export function addCard(key, n = 1) {
  const s = G.s, { cid } = parseKey(key);
  s.cards[key] = (s.cards[key] || 0) + n;
  const fresh = !s.seen[cid]; s.seen[cid] ??= s.day;
  bus.emit('stock'); return fresh;
}
export function takeCard(key, n = 1) {
  if (count(key) < n) return false;
  G.s.cards[key] -= n; if (!G.s.cards[key]) delete G.s.cards[key];
  bus.emit('stock'); return true;
}
export const cardKeys = () => Object.keys(G.s.cards).filter(k => defOf(k));
export const stockCount = () => G.s.shelf.reduce((a, x) => a + (x ? x.qty : 0), 0);
export const bagCount = () => Object.values(G.s.cards).reduce((a, b) => a + b, 0);

// ---------- Pemasok ----------
export function buyPack(pid, n = 1) {
  const c = packCost(pid) * n;
  if (repLevel() < PACKS[pid].lvl || !canPay(c)) return false;
  money(-c, `Beli ${n} ${PACKS[pid].n}`, 'beli'); G.s.packs[pid] = (G.s.packs[pid] || 0) + n;
  bus.emit('stock'); bus.emit('buypack', pid, n); return true;
}
export function buyMat(m, n) {
  const c = MATS[m][1] * n; if (!canPay(c)) return false;
  money(-c, `Beli ${n} ${MATS[m][0].toLowerCase()}`, 'beli'); G.s.mats[m] += n; bus.emit('stock'); return true;
}
export function openPack(pid) {
  if (!G.s.packs[pid]) return null;
  if (!--G.s.packs[pid]) delete G.s.packs[pid];
  const out = rollPack(pid).map(key => ({ key, fresh: addCard(key) }));
  G.s.stats.packs++; bus.emit('stock'); bus.emit('openpack', pid, out); return out;
}
export function sellBulk(key, n = 1) { // jual cepat ke pengepul, setengah harga pasar
  const p = nice(marketPrice(key) * 0.5) * n; if (!takeCard(key, n)) return 0;
  money(p, `Pengepul: ${n} ${cardName(key)}`, 'jual'); return p;
}

// ---------- Mencetak ----------
export function printCost(tier, n, fin) {
  const p = PRINT[tier]; return { paper: p.paper * n, ink: p.ink * n * (fin === 'h' ? 2 : 1), foil: fin === 'f' ? n : fin === 'h' ? n * 3 : 0 };
}
export const hasMats = c => ['paper', 'ink', 'foil'].every(m => G.s.mats[m] >= c[m]);
export function printCards(cid, n, fin) {
  const d = defOf(makeKey(cid)), c = printCost(d.tier, n, fin);
  if (!d.custom || !hasMats(c) || d.printed + n > PRINT[d.tier].max) return false;
  for (const m in c) G.s.mats[m] -= c[m];
  d.printed += n; addCard(makeKey(cid, fin), n);
  G.s.stats.made += n; bus.emit('print', cid, n, fin); return true;
}
export function createDesign(d, n, fin) {
  const p = PRINT[d.tier], c = printCost(d.tier, n, fin);
  if (d.tier >= G.s.up.bengkel || !canPay(p.design) || !hasMats(c)) return null;
  const def = makeCustom(d); G.s.customs.push(def);
  money(-p.design, 'Biaya rancang ' + def.name, 'cetak');
  printCards(def.id, n, fin); rep(1 + d.tier); bus.emit('design', def); return def;
}

// ---------- Rak ----------
export function placeOnShelf(i, kind, key, qty, price) {
  const s = G.s, cur = s.shelf[i];
  if (cur) clearSlot(i);
  const have = kind === 'card' ? count(key) : s.packs[key] || 0;
  qty = Math.min(qty, have, SLOT_CAP[kind]); if (qty < 1) return false;
  if (kind === 'card') takeCard(key, qty); else { s.packs[key] -= qty; if (!s.packs[key]) delete s.packs[key]; }
  s.shelf[i] = { kind, key, qty, price: price || priceOf({ kind, key }) };
  bus.emit('stock'); bus.emit('shelf', i); return true;
}
export function clearSlot(i) {
  const s = G.s, x = s.shelf[i]; if (!x) return;
  if (x.kind === 'card') addCard(x.key, x.qty); else s.packs[x.key] = (s.packs[x.key] || 0) + x.qty;
  s.shelf[i] = null; bus.emit('stock'); bus.emit('shelf', i);
}
export function setPrice(i, p) { const x = G.s.shelf[i]; if (!x) return; x.price = Math.max(100, Math.round(p / 100) * 100); bus.emit('shelf', i); bus.emit('price', i); }
export const itemName = x => x.kind === 'pack' ? PACKS[x.key].n : cardName(x.key);
// Isi petak kosong otomatis: dahulukan barang yang paling mungkin laku dan bernilai (dek tidak disentuh).
export function autoFill() {
  const s = G.s; let n = 0;
  const cands = [...Object.keys(s.packs).map(k => ['pack', k, s.packs[k], priceOf({ kind: 'pack', key: k })]),
    ...cardKeys().map(k => ['card', k, count(k) - s.deck.filter(d => d === k).length, marketPrice(k)])].filter(c => c[2] > 0).map(c => [...c, demand(c[0], c[1], c[3]) * Math.pow(c[3], 0.45)]).sort((a, b) => b[4] - a[4]);
  for (let i = 0; i < s.shelf.length; i++) {
    const x = s.shelf[i];
    if (x && x.qty < SLOT_CAP[x.kind]) { // tambah stok barang sejenis
      const c = cands.find(c => c[0] === x.kind && c[1] === x.key && c[2] > 0); if (!c) continue;
      const q = Math.min(c[2], SLOT_CAP[x.kind] - x.qty); c[2] -= q; n += q;
      if (x.kind === 'card') takeCard(x.key, q); else { s.packs[x.key] -= q; if (!s.packs[x.key]) delete s.packs[x.key]; }
      x.qty += q; bus.emit('shelf', i);
    }
  }
  for (let i = 0; i < s.shelf.length; i++) {
    if (s.shelf[i]) continue;
    const c = cands.find(c => c[2] > 0 && !s.shelf.some(x => x && x.key === c[1])); if (!c) break;
    const q = Math.min(c[2], SLOT_CAP[c[0]]); if (placeOnShelf(i, c[0], c[1], q)) { c[2] -= q; n += q; }
  }
  bus.emit('stock'); return n;
}

// ---------- Dek ----------
export const deckReady = () => { const u = {}; return G.s.deck.length === 3 && G.s.deck.every(k => k && defOf(k) && (u[k] = (u[k] || 0) + 1) <= count(k)); };
export function autoDeck() {
  const best = cardKeys().sort((a, b) => powerOf(b) - powerOf(a)); const d = []; const ids = new Set();
  for (const k of best) { const { cid } = parseKey(k); if (ids.has(cid)) continue; ids.add(cid); d.push(k); if (d.length === 3) break; }
  G.s.deck = [d[0] || null, d[1] || null, d[2] || null]; bus.emit('stock');
}
