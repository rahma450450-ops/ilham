// Animasi skeleton kanonik 21 tulang -> baris matriks 3x4 untuk tekstur tulang.
export const NB = 21, BW = 72; // lebar tekstur tulang (63 texel matriks + 9 data luka)
const PAR = [-1, 0, 1, 2, 3, 4, 5, 3, 7, 8, 9, 3, 11, 12, 13, 0, 15, 16, 0, 18, 19];
export const BI = Object.fromEntries(['hips', 'spine', 'chest', 'upper', 'neck', 'head', 'jaw', 'lClav', 'lArm', 'lFore', 'lHand', 'rClav', 'rArm', 'rFore', 'rHand', 'lThigh', 'lCalf', 'lFoot', 'rThigh', 'rCalf', 'rFoot'].map((b, i) => [b, i]));
const K = 1 / 32767;
export class Pose {
  constructor() { this.q = new Float32Array(NB * 4); this.h = new Float32Array(3); this.g = new Float32Array(NB * 4); this.p = new Float32Array(NB * 3); this.w = 0; }
  reset() { this.q.fill(0); this.h.fill(0); this.w = 0; }
  // campur klip c pada waktu t dengan bobot w. mask: Float32Array bobot per tulang (opsional)
  add(c, t, w, mask) {
    if (w <= 0) return; const n = c.n; let f = t * c.fps, a, b; if (c.loop) { f = ((f % n) + n) % n; a = f | 0; b = a + 1 === n ? 0 : a + 1; } else { f = Math.min(Math.max(f, 0), n - 1.001); a = f | 0; b = a + 1; } const u = (f - a) * K, v = K - u, Q = c.Q, q = this.q, W0 = this.w;
    for (let i = 0; i < NB; i++) { const ww = mask ? w * mask[i] : w; if (ww <= 0) continue; const o = (i * n + a) * 4, p = (i * n + b) * 4, s = Q[o] * Q[p] + Q[o + 1] * Q[p + 1] + Q[o + 2] * Q[p + 2] + Q[o + 3] * Q[p + 3] < 0 ? -u : u, x = Q[o] * v + Q[p] * s, y = Q[o + 1] * v + Q[p + 1] * s, z = Q[o + 2] * v + Q[p + 2] * s, r = Q[o + 3] * v + Q[p + 3] * s, k = i * 4;
      if (mask) { const d = q[k] * x + q[k + 1] * y + q[k + 2] * z + q[k + 3] * r < 0 ? -ww : ww, e = 1 - ww; q[k] = q[k] * e + x * d; q[k + 1] = q[k + 1] * e + y * d; q[k + 2] = q[k + 2] * e + z * d; q[k + 3] = q[k + 3] * e + r * d; }
      else { const d = q[k] * x + q[k + 1] * y + q[k + 2] * z + q[k + 3] * r < 0 ? -ww : ww; q[k] += x * d; q[k + 1] += y * d; q[k + 2] += z * d; q[k + 3] += r * d; } }
    if (!mask || mask[0] > 0) { const e = (f - a), H = c.H, ww = mask ? w * mask[0] : w; for (let k = 0; k < 3; k++) { const h = (H[a * 4 + k] * (1 - e) + H[b * 4 + k] * e) / 8192; this.h[k] = mask ? this.h[k] * (1 - ww) + h * ww : this.h[k] + h * ww; } } if (!mask) this.w = W0 + w;
  }
  // putaran tambahan di ruang induk tulang (quaternion)
  pre(i, x, y, z, w) { const q = this.q, k = i * 4, a = q[k], b = q[k + 1], c = q[k + 2], d = q[k + 3]; q[k] = w * a + x * d + y * c - z * b; q[k + 1] = w * b - x * c + y * d + z * a; q[k + 2] = w * c + x * b - y * a + z * d; q[k + 3] = w * d - x * a - y * b - z * c; }
  rx(i, a) { this.pre(i, Math.sin(a / 2), 0, 0, Math.cos(a / 2)); } ry(i, a) { this.pre(i, 0, Math.sin(a / 2), 0, Math.cos(a / 2)); } rz(i, a) { this.pre(i, 0, 0, Math.sin(a / 2), Math.cos(a / 2)); }
  // FK. off: offset T-pose, hip: tinggi pinggul
  fk(off, hip) {
    const { q, g, p, h } = this; for (let i = 0; i < NB; i++) { const k = i * 4, l = 1 / (Math.hypot(q[k], q[k + 1], q[k + 2], q[k + 3]) || 1), x = q[k] * l, y = q[k + 1] * l, z = q[k + 2] * l, w = q[k + 3] * l, r = PAR[i];
      if (r < 0) { g[0] = x; g[1] = y; g[2] = z; g[3] = w; p[0] = h[0] * hip; p[1] = h[1] * hip; p[2] = h[2] * hip; continue; }
      const m = r * 4, a = g[m], b = g[m + 1], c = g[m + 2], d = g[m + 3]; g[k] = d * x + a * w + b * z - c * y; g[k + 1] = d * y - a * z + b * w + c * x; g[k + 2] = d * z + a * y - b * x + c * w; g[k + 3] = d * w - a * x - b * y - c * z;
      const ox = off[i * 3], oy = off[i * 3 + 1], oz = off[i * 3 + 2], tx = 2 * (b * oz - c * oy), ty = 2 * (c * ox - a * oz), tz = 2 * (a * oy - b * ox); p[i * 3] = p[r * 3] + ox + d * tx + b * tz - c * ty; p[i * 3 + 1] = p[r * 3 + 1] + oy + d * ty + c * tx - a * tz; p[i * 3 + 2] = p[r * 3 + 2] + oz + d * tz + a * ty - b * tx; }
  }
  // tulis matriks skin ke out mulai offset o (float). dunia: posisi, putaran quaternion R, skala s
  write(ch, out, o, px, py, pz, R, s) {
    const { g, p } = this, A = ch.A, B = ch.P, ra = R[0], rb = R[1], rc = R[2], rd = R[3];
    for (let i = 0; i < NB; i++) { const k = i * 4, a = g[k], b = g[k + 1], c = g[k + 2], d = g[k + 3], x = A[k], y = A[k + 1], z = A[k + 2], w = A[k + 3]; const e = d * x + a * w + b * z - c * y, f = d * y - a * z + b * w + c * x, h = d * z + a * y - b * x + c * w, j = d * w - a * x - b * y - c * z;
      const X = rd * e + ra * j + rb * h - rc * f, Y = rd * f - ra * h + rb * j + rc * e, Z = rd * h + ra * f - rb * e + rc * j, W = rd * j - ra * e - rb * f - rc * h;
      const m0 = (1 - 2 * (Y * Y + Z * Z)) * s, m1 = 2 * (X * Y + Z * W) * s, m2 = 2 * (X * Z - Y * W) * s, m3 = 2 * (X * Y - Z * W) * s, m4 = (1 - 2 * (X * X + Z * Z)) * s, m5 = 2 * (Y * Z + X * W) * s, m6 = 2 * (X * Z + Y * W) * s, m7 = 2 * (Y * Z - X * W) * s, m8 = (1 - 2 * (X * X + Y * Y)) * s;
      const u = p[i * 3], v = p[i * 3 + 1], t = p[i * 3 + 2], tx = 2 * (rb * t - rc * v), ty = 2 * (rc * u - ra * t), tz = 2 * (ra * v - rb * u), wx = (u + rd * tx + rb * tz - rc * ty) * s + px, wy = (v + rd * ty + rc * tx - ra * tz) * s + py, wz = (t + rd * tz + ra * ty - rb * tx) * s + pz, bx = B[i * 3], by = B[i * 3 + 1], bz = B[i * 3 + 2], q = o + i * 12;
      out[q] = m0; out[q + 1] = m3; out[q + 2] = m6; out[q + 3] = wx - (m0 * bx + m3 * by + m6 * bz); out[q + 4] = m1; out[q + 5] = m4; out[q + 6] = m7; out[q + 7] = wy - (m1 * bx + m4 * by + m7 * bz); out[q + 8] = m2; out[q + 9] = m5; out[q + 10] = m8; out[q + 11] = wz - (m2 * bx + m5 * by + m8 * bz); }
  }
}
