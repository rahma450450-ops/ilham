// Model orang pertama: lengan + senjata, matriks sendi per bingkai (T + Q) -> tekstur tulang.
import { pack, mesh, inst, dec, layers } from './assets.js';
const K = 1 / 32767;
export async function loadFps(size = 1024) {
  const C = await pack('fps'), T = await layers('fp/', C.tex, size, { conc: 4 }), arms = C.arms.map(g => { const m = mesh(C.bin, g); return { m, v: inst(m, []) }; }), W = {};
  for (const w of C.w) { const n = w.nj * w.nf, g = w.geo && mesh(C.bin, w.geo); W[w.name] = { ...w, P: new Int16Array(dec(C.bin, w.P, n, 8).buffer), Q: new Int16Array(dec(C.bin, w.Q, n, 8).buffer), arm: arms[w.arm], gun: g && { m: g, v: inst(g, []) } }; }
  return { W, T };
}
// tulis pose bingkai-f (pecahan) ke out (12 float per sendi). mix: pose kedua untuk peralihan
export function fpsPose(w, f, out, f2 = 0, k = 0) {
  const { nj, nf, P, Q } = w, R = w.r * K, smp = (j, f, o) => { f = Math.min(Math.max(f, 0), nf - 1.0001); const a = f | 0, u = f - a, v = 1 - u, A = (j * nf + a) * 4, B = A + 4; for (let i = 0; i < 3; i++) o[i] = (P[A + i] * v + P[B + i] * u) * R; const d = Q[A] * Q[B] + Q[A + 1] * Q[B + 1] + Q[A + 2] * Q[B + 2] + Q[A + 3] * Q[B + 3] < 0 ? -u : u; for (let i = 0; i < 4; i++) o[3 + i] = Q[A + i] * v + Q[B + i] * d; };
  for (let j = 0; j < nj; j++) { smp(j, f, X); if (k > 0) { smp(j, f2, Y); const d = X[3] * Y[3] + X[4] * Y[4] + X[5] * Y[5] + X[6] * Y[6] < 0 ? -k : k; for (let i = 0; i < 3; i++) X[i] += (Y[i] - X[i]) * k; for (let i = 3; i < 7; i++) X[i] = X[i] * (1 - k) + Y[i] * d; }
    const l = 1 / (Math.hypot(X[3], X[4], X[5], X[6]) || 1), x = X[3] * l, y = X[4] * l, z = X[5] * l, q = X[6] * l, o = j * 12; out[o] = 1 - 2 * (y * y + z * z); out[o + 1] = 2 * (x * y - z * q); out[o + 2] = 2 * (x * z + y * q); out[o + 3] = X[0]; out[o + 4] = 2 * (x * y + z * q); out[o + 5] = 1 - 2 * (x * x + z * z); out[o + 6] = 2 * (y * z - x * q); out[o + 7] = X[1]; out[o + 8] = 2 * (x * z - y * q); out[o + 9] = 2 * (y * z + x * q); out[o + 10] = 1 - 2 * (x * x + y * y); out[o + 11] = X[2]; }
  return out;
}
const X = new Float64Array(7), Y = new Float64Array(7);
