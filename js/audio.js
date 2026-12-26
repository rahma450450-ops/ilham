// Modul audio: semua bunyi dan musik disintesis langsung dengan WebAudio, tanpa berkas rekaman.
import { CFG } from './storage.js';
import { bus } from './state.js';

let ac = null, mus = null, sfx = null, timer = 0, nextT = 0, step = 0, mode = 'pagi', noiseBuf = null;
export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try {
    ac = new AC(); const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    mus = ac.createGain(); sfx = ac.createGain(); mus.connect(comp); sfx.connect(comp); vol();
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextT = ac.currentTime + 0.1; timer = setInterval(schedule, 120);
  } catch { ac = null; }
}
export function vol() { if (!ac) return; mus.gain.setTargetAtTime((CFG.music / 100) ** 1.6 * 0.5, ac.currentTime, 0.05); sfx.gain.setTargetAtTime((CFG.sfx / 100) ** 1.4 * 0.9, ac.currentTime, 0.02); }
export const setMode = m => { mode = m; };
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); });

function tone(f, t, d, { type = 'sine', g = 0.2, to = sfx, slide = 0, a = 0.005 } = {}) {
  const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + d);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(v); v.connect(to); o.start(t); o.stop(t + d + 0.03);
}
function noise(t, d, { g = 0.2, f = 1500, q = 0.8, type = 'bandpass', slide = 0, to = sfx } = {}) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.setValueAtTime(f, t); if (slide) b.frequency.exponentialRampToValueAtTime(slide, t + d); b.Q.value = q;
  v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(b); b.connect(v); v.connect(to); s.start(t); s.stop(t + d + 0.02);
}
// Bunyi bilah mirip gambang: nada dasar + harmonik ke-3,9 yang cepat hilang.
const bar = (f, t, g, to = mus) => { tone(f, t, 0.9, { g, to }); tone(f * 3.93, t, 0.18, { g: g * 0.35, to }); };

