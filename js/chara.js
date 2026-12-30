// Generator karakter anime: kepala, rambut, seragam, tangan. Semuanya dari kode, tanpa model jadi.
import * as THREE from 'three';
import { Geo, V, lerp, clamp, smooth, curve, rng } from './geo.js';
import { toon, ink } from './toon.js';
import { FACE, drawFace, shade } from './face.js';

export const BONES = 'hips spine chest upperChest neck head leftShoulder leftUpperArm leftLowerArm leftHand rightShoulder rightUpperArm rightLowerArm rightHand leftUpperLeg leftLowerLeg leftFoot rightUpperLeg rightLowerLeg rightFoot'.split(' ');
export const B = Object.fromEntries(BONES.map((b, i) => [b, i]));
const PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 0, 17, 18];
export const REST = [[0, .93, 0], [0, 1.03, .002], [0, 1.14, .002], [0, 1.26, -.004], [0, 1.402, -.012], [0, 1.468, 0],
[.03, 1.365, -.006], [.140, 1.352, -.008], [.405, 1.352, -.008], [.64, 1.352, -.008], [-.03, 1.365, -.006], [-.140, 1.352, -.008], [-.405, 1.352, -.008], [-.64, 1.352, -.008],
[.088, .89, 0], [.090, .485, .004], [.092, .085, -.012], [-.088, .89, 0], [-.090, .485, .004], [-.092, .085, -.012]];
export const HEADH = .258, BASEH = 1.72;
const PI = Math.PI, TAU = PI * 2, X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);

