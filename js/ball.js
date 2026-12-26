import * as THREE from 'three';
import { BALL_R } from './world.js';
export const G = 9.81;
const T1 = new THREE.Vector3();
/** Closed-form flight: every touch creates one, so landing spots and contact times are exact. */
export class Flight {
  constructor(p0, v0, t0, o = {}) { this.p0 = p0.clone(); this.v0 = v0.clone(); this.t0 = t0; this.g = o.g ?? G; this.side = o.side || 0; this.wob = o.wob || 0; this.ws = o.ws || 5; this.wp = Math.random() * 6; this.spin = o.spin || 8; this.axis = o.axis || new THREE.Vector3(1, 0, 0); this.n = new THREE.Vector3(v0.z, 0, -v0.x).normalize(); this.kind = o.kind || ''; }
  pos(t, out = new THREE.Vector3()) { const u = t - this.t0; out.copy(this.v0).multiplyScalar(u).add(this.p0); out.y -= .5 * this.g * u * u; let l = .5 * this.side * u * u; if (this.wob) l += this.wob * Math.min(1, u * 1.3) * (Math.sin(u * this.ws + this.wp) - Math.sin(this.wp) * Math.max(0, 1 - u * 2)); return l ? out.addScaledVector(this.n, l) : out; }
  vel(t, out = new THREE.Vector3()) { const u = t - this.t0; out.copy(this.v0); out.y -= this.g * u; return out.addScaledVector(this.n, this.side * u); }
  /** time of the descending pass through height y (NaN when never reached) */
  tY(y) { const d = this.v0.y ** 2 - 2 * this.g * (y - this.p0.y); return d < 0 ? NaN : this.t0 + (this.v0.y + Math.sqrt(d)) / this.g; }
  tZ0() { if (Math.abs(this.v0.z) < 1e-3) return NaN; const u = -this.p0.z / this.v0.z; return u > 0 ? this.t0 + u : NaN; }
  get apex() { return this.v0.y > 0 ? this.p0.y + this.v0.y ** 2 / (2 * this.g) : this.p0.y; }
  static apex(p0, p1, h, t0, o = {}) { const g = o.g ?? G; h = Math.max(h, p0.y + .05, p1.y + .05); const vy = Math.sqrt(2 * g * (h - p0.y)), T = vy / g + Math.sqrt(2 * (h - p1.y) / g); return Flight.fix(p0, p1, T, vy, t0, o); }
  static time(p0, p1, T, t0, o = {}) { const g = o.g ?? G; return Flight.fix(p0, p1, T, (p1.y - p0.y) / T + .5 * g * T, t0, o); }
  static fix(p0, p1, T, vy, t0, o) { const v = new THREE.Vector3((p1.x - p0.x) / T, vy, (p1.z - p0.z) / T); if (o.side) { const n = T1.set(v.z, 0, -v.x).normalize(), s = .5 * o.side * T; v.x -= n.x * s; v.z -= n.z * s; } return new Flight(p0, v, t0, o); }
}
/** Fast ball that must clear the net: lowers the speed until it does (or accepts the fault when `raw`) */
export function drive(p0, target, speed, t0, o, clear, raw) {
  let f; for (let i = 0; i < 14; i++) { const T = Math.hypot(target.x - p0.x, target.z - p0.z) / speed; f = Flight.time(p0, target, T, t0, o); const tz = f.tZ0(); if (raw || !(tz > t0) || f.pos(tz).y >= clear) return f; speed *= .94; } return f;
}
function ballMaps() {
  const W = 1024, H = 512, c = document.createElement('canvas'), n = document.createElement('canvas'); c.width = n.width = W; c.height = n.height = H; const g = c.getContext('2d'), gn = n.getContext('2d'), a = g.createImageData(W, H), b = gn.createImageData(W, H); const Hh = new Float32Array(W * H), cols = [[245, 194, 30], [24, 74, 158], [244, 243, 236]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const th = (x + .5) / W * Math.PI * 2, ph = (y + .5) / H * Math.PI, dx = -Math.cos(th) * Math.sin(ph), dy = Math.cos(ph), dz = Math.sin(th) * Math.sin(ph), ax = Math.abs(dx), ay = Math.abs(dy), az = Math.abs(dz); let f, u, v;
    if (ax >= ay && ax >= az) { f = dx > 0 ? 0 : 1; u = dy / ax; v = dz / ax; } else if (ay >= az) { f = dy > 0 ? 2 : 3; u = dz / ay; v = dx / ay; } else { f = dz > 0 ? 4 : 5; u = dx / az; v = dy / az; }
    u = Math.atan(u) / (Math.PI / 4); v = Math.atan(v) / (Math.PI / 4); const s = (u + .22 * (1 - v * v) * (u > 0 ? -.2 : .2) + 1) * 1.5, k = Math.min(2, Math.floor(s)), e = Math.min(s - k, k + 1 - s) * .667, ed = Math.min(e, 1 - Math.abs(v)); const o = (y * W + x) * 4, col = k === 1 ? cols[2] : cols[(f + (k >> 1)) % 2], sh = .72 + .28 * Math.min(1, ed / .05), gr = 1 + (Math.random() - .5) * .05;
    for (let i = 0; i < 3; i++) a.data[o + i] = col[i] * sh * gr; a.data[o + 3] = 255; Hh[y * W + x] = Math.min(1, ed / .055) ** .5 * 3 + Math.random() * .22;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, dx = Hh[y * W + (x + 1) % W] - Hh[y * W + (x + W - 1) % W], dy = Hh[Math.min(H - 1, y + 1) * W + x] - Hh[Math.max(0, y - 1) * W + x]; b.data[o] = 128 - dx * 70; b.data[o + 1] = 128 + dy * 70; b.data[o + 2] = 235; b.data[o + 3] = 255; }
  g.putImageData(a, 0, 0); gn.putImageData(b, 0, 0); const t = new THREE.CanvasTexture(c), tn = new THREE.CanvasTexture(n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = tn.anisotropy = 8; return [t, tn];
}
export class Ball {
  constructor(scene) {
    const [map, normalMap] = ballMaps(); this.mesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 40, 28), new THREE.MeshStandardMaterial({ map, normalMap, roughness: .52, envMapIntensity: 1 })); this.mesh.castShadow = true; this.mesh.receiveShadow = true; scene.add(this.mesh); this.p = this.mesh.position; this.v = new THREE.Vector3(); this.f = null; this.mode = 'held'; this.q = new THREE.Quaternion(); this.spin = 0; this.axis = new THREE.Vector3(1, 0, 0);
  }
  fly(f) { this.f = f; this.mode = 'fly'; this.spin = f.spin; this.axis.copy(f.axis); }
  loose(v) { this.mode = 'loose'; this.v.copy(v); this.f = null; }
  hold(p) { this.mode = 'held'; this.f = null; this.p.copy(p); }
  update(now, dt, onBounce) {
    if (this.mode === 'fly') { this.f.pos(now, this.p); this.f.vel(now, this.v); }
    else if (this.mode === 'loose') {
      const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { this.v.y -= G * h; this.p.addScaledVector(this.v, h); if (this.p.y < BALL_R) { this.p.y = BALL_R; const vy = -this.v.y; if (vy > .5) { this.v.y = vy * .62; this.v.x *= .8; this.v.z *= .8; onBounce && onBounce(vy); } else { this.v.y = 0; this.v.x *= 1 - h * 1.1; this.v.z *= 1 - h * 1.1; } } if (Math.abs(this.p.x) > 9.6) this.v.x *= -.5, this.p.x = Math.sign(this.p.x) * 9.6; if (Math.abs(this.p.z) > 13.1) this.v.z *= -.5, this.p.z = Math.sign(this.p.z) * 13.1; } this.spin = this.v.length() / BALL_R * .5; this.axis.set(this.v.z, 0, -this.v.x).normalize();
    } else return;
    if (this.axis.lengthSq() > .5) { this.q.setFromAxisAngle(this.axis, Math.min(1.1, this.spin * dt)); this.mesh.quaternion.premultiply(this.q); }
  }
}
