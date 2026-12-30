// Pembuat mesh kecil: semua karakter, monster, dan properti disusun dari loft (cincin) dan helai rambut.
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// interpolasi tabel [[x, a, b, ...], ...] dengan kurva halus (Catmull-Rom satu dimensi)
export function curve(tab, x) {
  const n = tab.length; if (x <= tab[0][0]) return tab[0].slice(1); if (x >= tab[n - 1][0]) return tab[n - 1].slice(1);
  let i = 0; while (tab[i + 1][0] < x) i++;
  const p1 = tab[i], p2 = tab[i + 1], p0 = tab[Math.max(0, i - 1)], p3 = tab[Math.min(n - 1, i + 2)], h = p2[0] - p1[0], t = (x - p1[0]) / h;
  const t2 = t * t, t3 = t2 * t, out = [];
  for (let k = 1; k < p1.length; k++) {
    const m1 = i ? (p2[k] - p0[k]) / (p2[0] - p0[0]) * h : p2[k] - p1[k], m2 = i + 2 < n ? (p3[k] - p1[k]) / (p3[0] - p1[0]) * h : p2[k] - p1[k];
    out.push((2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2);
  }
  return out;
}
const tmpC = new THREE.Color();
const rgb = c => { if (Array.isArray(c)) return c; tmpC.set(c); return [tmpC.r, tmpC.g, tmpC.b]; };

export class Geo {
  constructor() { this.p = []; this.c = []; this.uv = []; this.si = []; this.sw = []; this.x = []; this.i = []; this.fixed = new Map(); }
  get n() { return this.p.length / 3; }
  // w: daftar [indeksTulang, bobot]; x: data tambahan (tinggi rambut / tebal garis)
  vert(p, col, uv, w, ex = 1) {
    this.p.push(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]); const c = rgb(col); this.c.push(c[0], c[1], c[2]); this.uv.push(uv?.[0] ?? .99, uv?.[1] ?? .01);
    let ws = (w ?? [[0, 1]]).filter(a => a[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4); const s = ws.reduce((a, b) => a + b[1], 0) || 1;
    for (let k = 0; k < 4; k++) { this.si.push(ws[k]?.[0] ?? 0); this.sw.push(ws[k] ? ws[k][1] / s : 0); }
    this.x.push(ex); return this.n - 1;
  }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  tri(a, b, c) { this.i.push(a, b, c); }
  // rings: {c:Vector3,u:Vector3,v:Vector3,ru,rv,rv2?,e?,col,w,tv?}. fn(ring,j,ang,point)->{col,uv,w}
  loft(rings, { seg = 16, cap0 = true, cap1 = true, a0 = 0, a1 = Math.PI * 2, fn = null, flip = false, ex = 1 } = {}) {
    const closed = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6, start = [], P = V();
    rings.forEach((r, ri) => {
      start.push(this.n);
      for (let j = 0; j <= seg; j++) {
        const an = lerp(a0, a1, j / seg), co = Math.cos(an), si = Math.sin(an), e = 2 / (r.e ?? 2);
        const cx = Math.sign(co) * Math.abs(co) ** e, sx = Math.sign(si) * Math.abs(si) ** e, rv = si < 0 && r.rv2 != null ? r.rv2 : r.rv;
        P.copy(r.c).addScaledVector(r.u, cx * r.ru).addScaledVector(r.v, sx * rv);
        const f = fn?.(r, j / seg, an, P, ri) ?? {};
        this.vert(P, f.col ?? r.col, f.uv, f.w ?? r.w, f.ex ?? r.ex ?? ex);
      }
    });
    const Q = (a, b, c, d) => flip ? this.quad(d, c, b, a) : this.quad(a, b, c, d);
    for (let r = 0; r < rings.length - 1; r++) for (let j = 0; j < seg; j++) Q(start[r] + j, start[r] + j + 1, start[r + 1] + j + 1, start[r + 1] + j);
    if (closed) for (const [on, r, fl] of [[cap0, 0, true], [cap1, rings.length - 1, false]]) if (on) {
      const R = rings[r], m = this.vert(R.c, R.col, null, R.w, R.ex ?? ex);
      for (let j = 0; j < seg; j++) (fl !== flip) ? this.tri(m, start[r] + j + 1, start[r] + j) : this.tri(m, start[r] + j, start[r] + j + 1);
    }
    return start;
  }
  box(c, s, col, w, rot, ex = 1) {
    const m = new THREE.Matrix4().compose(V(...c), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot ?? [0, 0, 0]))), V(...s));
    const F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
    for (const [n, a, b] of F) {
      const id = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => this.vert(V(...n.map((q, k) => (q + a[k] * i + b[k] * j) / 2)).applyMatrix4(m), col, null, w, ex));
      this.quad(...id); for (const q of id) this.fixed.set(q, 'f' + n + c);
    }
  }
  // tabung melengkung meruncing: rambut, jari, taring, tanduk
  tube(path, radii, { seg = 6, col, w, flat = 1, up = null, fn = null, ex = 1 } = {}) {
    const n = path.length, rings = [];
    let prevU = null;
    for (let k = 0; k < n; k++) {
      const d = V().subVectors(path[Math.min(n - 1, k + 1)], path[Math.max(0, k - 1)]).normalize();
      let nor = up ? (typeof up === 'function' ? up(path[k], k / (n - 1)) : up).clone() : (prevU ?? V(0, 1, .01)).clone();
      nor.addScaledVector(d, -nor.dot(d)); if (nor.lengthSq() < 1e-8) nor.set(d.y, -d.x, .01); nor.normalize();
      const side = V().crossVectors(nor, d).normalize(); prevU = nor;
      rings.push({ c: path[k], u: side, v: nor, ru: Math.max(1e-4, radii[k]), rv: Math.max(1e-4, radii[k] * flat), col: Array.isArray(col?.[0]) || typeof col === 'function' ? (typeof col === 'function' ? col(k / (n - 1)) : col[k]) : col, w: typeof w === 'function' ? w(k / (n - 1), path[k]) : w });
    }
    return this.loft(rings, { seg, fn, ex, flip: false });
  }
  build({ skinned = true, normalFn = null } = {}) {
    const g = new THREE.BufferGeometry(), N = this.n, P = this.p, I = this.i, key = new Map(), id = new Int32Array(N), acc = [];
    for (let k = 0; k < N; k++) {
      const s = `${Math.round(P[k * 3] * 2e4)},${Math.round(P[k * 3 + 1] * 2e4)},${Math.round(P[k * 3 + 2] * 2e4)},${this.fixed.get(k) ?? ''}`;
      let q = key.get(s); if (q === undefined) { q = acc.length / 3; key.set(s, q); acc.push(0, 0, 0); } id[k] = q;
    }
    const A = V(), B = V(), C = V();
    for (let t = 0; t < I.length; t += 3) {
      A.fromArray(P, I[t] * 3); B.fromArray(P, I[t + 1] * 3); C.fromArray(P, I[t + 2] * 3); B.sub(A); C.sub(A); B.cross(C);
      for (let k = 0; k < 3; k++) { const q = id[I[t + k]] * 3; acc[q] += B.x; acc[q + 1] += B.y; acc[q + 2] += B.z; }
    }
    const nr = new Float32Array(N * 3);
    for (let k = 0; k < N; k++) { const q = id[k] * 3; A.set(acc[q], acc[q + 1], acc[q + 2]); if (A.lengthSq() < 1e-20) A.set(0, 1, 0); A.normalize(); if (normalFn) { B.fromArray(P, k * 3); normalFn(A, B, k); } A.toArray(nr, k * 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('ex', new THREE.Float32BufferAttribute(this.x, 1));
    if (skinned) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); }
    g.setIndex(I); return g;
  }
}
