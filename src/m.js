// Matematika kecil: vektor [x,y,z], quaternion [x,y,z,w], mat4 kolom-mayor.
export const { PI, sin, cos, sqrt, abs, min, max, floor, ceil, round, atan2, hypot, exp, pow, sign, acos } = Math;
export const TAU = PI * 2, DEG = PI / 180;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, sat = x => clamp(x);
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), wrapA = a => a - TAU * round(a / TAU);
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => hypot(a[0], a[1], a[2]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const vlerp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), distXZ = (a, b) => hypot(a[0] - b[0], a[2] - b[2]);
// acak berbenih
export const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return (h ^ (h >>> 16)) >>> 0; };
export const h01 = (a, b, c) => hash(a, b, c) / 4294967296;
export class Rng { constructor(s) { this.s = s >>> 0 || 1; } f() { let t = this.s = (this.s + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } r(a, b) { return a + (b - a) * this.f(); } i(a, b) { return a + floor(this.f() * (b - a + 1)); } pick(a) { return a[floor(this.f() * a.length)]; } ok(p) { return this.f() < p; } }
// quaternion
export const qaxis = (x, y, z, a) => { const s = sin(a / 2); return [x * s, y * s, z * s, cos(a / 2)]; };
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qinv = q => [-q[0], -q[1], -q[2], q[3]], qnorm = q => { const l = hypot(...q) || 1; return q.map(v => v / l); };
export const qrot = (q, v) => { const [x, y, z, w] = q, [a, b, c] = v, tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
export const qlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -t : t, k = 1 - t; return qnorm([a[0] * k + b[0] * s, a[1] * k + b[1] * s, a[2] * k + b[2] * s, a[3] * k + b[3] * s]); };
export const qyxz = (x, y, z) => qmul(qmul(qaxis(0, 1, 0, y), qaxis(1, 0, 0, x)), qaxis(0, 0, 1, z)); // yaw, lalu pitch, lalu roll
// mat4
export const m4 = () => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };
export function mmul(o, a, b) { for (let c = 0; c < 4; c++) { const x = b[c * 4], y = b[c * 4 + 1], z = b[c * 4 + 2], w = b[c * 4 + 3]; for (let r = 0; r < 4; r++) TMP[c * 4 + r] = a[r] * x + a[r + 4] * y + a[r + 8] * z + a[r + 12] * w; } o.set(TMP); return o; }
const TMP = new Float64Array(16);
export function mpersp(o, fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2); o.fill(0); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
export function mortho(o, l, r, b, t, n, f) { o.fill(0); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o; }
export function mtrs(o, p, q, s = 1) { const [x, y, z, w] = q, sx = s[0] ?? s, sy = s[1] ?? s, sz = s[2] ?? s; o[0] = (1 - 2 * (y * y + z * z)) * sx; o[1] = 2 * (x * y + z * w) * sx; o[2] = 2 * (x * z - y * w) * sx; o[3] = 0; o[4] = 2 * (x * y - z * w) * sy; o[5] = (1 - 2 * (x * x + z * z)) * sy; o[6] = 2 * (y * z + x * w) * sy; o[7] = 0; o[8] = 2 * (x * z + y * w) * sz; o[9] = 2 * (y * z - x * w) * sz; o[10] = (1 - 2 * (x * x + y * y)) * sz; o[11] = 0; o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1; return o; }
export function mview(o, p, q) { return minv(o, mtrs(o, p, q)); }
export function mlook(o, e, dir, up = [0, 1, 0]) { const z = norm(mul(dir, -1)), x = norm(cross(up, z)), y = cross(z, x); o[0] = x[0]; o[1] = y[0]; o[2] = z[0]; o[3] = 0; o[4] = x[1]; o[5] = y[1]; o[6] = z[1]; o[7] = 0; o[8] = x[2]; o[9] = y[2]; o[10] = z[2]; o[11] = 0; o[12] = -dot(x, e); o[13] = -dot(y, e); o[14] = -dot(z, e); o[15] = 1; return o; }
export function minv(o, m) { const [a, b, c, d, e, f, g, h, i, j, k, l, n, p, q, r] = m, A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g, G = i * p - j * n, H = i * q - k * n, I = i * r - l * n, J = j * q - k * p, K = j * r - l * p, L = k * r - l * q, t = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
  o[0] = (f * L - g * K + h * J) * t; o[1] = (c * K - b * L - d * J) * t; o[2] = (p * F - q * E + r * D) * t; o[3] = (k * E - j * F - l * D) * t; o[4] = (g * I - e * L - h * H) * t; o[5] = (a * L - c * I + d * H) * t; o[6] = (q * C - n * F - r * B) * t; o[7] = (i * F - k * C + l * B) * t; o[8] = (e * K - f * I + h * G) * t; o[9] = (b * I - a * K - d * G) * t; o[10] = (n * E - p * C + r * A) * t; o[11] = (j * C - i * E - l * A) * t; o[12] = (f * H - e * J - g * G) * t; o[13] = (a * J - b * H + c * G) * t; o[14] = (p * B - n * D - q * A) * t; o[15] = (i * D - j * B + k * A) * t; return o; }
export const mpt = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]];
// bidang frustum dari VP (xyz·p + w >= 0 di dalam)
export function planes(m, o = []) { for (let i = 0; i < 6; i++) { const r = i >> 1, s = i & 1 ? -1 : 1, x = m[3] + s * m[r], y = m[7] + s * m[4 + r], z = m[11] + s * m[8 + r], w = m[15] + s * m[12 + r], l = hypot(x, y, z); o[i] = [x / l, y / l, z / l, w / l]; } return o; }
export const inBox = (P, a, b, c, d, e, f) => { for (let i = 0; i < 6; i++) { const p = P[i]; if (p[0] * (p[0] > 0 ? d : a) + p[1] * (p[1] > 0 ? e : b) + p[2] * (p[2] > 0 ? f : c) + p[3] < 0) return false; } return true; };
export const inSph = (P, x, y, z, r) => { for (let i = 0; i < 6; i++) { const p = P[i]; if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; } return true; };
