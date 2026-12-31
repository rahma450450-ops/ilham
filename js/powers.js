// Power skins for serves: a dragon that carries the ball, a 100 m hammer from the sky, and a giant fist.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sfx } from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), UP = V(0, 1, 0);
export const POWERS = { dragon: { key: 'pDragon', name: 'Naga', tag: 'Naga' }, hammer: { key: 'pHammer', name: 'Palu 100 m', tag: 'Palu raksasa' }, fist: { key: 'pFist', name: 'Tinju Raksasa', tag: 'Tinju raksasa' } };

// ---------- drawing ----------
const NOISE = 'float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }';
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** cel-shaded solid that dissolves with a burning edge; `ink` draws the outline hull instead */
function toon(u, ink) {
  return new THREE.ShaderMaterial({ uniforms: u, side: ink ? THREE.BackSide : THREE.FrontSide, defines: ink ? { INK: 1 } : {}, vertexShader: `attribute vec3 color; attribute float glow; uniform float line; varying vec3 vN, vW, vC, vP; varying float vG; varying vec2 vU;
    void main(){ vec3 p = position; vN = normalize(mat3(modelMatrix) * normal); vC = color; vG = glow; vU = uv; vP = position; vec4 w = modelMatrix * vec4(p, 1.);
    #ifdef INK
      w.xyz += vN * line * (1. - glow * .8);
    #endif
      vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `uniform float dis, near, time, grain; uniform vec3 rim; varying vec3 vN, vW, vC, vP; varying float vG; varying vec2 vU; ${NOISE}
    void main(){ float d = distance(cameraPosition, vW); vec2 q = mod(floor(gl_FragCoord.xy), 4.); float dit = fract((q.x * 5. + q.y * 7. + q.x * q.y * 3.) / 16. + .03); if (d < near && d / near < dit * .7 + .3) discard;
      float k = dis > 0. ? dis * 1.2 - n3(vP * grain) : -1.; if (k > 0.) discard;
    #ifdef INK
      gl_FragColor = vec4(mix(vec3(.05, .02, .04), rim * 1.6, smoothstep(-.16, 0., k)), 1.);
    #else
      vec3 N = normalize(vN), E = normalize(cameraPosition - vW), c = vC; float l = dot(N, normalize(vec3(.45, .8, .35))), s = .50 + .30 * smoothstep(-.12, -.04, l) + .30 * smoothstep(.42, .50, l);
      if (vU.x > 0.) { vec2 g = vec2(vU.x * 12., vU.y); g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - vec2(.5, .0); float e = length(f * vec2(1., .85)); c *= .72 + .38 * smoothstep(.62, .5, e) * (.55 + .45 * smoothstep(.0, .5, e)); }
      float r = pow(1. - max(0., dot(N, E)), 2.6); vec3 o = c * s + rim * r * .85; o = mix(o, c * (1.9 + .5 * sin(time * 9. + vP.x * 3. + vP.z * 2.)), vG); o = mix(o, rim * 2.6, smoothstep(-.16, 0., k)); gl_FragColor = vec4(o, 1.);
    #endif
      ${END} }` });
}
const uni = (rim, near, line, grain) => ({ dis: { value: 0 }, near: { value: near }, time: { value: 0 }, grain: { value: grain }, line: { value: line }, rim: { value: new THREE.Color(rim) } });
const solid = (g, u) => { const o = new THREE.Group(), a = new THREE.Mesh(g, toon(u)), b = new THREE.Mesh(g, toon(u, true)); a.frustumCulled = b.frustumCulled = false; o.add(a, b); return o; };
/** paint a part and put it in place, ready for merging */
function part(g, c, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], glow = 0 } = {}) {
  g = g.index ? g : g.clone(); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); g.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...s))); const n = g.attributes.position.count, k = new THREE.Color(c), C = new Float32Array(n * 3), G = new Float32Array(n).fill(glow); for (let i = 0; i < n; i++) k.toArray(C, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('glow', new THREE.BufferAttribute(G, 1)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(-1), 2)); return g;
}
/** box with round edges */
function rbox(w, h, d, r, n = 6) { const g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, q = g.attributes.normal, a = V(), b = V(); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); for (const [k, m] of [['x', w], ['y', h], ['z', d]]) { const t = Math.round((a[k] / m + .5) * n); const e = m / 2 - r; if (t > 0 && t < n) b[k] = a[k] = -e + 2 * e * (t - 1) / (n - 2); else b[k] = clamp(a[k], -e, e); } a.sub(b); if (a.lengthSq() < 1e-9) a.fromBufferAttribute(q, i); a.normalize(); q.setXYZ(i, a.x, a.y, a.z); b.addScaledVector(a, r); p.setXYZ(i, b.x, b.y, b.z); } return g; }
/** tapering tube through points */
function horn(pts, r0, r1, n = 14, m = 7) { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.TubeGeometry(c, n, 1, m), p = g.attributes.position, q = V(); for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(r).add(o); p.setXYZ(k, q.x, q.y, q.z); } } return g; }
const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n), ball = (r, n = 12) => new THREE.SphereGeometry(r, n, n * .7 | 0);

// ---------- models ----------
const RINGS = 72, SIDES = 12, LEN = 9.5, girth = k => k < .12 ? .20 + k * 1.1 : .332 * Math.pow(Math.max(0, 1 - (k - .12) / .88), .8) + .012;
class Dragon {
  constructor(scene, pal) {
    const [main, dark, belly, mane, rim] = pal; this.u = uni(rim, 2.4, .022, 2.2); const H = [], A = (...a) => H.push(part(...a)), PI = Math.PI;
    A(rbox(.60, .46, .66, .16), main, { p: [0, .08, 0] }); A(rbox(.40, .20, .78, .09), main, { p: [0, .10, .60], r: [.06, 0, 0] }); A(rbox(.30, .12, .5, .05), dark, { p: [0, .21, .52], r: [.12, 0, 0] }); A(rbox(.36, .10, .74, .045), main, { p: [0, -.25, .42], r: [.40, 0, 0] }); A(rbox(.30, .05, .66, .02), '#8c1022', { p: [0, -.19, .44], r: [.40, 0, 0] }); A(rbox(.32, .05, .66, .02), '#8c1022', { p: [0, -.005, .58] });
    for (const s of [-1, 1]) {
      A(ball(.10), main, { p: [s * .13, .20, .92] }); A(ball(.035), '#200408', { p: [s * .14, .21, 1.01] }); A(rbox(.20, .10, .42, .045), dark, { p: [s * .20, .33, .20], r: [.22, -s * .25, s * .35] }); A(ball(.088), '#fff27a', { p: [s * .245, .20, .29], glow: 1 }); A(ball(.036), '#200408', { p: [s * .295, .20, .355] });
      for (let i = 0; i < 5; i++) A(cone(i ? .032 : .05, i ? .11 : .20, 5), '#fffbea', { p: [s * .165, i ? -.05 : -.08, .90 - i * .13], r: [PI, 0, 0] }); for (let i = 0; i < 4; i++) A(cone(i ? .028 : .042, i ? .09 : .17, 5), '#fffbea', { p: [s * .145, -.30 + i * .052, .72 - i * .13], r: [.4, 0, 0] });
      A(horn([[s * .17, .28, -.12], [s * .26, .56, -.36], [s * .30, .66, -.72], [s * .24, .86, -1.02]], .066, .012), mane); A(horn([[s * .285, .62, -.52], [s * .42, .72, -.62], [s * .46, .88, -.60]], .04, .008, 8, 6), mane); A(horn([[s * .15, .12, .92], [s * .50, .20, .95], [s * .74, .02, .50], [s * .66, .16, -.10], [s * .86, .04, -.62]], .030, .005, 26, 5), mane, { glow: .35 });
      A(cone(.09, .34, 5), main, { p: [s * .37, .14, -.20], r: [-1.1, 0, -s * .75] });
    }
    for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, k = i % 2; A(cone(.10, k ? .72 : .52, 5), mane, { p: [Math.sin(a) * .29, .07 + Math.cos(a) * .27, -.42 - k * .06], r: [-PI / 2 + Math.cos(a) * -.42, 0, 0], glow: .25 }); } for (let i = 0; i < 5; i++) A(cone(.05, .30, 5), mane, { p: [(i - 2) * .07, -.42 + Math.abs(i - 2) * .02, .42 - Math.abs(i - 2) * .06], r: [PI - .5, 0, 0], glow: .25 });
    this.head = solid(mergeGeometries(H), this.u);
    // body: rings are laid along the path every frame
    const n = RINGS * (SIDES + 1), g = this.g = new THREE.BufferGeometry(), F = RINGS / 2 | 0, N = n + F * 6; this.pos = new Float32Array(N * 3); this.nor = new Float32Array(N * 3); const C = new Float32Array(N * 3), G = new Float32Array(N), U = new Float32Array(N * 2), ix = []; const cm = new THREE.Color(main), cb = new THREE.Color(belly), cd = new THREE.Color(dark), cf = new THREE.Color(mane), t = new THREE.Color();
    for (let i = 0; i < RINGS; i++) for (let j = 0; j <= SIDES; j++) { const k = i * (SIDES + 1) + j, y = Math.cos(j / SIDES * PI * 2); t.copy(y < -.45 ? cb : y > .75 ? cd : cm).toArray(C, k * 3); U[k * 2] = y < -.45 ? -1 : j / SIDES + .001; U[k * 2 + 1] = i * .9; if (i < RINGS - 1 && j < SIDES) ix.push(k, k + 1, k + SIDES + 1, k + 1, k + SIDES + 2, k + SIDES + 1); }
    for (let i = 0; i < F * 6; i++) { cf.toArray(C, (n + i) * 3); G[n + i] = .3; U[(n + i) * 2] = -1; ix.push(n + i); } g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('glow', new THREE.BufferAttribute(G, 1)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); this.body = solid(g, this.u);
    const L = s => { const P = [part(horn([[0, 0, 0], [s * .30, -.16, -.10], [s * .36, -.40, .08]], .11, .055, 8, 7), main), part(ball(.075), main, { p: [s * .36, -.42, .10] })]; for (let i = -1; i < 2; i++) P.push(part(horn([[s * .36 + i * .04, -.43, .12], [s * .36 + i * .10, -.44, .25], [s * .36 + i * .11, -.54, .32]], .032, .004, 6, 5), mane)); return solid(mergeGeometries(P), this.u); }; this.legs = [[.20, -1], [.20, 1], [.58, -1], [.58, 1]].map(([k, s]) => { const o = L(s); o.k = k; return o; });
    const T = []; for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; T.push(part(cone(.07, i ? .55 : .8, 5), mane, { p: [Math.sin(a) * .08 * !!i, Math.cos(a) * .08 * !!i, -.25], r: [-PI / 2 - Math.cos(a) * .4 * !!i, 0, 0], glow: .35 })); } this.tail = solid(mergeGeometries(T), this.u); this.o = new THREE.Group(); this.o.add(this.head, this.body, this.tail, ...this.legs); this.o.visible = false; scene.add(this.o); this.hist = []; this.dir = V(0, 0, 1);
  }
  start(p) { this.pl = p; this.m = 'coil'; this.t = 0; this.w = 0; this.a = p.face + Math.PI; this.o.visible = true; this.at = V(p.x + Math.sin(this.a) * 1.25, -.5, p.z + Math.cos(this.a) * 1.25); this.hist = [this.at.clone(), V(this.at.x, -LEN - 2, this.at.z)]; this.dir.set(0, 1, 0); this.u.dis.value = 0; }
  launch(f) { this.m = 'fly'; this.t = 0; this.f = f; this.from = this.at.clone(); this.vel = V(f.v0.x, 0, f.v0.z).normalize(); }
  stop() { this.o.visible = false; this.m = ''; }
  update(dt, g) {
    if (!this.m) return; this.t += dt; const t = this.t, b = g.ball.p, M = g.M, h = this.at, old = h.clone();
    if (this.m === 'coil') { const p = this.pl; this.a += dt * 5.2; const y = Math.min(1.5, -.4 + t * .62); h.set(p.x + Math.sin(this.a) * 1.2, y, p.z + Math.cos(this.a) * 1.2); if (M.state !== 'toss' && t > .2) { this.m = 'exit'; this.t = 0; this.vel = this.dir.clone(); } }
    else if (this.m === 'fly') { const k = clamp(t / .16, 0, 1), to = b.clone().addScaledVector(this.dir, -.86); h.copy(this.from).lerp(to, k * k * (3 - 2 * k)); this.w = Math.min(1, this.w + dt * 3); if (M.f !== this.f || M.now > this.f.tl) { this.m = 'exit'; this.t = 0; this.vel.copy(this.dir).setY(Math.max(0, this.dir.y)); } }
    else { this.vel.lerp(V(this.vel.x, 1.1, this.vel.z).normalize(), 1 - Math.exp(-dt * 4)); h.addScaledVector(this.vel, dt * 19); h.y = Math.max(.35, h.y); this.u.dis.value = clamp((t - .15) / .75, 0, 1); if (t > .95) return this.stop(); }
    const d = h.clone().sub(old); if (d.lengthSq() > 1e-6) this.dir.lerp(d.normalize(), 1 - Math.exp(-dt * (this.m === 'fly' ? 30 : 14))).normalize(); const H = this.hist; if (h.distanceTo(H[0]) > .08) H.unshift(h.clone()); this.u.time.value += dt; this.lay();
    if (H.length > 400) H.length = 400;
  }
  /** spread the rings over the path behind the head */
  lay() {
    const H = this.hist, R = this.F ||= Array.from({ length: RINGS }, () => ({ p: V(), t: V(), r: V(), u: V() })), step = LEN / (RINGS - 1), s0 = .28; let i = 0, a = this.at, b = H[0], L = a.distanceTo(b), done = 0; const tm = this.u.time.value;
    for (let k = 0; k < RINGS; k++) { const s = s0 + k * step; while (done + L < s && i < H.length - 1) { done += L; a = H[i++]; b = H[i]; L = a.distanceTo(b); } const o = R[k]; o.p.copy(a); if (L > 1e-5) o.p.addScaledVector(V().copy(b).sub(a), (s - done) / L); }
    for (let k = 0; k < RINGS; k++) { const o = R[k]; o.t.copy(R[Math.max(0, k - 2)].p).sub(R[Math.min(RINGS - 1, k + 2)].p); if (o.t.lengthSq() < 1e-8) o.t.copy(this.dir); o.t.normalize(); o.r.crossVectors(UP, o.t); if (o.r.lengthSq() < .02) o.r.copy(k ? R[k - 1].r : V(1, 0, 0)); o.r.normalize(); if (k && o.r.dot(R[k - 1].r) < 0) o.r.negate(); o.u.crossVectors(o.t, o.r); }
    const S = R.map((o, k) => { const s = k * step, am = this.w * .62 * (1 - Math.exp(-s * .55)), an = s * 1.25 - tm * 11; return o.p.clone().addScaledVector(o.r, Math.cos(an) * am).addScaledVector(o.u, Math.sin(an) * am); }); for (let k = 0; k < RINGS; k++) { const o = R[k]; o.p.copy(S[k]); o.t.copy(S[Math.max(0, k - 1)]).sub(S[Math.min(RINGS - 1, k + 1)]).normalize(); o.r.addScaledVector(o.t, -o.r.dot(o.t)).normalize(); o.u.crossVectors(o.t, o.r); }
    const P = this.pos, N = this.nor, q = V(); let j = 0; for (let k = 0; k < RINGS; k++) { const o = R[k], r = girth(k / (RINGS - 1)); for (let m = 0; m <= SIDES; m++, j += 3) { const a = m / SIDES * Math.PI * 2; q.copy(o.r).multiplyScalar(Math.sin(a)).addScaledVector(o.u, Math.cos(a)); q.toArray(N, j); P[j] = o.p.x + q.x * r; P[j + 1] = o.p.y + q.y * r; P[j + 2] = o.p.z + q.z * r; } }
    for (let k = 0; k < (RINGS / 2 | 0); k++) { const o = R[k * 2], e = R[Math.min(RINGS - 1, k * 2 + 1)], r = girth(k * 2 / RINGS), A = o.p.clone().addScaledVector(o.u, r * .85).addScaledVector(o.t, .08), B = e.p.clone().addScaledVector(e.u, r * .85), T = e.p.clone().addScaledVector(e.u, r * 1.9 + .03).addScaledVector(e.t, -.10); for (const [v, s] of [[A, 1], [B, 1], [T, 1], [A, -1], [T, -1], [B, -1]]) { v.toArray(P, j); q.copy(o.r).multiplyScalar(s).toArray(N, j); j += 3; } }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; const put = (o, f, z) => { o.matrixAutoUpdate = false; o.matrix.makeBasis(f.r, f.u, f.t).setPosition(z); }; const f = R[0], hd = { t: this.dir, r: V().crossVectors(UP, this.dir), u: V() }; if (hd.r.lengthSq() < .02) hd.r.copy(f.r); hd.r.normalize(); hd.u.crossVectors(hd.t, hd.r); put(this.head, hd, this.at); this.head.matrix.scale(V(.82, .82, .82)); for (const l of this.legs) { const o = R[l.k * RINGS | 0]; put(l, o, o.p); } put(this.tail, R[RINGS - 1], R[RINGS - 1].p);
  }
}
class Hammer {
  constructor(scene) {
    this.u = uni('#ff9a2e', 1.5, .13, .32); const P = [], A = (...a) => P.push(part(...a)), PI = Math.PI;
    A(rbox(10, 8, 8, .7), '#59627a', { p: [0, 4.4, 0] }); for (const s of [-1, 1]) { A(rbox(3.2, 8.8, 8.8, .9), '#8b95ad', { p: [s * 5.6, 4.4, 0] }); A(rbox(.7, 9.1, 9.1, .3), '#ffb52e', { p: [s * 3.7, 4.55, 0] }); A(rbox(.5, 6, 6, .2), '#ffb52e', { p: [s * 7.2, 4.4, 0] }); A(ball(1.5), '#ff7a1e', { p: [s * 7.3, 4.4, 0], s: [.35, 1, 1], glow: 1 }); }
    for (const s of [-1, 1]) { const z = s * 4.02; A(rbox(.5, 4.6, .24, .1), '#ffb03a', { p: [0, 4.4, z], glow: 1 }); for (const r of [-1, 1]) { A(rbox(.45, 2.9, .24, .1), '#ffb03a', { p: [r * 1.0, 5.6, z], r: [0, 0, r * .8], glow: 1 }); A(rbox(.45, 2.9, .24, .1), '#ffb03a', { p: [r * 1.0, 3.6, z], r: [0, 0, r * .8], glow: 1 }); } }
    A(new THREE.CylinderGeometry(1.9, 2.5, 2.2, 14), '#ffb52e', { p: [0, 9.4, 0] }); A(new THREE.CylinderGeometry(1.05, 1.15, 88, 14), '#6b3a20', { p: [0, 54, 0] }); for (let i = 0; i < 17; i++) A(new THREE.CylinderGeometry(1.3, 1.3, i % 4 ? .7 : 1.8, 14), i % 4 ? '#3a2018' : '#ffb52e', { p: [0, 14 + i * 5, 0], r: [0, 0, i % 4 ? .18 : 0] }); A(ball(2.2), '#ffb52e', { p: [0, 99, 0] });
    this.o = solid(mergeGeometries(P), this.u); this.o.visible = false; scene.add(this.o);
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256); g.lineJoin = 'round'; const crack = (a, r, L, w) => { let x = Math.cos(a) * r, y = Math.sin(a) * r; for (let i = 0, n = L / 13 | 0; i < n; i++) { const k = 1 - i / n; const z = a + (i % 2 ? 1 : -1) * rnd(.15, .75), X = x + Math.cos(z) * 13, Y = y + Math.sin(z) * 13; if (Math.hypot(X, Y) > 250) break; g.lineWidth = w * k + 1; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); x = X; y = Y; if (Math.random() < .16 && w > 3) { g.save(); g.translate(x, y); crack(a + rnd(.5, .9) * (Math.random() < .5 ? -1 : 1), 0, L * k * .5, w * k * .6); g.restore(); } } };
    g.strokeStyle = '#1a0f12'; for (let i = 0; i < 15; i++) crack(i / 15 * PI * 2 + rnd(-.1, .1), rnd(20, 50), rnd(150, 230), 9); g.strokeStyle = 'rgba(255,150,50,.95)'; for (let i = 0; i < 9; i++) crack(i / 9 * PI * 2 + rnd(-.1, .1), rnd(15, 40), rnd(70, 130), 3); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    this.crack = new THREE.Mesh(new THREE.PlaneGeometry(15, 15).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.crack.position.y = .014; this.crack.renderOrder = 2; this.crack.visible = false;
    const s = document.createElement('canvas'); s.width = s.height = 64; const k = s.getContext('2d'), q = k.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(.7, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = q; k.fillRect(0, 0, 64, 64); this.shade = new THREE.Mesh(new THREE.PlaneGeometry(19, 12).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(s), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.shade.position.y = .012; this.shade.renderOrder = 1; this.shade.visible = false; scene.add(this.crack, this.shade);
  }
  start(f, early) { this.f = f; this.t = 0; this.hit = false; this.x = f.land.x * .3; this.z = Math.sign(f.land.z) * 6; this.at = f.tl - (early ? 1.25 : .85); this.on = true; this.sent = false; this.o.rotation.y = rnd(-.12, .12); this.u.dis.value = 0; }
  stop() { this.on = false; this.o.visible = this.shade.visible = this.crack.visible = false; }
  update(dt, g, P) {
    if (!this.on) return; const M = g.M; this.u.time.value += dt;
    if (!this.hit) { if (M.f !== this.f) return this.stop(); const L = this.at - M.now, k = clamp(1 - L / 1.0, 0, 1); if (!this.sent && L < 1.05) { this.sent = true; sfx.play('skyFall', { v: 1, rate: 1.3 }); } this.o.visible = k > 0; this.shade.visible = L < 1.2; this.shade.material.opacity = clamp(1 - L / 1.2, 0, 1) * .9; this.shade.position.x = this.x; this.shade.position.z = this.z; this.o.position.set(this.x, 110 * (1 - k ** 1.35), this.z); if (L > 0) return; this.hit = true; this.t = 0; this.o.position.y = -.15; this.crack.visible = true; this.crack.position.x = this.x; this.crack.position.z = this.z; this.crack.rotation.y = rnd(0, 6); P.slam(g, V(this.x, 0, this.z)); return; }
    this.t += dt; this.u.dis.value = clamp((this.t - .16) / .5, 0, 1); this.o.visible = this.t < .68; this.shade.visible = this.t < .3; this.crack.material.opacity = clamp((4 - this.t) / 1.2, 0, 1); if (this.t > 4) this.stop();
  }
}
class Fist {
  constructor(scene) {
    this.u = uni('#ffb52e', 3.2, .035, 1.1); const P = [], A = (...a) => P.push(part(...a)), R = '#e3242b', D = '#b3121d', PI = Math.PI;
    A(rbox(1.06, .84, .92, .20), R, { p: [0, 0, -.10] });
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .262, l = [0, .03, .02, -.03][i]; A(rbox(.250, .46, .36, .105), R, { p: [x, .16 + l * .5, .42 + l], r: [.06, 0, (1.5 - i) * .03] }); A(rbox(.244, .34, .34, .10), D, { p: [x, -.20, .40 + l], r: [-.10, 0, 0] }); A(ball(.135), R, { p: [x, .36 + l, .34 + l], s: [.95, .8, 1.1] }); }
    A(rbox(.60, .24, .27, .11), R, { p: [.20, -.33, .60], r: [0, .16, .18] }); A(rbox(.30, .34, .60, .13), R, { p: [.50, -.22, .22], r: [.25, .25, .2] });
    A(new THREE.CylinderGeometry(.43, .50, .36, 22), '#fff6e0', { p: [0, 0, -.68], r: [PI / 2, 0, 0] }); A(new THREE.CylinderGeometry(.525, .525, .09, 22), '#ffbf2e', { p: [0, 0, -.84], r: [PI / 2, 0, 0], glow: .5 }); A(new THREE.CylinderGeometry(.40, .30, 1.5, 22, 4), '#ffbf2e', { p: [0, 0, -1.6], r: [PI / 2, 0, 0], glow: .15 });
    this.o = solid(mergeGeometries(P), this.u); this.o.visible = false; this.o.scale.setScalar(5.2); scene.add(this.o);
    // the wall of air it pushes: cones of wind and streaks
    this.wind = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, .035, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false, toneMapped: false }), 70); this.wind.frustumCulled = false; this.wind.visible = false; this.sk = Array.from({ length: 70 }, () => ({}));
    this.cone = new THREE.Mesh(new THREE.CylinderGeometry(1, .42, 1, 40, 1, true).rotateX(PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, time: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 v; uniform float k, time; ${NOISE} void main(){ float a = v.x * 6.2832, n = n3(vec3(cos(a) * 5., sin(a) * 5., v.y * 2.2 - time * 9.)); float s = smoothstep(.45, .72, n) * smoothstep(0., .15, v.y) * smoothstep(1., .55, v.y); gl_FragColor = vec4(vec3(1.), s * k * .75);${END} }` })); this.cone.visible = false; this.cone.frustumCulled = false; scene.add(this.wind, this.cone);
  }
  start(p, T) { this.pl = p; this.m = 'form'; this.t = 0; this.T = T; this.u.dis.value = 1; this.dir = V(Math.sin(p.face), 0, Math.cos(p.face)); }
  launch(f) { this.m = 'go'; this.t = 0; this.f = f; this.p0 = f.p0.clone(); this.dir = V(f.v0.x, 0, f.v0.z).normalize(); this.end = Math.max(2, Math.abs(f.p0.z) / Math.abs(this.dir.z || 1) - .7); this.from = this.o.position.clone(); }
  stop() { this.m = ''; this.o.visible = this.wind.visible = this.cone.visible = false; }
  update(dt, g, P) {
    if (!this.m) return; this.t += dt; this.u.time.value += dt; const o = this.o, t = this.t, M = g.M; this.u.near.value = g.shot ? 3.2 : 5;
    if (this.m === 'form') { if (M.state !== 'toss' && t > .2) return this.stop(); const k = clamp((t - this.T + .75) / .7, 0, 1), p = this.pl; o.visible = k > 0; this.u.dis.value = 1 - k; const back = 4.4 + k * 1.3; o.position.set(p.x - this.dir.x * back, 3.1 + Math.sin(t * 30) * .03 * k, p.z - this.dir.z * back); this.aim(); return; }
    this.u.dis.value = Math.max(0, this.u.dis.value - dt * 8); const b = g.ball.p;
    if (this.m === 'go') { const s = b.clone().sub(this.p0).dot(this.dir), e = Math.min(s - .5, this.end), k = clamp(t / .12, 0, 1), to = this.p0.clone().addScaledVector(this.dir, e - 3); to.y = 3.1; o.position.copy(this.from).lerp(to, k); this.aim(); if (e >= this.end || M.f !== this.f) { this.m = 'stop'; this.t = 0; this.blow(); P.gale(g, o.position.clone().addScaledVector(this.dir, 3.1), this.dir); } return; }
    const quick = !g.shot && this.pl.team === 0; this.u.dis.value = quick ? Math.min(1, this.u.dis.value + dt * 9) : clamp((t - .28) / .45, 0, 1); o.visible = t < .75 && this.u.dis.value < 1; o.position.addScaledVector(this.dir, dt * 1.2 * Math.exp(-t * 6)); const c = this.cone; c.visible = this.wind.visible = t < .85; if (!c.visible) return this.stop(); const L = Math.min(13, 2 + t * 46), w = 1.6 + L * .36; c.scale.set(w, Math.min(w, 4.2), L); c.position.copy(o.position).addScaledVector(this.dir, 2.8 + L / 2); c.lookAt(c.position.clone().add(this.dir)); c.material.uniforms.k.value = clamp((.85 - t) / .4, 0, 1) * (g.shot ? 1 : .4); c.material.uniforms.time.value += dt;
    const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), z = V(0, 0, 1); this.sk.forEach((a, i) => { a.p.addScaledVector(a.v, dt); q.setFromUnitVectors(z, V().copy(a.v).normalize()); mt.compose(a.p, q, V(1, 1, a.l * clamp(t * 12, .1, 1))); this.wind.setMatrixAt(i, mt); }); this.wind.instanceMatrix.needsUpdate = true; this.wind.material.opacity = clamp((.7 - t) / .4, 0, 1) * .85;
  }
  aim() { this.o.lookAt(this.o.position.clone().add(this.dir)); }
  blow() { const d = this.dir, r = V(d.z, 0, -d.x); for (const a of this.sk) { const x = rnd(-1, 1), y = rnd(-1, 1); a.p = this.o.position.clone().addScaledVector(d, rnd(1.5, 4)).addScaledVector(r, x * 2.4); a.p.y = Math.max(.1, a.p.y + y * 1.9); a.v = d.clone().multiplyScalar(rnd(26, 48)).addScaledVector(r, x * 9); a.v.y = y * 4; a.l = rnd(.8, 3.2); } }
}
const AURA = { dragon: ['#ff3b1e', '#ffd23f'], dragon2: ['#1e7bff', '#c8f4ff'], hammer: ['#ff8a1e', '#fff1a8'], fist: ['#ffc21e', '#ffffff'] };
export class Powers {
  constructor(scene) {
    this.red = new Dragon(scene, ['#c9162c', '#7d0a1c', '#ffdf9a', '#ffc02e', '#ff8a2a']); this.blue = new Dragon(scene, ['#1c66d8', '#0b2f86', '#dff6ff', '#9fe8ff', '#5ad0ff']); this.hammer = new Hammer(scene); this.fist = new Fist(scene); this.all = [this.red, this.blue, this.hammer, this.fist]; this.q = 0; this.gust = V();
    this.au = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, k: { value: 0 }, time: { value: 0 } }; this.aura = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.9).translate(0, 1.36, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.au, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 v; uniform vec3 a, b; uniform float k, time; ${NOISE} void main(){ vec2 p = vec2(v.x * 2. - 1., v.y); float n = n3(vec3(p.x * 5., p.y * 3. - time * 4.5, time * .8)) * .6 + n3(vec3(p.x * 11., p.y * 6. - time * 9., 3.)) * .4; float w = .62 * pow(max(0., 1. - p.y), .55) * smoothstep(-.02, .16, p.y) + .06; float d = 1. - abs(p.x) / w; d += (n - .58) * (.7 + p.y * 2.4); float o = smoothstep(.0, .10, d); float core = smoothstep(.12, .62, d); gl_FragColor = vec4(mix(b * 1.1, a, core), o * k * mix(.85, .32, core) * (1. - p.y * .45));${END} }` })); this.aura.visible = false; this.aura.renderOrder = 1; scene.add(this.aura);
  }
  get busy() { return this.all.some(o => o.m || o.on); }
  clear() { for (const o of this.all) o.stop(); this.who = null; this.q = 0; this.gust.set(0, 0, 0); this.aura.visible = false; }
  /** the serve begins: aura on, and the power starts to form */
  begin(d) { this.clear(); const k = d.pw; if (!k) return; this.who = d.p; this.kind = k; const blue = k === 'dragon' && d.type.id === 'jumpFloat', c = AURA[blue ? 'dragon2' : k]; this.au.a.value.set(c[0]); this.au.b.value.set(c[1]); this.ak = 0; sfx.play('power', { v: .8 }); if (k === 'dragon') { (this.cur = blue ? this.blue : this.red).start(d.p); sfx.play('roar', { v: .45, rate: 1.25, delay: .25 }); } else if (k === 'fist') this.fist.start(d.p, d.c.contact); }
  hit(f) { const k = this.kind; if (!this.who) return ''; const foe = this.who.team === 1; this.who = null; if (k === 'dragon') { this.cur.launch(f); sfx.play('roar'); sfx.play('fireW'); } else if (k === 'fist') { this.fist.launch(f); sfx.play('gust', { rate: 1.3 }); } else this.hammer.start(f, foe); return k; }
  slam(g, p) {
    sfx.play('anvil'); sfx.play('boomX'); sfx.play('quake', { delay: .08 }); this.q = 1; g.buzz(180); if (g.cine) g.hud.flash('#fff0d0', g.calm ? .1 : .45); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; g.fx.dust(V(clamp(p.x + Math.cos(a) * 7.5, -14, 14), .1, p.z + Math.sin(a) * 5), 14, 1.7, '#d8cdb8'); } for (const s of [9, 14, 20]) g.fx.ring(V(p.x, .03, p.z), s > 9 ? '#ffffff' : '#ffb03a', s); for (const q of g.M.court.flat()) { g.feel(q, { surprised: 1, o: .7 }, 1.4); if (Math.random() < .5) g.fx.sym('shock', q, 1.1); }
  }
  gale(g, p, dir) {
    sfx.play('blast'); sfx.play('gust'); this.q = Math.max(this.q, .6); this.gust.copy(dir).multiplyScalar(26); g.buzz(90); if (g.cine) g.hud.flash('#fff', g.calm ? .08 : .3); const s = Math.sign(dir.z) || 1; for (let i = 0; i < 12; i++) g.fx.dust(V(rnd(-4.5, 4.5), .08, s * rnd(.5, 9)), 8, 1.3, '#e8e0d0'); g.fx.ring(p, '#ffffff', 2.6, false); for (const q of g.M.court.flat()) if (Math.sign(q.z) === s) g.feel(q, { surprised: 1, o: .6 }, 1.3);
  }
  update(dt, g, show) {
    const cam = g.view.cam, w = this.who; if (w && g.M.state !== 'toss' && g.M.state !== 'rally') this.who = null; this.ak = clamp((this.ak || 0) + dt * (this.who ? 3 : -3.5), 0, 1); this.au.k.value = this.ak; this.au.time.value += dt; this.aura.visible = show && this.ak > 0; if (w) this.last = w; const p = this.last;
    if (p && this.aura.visible) { const a = Math.atan2(cam.position.x - p.x, cam.position.z - p.z); this.aura.position.set(p.x - Math.sin(a) * .28, p.y, p.z - Math.cos(a) * .28); this.aura.rotation.y = a; if (Math.hypot(cam.position.x - p.x, cam.position.z - p.z) < .7) this.aura.visible = false; }
    if (!show) { if (this.busy) this.clear(); return; } for (const o of this.all) o.update(dt, g, this); this.q *= Math.exp(-dt * 2.6); this.gust.multiplyScalar(Math.exp(-dt * 2.4));
  }
  /** camera shake for this frame */
  shake(t) { const q = this.q; if (q < .02) return null; return [Math.sin(t * 71) * q * .20 + rnd(-.05, .05) * q, Math.sin(t * 89 + 1) * q * .24 + rnd(-.05, .05) * q, Math.sin(t * 63 + 2) * q * .035]; }
}