const PEL = [293.7, 311.1, 349.2, 440, 466.2, 587.3, 622.3, 698.5, 880]; // laras mirip pelog
const SLE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];
const MODES = {
  pagi: { s: SLE, bpm: 92, bass: [0, 0, 3, 3, 1, 1, 4, 4], d: 0.55, g: 0.12 }, siang: { s: SLE, bpm: 100, bass: [0, 3, 1, 4, 0, 3, 2, 4], d: 0.62, g: 0.12 },
  sore: { s: PEL, bpm: 84, bass: [0, 0, 2, 2, 3, 3, 0, 0], d: 0.5, g: 0.12 }, malam: { s: PEL, bpm: 72, bass: [0, 0, 3, 3, 2, 2, 1, 1], d: 0.42, g: 0.11 },
  duel: { s: PEL, bpm: 138, bass: [0, 0, 0, 2, 0, 0, 3, 2], d: 0.7, g: 0.11, drum: 1 },
};
let mel = 4;
function schedule() {
  if (!ac || ac.state !== 'running') return;
  if (nextT < ac.currentTime - 0.5) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.35) {
    const m = MODES[mode] || MODES.pagi, beat = 30 / m.bpm, i = step % 32;
    if (CFG.music > 0) {
      if (i % 4 === 0) { const b = m.s[m.bass[i / 4]] / 2; tone(b, nextT, beat * 3.6, { type: 'triangle', g: 0.2, to: mus, a: 0.02 }); if (i % 16 === 0) tone(b / 2, nextT, 3, { g: 0.22, to: mus, a: 0.03 }); }
      if (Math.random() < m.d * (i % 2 ? 0.65 : 1)) { mel = Math.max(0, Math.min(8, mel + Math.floor(Math.random() * 5) - 2)); bar(m.s[mel], nextT, m.g * (0.7 + Math.random() * 0.4)); if (Math.random() < 0.15) bar(m.s[Math.max(0, mel - 2)], nextT + beat / 2, m.g * 0.6); }
      if (m.drum ? i % 4 === 0 || i % 8 === 6 : i % 8 === 4) tone(m.drum ? 110 : 160, nextT, 0.16, { g: m.drum ? 0.3 : 0.1, slide: 55, to: mus });
      if (i % 2 === 1) noise(nextT, 0.05, { g: m.drum ? 0.06 : 0.025, f: 6500, to: mus });
    }
    step++; nextT += beat;
  }
}
const FX = {
  tap: t => tone(520, t, 0.07, { type: 'triangle', g: 0.16, slide: 700 }),
  back: t => tone(480, t, 0.08, { type: 'triangle', g: 0.14, slide: 300 }),
  coin: t => { tone(988, t, 0.09, { type: 'square', g: 0.07 }); tone(1319, t + 0.07, 0.28, { type: 'square', g: 0.07 }); tone(2637, t + 0.07, 0.2, { g: 0.06 }); },
  spend: t => { noise(t, 0.09, { g: 0.14, f: 2400 }); tone(330, t + 0.03, 0.12, { type: 'triangle', g: 0.13, slide: 240 }); },
  bell: t => { for (const [f, d] of [[1568, 0], [2093, 0.11]]) { tone(f, t + d, 0.7, { g: 0.08 }); tone(f * 2.76, t + d, 0.3, { g: 0.03 }); } },
  flip: t => noise(t, 0.12, { g: 0.24, f: 1200, slide: 4200 }),
  rip: t => { for (let i = 0; i < 7; i++) noise(t + i * 0.035, 0.06, { g: 0.24, f: 2600 + i * 300, q: 1.4 }); },
  print: t => { for (let i = 0; i < 6; i++) { tone(150, t + i * 0.11, 0.06, { type: 'square', g: 0.06 }); noise(t + i * 0.11 + 0.03, 0.06, { g: 0.12, f: 3400 }); } },
  rare: t => [523, 659, 784, 1047, 1319].forEach((f, i) => bar(f, t + i * 0.07, 0.17, sfx)),
  good: t => [523, 659, 784].forEach((f, i) => bar(f, t + i * 0.09, 0.18, sfx)),
  bad: t => { tone(240, t, 0.18, { type: 'sawtooth', g: 0.07, slide: 170 }); tone(180, t + 0.14, 0.26, { type: 'sawtooth', g: 0.07, slide: 110 }); },
  hit: t => { noise(t, 0.14, { g: 0.42, f: 700, slide: 180, q: 0.6 }); tone(140, t, 0.16, { g: 0.34, slide: 50 }); },
  crit: t => { FX.hit(t); noise(t, 0.3, { g: 0.24, f: 3500, slide: 500 }); tone(900, t, 0.2, { type: 'square', g: 0.05, slide: 200 }); },
  magic: t => { for (let i = 0; i < 5; i++) tone(500 + i * 170, t + i * 0.045, 0.2, { type: 'triangle', g: 0.09 }); },
  heal: t => [660, 880, 1100].forEach((f, i) => tone(f, t + i * 0.08, 0.3, { g: 0.1 })),
  guard: t => { tone(420, t, 0.22, { type: 'triangle', g: 0.18 }); tone(1260, t, 0.16, { g: 0.07 }); },
  ko: t => { tone(320, t, 0.55, { type: 'sawtooth', g: 0.1, slide: 45 }); noise(t + 0.3, 0.3, { g: 0.2, f: 300 }); },
  win: t => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => bar(f, t + i * 0.12, 0.2, sfx)),
  lose: t => [392, 349, 311, 233].forEach((f, i) => tone(f, t + i * 0.2, 0.4, { type: 'triangle', g: 0.16 })),
  level: t => [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { bar(f, t + i * 0.08, 0.17, sfx); }),
};
export function play(n) { if (!ac || ac.state !== 'running' || !CFG.sfx) return; FX[n]?.(ac.currentTime + 0.005); }
bus.on('cfg', vol);
