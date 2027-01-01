// Efek kekuatan: partikel bercahaya, gelombang kejut, proyektil, dan jurus khusus.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { P } from './models.js';

const TAU = Math.PI * 2;
const R = (a = 0, b = 1) => a + Math.random() * (b - a);
const hdr = (c, k = 2) => new THREE.Color(c).multiplyScalar(k);
const ease = k => 1 - (1 - k) ** 3;
const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const add = (color, opacity = 1, k = 2) => new THREE.MeshBasicMaterial({ color: hdr(color, k), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });

const solid = (color, k = 1) => new THREE.MeshBasicMaterial({ color: hdr(color, k), toneMapped: false });

// ------------------------------------------------------------ partikel
class Particles {
  constructor(scene, max, additive) {
    this.max = max; this.list = [];
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.size = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('pcolor', new THREE.BufferAttribute(this.col, 4));
    g.setAttribute('psize', new THREE.BufferAttribute(this.size, 1));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { scale: { value: 600 } },
      vertexShader: `attribute vec4 pcolor; attribute float psize; uniform float scale; varying vec4 c;
        void main(){ c = pcolor; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = psize * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec4 c; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
        float a = pow(1.0 - d, ${additive ? '1.4' : '0.8'}); gl_FragColor = vec4(c.rgb * (1.0 + ${additive ? '1.6' : '0.0'} * pow(1.0 - d, 4.0)), c.a * a); }`,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 11 : 10;
    scene.add(this.points);
  }
  spawn(p) { if (this.list.length >= this.max) this.list.shift(); this.list.push(p); }
  update(dt) {
    let n = 0;
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      p.age += dt;
      if (p.age >= p.life) continue;
      const drag = Math.exp(-p.drag * dt);
      p.vx *= drag; p.vy = p.vy * drag - p.grav * dt; p.vz *= drag;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.03 && p.vy < 0) { p.y = 0.03; p.vy *= -0.3; }
      const k = p.age / p.life;
      L[n] = p;
      this.pos[n * 3] = p.x; this.pos[n * 3 + 1] = p.y; this.pos[n * 3 + 2] = p.z;
      const c = p.c1, d = p.c2;
      this.col[n * 4] = c.r + (d.r - c.r) * k; this.col[n * 4 + 1] = c.g + (d.g - c.g) * k; this.col[n * 4 + 2] = c.b + (d.b - c.b) * k;
      this.col[n * 4 + 3] = p.a * (k < 0.1 ? k * 10 : 1 - (k - 0.1) / 0.9);
      this.size[n] = p.s1 + (p.s2 - p.s1) * k;
      n++;
    }
    L.length = n;
    const g = this.points.geometry;
    g.setDrawRange(0, n);
    for (const k of ['position', 'pcolor', 'psize']) g.attributes[k].needsUpdate = true;
  }
}

const colorCache = new Map();
const C = (hex, k = 1) => { const key = hex + ':' + k; if (!colorCache.has(key)) colorCache.set(key, hdr(hex, k)); return colorCache.get(key); };