// ---------- kepala ----------
const HT = [[0, .048, .275, .065, .05], [.035, .118, .215, .142, .10], [.10, .195, .13, .232, .17], [.18, .258, .06, .300, .24], [.28, .316, .02, .348, .30], [.38, .356, 0, .372, .36], [.48, .380, -.01, .384, .40], [.58, .390, -.02, .402, .42], [.68, .386, -.03, .422, .43], [.78, .360, -.04, .400, .42], [.87, .298, -.045, .332, .36], [.94, .205, -.05, .232, .26], [.985, .10, -.05, .115, .13], [1, .004, -.05, .004, .004]];
export function headPt(a, y, F = {}) { // a: 0 depan, + ke arah +X
  const [w0, cz, rf, rb] = curve(HT, y), w = w0 * (1 + (F.jaw ?? 0) * smooth(.42, .1, y) + (F.wide ?? 0)), c = Math.cos(a), s = Math.sin(a), e = c > 0 ? .86 : 1;
  return V(w * Math.sign(s) * Math.abs(s) ** e, y, cz + (c > 0 ? rf : rb) * Math.sign(c) * Math.abs(c) ** (c > 0 ? .9 : 1));
}
function headGeo(D) {
  const g = new Geo(), F = D.face, ys = [], cols = 44, w = [[B.head, 1]];
  for (const y of [1, .985, .95, .9, .84, .77, .70, .64, .59, .545, .50, .455, .41, .375, .345, .322, .305, .29, .272, .245, .215, .182, .15, .115, .07, .04, .018, 0]) ys.push(y);
  const st = [];
  for (const y of ys) {
    st.push(g.n);
    for (let j = 0; j <= cols; j++) {
      const q = j / cols * 2 - 1, a = PI * (.42 * q + .58 * q * q * q), p = headPt(a, y, F);
      if (Math.cos(a) > 0) {
        const n = Math.exp(-((p.x / .034) ** 2)), ny = y > .305 ? smooth(.44, .31, y) : smooth(.265, .302, y); p.z += n * ny * (.052 + (F.nose ?? 0));
        p.z -= .013 * Math.exp(-(((Math.abs(p.x) - .17) / .07) ** 2) - (((y - .44) / .055) ** 2));
        p.z += .006 * Math.exp(-((p.x / .06) ** 2) - (((y - .182) / .03) ** 2)); p.z -= .008 * Math.exp(-((p.x / .09) ** 2) - (((y - .115) / .022) ** 2));
      }
      const back = p.z < .02 ? 1 : 0, ux = back ? Math.sign(p.x || 1) * .405 : p.x, uy = back ? .34 : y;
      const under = y < .06 ? .80 : 1;
      g.vert(p, [under, under * .96, under * .97], [clamp((ux - FACE.x0) / FACE.w, .004, .996), clamp((uy - FACE.y0) / FACE.h, .004, .992)], w, y < .3 ? .9 : 1);
    }
  }
  for (let r = 0; r < ys.length - 1; r++) for (let j = 0; j < cols; j++) { const a = st[r] + j, b = st[r + 1] + j; g.quad(a, b, b + 1, a + 1); }
  const m = g.vert(V(0, -.004, .28), [.8, .77, .78], [.02, .4], w); for (let j = 0; j < cols; j++) g.tri(m, st[ys.length - 1] + j + 1, st[ys.length - 1] + j);
  const c = V(0, .48, -.02), d = V();
  return { g, fn: (n, p) => { d.copy(p).sub(c); d.y *= .55; d.normalize(); n.lerp(d, .82).normalize(); } };
}
// ---------- rambut ----------
class Hair {
  constructor(D) { this.D = D; this.g = new Geo(); this.r = rng(D.seed ?? 7); this.col = D.hair.col; this.tip = D.hair.tip ?? D.hair.col; }
  v3(p) { return V(p.x, p.y, p.z); }
  c3(t, v = 0) { const a = new THREE.Color(this.col).lerp(new THREE.Color(this.tip), smooth(.35, 1, t)); const k = 1 + v; return [a.r * k, a.g * k, a.b * k]; }
  wt(p) { // bobot tulang ayun untuk rambut panjang (dalam satuan kepala)
    if (this.chain) return this.chain(p); return [[B.head, 1]];
  }
  strand(pts, w, { th = .42, seg = 6, up, prof, v } = {}) {
    const n = 8, P = []; for (let k = 0; k <= n; k++) { const t = k / n, a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), d = t ** 3; P.push(V().addScaledVector(pts[0], a).addScaledVector(pts[1], b).addScaledVector(pts[2], c).addScaledVector(pts[3], d)); }
    const pf = prof ?? [[0, .66], [.16, .94], [.36, 1], [.6, .74], [.82, .36], [1, .01]], vv = v ?? (this.r() - .5) * .16;
    this.g.tube(P, P.map((_, k) => w * curve(pf, k / n)[0]), { seg, flat: th, up: up ?? (p => V(p.x, (p.y - .55) * .8, p.z + .03).normalize()), col: t => this.c3(t, vv), w: (t, p) => this.wt(p), fn: (r, u, an, p) => ({ ex: Math.max(.32, p.y) }) });
  }
  clump(a, y, a2, y2, r2, w, { lift = .06, out = .10, root = 1.03, flick = this.flick ?? 0, ...o } = {}) {
    const c = V(0, .52, -.03), p0 = headPt(a, y); p0.sub(c).multiplyScalar(root).add(c);
    const e = headPt(a2, clamp(y2, .12, .97)), p3 = V(e.x, 0, e.z + .02).multiplyScalar(r2); p3.y = y2;
    const n0 = V().subVectors(p0, c).normalize(), n3 = V(Math.sin(a2), .1, Math.cos(a2)).normalize(), L = p0.distanceTo(p3);
    this.strand([p0, V().copy(p0).addScaledVector(n0, out).add(V((p3.x - p0.x) * .22, lift + (p3.y - p0.y) * .12, (p3.z - p0.z) * .22)), V().copy(p3).addScaledVector(n3, flick ? -flick : out * .7).add(V(0, L * .30, 0)), p3], w, o);
  }
  cap(k = 1.055) {
    const g = this.g, hl = this.D.hair.line ?? [[0, .80], [.7, .765], [1.15, .60], [1.5, .50], [1.75, .33], [2.3, .15], [PI, .10]], cols = 40, rows = 13, st = [];
    for (let r = 0; r <= rows; r++) { st.push(g.n); for (let j = 0; j <= cols; j++) { const a = (j / cols * 2 - 1) * PI, y0 = curve(hl, Math.abs(a))[0], t = r / rows, y = 1 - (1 - y0) * t ** 1.25, p = headPt(a, y), c = V(0, .5, -.03); p.sub(c).multiplyScalar(lerp(k + .012, k - .02, t)).add(c); g.vert(p, this.c3(0, -.06), null, this.wt(V(p.x, .9, p.z)), Math.max(.32, y)); } }
    for (let r = 0; r < rows; r++) for (let j = 0; j < cols; j++) { const a = st[r] + j, b = st[r + 1] + j; g.quad(a, b, b + 1, a + 1); }
  }
  bangs({ n = 7, sp = .95, len = .56, vr = .06, sweep = 0, w = .088, part = null, lift = .05, out = .09, y = .90, r2 = 1.12, len2 = null } = {}) {
    for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) * 2 - 1 : 0, a = q * sp; let sw = sweep; if (part !== null) sw = (q > part ? 1 : -1) * Math.abs(sweep) * (1 - .35 * Math.abs(q - part)); const L = lerp(len, len2 ?? len - .12, q * q) + (this.r() - .5) * 2 * vr; this.clump(part !== null ? lerp(part * sp, a, .62) : a * .62, y + (this.r() - .5) * .03, a + sw, L, r2, w * (.88 + this.r() * .3), { lift, out }); }
  }
  sides({ len = .22, w = .075, n = 2, r2 = 1.10, out = .06, a = 1.12 } = {}) { for (const s of [-1, 1]) for (let i = 0; i < n; i++) this.clump(s * (a - .05 + i * .26), .80 - i * .03, s * (a + i * .24), len + i * .05 + this.r() * .05, r2, w, { out, lift: .02 }); }
  top({ n = 11, y2 = .70, r2 = 1.16, w = .12, lift = .10, out = .12, jit = .25, rows = 2 } = {}) { for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const a = (i + k * .5) / n * TAU + .3 + (this.r() - .5) * jit; if (Math.cos(a) > .82 && !k) continue; this.clump(a, .975 - k * .035, a + (this.r() - .5) * jit * 1.5, y2 - k * .06 + (this.r() - .5) * .08, r2 + this.r() * .06, w * (.85 + this.r() * .3), { lift, out }); } }
  back({ rows = [[.80, .50], [.62, .32], [.44, .16], [.28, .03]], n = 8, r2 = 1.2, w = .115, out = .08, lift = .03, sp = 1.65 } = {}) { rows.forEach(([y, y2], k) => { const m = n - (k % 2); for (let i = 0; i < m; i++) { const a = lerp(sp, TAU - sp, m > 1 ? i / (m - 1) : .5) + (this.r() - .5) * .12; this.clump(a, y, a + (this.r() - .5) * .25, y2 + (this.r() - .5) * .07, r2 + (this.r() - .5) * .08, w * (.88 + this.r() * .25), { out, lift }); } }); }
  spikes({ n = 16, len = .42, w = .12, fwd = 0, up = .5, ymin = .72, sp = PI } = {}) { // duri tegak
    for (let i = 0; i < n; i++) { const a = i / n * TAU + (this.r() - .5) * .3; const y = lerp(ymin, .97, this.r()); if (Math.abs(((a + PI) % TAU) - PI) > sp) continue; const p0 = headPt(a, y), c = V(0, .45, -.04), d = V().subVectors(p0, c).normalize(); d.y += up; d.z += fwd; d.x += (this.r() - .5) * .25; d.normalize(); const L = len * (.75 + this.r() * .5); p0.sub(c).multiplyScalar(.98).add(c); const s = V(this.r() - .5, this.r() * .3, this.r() - .5).multiplyScalar(L * .35); this.strand([p0, V().copy(p0).addScaledVector(d, L * .4), V().copy(p0).addScaledVector(d, L * .75).add(s), V().copy(p0).addScaledVector(d, L).addScaledVector(s, 1.5)], w * (.85 + this.r() * .3), { th: .62, prof: [[0, .9], [.25, 1], [.6, .68], [.85, .3], [1, .02]] }); } }
  slick({ n = 13, w = .105, end = [0, .52, -.58], k = 1.09, puff = .05, sp = 1.62, lo = .56 } = {}) {
    const c = V(0, .50, -.03), ell = V(.392, .505, .445), e = V(...end).sub(c), dE = V(e.x / ell.x, e.y / ell.y, e.z / ell.z).normalize();
    for (let i = 0; i < n; i++) { const q = i / (n - 1) * 2 - 1, a = q * sp, y = lerp(.855, lo, Math.abs(q) ** 1.8), p0 = headPt(a, y).sub(c), d0 = V(p0.x / ell.x, p0.y / ell.y, p0.z / ell.z).normalize(), P = [], m = 11;
      for (let j = 0; j < m; j++) { const t = j / (m - 1), mid = V(q * .95, .95 - .75 * Math.abs(q) ** 1.5, -.05).normalize(), d = d0.clone().multiplyScalar((1 - t) ** 2).addScaledVector(mid, 2 * t * (1 - t)).addScaledVector(dE, t * t).normalize(), r = k + puff * Math.sin(PI * t) * (1 - Math.abs(q) * .5) - .02 * (1 - t); P.push(V(d.x * ell.x, d.y * ell.y, d.z * ell.z).multiplyScalar(r).add(c)); }
      const v = (this.r() - .5) * .22; this.g.tube(P, P.map((_, j) => w * curve([[0, .35], [.12, .85], [.5, 1.05], [1, .55]], j / (m - 1))[0]), { seg: 6, flat: .36, up: p => V(p.x, (p.y - .5) * .8, p.z + .03).normalize(), col: t => this.c3(t * .8, v), w: (t, p) => this.wt(p), fn: (r, u, an, p) => ({ ex: Math.max(.32, p.y) }) }); } }
  ball(c, r, squash = 1) { const g = this.g, R = []; for (let k = 0; k <= 8; k++) { const t = PI * k / 8; R.push({ c: V(c[0], c[1] + Math.cos(t) * r * squash, c[2]), u: X, v: Z, ru: Math.max(.001, Math.sin(t) * r), rv: Math.max(.001, Math.sin(t) * r), col: this.c3(0, .04), w: this.wt(V(...c)) }); } g.loft(R, { seg: 14, ex: .85 }); }
  tie(c, r, col) { this.g.box(c, [r * 2, r * .9, r * 1.4], col, this.wt(V(...c))); }
  long({ n = 11, len = -1.0, w = .125, r = .47, sp = 1.55, vr = .14, y = .62, out = .10, wave = 0 } = {}) { for (let k = 0; k < 2; k++) for (let i = 0; i < n - k; i++) { const a = lerp(sp + k * .15, TAU - sp - k * .15, i / (n - 1 - k)), p0 = headPt(a, y - k * .2), c = V(0, .5, -.03); p0.sub(c).multiplyScalar(1.05).add(c); const L = len + (this.r() - .5) * 2 * vr + k * .12, e = V(Math.sin(a) * r * 1.02 + (this.r() - .5) * .05, L, -.12 + Math.cos(a) * r * .72 - k * .04); const mid = lerp(p0.y, L, .38); this.strand([p0, V(p0.x * 1.18, p0.y - .22, p0.z * 1.18 - .03), V(e.x * 1.10 + wave * (this.r() - .5), mid - .25, e.z - .07 + wave * (this.r() - .5)), e], w * (.9 + this.r() * .2), { th: .34, prof: [[0, .7], [.2, 1], [.7, .95], [.9, .5], [1, .03]] }); } }
  tail(root, len, { w = .13, n = 5, out = .2, sp = .11, curl = .1 } = {}) { const R = V(...root); for (let i = 0; i < n; i++) { const q = i / n * TAU, o = V(Math.cos(q) * sp, 0, Math.sin(q) * sp), sx = Math.sign(root[0]) || 0; this.strand([R.clone(), R.clone().add(V(sx * out + o.x, .06 + o.z * .3, root[2] < -.3 ? -out : o.z)), R.clone().add(V(sx * out * 1.2 + o.x * 1.6, -len * .55, (root[2] < -.3 ? -out * 1.1 : 0) + o.z * 1.6)), R.clone().add(V(sx * (out * .6 + curl) + o.x * .5, -len * (.88 + this.r() * .22), (root[2] < -.3 ? -out * .5 : 0) + o.z * .5))], w * (.85 + this.r() * .3), { th: .55 }); } }
}
// ---------- tangan ----------
function hand(g, side, curl, skin, point = false, HS = 1) {
  const bone = side > 0 ? B.leftHand : B.rightHand, w = [[bone, 1]], o = V(side * .64, 1.352, -.008), f = side < 0, k = .92 * HS, at = (x, y, z) => V(o.x + side * x * k, o.y + y * k, o.z + z * k);
  g.loft([[-.03, .021, .025], [0, .021, .027], [.03, .021, .037], [.06, .019, .042], [.085, .015, .040], [.092, .008, .032]].map(([x, h, d]) => ({ c: at(x, 0, 0), u: Y, v: Z, ru: h * k, rv: d * k, e: 2.6, col: skin, w })), { seg: 12, flip: f, ex: .75 });
  const curls = [0, 1, 2, 3].map(i => point && i === 0 ? .02 : curl);
  for (let i = 0; i < 4; i++) { const z = .031 - i * .0205, L = [.030, .033, .031, .025][i] * k, c = curls[i], P = [at(.078, .002, z)]; let ang = 0, p = P[0].clone(); for (let s = 0; s < 3; s++) { ang += c * [1.45, 1.75, 1.25][s] + .06; p = p.clone().add(V(side * Math.cos(ang) * L, -Math.sin(ang) * L, 0)); P.push(p); } g.tube(P, [.0112, .0108, .0100, .0072].map(r => r * k), { seg: 7, col: skin, w, up: V(0, 0, 1), ex: .6 }); }
  const T = curl > .6 ? [at(.018, -.006, .032), at(.045, -.024, .048), at(.072, -.040, .034), at(.086, -.046, .012)] : [at(.012, -.004, .030), at(.034, -.012, .056), at(.060, -.018, .070), at(.082, -.022, .072)];
  g.tube(T, [.0145, .0130, .0115, .007].map(r => r * k), { seg: 7, col: skin, w, up: V(0, 1, 0), ex: .6 });
}
// ---------- badan ----------
const tw = y => { const A = [[.98, 0], [1.07, 1], [1.19, 2], [1.285, 3], [1.42, 4]]; if (y <= A[0][0]) return [[0, 1]]; for (let i = 0; i < 4; i++) if (y < A[i + 1][0]) { const t = smooth(A[i][0], A[i + 1][0], y); return [[A[i][1], 1 - t], [A[i + 1][1], t]]; } return [[4, 1]]; };
function torsoW(p, long = false) {
  let w = tw(p.y); const ax = Math.abs(p.x), s = p.x > 0;
  const k = smooth(.085, .165, ax) * smooth(1.27, 1.36, p.y) * .75; if (k > 0) w = [...w.map(([b, v]) => [b, v * (1 - k)]), [s ? B.leftShoulder : B.rightShoulder, k * .6], [s ? B.leftUpperArm : B.rightUpperArm, k * .4]];
  if (long && p.y < .92) { const t = smooth(.95, .66, p.y) * .92, l = smooth(-.06, .06, p.x); w = [[0, 1 - t], [B.leftUpperLeg, t * l], [B.rightUpperLeg, t * (1 - l)]]; if (p.y < .5) { const q = smooth(.5, .25, p.y) * .5; w = [[0, 1 - t], [B.leftUpperLeg, t * l * (1 - q)], [B.rightUpperLeg, t * (1 - l) * (1 - q)], [B.leftLowerLeg, t * q * l], [B.rightLowerLeg, t * q * (1 - l)]].slice(0, 5); } }
  return w;
}
const M_T = [[.80, .166, .118, .122], [.90, .166, .120, .126], [1.0, .152, .110, .110], [1.08, .149, .108, .102], [1.18, .161, .118, .110], [1.27, .170, .123, .114], [1.335, .160, .107, .108], [1.383, .118, .080, .088], [1.412, .080, .062, .068], [1.43, .064, .056, .060]];
const F_T = [[.80, .172, .122, .132], [.90, .168, .118, .130], [1.0, .134, .098, .100], [1.07, .126, .094, .092], [1.16, .134, .112, .096], [1.235, .142, .126, .101], [1.30, .138, .105, .098], [1.36, .112, .082, .086], [1.40, .072, .056, .062], [1.43, .054, .048, .052]];
function buildBody(D, tex) {
  const O = D.outfit, g = new Geo(), fem = !!D.girl, bk = D.bulk ?? 1, sw = D.sh ?? 1, T = fem ? F_T : M_T, sx = fem ? .88 : 1, white = '#ffffff', long = O.hem != null && O.hem < .74;
  const ring = (y, k = 1, add = 0) => { const [a, b, c] = curve(T, clamp(y, .8, 1.43)), up = smooth(1.15, 1.33, y), fl = (y < .8 ? (.8 - y) * (O.flare ?? .16) : 0) + (long ? .024 * smooth(1.0, .84, y) : 0), bb = lerp(bk, 1, smooth(1.36, 1.43, y)); return { c: V(0, y, -.004), u: X, v: Z, ru: (a * lerp(1, sw, up) * bb + add + fl) * k, rv: (b * bb + add + fl * .8) * k, rv2: (c * bb + add + fl) * k, e: 2.25 }; };
  const hem = O.hem ?? .80, wf = l => (r, u, an, p) => ({ uv: [lerp(.002, .498, 1 - u), lerp(.004, .996, clamp((p.y - .80) / .63))], w: torsoW(p, l) });
  const ysOf = (a, b) => { const o = [], n = Math.ceil((b - a) / .035); for (let i = 0; i <= n; i++) o.push(lerp(b, a, i / n)); return o; };
  const A0 = -PI / 2, A1 = PI * 1.5;
  if (O.open) { // kemeja dalam + jaket terbuka
    g.loft(ysOf(.94, 1.43).map(y => ({ ...ring(y, .93), col: white })), { seg: 30, a0: A0, a1: A1, cap0: false, cap1: false, fn: wf(false) });
    const gap = O.gap ?? .52; const jr = ysOf(hem, 1.415).map(y => ({ ...ring(y, 1.03, .010), y }));
    const us = [0, .045, .0451]; for (let k = 1; k < 28; k++) us.push(lerp(.0451, .9549, k / 28)); us.push(.9549, .955, 1); const nu = us.length;
    const st = []; for (const r of jr) { st.push(g.n); const gp = gap * lerp(1.18, .72, smooth(.9, 1.3, r.y)) + smooth(1.32, 1.42, r.y) * .2; for (let j = 0; j < nu; j++) { const u = us[j], an = lerp(PI / 2 + gp, PI * 2.5 - gp, u), e = 2 / 2.25, c = Math.cos(an), s = Math.sin(an), fl = smooth(1.2, .8, r.y) * .03 * smooth(.25, 0, Math.min(u, 1 - u)); const p = V(r.ru * Math.sign(c) * Math.abs(c) ** e * (1 + fl * 2), r.y, r.c.z + (s > 0 ? r.rv : r.rv2) * Math.sign(s) * Math.abs(s) ** e + fl); g.vert(p, j < 2 || j > nu - 3 ? O.trim : O.jacket, null, torsoW(p, long)); } }
    for (let r = 0; r < jr.length - 1; r++) for (let j = 0; j < nu - 1; j++) { const a = st[r] + j, b = st[r + 1] + j; g.quad(a, a + 1, b + 1, b); }
  } else g.loft(ysOf(hem, 1.43).map(y => ({ ...ring(y), col: white })), { seg: 32, a0: A0, a1: A1, cap0: false, cap1: true, fn: wf(long) });
  // kerah
  const cr = fem ? .056 : .066, cc = O.collar ?? O.jacket, ch = O.collarH ?? .035, neckW = (y) => [[3, smooth(1.45, 1.39, y)], [4, 1 - smooth(1.45, 1.39, y)]];
  const cgap = O.cgap ?? .5, CR = [[1.385, cr + .013], [1.402 + ch, cr + .006 + ch * .12], [1.400 + ch, cr - .004 + ch * .1], [1.385, cr - .003]].map(([y, r]) => ({ c: V(0, y, -.008), u: X, v: Z, ru: r * lerp(1, bk, .3), rv: r * .95, rv2: r * 1.02, col: cc, y }));
  { const st = []; for (const r of CR) { st.push(g.n); for (let j = 0; j <= 24; j++) { const an = lerp(PI / 2 + cgap, PI * 2.5 - cgap, j / 24), p = V(Math.cos(an) * r.ru, r.y - (Math.sin(an) > 0 ? .022 * Math.sin(an) : -.006), r.c.z + Math.sin(an) * (Math.sin(an) > 0 ? r.rv * 1.12 : r.rv2)); g.vert(p, cc, null, neckW(p.y), .8); } } for (let r = 0; r < 3; r++) for (let j = 0; j < 24; j++) { const a = st[r] + j, b = st[r + 1] + j; g.quad(b, b + 1, a + 1, a); } }
  // leher
  const nk = (fem ? .041 : .050) * lerp(1, bk, .5); g.loft([[1.50, 1.0, .010], [1.468, .98, .004], [1.435, 1.0, -.002], [1.395, 1.15, -.010], [1.37, 1.5, -.012]].map(([y, r, z], i) => ({ c: V(0, y, z), u: X, v: Z, ru: nk * r, rv: nk * r * .95, col: i < 2 ? shade(D.face.skin, -.22) : D.face.skin, w: y > 1.475 ? [[5, 1]] : y > 1.44 ? [[4, .5], [5, .5]] : [[4, .8], [3, .2]] })), { seg: 16, ex: .8 });
  if (O.scarf) for (const [y, r] of [[1.40, .088], [1.435, .092], [1.462, .080]]) g.loft([-1, -.5, 0, .5, 1].map(t => ({ c: V(0, y - t * .02, -.005), u: X, v: Z, ru: r + .012 * Math.sqrt(1 - t * t * .9), rv: r + .012 * Math.sqrt(1 - t * t * .9), col: O.scarf, w: [[4, .7], [3, .3]] })), { seg: 18 });
  // lengan
  const ar = (fem ? .82 : 1) * lerp(1, bk, .8), short = O.short;
  for (const s of [1, -1]) {
    const S = s > 0 ? 'left' : 'right', bs = B[S + 'Shoulder'], bu = B[S + 'UpperArm'], bl = B[S + 'LowerArm'], bh = B[S + 'Hand'], sc = O.sleeve ?? O.jacket;
    const aw = x => x < .105 ? [[bs, 1]] : x < .19 ? [[bs, 1 - smooth(.105, .19, x)], [bu, smooth(.105, .19, x)]] : x < .35 ? [[bu, 1]] : x < .46 ? [[bu, 1 - smooth(.35, .46, x)], [bl, smooth(.35, .46, x)]] : x < .60 ? [[bl, 1]] : [[bl, 1 - smooth(.60, .67, x)], [bh, smooth(.60, .67, x)]];
    const R = (x, r, col, sq = 1) => ({ c: V(s * (x + (sw * lerp(1, bk, .8) * sx - 1) * .15 * smooth(.26, .12, x)), 1.352 - .004 * smooth(.2, .1, x), -.008), u: Y, v: Z, ru: r * ar * sq, rv: r * ar, col, w: aw(x) });
    const end = short ? .30 : .628, puff = O.puff ?? 0, rows = [[.095, .040], [.120, .053], [.145, .0585], [.18, .0570], [.23, .0515], [.29, .0480], [.345, .0465], [.375, .0475], [.405, .0455], [.43, .0465], [.47, .0450], [.53, .0435], [.585, .0430 + puff], [.5851, .0445 + puff], [.612, .0445 + puff], [.628, .0435]].filter(r => r[0] <= end).map(([x, r]) => R(x, r, x > .585 && O.cuff ? O.cuff : sc));
    if (short) rows.push(R(.315, .056, O.trim ?? sc), R(.318, .046, shade(sc, -.4))); else rows.push(R(.6281, .036, shade(sc, -.5)), R(.612, .033, shade(sc, -.5)));
    g.loft(rows, { seg: 14, flip: s < 0 });
    if (short) g.loft([[.25, .045], [.32, .0445], [.38, .042], [.41, .0405], [.45, .042], [.52, .0385], [.60, .030], [.65, .0275]].map(([x, r]) => R(x, r, D.face.skin)), { seg: 12, flip: s < 0, ex: .85 }); else g.loft([[.58, .030], [.62, .029], [.66, .0285]].map(([x, r]) => R(x, r, D.face.skin)), { seg: 10, flip: s < 0, ex: .8 });
    if (O.band && s > 0) g.loft([.225, .23, .285, .29].map((x, i) => R(x, i % 3 ? .0605 : .056, O.band)), { seg: 14, flip: false });
  }
  // panggul + kaki
  const pc = O.pants ?? '#23263a', legC = O.skirt ? (O.tights ?? '#2a2433') : pc, lr = lerp(1, bk, .85);
  const pk = O.open ? 1 : .96; g.loft([.985, .95, .90, .85, .815].map((y, i) => { const [a, b, c] = curve(T, clamp(y, .8, 1.4)); return { c: V(0, y, -.004), u: X, v: Z, ru: a * bk * [.95, .955, .955, .94, .72][i] * pk, rv: b * bk * .95 * pk, rv2: c * bk * .95 * pk, col: pc, w: [[0, 1]] }; }), { seg: 20 });
  if (O.open) g.loft([.985, .984, .952, .951].map((y, i) => { const [a, b, c] = curve(T, y); return { c: V(0, y, -.004), u: X, v: Z, ru: a * bk * (i % 3 ? .985 : .95), rv: b * bk * (i % 3 ? .985 : .95), rv2: c * bk * .98, col: O.belt ?? shade(pc, -.35), w: [[0, 1]] }; }), { seg: 20, ex: .5 });
  const LG = O.skirt || O.slim ? [[.93, .080], [.86, .086], [.77, .080], [.66, .070], [.56, .058], [.50, .053], [.46, .051], [.40, .0525], [.32, .0515], [.22, .043], [.13, .036], [.085, .036]] : [[.93, .078], [.86, .088], [.77, .082], [.66, .073], [.56, .064], [.50, .060], [.46, .0585], [.40, .0595], [.32, .058], [.22, .056], [.13, .058], [.082, .061]];
  for (const s of [1, -1]) {
    const S = s > 0 ? 'left' : 'right', bu = B[S + 'UpperLeg'], bl = B[S + 'LowerLeg'], bf = B[S + 'Foot'], lw = y => y > .80 ? [[0, smooth(.80, .95, y) * .6], [bu, 1 - smooth(.80, .95, y) * .6]] : y > .56 ? [[bu, 1]] : y > .41 ? [[bu, smooth(.41, .56, y)], [bl, 1 - smooth(.41, .56, y)]] : y > .13 ? [[bl, 1]] : [[bl, .6], [bf, .4]];
    g.loft(LG.map(([y, r]) => ({ c: V(s * lerp(.088, .092, (.93 - y) / .85) * lerp(1, bk, .5), y, .004 - (y < .45 && O.skirt ? .008 * Math.sin((.45 - y) / .37 * PI) : 0)), u: X, v: Z, ru: r * lr, rv: r * lr * (y > .6 ? 1.04 : 1), col: legC, w: lw(y) })), { seg: 14, cap0: false });
    if (O.sock) g.loft([[.30, .049], [.22, .045], [.13, .038], [.08, .037]].map(([y, r]) => ({ c: V(s * .091, y, -.002), u: X, v: Z, ru: r * lr * 1.04, rv: r * lr * 1.04, col: O.sock, w: lw(y) })), { seg: 12 });
    // sepatu
    const sc = O.shoe ?? '#2b2027', so = O.sole ?? '#efe9e2', zc = [[-.075, .022, .040], [-.055, .036, .058], [-.01, .038, .066], [.04, .040, .056], [.09, .046, .045], [.13, .044, .038], [.158, .030, .028], [.168, .008, .012]], bw = [[bf, 1]], fx = s * .092 * lerp(1, bk, .5);
    g.loft(zc.map(([z, w, h]) => ({ c: V(fx, .020, z), u: X, v: Y, ru: w * lerp(1, lr, .5), rv: h, rv2: .004, e: 2.4, col: sc, w: bw })), { seg: 14, flip: false });
    g.loft(zc.map(([z, w]) => ({ c: V(fx, .010, z * 1.015), u: X, v: Y, ru: w * 1.09 * lerp(1, lr, .5), rv: .011, rv2: .010, e: 4, col: so, w: bw })), { seg: 12, flip: false });
  }
  if (O.skirt) { // rok lipit selutut, ikut gerakan kaki
    const rows = [1.03, .98, .91, .84, .77, .70, .63, .575], N = 72; g.loft(rows.map((y, i) => { const t = i / (rows.length - 1), [a, b, c] = curve(T, clamp(y, .8, 1.4)), k = t * .085; return { c: V(0, y, -.004), u: X, v: Z, ru: Math.max(a, .13) * lerp(1.03, 1.02, t) + k, rv: Math.max(b, .10) * 1.03 + k * .9, rv2: Math.max(c, .10) * 1.03 + k, col: O.skirt, t }; }), { seg: N, cap0: false, cap1: false, fn: (r, u, an, p) => { const f = ((u * 24) % 1), d = (f < .5 ? f * 2 : 2 - f * 2) - .5; p.x *= 1 + d * .075 * r.t; p.z *= 1 + d * .075 * r.t; const q = smooth(.05, 1, r.t) * .72, l = smooth(-.07, .07, p.x); return { col: r.t > .86 && r.t < .95 && O.trim ? O.trim : f < .5 ? O.skirt : shade(O.skirt, -.13), w: [[0, 1 - q], [B.leftUpperLeg, q * l], [B.rightUpperLeg, q * (1 - l)]] }; } });
  }
  if (O.cape) {
    const st = [], ts = [0, .06, .12, .2, .32, .45, .6, .75, .88, .94, .9401, 1], us = [0, .035, .0351, ...Array.from({ length: 24 }, (_, i) => lerp(.06, .94, i / 23)), .9649, .965, 1], nu = us.length;
    for (const t of ts) { const y = lerp(1.425, O.capeY ?? .95, t); st.push(g.n); us.forEach((q, j) => { const an = lerp(PI * .5 + .55, PI * 2.5 - .55, q), k = smooth(0, .16, t), rx = lerp(.078, .245 * lerp(1, bk, .8), k) + t * .05, rz = lerp(.072, .160, k) + t * .05, p = V(Math.cos(an) * rx, y, -.015 + Math.sin(an) * rz * (1 + .06 * Math.sin(q * 50) * t)); g.vert(p, t > .9400 && t !== .94 || j < 2 || j > nu - 3 ? O.trim : O.cape, null, [[3, 1 - t * .3], [2, t * .3]]); }); }
    for (let r = 0; r < ts.length - 1; r++) for (let j = 0; j < nu - 1; j++) { const a = st[r] + j, b = st[r + 1] + j; g.quad(a, a + 1, b + 1, b); }
  }
  if (O.badge) { g.loft([0, .008].map(z => ({ c: V(.082 * sx, 1.262, (fem ? .118 : .121) * bk + z), u: X, v: Y, ru: .017 - z * .4, rv: .017 - z * .4, col: O.badge, w: [[3, 1]] })), { seg: 6, flip: false, cap0: false, ex: .5 }); }
  // tanah lebih gelap di bawah jaket memberi kesan bayangan
  return g;
}
function paintTorso(D) { // kancing, dasi, kerah V, saku digambar ke kanvas
  const O = D.outfit, c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
  const py = y => 512 - (y - .80) / .63 * 512, base = O.open ? (O.inner ?? O.shirt) : O.jacket, W = 256, cx = W / 2; x.fillStyle = base; x.fillRect(0, 0, W, 512);
  const ln = (c, w, ...p) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }, poly = (c, ...p) => { x.fillStyle = c; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  const dk = shade(base, -.42), st = O.style ?? 'blazer';
  if (st === 'blazer') { const vy = py(O.vee ?? 1.17), top = py(1.43); poly(O.shirt, [cx - 34, top], [cx + 34, top], [cx, vy]); if (O.tie) { poly(O.tie, [cx - 7, py(1.40)], [cx + 7, py(1.40)], [cx + 5, py(1.375)], [cx + 10, vy - 22], [cx, vy + 2], [cx - 10, vy - 22], [cx - 5, py(1.375)]); if (O.tie2) for (let i = 0; i < 3; i++) ln(O.tie2, 4, [cx - 9, py(1.33 - i * .045)], [cx + 9, py(1.345 - i * .045)]); }
    const lp = shade(O.jacket, .10); for (const s of [-1, 1]) { poly(O.lapel ?? lp, [cx + s * 34, top], [cx + s * 58, py(1.36)], [cx + s * 40, py(1.33)], [cx + s * 50, py(1.31)], [cx, vy + 6], [cx + s * 4, vy - 6]); ln(dk, 2.5, [cx + s * 34, top], [cx + s * 58, py(1.36)], [cx + s * 40, py(1.33)], [cx + s * 50, py(1.31)], [cx, vy + 6]); }
    ln(dk, 3, [cx, vy], [cx + 2, 512]); if (O.trim) { ln(O.trim, 6, [cx - 6, vy + 6], [cx - 6, 512]); } x.fillStyle = O.btn ?? '#e8c25a'; for (const y of [1.10, 1.01, .92]) { x.beginPath(); x.ellipse(cx + 9, py(y), 5, 6, 0, 0, TAU); x.fill(); } for (const s of [-1, 1]) { ln(dk, 3, [cx + s * 34, py(.965)], [cx + s * 66, py(.975)]); ln(O.trim ?? dk, 3, [cx + s * 34, py(.958)], [cx + s * 66, py(.968)]); } }
  else if (st === 'gakuran') { ln(dk, 3, [cx, 0], [cx, 512]); if (O.trim) { ln(O.trim, 5, [cx - 7, 0], [cx - 7, 512]); ln(O.trim, 5, [cx + 7, 0], [cx + 7, 512]); } x.fillStyle = O.btn ?? '#e8c25a'; for (const y of [1.36, 1.26, 1.16, 1.06, .96]) { x.beginPath(); x.ellipse(cx, py(y), 6, 7, 0, 0, TAU); x.fill(); } }
  else if (st === 'tee') { poly(D.face.skin, [cx - 24, 0], [cx + 24, 0], [cx, py(1.36)]); if (O.print) { x.save(); x.translate(cx, py(1.17)); x.scale(.30, .82); x.fillStyle = O.print; x.font = '900 92px Arial'; x.textAlign = 'center'; x.fillText(O.printT ?? 'SS+', 0, 0); x.restore(); } }
  else if (st === 'vest') { poly(O.shirt, [cx - 40, 0], [cx + 40, 0], [cx + 30, py(1.33)], [cx, py(1.18)], [cx - 30, py(1.33)]); poly(O.tie, [cx - 7, py(1.40)], [cx + 7, py(1.40)], [cx + 9, py(1.24)], [cx, py(1.19)], [cx - 9, py(1.24)]); ln(dk, 3, [cx, py(1.18)], [cx, 512]); x.fillStyle = O.btn ?? '#ddd'; for (const y of [1.13, 1.05, .97, .89]) { x.beginPath(); x.arc(cx + 8, py(y), 4.5, 0, TAU); x.fill(); } }
  else if (st === 'coat') { poly(O.shirt, [cx - 26, 0], [cx + 26, 0], [cx, py(1.24)]); if (O.tie) poly(O.tie, [cx - 6, py(1.40)], [cx + 6, py(1.40)], [cx + 6, py(1.30)], [cx, py(1.25)], [cx - 6, py(1.30)]); for (const s of [-1, 1]) { poly(O.lapel ?? shade(O.jacket, .14), [cx + s * 26, 0], [cx + s * 60, py(1.37)], [cx + s * 44, py(1.33)], [cx, py(1.17)]); ln(dk, 2.5, [cx + s * 60, py(1.37)], [cx + s * 44, py(1.33)], [cx, py(1.17)]); } ln(dk, 3, [cx, py(1.2)], [cx, 512]); x.fillStyle = O.btn ?? '#c9ccd6'; for (const s of [-1, 1]) for (const y of [1.14, 1.04, .94]) { x.beginPath(); x.arc(cx + s * 20, py(y), 5, 0, TAU); x.fill(); } if (O.belt) { x.fillStyle = O.belt; x.fillRect(0, py(1.045), W, 24); } }
  // jahitan samping dan lipatan
  x.globalAlpha = .28; for (const s of [-1, 1]) { ln(dk, 3, [cx + s * 62, py(1.28)], [cx + s * 58, py(1.0)], [cx + s * 62, 512]); ln(dk, 2, [cx + s * 20, py(1.03)], [cx + s * 44, py(1.07)]); ln(dk, 2, [cx + s * 26, py(.99)], [cx + s * 50, py(1.005)]); } x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function glasses(g, col = '#22242e', w = [[B.head, 1]], y = .455) { for (const s of [-1, 1]) { const P = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * TAU, cx = Math.cos(a), sy = Math.sin(a); P.push(V(s * .178 + Math.sign(cx) * Math.abs(cx) ** .7 * .108, y + Math.sign(sy) * Math.abs(sy) ** .7 * .078, .395 - Math.abs(s * .178 + cx * .108) ** 2 * .55)); } g.tube(P, P.map(() => .0085), { seg: 5, col, w, up: Z, ex: .3 }); g.tube([V(s * .285, y + .02, .35), V(s * .36, y + .03, .2), V(s * .398, y + .03, -.02)], [.008, .008, .008], { seg: 5, col, w, ex: .3 }); } g.tube([V(-.072, y + .01, .394), V(0, y + .026, .402), V(.072, y + .01, .394)], [.008, .008, .008], { seg: 5, col, w, ex: .3 }); }

