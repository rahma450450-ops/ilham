// Modul waktu: jam toko 08.00-22.00, fase hari, buka/tutup.
import { G, bus } from './state.js';
import { closeDay } from './economy.js';
import { NPC, sendHome, updateNpcs } from './npc.js';

export const OPEN = 480, CLOSE = 1320, MIN_PER_SEC = 3.2;
export const phase = m => m < 660 ? 'pagi' : m < 960 ? 'siang' : m < 1110 ? 'sore' : 'malam';
export const PHASE_N = { pagi: 'Pagi', siang: 'Siang', sore: 'Sore', malam: 'Malam' };
export const clock = m => String(Math.floor(m / 60)).padStart(2, '0') + '.' + String(Math.floor(m % 60)).padStart(2, '0');

let closing = false, lastPhase = '';
export const isClosing = () => closing;
export function resetTime() { closing = false; lastPhase = ''; }
export function openShop() { const s = G.s; if (s.open || closing) return; s.open = true; s.today.repStart ??= s.rep; lastPhase = phase(s.min); bus.emit('open'); }
export function closeShop() { const s = G.s; if (!s.open) return; s.open = false; closing = true; sendHome(); bus.emit('closing'); }
// Kegiatan seperti mencetak dan duel memakan waktu hanya saat toko buka.
export function spend(min) { const s = G.s; if (s.open) s.min = Math.min(CLOSE - 1, s.min + min); }

export function tick(dt) {
  const s = G.s; if (!s) return;
  const k = dt * (s.speed || 1);
  if (s.open) {
    s.min += k * MIN_PER_SEC;
    const p = phase(s.min); if (p !== lastPhase) { lastPhase = p; bus.emit('phase', p); }
    if (s.min >= CLOSE) { s.min = CLOSE; closeShop(); }
  }
  updateNpcs(k);
  if (closing && !NPC.list.length) { closing = false; closeDay(); }
}