export class FX {
  constructor(world) {
    this.world = world;
    this.group = new THREE.Group();
    world.scene.add(this.group);
    this.glow = new Particles(world.scene, 6000, true);
    this.dust = new Particles(world.scene, 1800, false);
    this.items = [];          // objek sementara
    this.bound = new Map();   // objek yang mengikuti zona / proyektil
    this.lights = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffffff, 0, 11, 1.6); world.scene.add(l); return { l, t: 0, dur: 1, i: 0 }; });
    this.li = 0;
  }
  get density() { return this.world.quality === 'tinggi' ? 1 : 0.4; }

  clear() {
    for (const it of this.items) this.drop(it.obj);
    for (const b of this.bound.values()) this.drop(b.obj);
    this.items = []; this.bound.clear();
    this.glow.list.length = 0; this.dust.list.length = 0;
    for (const q of this.lights) { q.t = 0; q.l.intensity = 0; }
  }
  drop(obj) {
    this.group.remove(obj);
    obj.traverse(o => { o.geometry?.dispose(); if (o.material) for (const m of [o.material].flat()) m.dispose(); });
  }
  temp(obj, dur, update, done) { this.group.add(obj); const it = { obj, t: 0, dur, update, done }; this.items.push(it); update?.(0, obj, 0); return it; }
  later(t, fn) { this.items.push({ obj: new THREE.Object3D(), t: 0, dur: t, done: fn }); }

  light(x, y, z, color, intensity = 40, dur = 0.45) {
    const q = this.lights[this.li++ % this.lights.length];
    q.l.position.set(x, y, z); q.l.color.set(color); q.i = intensity; q.t = dur; q.dur = dur;
  }

  // semburan partikel
  burst(x, y, z, o = {}) {
    const { n = 20, color = 0xffaa33, color2 = color, speed = 3, up = 1, size = 0.28, size2 = 0.02, life = 0.6, grav = 3, drag = 2, k = 1.6, spread = 0.1, dust = false, alpha = 1 } = o;
    const sys = dust ? this.dust : this.glow;
    const c1 = C(color, dust ? 1 : k), c2 = C(color2, dust ? 1 : k * 0.7);
    for (let i = 0; i < Math.ceil(n * this.density); i++) {
      const a = R(0, TAU), e = R(-0.3, 1) * up, sp = R(0.3, 1) * speed;
      sys.spawn({ x: x + R(-spread, spread), y: y + R(-spread, spread) * 0.5, z: z + R(-spread, spread), vx: Math.cos(a) * sp * Math.cos(e), vy: Math.sin(e) * sp + R(0, up), vz: Math.sin(a) * sp * Math.cos(e), age: 0, life: life * R(0.6, 1.25), s1: size * R(0.7, 1.3), s2: size2, c1, c2, a: alpha, grav, drag });
    }
  }
  one(x, y, z, o) {
    const { color = 0xffaa33, color2 = color, size = 0.3, size2 = 0.02, life = 0.4, vx = 0, vy = 0, vz = 0, grav = 0, drag = 0, k = 1.6, dust = false, alpha = 1 } = o;
    (dust ? this.dust : this.glow).spawn({ x, y, z, vx, vy, vz, age: 0, life, s1: size, s2: size2, c1: C(color, dust ? 1 : k), c2: C(color2, dust ? 1 : k), a: alpha, grav, drag });
  }

  ring(x, z, color, r0, r1, dur = 0.5, width = 0.2, y = 0.12) {
    const m = new THREE.Mesh(new THREE.RingGeometry(1 - width, 1, 48).rotateX(-Math.PI / 2), add(color));
    m.position.set(x, y, z);
    this.temp(m, dur, k => { const s = r0 + (r1 - r0) * ease(k); m.scale.set(s, 1, s); m.material.opacity = 1 - k * k; });
  }
  disc(x, z, color, r, dur, opacity = 0.5, additive = true) {
    const mat = additive ? add(color, opacity, 1.1) : new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), mat);
    m.position.set(x, 0.1 + Math.random() * 0.01, z);
    this.temp(m, dur, k => { const s = r * Math.min(1, k * dur * 6); m.scale.set(s, 1, s); m.material.opacity = opacity * Math.min(1, (1 - k) * 3); });
  }
  orb(x, y, z, color, r0, r1, dur = 0.35, k0 = 2.6) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), add(color, 0.9, k0));
    m.position.set(x, y, z);
    this.temp(m, dur, k => { m.scale.setScalar(r0 + (r1 - r0) * ease(k)); m.material.opacity = 0.9 * (1 - k); });
  }
  dome(x, z, color, r, dur = 0.7) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { c: { value: hdr(color, 2.2) }, o: { value: 1 } },
      vertexShader: 'varying vec3 n, v; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); n = normalize(normalMatrix*normal); v = -mv.xyz; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 c; uniform float o; varying vec3 n, v; void main(){ float f = pow(1.0 - abs(dot(normalize(n), normalize(v))), 1.6); gl_FragColor = vec4(c, (f + 0.08) * o); }',
    }));
    m.position.set(x, 0, z);
    this.temp(m, dur, k => { m.scale.setScalar(0.2 + r * ease(k)); m.material.uniforms.o.value = 1 - k; });
  }
  pillar(x, z, color, r, h, dur = 0.8) {
    const g = new THREE.Group();
    for (const [rr, op, kk] of [[1, 0.2, 1.1], [0.55, 0.4, 1.6], [0.22, 0.8, 2.4]]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.75, rr, 1, 24, 1, true).translate(0, 0.5, 0), add(color, op, kk));
      m.userData.op = op; g.add(m);
    }
    g.position.set(x, 0, z);
    this.temp(g, dur, k => {
      const grow = Math.min(1, k * 5), fade = 1 - Math.max(0, (k - 0.5) * 2);
      g.scale.set(r * (0.4 + grow * 0.6) * (0.3 + fade * 0.7), h * ease(grow), r * (0.4 + grow * 0.6) * (0.3 + fade * 0.7));
      g.rotation.y += 0.25;
      for (const m of g.children) m.material.opacity = m.userData.op * fade;
    });
  }
  explosion(x, z, r = 1.2, color = 0xff7a1a, y = 0.6) {
    this.orb(x, y, z, 0xfff0c0, r * 0.2, r * 0.9, 0.22, 3);
    this.orb(x, y, z, color, r * 0.4, r * 1.25, 0.4, 2);
    this.ring(x, z, color, 0.2, r * 1.7, 0.45, 0.22);
    this.burst(x, y, z, { n: 24 * r, color: 0xffe08a, color2: color, speed: 4.5 * Math.sqrt(r), size: 0.34 * r ** 0.4, life: 0.55 });
    this.burst(x, y, z, { n: 12 * r, color: 0xffffff, color2: color, speed: 8 * Math.sqrt(r), size: 0.11, life: 0.45, grav: 9, drag: 1, k: 2.5 });
    this.burst(x, y * 0.6, z, { n: 7 * r, dust: true, color: 0x3a3036, color2: 0x18161c, speed: 1.4 * r, size: 0.5 * r, size2: 1.3 * r, life: 0.95, grav: -0.7, alpha: 0.55 });
    this.light(x, y + 0.8, z, color, 26 * r, 0.4);
  }
  debris(x, z, n = 10, color = 0x6a5a48, speed = 4) {
    for (let i = 0; i < Math.ceil(n * this.density); i++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(R(0.07, 0.2), 0), new THREE.MeshLambertMaterial({ color }));
      const a = R(0, TAU), v = R(1, speed);
      let vy = R(3, 7), px = x, py = 0.3, pz = z;
      let last = 0;
      this.temp(m, R(0.8, 1.3), (k, o, t) => {
        const d = t - last; last = t;
        vy -= 16 * d; px += Math.cos(a) * v * d; pz += Math.sin(a) * v * d; py = Math.max(0.1, py + vy * d);
        o.position.set(px, py, pz); o.rotation.x += d * 9; o.rotation.z += d * 7;
        o.scale.setScalar(k > 0.7 ? (1 - k) / 0.3 : 1);
      });
    }
  }
  // sabit tebasan
  slash(x, y, z, yaw, color, radius = 1.2, dur = 0.24, roll = 0, k0 = 3) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.RingGeometry(radius * 0.62, radius, 40, 1, -1.35, 2.7), add(color, 1, k0));
    const m2 = new THREE.Mesh(new THREE.RingGeometry(radius * 0.88, radius * 0.98, 40, 1, -1.2, 2.4), add(0xffffff, 1, k0));
    m.rotation.x = m2.rotation.x = -Math.PI / 2;
    const inner = new THREE.Group(); inner.add(m, m2); g.add(inner);
    g.position.set(x, y, z); g.rotation.y = yaw - Math.PI / 2; inner.rotation.z = roll;
    this.temp(g, dur, k => { inner.rotation.y = 1.4 - ease(k) * 2.8; m.material.opacity = 1 - k * k; m2.material.opacity = 1 - k; g.scale.setScalar(0.75 + ease(k) * 0.4); });
  }
  lightning(ax, ay, az, bx, by, bz, color = 0xb890ff, width = 0.07, dur = 0.22, jitter = 0.35) {
    const make = () => {
      const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz), segs = 9, geos = [], up = new THREE.Vector3(0, 1, 0);
      let prev = a;
      for (let i = 1; i <= segs; i++) {
        const p = i === segs ? b : a.clone().lerp(b, i / segs).add(new THREE.Vector3(R(-jitter, jitter), R(-jitter, jitter), R(-jitter, jitter)));
        const d = p.clone().sub(prev), l = d.length();
        const g = new THREE.CylinderGeometry(width, width, l, 4, 1, true);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize()));
        const mid = prev.clone().add(p).multiplyScalar(0.5);
        g.translate(mid.x, mid.y, mid.z);
        geos.push(g);
        prev = p;
      }
      return mergeGeometries(geos);
    };
    const m = new THREE.Mesh(make(), add(color, 1, 3.5));
    let next = 0.05;
    this.temp(m, dur, (k, o, t) => { if (t > next) { next += 0.05; o.geometry.dispose(); o.geometry = make(); } o.material.opacity = 1 - k * k; });
  }
  crystals(x, z, r, dur, n = 16) {
    const g = new THREE.Group();
    const geo = new THREE.OctahedronGeometry(1, 0);
    const list = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU * 2.3 + R(-0.2, 0.2), d = i < 3 ? R(0, r * 0.25) : R(r * 0.35, r * 0.95);
      const m = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ color: 0xbfeaff, emissive: 0x1e6aa8, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.78, flatShading: true }));
      m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      m.rotation.set(Math.sin(a) * 0.35, R(0, TAU), -Math.cos(a) * 0.35);
      const h = i < 3 ? R(1.5, 2.2) : R(0.5, 1.35), w = h * R(0.2, 0.3);
      list.push({ m, h, w, delay: (d / r) * 0.22 });
      g.add(m);
    }
    g.position.set(x, 0, z);
    this.temp(g, dur, (k, o, t) => {
      for (const c of list) {
        const q = Math.max(0, Math.min(1, (t - c.delay) / 0.22));
        const s = q ? back(q) : 0.001;
        c.m.scale.set(c.w * s, c.h * s, c.w * s); c.m.position.y = c.h * s * 0.55;
      }
      if (Math.random() < 0.5) this.one(x + R(-r, r), R(0.2, 2), z + R(-r, r), { color: 0xffffff, color2: 0x8ad8ff, size: 0.12, life: 0.8, vy: -0.3, k: 2 });
    }, () => {
      this.burst(x, 0.8, z, { n: 90, color: 0xeaffff, color2: 0x4aa8ff, speed: 6, size: 0.22, life: 0.7, grav: 10, spread: r * 0.7, k: 2 });
    });
  }

  // ------------------------------------------------------------ proyektil
  projectile(p) {
    let obj, y = 0.95, trail;
    const kind = p.kind;
    if (kind === 'fireball') {
      obj = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), add(0xffb040, 1, 3));
      trail = (x, yy, z) => { this.burst(x, yy, z, { n: 3, color: 0xffd070, color2: 0xff3a08, speed: 0.6, size: 0.42, life: 0.28, grav: -1, up: 0.5 }); };
    } else if (kind === 'lance') {
      obj = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), add(0xaee8ff, 1, 2.4)); obj.scale.set(0.7, 0.7, 3.4);
      trail = (x, yy, z) => this.burst(x, yy, z, { n: 2, color: 0xcff4ff, color2: 0x3a90ff, speed: 0.4, size: 0.24, life: 0.3, grav: 0.5 });
    } else if (kind === 'blade') {
      obj = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.62, 24, 1, -1.25, 2.5).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), add(0x66ffc0, 0.95, 2.6)); y = 0.8;
      trail = (x, yy, z) => this.burst(x, yy, z, { n: 2, color: 0xd8fff0, color2: 0x20c080, speed: 0.8, size: 0.2, life: 0.22, grav: 0, spread: 0.35 });
    } else if (kind === 'kunai') {
      obj = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 4).rotateX(Math.PI / 2), add(0xffd0d8, 1, 1.6));
      trail = (x, yy, z) => this.one(x, yy, z, { color: 0xff6a80, size: 0.12, life: 0.14 });
    } else if (kind === 'bluefire') {
      obj = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), add(0x60a0ff, 1, 3));
      trail = (x, yy, z) => this.burst(x, yy, z, { n: 3, color: 0x9ad0ff, color2: 0x1a30ff, speed: 0.5, size: 0.34, life: 0.25, grav: -1, up: 0.4, k: 2 });
    } else if (kind === 'ball') {
      obj = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshLambertMaterial({ color: 0xd8402a, emissive: 0x501008 }));
      trail = (x, yy, z) => this.one(x, yy, z, { color: 0xffb080, size: 0.16, life: 0.15, k: 1 });
    } else {
      obj = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), add(0xff50b0, 1, 2.4));
      trail = (x, yy, z) => this.burst(x, yy, z, { n: 2, color: 0xff80d0, color2: 0x50108a, speed: 0.5, size: 0.38, life: 0.3, grav: -1, up: 0.5 });
    }
    obj.position.set(p.x, y, p.z);
    this.group.add(obj);
    const len = Math.max(0.1, Math.hypot(p.tx - p.x, p.tz - p.z));
    this.bound.set(p.uid, {
      obj, update: () => {
        const dx = p.x - obj.position.x, dz = p.z - obj.position.z;
        let yy = y;
        if (kind === 'ball') yy = y + Math.sin(Math.min(1, Math.hypot(p.x - p.sx, p.z - p.sz) / len) * Math.PI) * 0.8;
        if (dx || dz) obj.rotation.y = Math.atan2(dx, dz);
        obj.position.set(p.x, yy, p.z);
        trail(p.x, yy, p.z);
        if (dx * dx + dz * dz > 0.05) trail(p.x - dx * 0.5, yy, p.z - dz * 0.5);
      },
    });
  }
  projectileEnd(p, hit) {
    this.unbind(p.uid);
    if (!hit) return;
    if (p.kind === 'fireball') this.explosion(p.x, p.z, 0.75, 0xff6a10, 0.6);
    else if (p.kind === 'lance') { this.burst(p.x, 0.8, p.z, { n: 18, color: 0xffffff, color2: 0x4aa8ff, speed: 3.5, size: 0.18, grav: 9 }); this.ring(p.x, p.z, 0x8ad8ff, 0.1, 0.8, 0.3); }
    else if (p.kind === 'demonfire') this.explosion(p.x, p.z, 0.55, 0xd040c0, 0.6);
    else this.burst(p.x, 0.9, p.z, { n: 9, color: p.kind === 'bluefire' ? 0x60a0ff : 0xffe0b0, speed: 3, size: 0.16, life: 0.25 });
  }
  unbind(uid) { const b = this.bound.get(uid); if (b) { this.drop(b.obj); this.bound.delete(uid); b.end?.(); } }

  // ------------------------------------------------------------ serangan langsung
  strike(h, kind, x, z) {
    const yaw = Math.atan2(x - h.x, z - h.z);
    switch (kind) {
      case 'bullet': case 'analyze': {
        const col = kind === 'bullet' ? 0xffe090 : 0x70e0ff;
        const sx = h.x + Math.sin(yaw) * 0.55, sz = h.z + Math.cos(yaw) * 0.55;
        this.lightning(sx, 1.05, sz, x, 0.75, z, col, kind === 'bullet' ? 0.018 : 0.012, 0.09, 0.015);
        this.burst(sx, 1.05, sz, { n: 4, color: col, speed: 1.5, size: 0.26, life: 0.1 });
        this.burst(x, 0.75, z, { n: 5, color: col, speed: 2.5, size: 0.12, life: 0.2 });
        if (kind === 'analyze') this.ring(x, z, col, 0.8, 0.3, 0.4, 0.12);
        break;
      }
      case 'shadow':
        for (const roll of [0.7, -0.7]) this.slash(x, 0.9, z, yaw, 0x7a5aff, 0.85, 0.22, roll);
        this.burst(x, 0.8, z, { n: 12, dust: true, color: 0x140c24, speed: 2, size: 0.4, size2: 0.1, life: 0.5, grav: 0 });
        this.burst(h.x, 0.9, h.z, { n: 8, color: 0x8a6aff, speed: 1.5, size: 0.2 });
        break;
      case 'slash':
        this.slash((h.x + x) / 2, 1.0, (h.z + z) / 2, yaw, 0xaab4d8, Math.max(1.3, Math.hypot(x - h.x, z - h.z) * 0.65), 0.22, 0.25, 2.2);
        this.slash(x, 0.8, z, yaw, 0xffffff, 1.1, 0.18, -0.6, 2.5);
        this.burst(x, 0.8, z, { n: 10, color: 0xffffff, color2: 0x8890b0, speed: 5, size: 0.11, life: 0.25, grav: 6 });
        break;
      case 'chain': this.chains(x, z, 0.75); this.lightning(h.x, 1.1, h.z, x, 0.7, z, 0xc8d8ff, 0.025, 0.16, 0.07); break;
      case 'mist':
        this.burst(x, 0.5, z, { n: 12, dust: true, color: 0xb89ade, color2: 0x6a4a9a, speed: 1.6, size: 0.6, size2: 1.4, life: 0.9, grav: -0.2, alpha: 0.4 });
        this.burst(x, 0.7, z, { n: 8, color: 0xd0a8ff, speed: 1.2, size: 0.14, life: 0.7, grav: -0.5 });
        break;
      case 'sonic':
        for (let i = 0; i < 3; i++) this.later(i * 0.07, () => { this.ring(x, z, 0xffe060, 0.2, 1.7, 0.35, 0.09, 0.6 + i * 0.12); });
        this.burst(x, 0.8, z, { n: 8, color: 0xfff0a0, speed: 3, size: 0.13, life: 0.3, grav: 0 });
        break;
      case 'rock': this.spikes(x, z, 5, 0.6, 0.9); break;
    }
  }
  chains(x, z, dur) {
    const g = new THREE.Group();
    const geos = [];
    for (let i = 0; i < 36; i++) {
      const k = i / 36, a = k * TAU * 2.5, r = 0.46 - k * 0.1;
      geos.push(new THREE.TorusGeometry(0.075, 0.024, 5, 10).rotateY(-a + (i % 2 ? 1.4 : 0)).rotateZ(i % 2 ? 0.2 : 1.3).translate(Math.cos(a) * r, 0.1 + k * 1.1, Math.sin(a) * r));
    }
    g.add(new THREE.Mesh(mergeGeometries(geos), new THREE.MeshPhongMaterial({ color: 0xc8d0e0, emissive: 0x303848, shininess: 100 })));
    g.position.set(x, 0, z);
    this.temp(g, dur, k => { g.rotation.y += 0.12; g.scale.set(1 + (1 - Math.min(1, k * 5)), Math.min(1, k * 5), 1 + (1 - Math.min(1, k * 5))); g.children[0].material.transparent = true; g.children[0].material.opacity = Math.min(1, (1 - k) * 4); });
  }
  spikes(x, z, n, r, h, dur = 0.8, color = 0x8a6c48) {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color, emissive: 0x2a1a08, flatShading: true });
    const list = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R(0, 0.5), d = i ? r * R(0.5, 1) : 0;
      const hh = h * (i ? R(0.5, 0.85) : 1.35);
      const m = new THREE.Mesh(new THREE.ConeGeometry(hh * 0.26, hh, 5), mat);
      m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      m.rotation.set(Math.sin(a) * 0.3, R(0, 3), -Math.cos(a) * 0.3);
      list.push({ m, hh }); g.add(m);
    }
    g.position.set(x, 0, z);
    this.temp(g, dur, k => { const s = k < 0.18 ? back(k / 0.18) : k > 0.75 ? (1 - k) / 0.25 : 1; for (const q of list) q.m.position.y = q.hh * (s - 0.5); });
    this.burst(x, 0.2, z, { n: 10, dust: true, color: 0x8a765a, speed: 2.5, size: 0.4, size2: 0.9, life: 0.6, grav: 0, up: 0.3, alpha: 0.6 });
    this.debris(x, z, 4, color, 3);
  }

  // ------------------------------------------------------------ jurus zona
  dragon(zone) {
    const head = new THREE.Group();
    const skin = solid(0xe83a04, 1.1), bright = solid(0xffb420, 1.15), white = add(0xffffff, 1, 2.2);
    const part = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); head.add(m); };
    part(new THREE.IcosahedronGeometry(0.55, 1), skin, 0, 0, 0);
    part(new THREE.BoxGeometry(0.55, 0.28, 0.95), skin, 0, 0.1, 0.65);
    part(new THREE.BoxGeometry(0.46, 0.14, 0.85), skin, 0, -0.34, 0.55, 0.38);
    part(new THREE.SphereGeometry(0.22, 10, 8), bright, 0, -0.13, 0.6);
    for (const s of [-1, 1]) {
      part(new THREE.ConeGeometry(0.13, 1.25, 5), bright, s * 0.34, 0.55, -0.35, -1.05, 0, -s * 0.3);
      part(new THREE.ConeGeometry(0.07, 0.55, 4), bright, s * 0.5, 0.65, -0.55, -0.5, 0, -s * 0.8);
      part(new THREE.SphereGeometry(0.11, 8, 6), white, s * 0.29, 0.25, 0.46);
      part(new THREE.CylinderGeometry(0.012, 0.03, 1.3, 4), bright, s * 0.6, -0.05, 0.6, 1.25, s * 0.75, 0);
      for (let i = 0; i < 4; i++) part(new THREE.ConeGeometry(0.04, 0.2, 4), white, s * 0.21, -0.1, 0.5 + i * 0.18, Math.PI);
    }
    const body = [];
    const g = new THREE.Group();
    g.add(head);
    for (let i = 0; i < 30; i++) {
      const s = 0.44 * (1 - i / 36);
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), solid(i % 3 ? 0xe02c02 : 0xff7a10, 1.05));
      const fin = new THREE.Mesh(new THREE.ConeGeometry(s * 0.35, s * 1.6, 4), solid(0xffc030, 1.15));
      fin.position.y = s * 1.1; fin.rotation.x = -0.5; m.add(fin);
      g.add(m); body.push(m);
    }
    const history = [];
    let t = 0;
    const height = 1.5;
    this.group.add(g);
    head.scale.setScalar(1.35);
    head.position.set(zone.x, height, zone.z);
    this.bound.set(zone.uid, {
      obj: g,
      update: dt => {
        t += dt;
        const side = Math.sin(t * 9) * 0.55;
        const dx = -(zone.dx ?? 1), dz = -(zone.dz ?? 0); // bergerak melawan arah jalan
        const p = new THREE.Vector3(zone.x - dz * side, height + Math.sin(t * 7) * 0.35 - Math.max(0, 0.4 - t) * 3, zone.z + dx * side);
        const prev = history[0] || p;
        history.unshift(p);
        if (history.length > 140) history.pop();
        head.position.copy(p);
        head.rotation.y = Math.atan2(p.x - prev.x || dx, p.z - prev.z || dz);
        let acc = 0, j = 0;
        for (let i = 0; i < body.length; i++) {
          const want = 0.5 + i * 0.3;
          while (j < history.length - 1 && acc < want) { acc += history[j].distanceTo(history[j + 1]); j++; }
          body[i].position.copy(history[j]);
          if (acc < want) body[i].position.set(p.x - dx * want, p.y, p.z - dz * want);
          body[i].rotation.y = head.rotation.y;
          if (i % 3 === 0) this.burst(body[i].position.x, body[i].position.y, body[i].position.z, { n: 2, color: 0xffb030, color2: 0xff2000, speed: 1.4, size: 0.4, life: 0.45, grav: -1, up: 0.4 });
        }
        this.burst(p.x, p.y, p.z, { n: 7, color: 0xffa830, color2: 0xe02000, speed: 2.6, size: 0.45, life: 0.5, grav: 0, k: 1.1 });
        this.burst(p.x, 0.15, p.z, { n: 4, color: 0xff8020, color2: 0x801000, speed: 1.6, size: 0.45, life: 0.8, grav: -1.5, up: 0.3, spread: 1 });
        if (Math.random() < 0.18) { this.disc(p.x, p.z, 0xff4a00, R(0.8, 1.4), 2.2, 0.35); this.light(p.x, 2, p.z, 0xff6a10, 45, 0.25); }
        this.world.shake(0.05);
      },
      end: () => this.explosion(head.position.x, head.position.z, 2, 0xff5a10, 1.2),
    });
  }
  tornado(zone) {
    const g = new THREE.Group();
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { t: { value: 0 }, o: { value: 1 } },
      vertexShader: 'varying vec2 u; uniform float t; void main(){ u = uv; vec3 p = position; p.x += sin(p.y * 2.2 + t * 7.0) * 0.22 * uv.y; p.z += cos(p.y * 1.8 + t * 6.0) * 0.22 * uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }',
      fragmentShader: 'uniform float t, o; varying vec2 u; void main(){ float s = sin(u.x * 31.4 + u.y * 16.0 - t * 16.0) * 0.5 + 0.5; float a = pow(s, 3.0) * (1.0 - u.y * 0.7) * smoothstep(0.0, 0.12, u.y); gl_FragColor = vec4(vec3(0.35, 1.5, 1.0), a * o); }',
    });
    for (const [a, b, h] of [[1.7, 0.25, 4], [1.15, 0.18, 3.5], [0.6, 0.1, 4.6]]) g.add(new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 32, 16, true).translate(0, h / 2, 0), mat));
    this.group.add(g);
    let t = 0;
    this.bound.set(zone.uid, {
      obj: g,
      update: dt => {
        t += dt; mat.uniforms.t.value = t; mat.uniforms.o.value = Math.min(1, t * 3);
        g.position.set(zone.x, 0, zone.z); g.rotation.y += dt * 6;
        g.scale.setScalar(Math.min(1, 0.3 + t * 2));
        for (let i = 0; i < 5; i++) {
          const a = R(0, TAU), h = R(0.1, 3.4), r = 0.3 + h * 0.42;
          this.one(zone.x + Math.cos(a) * r, h, zone.z + Math.sin(a) * r, { color: 0xc8fff0, color2: 0x20d090, size: R(0.1, 0.24), life: 0.4, vx: -Math.sin(a) * 6, vz: Math.cos(a) * 6, vy: 2 });
        }
        this.burst(zone.x, 0.15, zone.z, { n: 2, dust: true, color: 0x9ab0a8, speed: 3, size: 0.4, size2: 1, life: 0.6, grav: 0, up: 0.2, alpha: 0.4 });
        this.world.shake(0.025);
      },
    });
  }
  wall(zone) {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0x9a7a52, emissive: 0x2c1c0a, flatShading: true });
    const dx = zone.dx ?? 1, dz = zone.dz ?? 0;
    const list = [];
    for (let i = -3; i <= 3; i++) {
      const h = 2.1 - Math.abs(i) * 0.22 + R(-0.15, 0.25);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.46, h, 0.62), mat);
      m.position.set(-dz * i * 0.42, 0, dx * i * 0.42);
      m.rotation.set(R(-0.07, 0.07), Math.atan2(dx, dz) + R(-0.15, 0.15), R(-0.1, 0.1));
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.45, 4), mat); top.position.y = h / 2 + 0.2; m.add(top);
      const rune = new THREE.Mesh(new THREE.BoxGeometry(0.09, h * 0.5, 0.66), add(0xffc060, 0.75, 2)); m.add(rune);
      list.push({ m, h, delay: Math.abs(i) * 0.05 }); g.add(m);
    }
    g.position.set(zone.x, 0, zone.z);
    this.group.add(g);
    let t = 0;
    this.explosion(zone.x, zone.z, 1.3, 0xd8a050, 0.2);
    this.debris(zone.x, zone.z, 22, 0x8a6c48, 5);
    this.world.shake(0.5);
    this.bound.set(zone.uid, {
      obj: g,
      update: dt => {
        t += dt;
        const hp = Math.max(0, zone.hp / zone.max);
        for (const q of list) { const s = Math.max(0, Math.min(1, (t - q.delay) / 0.25)); q.m.position.y = q.h * ((s ? back(s) : 0) - 0.5) - (1 - hp) * 0.5; }
        if (Math.random() < 0.3) this.one(zone.x + R(-1.2, 1.2), 0.2, zone.z + R(-1.2, 1.2), { color: 0xffc060, size: 0.14, life: 0.9, vy: 1.4 });
      },
      end: () => { this.debris(zone.x, zone.z, 30, 0x8a6c48, 5); this.burst(zone.x, 0.8, zone.z, { n: 30, dust: true, color: 0x9a8264, speed: 3, size: 0.7, size2: 1.8, life: 1, grav: 0, alpha: 0.7 }); },
    });
  }
  // zona di tanah: jaring api biru, awan racun, hujan kunai
  field(zone) {
    const g = new THREE.Group();
    const col = zone.kind === 'net' ? 0x3a80ff : zone.kind === 'poison' ? 0xa050e0 : 0xff5a70;
    const circle = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), add(col, 0.9, 2.4));
    g.add(circle);
    if (zone.kind === 'net') {
      const geos = [];
      for (let i = -3; i <= 3; i++) {
        const o = i * 0.27, l = 2 * Math.sqrt(1 - o * o);
        geos.push(new THREE.PlaneGeometry(0.028, l).rotateX(-Math.PI / 2).translate(o, 0, 0), new THREE.PlaneGeometry(l, 0.028).rotateX(-Math.PI / 2).translate(0, 0, o));
      }
      g.add(new THREE.Mesh(mergeGeometries(geos), add(0x60b0ff, 0.9, 2.4)));
    }
    g.position.set(zone.x, 0.14, zone.z); g.scale.set(zone.r, 1, zone.r);
    this.group.add(g);
    const kunai = [];
    let t = 0;
    this.bound.set(zone.uid, {
      obj: g,
      update: dt => {
        t += dt;
        circle.material.opacity = 0.6 + 0.4 * Math.sin(t * 8);
        const a = R(0, TAU), d = Math.sqrt(Math.random()) * zone.r;
        const x = zone.x + Math.cos(a) * d, z = zone.z + Math.sin(a) * d;
        if (zone.kind === 'net') {
          for (let i = 0; i < 3; i++) this.one(zone.x + R(-0.75, 0.75) * zone.r, 0.15, zone.z + R(-0.75, 0.75) * zone.r, { color: 0x9ad8ff, color2: 0x1830ff, size: R(0.3, 0.55), life: 0.5, vy: R(0.8, 2.2), k: 2 });
        } else if (zone.kind === 'poison') {
          if (Math.random() < 0.65) this.one(x, R(0.2, 0.8), z, { dust: true, color: 0x8a4ab8, color2: 0x3a1a58, size: 0.9, size2: 1.8, life: 1.4, vy: 0.2, alpha: 0.34 });
          this.one(x, 0.1, z, { color: 0xc8ff60, color2: 0xa040ff, size: 0.14, life: 1, vy: 0.9 });
        } else {
          for (let i = 0; i < 2; i++) {
            const m = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.5, 4).rotateX(Math.PI), add(0xffc0c8, 1, 1.8));
            const q = R(0, TAU), w = Math.sqrt(Math.random()) * zone.r;
            const px = zone.x + Math.cos(q) * w, pz = zone.z + Math.sin(q) * w;
            m.position.set(px, 5, pz);
            this.temp(m, 0.28, k => { m.position.y = 5 - 4.8 * k; }, () => this.burst(px, 0.15, pz, { n: 4, color: 0xffe0d0, speed: 2, size: 0.13, life: 0.2 }));
          }
          kunai.length = 0;
        }
      },
    });
  }

  // ------------------------------------------------------------ jurus sekali lepas
  glacial(x, z, r, dur) {
    this.orb(x, 1.6, z, 0xcff4ff, 0.2, 1.4, 0.35);
    this.later(0.3, () => {
      this.dome(x, z, 0x6ac8ff, r * 1.1, 0.8);
      this.ring(x, z, 0xcff4ff, 0.3, r * 1.3, 0.7, 0.18);
      this.disc(x, z, 0x3a90d0, r, dur + 0.5, 0.42);
      this.crystals(x, z, r, dur, 26);
      this.burst(x, 0.6, z, { n: 120, color: 0xffffff, color2: 0x50b0ff, speed: 7, size: 0.22, life: 0.9, grav: 1, spread: 0.5, k: 1.8 });
      this.burst(x, 0.4, z, { n: 24, dust: true, color: 0xcfeaff, speed: 4, size: 0.8, size2: 2, life: 1.2, grav: 0, up: 0.2, alpha: 0.35 });
      this.light(x, 2, z, 0x6ac8ff, 70, 1.2);
      this.world.shake(0.4);
    });
  }
  limitBreak(x, z, r, hx, hz) {
    this.pillar(hx, hz, 0xffb020, 1.1, 9, 2.2);
    this.disc(hx, hz, 0xffa010, 2.2, 2.2, 0.5);
    for (let i = 0; i < 60; i++) this.later(i * 0.015, () => { const a = R(0, TAU); this.one(hx + Math.cos(a) * 2, R(0, 2), hz + Math.sin(a) * 2, { color: 0xffe070, color2: 0xff3000, size: 0.3, life: 0.45, vx: -Math.cos(a) * 4.4, vz: -Math.sin(a) * 4.4 }); });
    // bola naga raksasa jatuh
    const ball = new THREE.Group();
    ball.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 2), add(0xffffff, 1, 3)), new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), add(0xffa020, 0.65, 2.4)), new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 6, 40), add(0xffd860, 1, 3)));
    this.temp(ball, 1.0, k => {
      const q = Math.max(0, (k - 0.35) / 0.65) ** 2;
      ball.position.set(hx + (x - hx) * q, 3.2 + Math.sin(q * Math.PI) * 2 - q * 2.4, hz + (z - hz) * q);
      ball.scale.setScalar(0.3 + Math.min(1, k * 2) * 1.1); ball.rotation.x += 0.2; ball.rotation.y += 0.3;
      this.burst(ball.position.x, ball.position.y, ball.position.z, { n: 5, color: 0xfff0a0, color2: 0xff3000, speed: 2, size: 0.6, life: 0.35, grav: 0 });
    }, () => {
      this.explosion(x, z, r * 0.55, 0xff8a10, 1);
      this.dome(x, z, 0xffd040, r, 1.1);
      this.dome(x, z, 0xff4a00, r * 1.25, 1.4);
      this.pillar(x, z, 0xffa018, r * 0.38, 14, 1.5);
      this.ring(x, z, 0xfff0c0, 0.5, r * 1.6, 0.9, 0.12);
      this.disc(x, z, 0xff4a00, r * 0.9, 4, 0.4);
      this.debris(x, z, 40, 0x4a2a1a, 9);
      this.burst(x, 1, z, { n: 220, color: 0xfff0a0, color2: 0xff2000, speed: 13, size: 0.42, life: 1.2, grav: 4, drag: 1.4, spread: 1 });
      this.light(x, 3, z, 0xffa030, 200, 1.4);
      this.world.shake(1.1);
    });
  }
  bigSlash(x, z, r) {
    this.orb(x, 1.3, z, 0xffffff, 1.6, 0.1, 0.5);
    this.later(0.5, () => {
      for (const [roll, col, h] of [[0.12, 0xffffff, 1.0], [-0.1, 0x9aa8ff, 0.8], [0.03, 0x101018, 0.9]]) this.slash(x, h, z, R(0, TAU), col, r, 0.5, roll, 2.8);
      this.ring(x, z, 0xffffff, 1, r * 1.15, 0.55, 0.07);
      for (let i = 0; i < 9; i++) { const a = R(0, TAU), d = R(r * 0.4, r); this.lightning(x, 0.15, z, x + Math.cos(a) * d, 0.12, z + Math.sin(a) * d, 0xdfe4ff, 0.035, 0.5, 0.25); }
      this.burst(x, 0.8, z, { n: 120, color: 0xffffff, color2: 0x7080c0, speed: 14, size: 0.16, life: 0.6, grav: 4, up: 0.4 });
      this.debris(x, z, 20, 0x5a5a66, 8);
      this.light(x, 2, z, 0xc0c8ff, 120, 0.6);
      this.world.shake(0.9);
    });
  }
  metal(x, z, r) {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhongMaterial({ color: 0xaab4c8, emissive: 0x283044, shininess: 140, flatShading: true });
    const list = [];
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(i % 3 ? new THREE.BoxGeometry(R(0.3, 0.6), 0.08, R(0.2, 0.45)) : new THREE.TorusGeometry(0.22, 0.06, 5, 10), mat);
      list.push({ m, a: R(0, TAU), d: R(1, r), h: R(1.4, 3.2), s: R(2, 4) }); g.add(m);
    }
    g.position.set(x, 0, z);
    this.temp(g, 1.25, (k, o, t) => {
      for (const q of list) {
        const up = Math.min(1, t * 2.4), slam = Math.max(0, (t - 0.65) * 7);
        const a = q.a + t * q.s, d = q.d * (1 - Math.min(1, slam) * 0.45);
        q.m.position.set(Math.cos(a) * d, Math.max(0.1, q.h * ease(up) - slam * slam * 2), Math.sin(a) * d);
        q.m.rotation.x += 0.2; q.m.rotation.y += 0.13;
      }
    }, () => this.debris(x, z, 14, 0x8a92a8, 6));
    this.ring(x, z, 0xc8d8ff, r, 0.5, 0.65, 0.08);
    this.later(0.72, () => { this.explosion(x, z, 2, 0x9ab0e0, 0.4); this.ring(x, z, 0xdfe8ff, 0.5, r * 1.2, 0.5, 0.14); this.world.shake(0.7); });
  }
  sonicWave(x, z, r) {
    for (let i = 0; i < 6; i++) this.later(i * 0.09, () => { this.ring(x, z, i % 2 ? 0xffffff : 0xffd030, 0.4, r * 1.15, 0.6, 0.08, 0.3 + i * 0.18); this.dome(x, z, 0xffd84d, r * (0.5 + i * 0.1), 0.45); this.world.shake(0.22); });
    this.burst(x, 1, z, { n: 60, color: 0xfff0a0, speed: 10, size: 0.16, life: 0.6, grav: 0, up: 0.3 });
    this.light(x, 2, z, 0xffd040, 60, 0.8);
  }
  devour(victims, x, z) {
    for (const v of victims) {
      this.orb(v.x, 0.8, v.z, 0x8a10a0, 1.1, 0.1, 0.45, 2);
      this.burst(v.x, 0.7, v.z, { n: 20, dust: true, color: 0x24082c, speed: 2, size: 0.5, size2: 0.1, life: 0.6, grav: 0 });
      for (let i = 0; i < 22; i++) this.later(i * 0.018, () => this.one(v.x + R(-0.3, 0.3), 0.8 + R(-0.3, 0.3), v.z + R(-0.3, 0.3), { color: 0xff60d0, color2: 0xffe040, size: 0.24, life: 0.42, vx: (x - v.x) * 2.4, vz: (z - v.z) * 2.4, vy: R(0, 1) }));
    }
  }
  grenade(x, z, r, hx, hz) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), new THREE.MeshLambertMaterial({ color: 0x3a4a2a, emissive: 0x401808 }));
    this.temp(m, 0.6, k => { m.position.set(hx + (x - hx) * k, 1 + Math.sin(k * Math.PI) * 2.4 - k * 0.8, hz + (z - hz) * k); m.rotation.x += 0.3; this.one(m.position.x, m.position.y, m.position.z, { color: 0xff8030, size: 0.16, life: 0.2 }); },
      () => { this.explosion(x, z, r * 0.8, 0xff9020, 0.4); this.debris(x, z, 12); this.world.shake(0.4); });
  }
  flare(x, z, r) {
    for (let i = 0; i < 25; i++) this.later(i * 0.012, () => this.one(x, 1.2 + i * 0.16, z, { color: 0xffffff, color2: 0xff3030, size: 0.34, life: 0.5, k: 2 }));
    this.later(0.3, () => {
      this.orb(x, 5, z, 0xff4040, 0.2, 1.8, 0.8);
      this.ring(x, z, 0xff6060, 0.5, r, 0.9, 0.07);
      this.burst(x, 5, z, { n: 90, color: 0xffd0b0, color2: 0xff2020, speed: 6, size: 0.26, life: 1.3, grav: 3 });
      this.light(x, 4, z, 0xff4030, 90, 1.4);
    });
  }
  cheer(x, z, r, heroes) {
    this.ring(x, z, 0xffb040, 0.3, r, 0.7, 0.08);
    for (const h of heroes) {
      this.pillar(h.x, h.z, 0xffa830, 0.6, 2.4, 0.9);
      this.burst(h.x, 0.5, h.z, { n: 28, color: 0xffe070, color2: 0xff7020, speed: 1.4, size: 0.24, life: 1.1, grav: -2.4 });
    }
  }
  heal(x, z, heroes) {
    this.pillar(x, z, 0x40ff90, 1.8, 7, 1.3);
    this.ring(x, z, 0x80ffb0, 0.5, 4.5, 1, 0.08);
    for (let i = 0; i < 40; i++) { const a = R(0, TAU), d = R(0.4, 2.2); this.later(R(0, 0.6), () => { const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; for (const [ox, oy] of [[0, 0], [0.11, 0], [-0.11, 0], [0, 0.11], [0, -0.11]]) this.one(px + ox, 0.6 + oy, pz, { color: 0x90ffb0, size: 0.14, size2: 0.12, life: 1, vy: 1.6 }); }); }
    for (const h of heroes) this.burst(h.x, 0.8, h.z, { n: 14, color: 0x90ffb0, speed: 1, size: 0.2, life: 0.9, grav: -2 });
  }
  shadowHit(x, z) {
    const yaw = R(0, TAU);
    for (const roll of [0.8, -0.8]) this.slash(x, 0.9, z, yaw, 0x8a5aff, 1.5, 0.28, roll, 3);
    this.burst(x, 0.8, z, { n: 16, dust: true, color: 0x0c0818, speed: 3, size: 0.6, size2: 0.1, life: 0.55, grav: 0 });
    this.burst(x, 0.8, z, { n: 14, color: 0xc0a0ff, speed: 5, size: 0.16, life: 0.35 });
    this.light(x, 1.5, z, 0x8a5aff, 30, 0.25);
    this.world.shake(0.22);
  }

  // ------------------------------------------------------------ aura, boss, kejadian
  aura(x, z, color, rise = 1.4) {
    if (Math.random() < 0.55) { const a = R(0, TAU); this.one(x + Math.cos(a) * 0.46, R(0.2, 0.5), z + Math.sin(a) * 0.46, { color, size: R(0.1, 0.22), life: 0.7, vy: rise, k: 2 }); }
  }
  muzzle(x, z, color) { this.burst(x, 1.1, z, { n: 5, color, speed: 1.2, size: 0.2, life: 0.22, grav: 0 }); }
  bossAbility(e, ab, heroes) {
    const x = e.x, z = e.z;
    if (ab === 'roar' || ab === 'stun' || ab === 'burnout') { const col = ab === 'stun' ? 0xffe040 : ab === 'burnout' ? 0x4080ff : 0xff3a2a; for (let i = 0; i < 3; i++) this.later(i * 0.1, () => this.ring(x, z, col, 0.5, 5.5, 0.55, 0.1, 0.5)); this.world.shake(0.45); }
    for (const h of heroes || []) {
      if (ab === 'thunder') { this.lightning(h.x + R(-1, 1), 9, h.z + R(-1, 1), h.x, 0.2, h.z, 0xc0a0ff, 0.09, 0.4, 0.5); this.explosion(h.x, h.z, 0.7, 0x9a70ff, 0.3); }
      else if (ab === 'gravity') { this.orb(h.x, 1, h.z, 0x7a20c0, 1.8, 0.4, 0.8, 1.6); this.ring(h.x, h.z, 0xb060ff, 1.8, 0.3, 0.7, 0.16); for (let i = 0; i < 24; i++) this.one(h.x + R(-0.8, 0.8), R(1.5, 3), h.z + R(-0.8, 0.8), { color: 0xc080ff, size: 0.2, life: 0.7, vy: -3.5 }); }
      else { this.burst(h.x, 0.9, h.z, { n: 20, color: ab === 'burnout' ? 0x60a0ff : 0xff5040, speed: 2.5, size: 0.24, life: 0.5 }); this.lightning(x, 1.2, z, h.x, 1, h.z, 0xff5060, 0.02, 0.2, 0.25); }
    }
    if (ab === 'dash') this.burst(x, 0.8, z, { n: 30, color: 0x60e0ff, speed: 3, size: 0.3, life: 0.4, grav: 0 });
    if (ab === 'heal') this.burst(x, 0.5, z, { n: 14, color: 0x80ff90, speed: 0.8, size: 0.2, life: 1, grav: -2 });
    if (ab === 'shield') this.dome(x, z, 0x70d0ff, 1.9, 0.9);
    if (ab === 'summon') { this.ring(x, z, 0xd040ff, 2.5, 0.3, 0.6, 0.2); this.burst(x, 0.2, z, { n: 30, color: 0xd060ff, speed: 2, size: 0.3, life: 0.8, grav: -2 }); }
    if (ab === 'enrage') { this.pillar(x, z, 0xff2040, 1.2, 7, 1.2); this.world.shake(0.8); }
    if (ab === 'gravity') this.world.shake(0.4);
  }
  blink(from, e) {
    for (const p of [from, e]) { this.burst(p.x, 0.9, p.z, { n: 14, dust: true, color: 0x100814, speed: 1.6, size: 0.5, size2: 0.1, life: 0.5, grav: 0 }); this.ring(p.x, p.z, 0xff3040, 0.9, 0.1, 0.3, 0.2); }
  }
  spawnAt(e) {
    this.burst(e.x, 0.7, e.z, { n: e.def.boss ? 80 : 10, color: 0xd060ff, color2: 0x30005a, speed: e.def.boss ? 5 : 2, size: 0.3, life: 0.6, grav: -0.5 });
    if (e.def.boss) { this.pillar(e.x, e.z, 0xc030ff, 1.5, 11, 1.6); this.dome(e.x, e.z, 0xd040ff, 4, 1); this.world.shake(0.7); }
  }
  death(e, eaten) {
    if (eaten) return;
    const beast = ['wolf', 'mantis', 'bear', 'larva', 'mutant'].includes(e.def.model);
    const col = e.def.boss ? 0xffd060 : beast ? 0xff5030 : 0xb060ff;
    this.burst(e.x, 0.7, e.z, { n: e.def.boss ? 160 : 14, color: 0xffffff, color2: col, speed: e.def.boss ? 9 : 3.2, size: e.def.boss ? 0.34 : 0.22, life: e.def.boss ? 1.3 : 0.5 });
    this.burst(e.x, 0.5, e.z, { n: 5, dust: true, color: 0x2a2030, speed: 1, size: 0.6, size2: 1.2, life: 0.7, grav: -0.6, alpha: 0.5 });
    this.ring(e.x, e.z, col, 0.2, e.def.boss ? 6 : 1, e.def.boss ? 1 : 0.3);
    if (e.def.boss) { this.dome(e.x, e.z, col, 5, 1.2); this.pillar(e.x, e.z, col, 1.6, 12, 1.5); this.debris(e.x, e.z, 30, 0x3a2a34, 8); this.light(e.x, 3, e.z, col, 150, 1.2); this.world.shake(1); }
  }
  breach(x, z) { this.explosion(x, z, 1.2, 0xff2a3a, 1.2); this.world.shake(0.55); }

  update(dt) {
    const w = this.world;
    const scale = (w.renderer.domElement.height / 2) / Math.tan((w.camera.fov * Math.PI) / 360);
    this.glow.mat.uniforms.scale.value = scale; this.dust.mat.uniforms.scale.value = scale;
    for (const b of this.bound.values()) b.update(dt);
    const list = this.items.splice(0, this.items.length);
    const done = [];
    for (const it of list) {
      it.t += dt;
      if (it.t >= it.dur) { done.push(it); continue; }
      it.update?.(it.t / it.dur, it.obj, it.t);
      this.items.push(it);
    }
    for (const it of done) { if (it.obj.parent) this.drop(it.obj); it.done?.(); }
    this.glow.update(dt); this.dust.update(dt);
    for (const q of this.lights) { if (q.t > 0) q.t -= dt; q.l.intensity = q.t > 0 ? q.i * (q.t / q.dur) : 0; }
  }
}