// ---------- rakit ----------
let shared = null;
export class Chara {
  constructor(id, D, q = 1) {
    this.id = id; this.D = D; this.q = q; const S = this.scale = (D.h ?? 1.7) / BASEH; this.root = new THREE.Group(); this.root.name = id;
    const HH = HEADH * (D.head ?? 1); this.HH = HH;
    this.bones = BONES.map((n, i) => { const b = new THREE.Bone(); b.name = n; const r = V(...REST[i]); if (PAR[i] >= 0) r.sub(V(...REST[PAR[i]])); b.position.copy(r); return b; }); BONES.forEach((_, i) => { if (PAR[i] >= 0) this.bones[PAR[i]].add(this.bones[i]); });
    const H0 = V(...REST[5]).add(V(0, -.012, .006)), toW = p => p.clone().multiplyScalar(HH).add(H0); // satuan kepala -> meter
    this.chains = [];
    const hr = new Hair(D), hd = D.hair, chainBones = [];
    const addChain = (pts, stiff) => { const ids = []; let par = this.bones[5], pw = V(...REST[5]); for (let i = 0; i < pts.length - 1; i++) { const w = toW(V(...pts[i])), b = new THREE.Bone(); b.position.copy(w).sub(pw); par.add(b); ids.push(this.bones.length + chainBones.length); chainBones.push(b); par = b; pw = w; } this.chains.push({ bones: ids, rest: pts.slice(1).map((p, i) => toW(V(...p)).sub(toW(V(...pts[i])))), stiff }); return ids; };
    if (hd.sway === 'back') { const c = addChain([[0, .30, -.42], [0, -.25, -.50], [0, -.80, -.50], [0, -1.35, -.46]], .9); hr.chain = p => { const y = p.y; if (y > .34) return [[5, 1]]; if (y > -.05) { const t = smooth(.34, -.05, y); return [[5, 1 - t], [c[0], t]]; } if (y > -.55) { const t = smooth(-.05, -.55, y); return [[c[0], 1 - t], [c[1], t]]; } const t = smooth(-.55, -1.1, y); return [[c[1], 1 - t], [c[2], t]]; }; }
    if (hd.sway === 'tails') { const T = hd.tailAt, L = hd.tailL, ch = [1, -1].map(s => addChain([[T[0] * s, T[1], T[2]], [(T[0] + .16) * s, T[1] - L * .45, T[2]], [(T[0] + .16) * s, T[1] - L, T[2]]], .8)); hr.chain = p => { const s = p.x > 0 ? 0 : 1; if (!hr.inTail) return [[5, 1]]; const t = clamp((T[1] - p.y) / L); return [[ch[s][0], 1 - smooth(.3, .7, t)], [ch[s][1], smooth(.3, .7, t)]]; }; }
    if (hd.sway === 'pony') { const T = hd.tailAt, L = hd.tailL, c = addChain([T, [T[0], T[1] - L * .4, T[2] - .24], [T[0], T[1] - L, T[2] - .22]], .8); hr.chain = p => { if (!hr.inTail) return [[5, 1]]; const t = clamp((T[1] - p.y) / L); return [[c[0], 1 - smooth(.3, .7, t)], [c[1], smooth(.3, .7, t)]]; }; }
    hr.cap(hd.cap); hd.make(hr); // rambut
    const allBones = [...this.bones, ...chainBones]; this.all = allBones;
    // telinga & aksesori kepala masuk ke geometri badan (satuan kepala dikonversi)
    const body = buildBody(D), head = headGeo(D), acc = new Geo();
    for (const s of [-1, 1]) { const w = [[5, 1]]; acc.tube([V(s * .352, .375, -.005), V(s * .392, .40, -.03), V(s * .428, .47, -.055), V(s * .425, .535, -.06), V(s * .385, .55, -.03)], [.022, .040, .055, .046, .012], { seg: 8, flat: .5, up: V(s, 0, .6), col: D.face.skin, w, ex: .7 }); acc.tube([V(s * .415, .43, -.02), V(s * .440, .48, -.03), V(s * .430, .52, -.03)], [.006, .018, .008], { seg: 5, flat: .4, up: V(s, 0, .6), col: shade(D.face.skin, -.25), w, ex: .1 }); }
    if (D.glasses) glasses(acc, D.glasses); D.extra?.(acc, V, 5);
    this._merge(body, acc, toW);
    // geometri kepala & rambut: skala ke meter
    const sc = G => { for (let i = 0; i < G.n; i++) { const p = toW(V(G.p[i * 3], G.p[i * 3 + 1], G.p[i * 3 + 2])); G.p[i * 3] = p.x; G.p[i * 3 + 1] = p.y; G.p[i * 3 + 2] = p.z; } };
    const cH = toW(V(0, .48, -.02)), dd = V();
    sc(head.g); const gh = head.g.build({ normalFn: (n, p) => { dd.copy(p).sub(cH); dd.y *= .55; dd.normalize(); n.lerp(dd, .82).normalize(); } });
    sc(hr.g); const cR = toW(V(0, .45, -.03)), gr = hr.g.build({ normalFn: (n, p) => { dd.copy(p).sub(cR).normalize(); n.lerp(dd, .32).normalize(); } });
    const FS = this.FS = q > .7 ? 768 : 512; this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = FS; this.cx = this.cv.getContext('2d'); this.ft = new THREE.CanvasTexture(this.cv); this.ft.colorSpace = THREE.SRGBColorSpace; this.ft.anisotropy = 4; this.ft.generateMipmaps = true; this.ft.minFilter = THREE.LinearMipmapLinearFilter;
    this.fkey = ''; this.setFace({ ex: 'netral', blink: 0, gx: 0, gy: 0, vis: '-', jaw: 0, hurt: 0 });
    const inv = allBones.map(() => new THREE.Matrix4()); this.root.add(this.bones[0]); this.root.updateMatrixWorld(true); allBones.forEach((b, i) => inv[i].copy(b.matrixWorld).invert());
    this.skel = new THREE.Skeleton(allBones, inv);
    const mk = (geo, mat, outline, cast = true) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(this.skel, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = true; this.root.add(m); if (outline) { const o = new THREE.SkinnedMesh(geo, ink(outline)); o.bind(this.skel, new THREE.Matrix4()); o.frustumCulled = false; this.root.add(o); (this.inks ??= []).push(o); } return m; };
    const tt = paintTorso(D);
    this.mBody = mk(body.build(), toon({ map: tt, side: THREE.DoubleSide }), 1); this.mHead = mk(gh, toon({ map: this.ft }, { edge: -.36, rim: .6, tag: 'face' }), 1); this.mHead.receiveShadow = false;
    this.mHair = mk(gr, toon({ side: THREE.DoubleSide }, { hair: true, edge: .02 }), .85);
    // tangan: beberapa bentuk siap pakai, tinggal ditukar
    this.hands = {}; for (const s of [1, -1]) for (const [n, c, p] of [['rileks', .34], ['kepal', 1], ['buka', .06], ['tunjuk', .95, true]]) { const G = new Geo(); hand(G, s, c, O_skin(D), p, D.girl ? .88 : lerp(1, D.bulk ?? 1, .7)); const geo = G.build(), m = mk(geo, shared ??= toon({}, {}), .7); m.visible = false; this.hands[(s > 0 ? 'L' : 'R') + n] = [m, this.inks[this.inks.length - 1]]; this.inks[this.inks.length - 1].visible = false; }
    this.root.scale.setScalar(S); this.handL = this.handR = ''; this.setHands('rileks', 'rileks');
    this.headY = (REST[5][1] + HH * .45) * S; this.top = (REST[5][1] + HH) * S; this.eyeY = (REST[5][1] - .012 + HH * .46) * S;
  }
  _merge(body, acc, toW) { const o = body.n; for (let i = 0; i < acc.n; i++) { const p = toW(V(acc.p[i * 3], acc.p[i * 3 + 1], acc.p[i * 3 + 2])); body.p.push(p.x, p.y, p.z); } for (const k of ['c', 'uv', 'si', 'sw', 'x']) for (const v of acc[k]) body[k].push(v); for (const v of acc.i) body.i.push(v + o); for (const [k, v] of acc.fixed) body.fixed.set(k + o, v); }
  setHands(l, r) { if (l !== this.handL) { this.handL = l; for (const n of ['rileks', 'kepal', 'buka', 'tunjuk']) for (const m of this.hands['L' + n]) m.visible = n === l; } if (r !== this.handR) { this.handR = r; for (const n of ['rileks', 'kepal', 'buka', 'tunjuk']) for (const m of this.hands['R' + n]) m.visible = n === r; } }
  setFace(s) { const k = [s.ex, Math.round(s.blink * 4), Math.round(s.gx * 5), Math.round(s.gy * 5), s.vis, Math.round((s.jaw ?? 0) * 4), s.hurt ?? 0].join(); if (k === this.fkey) return; this.fkey = k; drawFace(this.cx, this.FS, { ...this.D.face, hair: this.D.hair.col }, { ...s, blink: Math.round(s.blink * 4) / 4, gx: Math.round(s.gx * 5) / 5, gy: Math.round(s.gy * 5) / 5, jaw: Math.round((s.jaw ?? 0) * 4) / 4 }); this.ft.needsUpdate = true; }
  dispose() { this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.ft.dispose(); this.mBody.material.map.dispose(); this.mBody.material.dispose(); this.mHead.material.dispose(); this.mHair.material.dispose(); this.skel.dispose(); }
}
const O_skin = D => D.outfit.glove ?? D.face.skin;
