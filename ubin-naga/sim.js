// Simulasi RTP: node sim.js [jumlah_putaran]
const S = require('./assets/logic.js');
let seed = 12345;
const rng = () => { // mulberry32
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const N = +process.argv[2] || 2000000, BET = 1000;
let paid = 0, base = 0, bonus = 0, hits = 0, triggers = 0;
for (let i = 0; i < N; i++) {
  paid += BET;
  const r = S.spin(BET, false, rng);
  base += r.total; if (r.total) hits++;
  let left = r.freeSpins; if (left) triggers++;
  let guard = 0;
  while (left > 0 && guard++ < 500) {
    const f = S.spin(BET, true, rng);
    bonus += f.total; left += f.freeSpins - 1;
  }
}
console.log(`RTP ${(100 * (base + bonus) / paid).toFixed(2)}% (dasar ${(100 * base / paid).toFixed(2)}, bonus ${(100 * bonus / paid).toFixed(2)}), ` +
  `menang ${(100 * hits / N).toFixed(1)}%, free spin 1:${(N / triggers).toFixed(0)}`);
