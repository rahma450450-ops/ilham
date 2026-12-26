// Tutorial singkat: tiap langkah maju hanya bila pemain benar-benar melakukan aksinya.
import { G, bus } from './state.js';
import { spawn, NPC } from './npc.js';
import { money } from './economy.js';
import { $, esc, current, modalOpen } from './ui.js';
import { play } from './audio.js';

const STEPS = [
  { t: s => `Selamat datang di ${esc(s.shop)}! Dalam beberapa langkah kamu akan membuat kartu, membeli paket, memasang harga, dan melayani pelanggan.`, btn: 'Mulai' },
  { t: 'Buat kartu pertamamu. Ketuk Bengkel.', hi: '[data-a="panel:bengkel"]', ev: 'panel', ok: id => id === 'bengkel' },
  { t: 'Pilih wujud dan warna, beri nama, lalu ketuk Cetak kartu di bagian bawah.', hi: '#cetak,#d-name', ev: 'design', panel: 'bengkel' },
  { t: 'Hebat! Sekarang beli Paket Rintis di Pemasok.', hi: '[data-a="panel:pemasok"],.beli[data-a^="buy:rintis"]', ev: 'buypack', wait: 1 },
  { t: 'Buka paketnya dan balik kelima kartunya.', hi: '.buka,#rip,[data-a="all"]', ev: 'packdone' },
  { t: 'Pasang harga. Buka Rak, ketuk petak kosong, pilih kartu buatanmu, atur harga, lalu ketuk Pajang.', hi: '#pkdone,[data-a="panel:rak"],.slot.e,#pajang', ev: 'placed' },
  { t: 'Barang sudah terpajang. Tutup panel ini, lalu ketuk Buka toko.', hi: '.sheet>header .x,#open', ev: 'open' },
  { t: 'Pelanggan pertama datang. Tunggu ia sampai di kasir, lalu ketuk Layani dan terima pembayarannya.', hi: '#serve,[data-a="sell"]', ev: 'sold' },
  { t: 'Transaksi pertamamu berhasil! Ini Rp 25.000 modal tambahan. Coba juga Duel, dan cek Acara karena turnamen digelar tiap Sabtu.', btn: 'Selesai' },
];
let off = null, last = null, tick = 0;
export const tutOn = () => G.s && G.s.tut >= 0 && G.s.tut < STEPS.length;
export function startTutorial() { stopListen(); if (tutOn()) enter(); else hide(); }
const stopListen = () => { off?.(); off = null; G.scripted = false; };
function hide() { $('#coach').hidden = true; document.body.classList.remove('coached'); clearHl(); }
const clearHl = () => { document.querySelectorAll('.hl').forEach(e => e.classList.remove('hl')); last = null; };
function enter() {
  const s = G.s, st = STEPS[s.tut]; $('#coach').hidden = false; document.body.classList.add('coached');
  $('#coach').innerHTML = `<p>${typeof st.t === 'function' ? st.t(s) : st.t}</p>${st.btn ? `<button class="b" data-a="tutnext">${st.btn}</button>` : ''}${s.tut < STEPS.length - 1 ? '<button class="b" data-a="tutskip">Lewati</button>' : ''}`; tick = 1;
  if (s.tut >= 6 && s.tut < 8) G.scripted = true; if (s.tut === 7 && !s.open) { s.tut = 6; return enter(); }
  if (st.ev) off = bus.on(st.ev, x => { if (st.ok && !st.ok(x)) return; next(); });
}
export function next() { const s = G.s; if (!tutOn()) return; stopListen(); clearHl(); s.tut++; play('good'); if (s.tut >= STEPS.length) { s.tut = -1; money(25000, 'Modal tambahan dari Bu Ratna', 'lain'); hide(); bus.emit('tutdone'); } else enter(); }
export function skip() { stopListen(); G.s.tut = -1; hide(); bus.emit('tutdone'); }
export function updateTutorial(dt) {
  if (!tutOn()) return; const s = G.s, c = $('#coach');
  if (s.tut === 7 && s.open && !NPC.list.length && s.shelf.some(Boolean)) { const n = spawn({ kind: 'buy', name: 'Bu Ratna' }); if (n) { n.tol = 9; n.budget = 1e9; n.pat = n.pat0 = 1e6; } }
  if ((tick += dt) < 0.25) return; tick = 0; { const inn = !!current() || modalOpen(); c.classList.toggle('low', inn); c.classList.toggle('hi', !inn); } c.hidden = !!G.duel;
  const list = (STEPS[s.tut].hi || '').split(',').filter(Boolean); let el = null;
  for (const q of list) for (const e of document.querySelectorAll(q)) { if (e.disabled || !e.offsetParent) continue; const inM = e.closest('#modal'), inP = e.closest('#panel'); if (modalOpen() ? inM : current() ? inP : true) { el = e; break; } }
  if (el !== last) { clearHl(); last = el; el?.classList.add('hl'); }
}
