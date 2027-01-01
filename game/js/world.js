// Dunia 3D: kota, langit, cuaca, Markas UPAE, pad penempatan, kamera, dan bloom.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { MAPS } from './data.js';
import { P } from './models.js';

const THEMES = {
  siang: { top: 0x3f86d8, low: 0xcfe6ff, sun: 0xfff2dc, si: 2.1, hs: 0xcfe2ff, hg: 0x6a6258, hi: 1.25, fog: 0xbcd6f2, ground: 0x6d7280, lit: 0.08, win: 0.15, amb: 'amb_city' },
  senja: { top: 0x2b2764, low: 0xff8a52, sun: 0xffae6a, si: 2.0, hs: 0xffc2a0, hg: 0x3a2a4a, hi: 1.0, fog: 0x8a4a62, ground: 0x4a4250, lit: 0.35, win: 0.8, amb: 'amb_city' },
  malam: { top: 0x04081c, low: 0x1d2e62, sun: 0x9ab6ff, si: 1.35, hs: 0x7a90d8, hg: 0x1c1c30, hi: 1.45, fog: 0x101a3a, ground: 0x2a2e44, lit: 0.42, win: 1.25, stars: true, amb: 'amb_city' },
  merah: { top: 0x12030a, low: 0x9c2428, sun: 0xffc0a8, si: 1.6, hs: 0xd0b8d8, hg: 0x201428, hi: 1.4, fog: 0x36101e, ground: 0x2a2a3a, lit: 0.3, win: 1.0, stars: true, embers: true, amb: 'amb_wind' },
  badai: { top: 0x08070f, low: 0x42306a, sun: 0xa898ff, si: 1.35, hs: 0x9080d0, hg: 0x141220, hi: 1.4, fog: 0x1c1634, ground: 0x2c2a3c, lit: 0.38, win: 1.0, rain: true, bolt: true, amb: 'amb_rain' },
};

let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const pick = a => a[Math.floor(rnd() * a.length)];
const lambert = (c, extra) => new THREE.MeshLambertMaterial({ color: c, ...extra });
const vmat = new THREE.MeshLambertMaterial({ vertexColors: true });

function windowTexture(lit) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d'), e = document.createElement('canvas'); e.width = e.height = 64;
  const ge = e.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const on = rnd() < lit;
    g.fillStyle = on ? '#fff0c0' : '#5a6478'; g.fillRect(x * 16 + 3, y * 16 + 3, 10, 10);
    g.fillStyle = '#ffffff55'; g.fillRect(x * 16 + 3, y * 16 + 3, 4, 10);
    if (on) { ge.fillStyle = pick(['#ffcf70', '#ffe8b0', '#8fd0ff']); ge.fillRect(x * 16 + 3, y * 16 + 3, 10, 10); }
  }
  const mk = cv => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; };
  return [mk(c), mk(e)];
}

// kotak gedung dengan UV jendela sesuai ukuran, warna per titik
function building(x, z, w, h, d, color) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i, side = f !== 2 && f !== 3;
    uv.setXY(k, side ? uv.getX(k) * Math.max(1, Math.round(dims[f][0] * 1.4)) / 4 : 0.01, side ? uv.getY(k) * Math.max(1, Math.round(dims[f][1] * 1.6)) / 4 : 0.01);
  }
  g.translate(x, h / 2, z);
  const c = new THREE.Color(color), col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

export class World {
  constructor(canvas, quality = 'tinggi') {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 400);
    this.cam = { target: new THREE.Vector3(0, 0, 0), az: 0, pol: 0.82, dist: 30, zoom: 1, pan: new THREE.Vector3() };
    this.view = { target: new THREE.Vector3(), az: 0, pol: 0.82, dist: 40 };
    this.mode = 'taktis';
    this.cine = null;
    this.shakeAmt = 0;
    this.flash = 0;
    this.level = new THREE.Group();
    this.scene.add(this.level);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.position.set(-12, 24, 10);
    const sc = this.sun.shadow.camera;
    sc.left = -24; sc.right = 24; sc.top = 20; sc.bottom = -20; sc.far = 80;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.002;
    this.scene.add(this.hemi, this.sun);
    this.ray = new THREE.Raycaster();
    this.setQuality(quality);
  }

  setQuality(q) {
    this.quality = q;
    const hi = q === 'tinggi';
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hi ? 1.6 : 1));
    this.renderer.shadowMap.enabled = hi;
    this.composer?.dispose();
    this.composer = null;
    if (hi) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.38, 0.95);
      // batasi kecerahan masukan bloom supaya jurus besar tidak memutihkan layar
      const hp = this.bloom.materialHighPassFilter;
      hp.fragmentShader = hp.fragmentShader.replace('float v = luminance( texel.xyz );', 'texel.rgb = min( texel.rgb, vec3( 1.5 ) );\n float v = luminance( texel.xyz );');
      hp.needsUpdate = true;
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    }
    this.scene.traverse(o => { if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true; });
    this.renderer.shadowMap.needsUpdate = true;
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      const pr = this.renderer.getPixelRatio();
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
      this.bloom.setSize((w * pr) / 2, (h * pr) / 2);
    }
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.fit();
  }

  // jarak kamera agar seluruh peta terlihat; di layar tegak peta diputar 90 derajat
  fit() {
    const b = this.bounds || { cx: 0, cz: 0, hx: 14.6, hz: 8.6 };
    const portrait = this.camera.aspect < 0.9;
    const base = portrait ? -Math.PI / 2 : 0;
    this.cam.az += base - (this.baseAz || 0);
    this.baseAz = base;
    const halfW = portrait ? b.hz + 1 : b.hx + 1.8, halfH = portrait ? b.hx + 2.6 : b.hz + 3.2;
    const tv = Math.tan((this.camera.fov * Math.PI) / 360);
    this.cam.dist = Math.max(halfW / (tv * this.camera.aspect), halfH / (tv * (portrait ? 1.22 : 1.12))) + (portrait ? 1 : 4);
    this.cam.pol = portrait ? 0.62 : 0.72;
    // geser sedikit supaya peta tidak tertutup tombol di bawah layar
    this.center = portrait ? { x: b.cx - 2.6, z: b.cz + 0.7 } : { x: b.cx, z: b.cz + 0.4 };
  }

  disposeLevel() {
    this.level.traverse(o => {
      o.geometry?.dispose();
      if (o.material && o.material !== vmat) for (const m of [o.material].flat()) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); }
    });
    this.level.clear();
    this.pads = []; this.portals = []; this.spinners = [];
  }

  build(level) {
    this.disposeLevel();
    seed = 11 + level.n * 97;
    const map = MAPS[level.map], th = THEMES[level.theme], add = (...o) => { this.level.add(...o); return o[0]; };
    this.theme = th;
    this.map = map;
    this.cam.pan.set(0, 0, 0); this.cam.zoom = 1; this.cine = null; this.follow = null;
    this.cam.az = this.baseAz || 0;
    const pts0 = [map.hq, ...map.pads, ...map.paths.flat()];
    const xs = pts0.map(q => q[0]), zs = pts0.map(q => q[1]);
    const x0 = Math.min(...xs) + 0.8, x1 = Math.max(...xs) + 0.6, z0 = Math.min(...zs), z1 = Math.max(...zs);
    this.bounds = { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 };
    this.fit();

    // langit
    const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(th.top) }, low: { value: new THREE.Color(th.low) }, flash: { value: 0 } },
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top, low; uniform float flash; varying vec3 p;
        void main(){ float h = clamp(normalize(p).y * 1.6 + 0.12, 0.0, 1.0); vec3 c = mix(low, top, pow(h, 0.7));
          gl_FragColor = vec4(c + flash * vec3(0.5, 0.45, 0.8), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment> }`,
    }));
    this.sky = add(sky);
    this.scene.fog = new THREE.Fog(th.fog, 55, 150);
    this.hemi.color.set(th.hs); this.hemi.groundColor.set(th.hg); this.hemi.intensity = th.hi;
    this.sun.color.set(th.sun); this.sun.intensity = th.si;
    if (th.stars) {
      const pts = [];
      for (let i = 0; i < 500; i++) { const a = rnd(0, 6.28), y = rnd(0.05, 1); pts.push(Math.cos(a) * Math.sqrt(1 - y * y) * 160, y * 160, Math.sin(a) * Math.sqrt(1 - y * y) * 160); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, sizeAttenuation: false, fog: false })));
    }
    // bulan / matahari
    const orb = new THREE.Mesh(new THREE.SphereGeometry(level.theme === 'merah' ? 11 : 6, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(level.theme === 'merah' ? 0xff3a2a : th.sun).multiplyScalar(level.theme === 'badai' ? 0.5 : 1.3), fog: false }));
    orb.position.set(-60, 42, -130);
    add(orb);

    // tanah
    const forest = level.decor === 'hutan';
    const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(240, 240), lambert(forest ? new THREE.Color(th.ground).lerp(new THREE.Color(0x2c5a34), 0.65) : th.ground)));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true;

    this.buildRoads(map, th, level);
    this.buildHQ(map);
    this.buildPads(map);
    this.buildCity(map, th, level);
    this.buildPortals(map);
    this.buildWeather(th);
    this.level.traverse(o => { if (o.isMesh && o.userData.shadow) { o.castShadow = true; o.receiveShadow = true; } });
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.shadowMap.autoUpdate = false;
    return th;
  }

  buildRoads(map, th, level) {
    const road = [], walk = [], dash = [], curb = [];
    const forest = level.decor === 'hutan';
    const flat = (w, l, x, z, a, y, color) => P(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), color, [x, y, z], [0, a, 0]);
    const done = new Set();
    for (const path of map.paths) {
      for (let i = 0; i < path.length - 1; i++) {
        const [a, b] = [path[i], path[i + 1]];
        const key = a + '|' + b;
        if (done.has(key)) continue;
        done.add(key);
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const rc = forest ? 0x7a6248 : 0x3a3d48, wc = forest ? 0x5a4a36 : 0xa8a8b4;
        const y = done.size * 0.0004;
        walk.push(flat(2.05, l + 2.05, mx, mz, ang, 0.01 + y, wc));
        road.push(flat(1.46, l + 1.46, mx, mz, ang, 0.035 + y, rc));
        for (const e of [a, b]) road.push(P(new THREE.CircleGeometry(0.73, 16).rotateX(-Math.PI / 2), rc, [e[0], 0.04 + y, e[1]]));
        if (!forest) for (let d = 0.8; d < l - 0.4; d += 0.9) dash.push(flat(0.07, 0.4, a[0] + (dx / l) * d, a[1] + (dz / l) * d, ang, 0.06, 0xf0e8c0));
      }
    }
    for (const list of [walk, road, dash, curb]) {
      if (!list.length) continue;
      const m = new THREE.Mesh(mergeGeometries(list), vmat);
      m.receiveShadow = true;
      this.level.add(m);
    }
  }

  buildHQ(map) {
    const g = new THREE.Group();
    g.position.set(map.hq[0], 0, map.hq[1]);
    const solid = [
      P(new THREE.CylinderGeometry(1.5, 1.7, 0.45, 8), 0x2a3048, [0, 0.22, 0]),
      P(new THREE.BoxGeometry(1.25, 2.9, 1.25), 0xdfe6f5, [0, 1.85, 0]),
      P(new THREE.BoxGeometry(1.55, 0.24, 1.55), 0x2a3048, [0, 3.35, 0]),
      P(new THREE.CylinderGeometry(0.05, 0.09, 1.2, 8), 0x8890a8, [0, 4.05, 0]),
      P(new THREE.BoxGeometry(0.7, 0.7, 0.05), 0x1a2038, [-0.66, 1.9, 0], [0, -Math.PI / 2, 0]),
    ];
    for (const s of [-1, 1]) for (const t of [-1, 1]) solid.push(P(new THREE.BoxGeometry(0.32, 1.5, 0.32), 0x3a4468, [s * 0.75, 1.1, t * 0.75]));
    const tower = new THREE.Mesh(mergeGeometries(solid), vmat);
    tower.userData.shadow = true;
    g.add(tower);
    this.hqGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x3fd8ff).multiplyScalar(2), toneMapped: false });
    const strips = [];
    for (let i = 0; i < 5; i++) strips.push(new THREE.BoxGeometry(1.29, 0.07, 1.29).translate(0, 0.85 + i * 0.5, 0));
    strips.push(new THREE.SphereGeometry(0.17, 12, 8).translate(0, 4.72, 0));
    strips.push(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 3).rotateZ(Math.PI / 2).translate(-0.71, 1.9, 0));
    g.add(new THREE.Mesh(mergeGeometries(strips), this.hqGlow));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.05, 8, 40), this.hqGlow);
    ring.position.y = 3.9; ring.rotation.x = Math.PI / 2.2;
    g.add(ring);
    this.spinners.push({ o: ring, y: 1.1 });
    this.barrier = new THREE.Mesh(new THREE.SphereGeometry(2.25, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, c: { value: new THREE.Color(0x3fd8ff) }, hit: { value: 0 } },
      vertexShader: 'varying vec3 n, v, p; void main(){ p = position; vec4 mv = modelViewMatrix * vec4(position,1.0); n = normalize(normalMatrix * normal); v = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float t, hit; uniform vec3 c; varying vec3 n, v, p;
        void main(){ float f = pow(1.0 - abs(dot(normalize(n), normalize(v))), 2.4);
          float l = smoothstep(0.86, 1.0, sin(p.y * 9.0 - t * 3.0)) * 0.25;
          gl_FragColor = vec4(c * (f * 1.1 + l + hit), 1.0); }`,
    }));
    g.add(this.barrier);
    this.level.add(g);
    this.hq = g;
  }

  setHQ(frac) {
    const c = new THREE.Color(frac > 0.6 ? 0x3fd8ff : frac > 0.35 ? 0xffc23a : 0xff3a3a);
    this.barrier.material.uniforms.c.value.copy(c);
    this.hqGlow.color.copy(c).multiplyScalar(2);
  }
  hitHQ() { this.barrier.material.uniforms.hit.value = 0.8; }

  buildPads(map) {
    const disc = new THREE.CircleGeometry(0.66, 6).rotateX(-Math.PI / 2);
    const rim = new THREE.RingGeometry(0.66, 0.78, 6).rotateX(-Math.PI / 2);
    const base = new THREE.CylinderGeometry(0.82, 0.9, 0.16, 6).rotateY(Math.PI / 6);
    const baseMat = lambert(0x2a3048);
    this.pads = map.pads.map(([x, z], i) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const b = new THREE.Mesh(base, baseMat); b.position.y = 0.08; b.userData.shadow = true;
      const d = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: 0x3fd8ff, transparent: true, opacity: 0.18, depthWrite: false }));
      d.position.y = 0.175;
      const r = new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: 0x3fd8ff, transparent: true, opacity: 0.8, depthWrite: false }));
      r.position.y = 0.178;
      g.add(b, d, r);
      this.level.add(g);
      return { g, d, r, i, used: false };
    });
    // lingkaran jangkauan
    this.rangeRing = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false }));
    this.rangeDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.09, depthWrite: false }));
    this.rangeRing.visible = this.rangeDisc.visible = false;
    this.rangeRing.position.y = 0.2; this.rangeDisc.position.y = 0.19;
    this.level.add(this.rangeRing, this.rangeDisc);
    this.placing = false;
  }

  showRange(p, r) {
    this.rangeRing.visible = this.rangeDisc.visible = !!p;
    if (!p) return;
    for (const m of [this.rangeRing, this.rangeDisc]) { m.position.x = p.x; m.position.z = p.z; m.scale.set(r, 1, r); }
  }

  buildCity(map, th, level) {
    const [winMap, winGlow] = windowTexture(th.lit);
    const glass = new THREE.MeshLambertMaterial({ map: winMap, emissiveMap: winGlow, emissive: 0xffffff, emissiveIntensity: th.win, vertexColors: true });
    const towers = [], solid = [], glows = [], water = [];
    const forest = level.decor === 'hutan', port = level.decor === 'pelabuhan';
    const roadDist = (x, z) => { let d = 99; for (const p of map.paths) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segDist(x, z, p[i], p[i + 1])); return d; };
    const free = (x, z, r) => roadDist(x, z) > 1.05 + r && map.pads.every(([px, pz]) => Math.hypot(px - x, pz - z) > 0.95 + r) && Math.hypot(map.hq[0] - x, map.hq[1] - z) > 2.4 + r;
    const river = level.map === 'tokyo' || port;
    const riverX = level.map === 'tokyo' ? 2 : null;
    const inRiver = (x, z) => (riverX !== null && Math.abs(x - riverX) < 1.6) || (port && z > 11.5);
    const palette = [0xb8c0d8, 0xd8c0b0, 0x9aa8c8, 0xc8b8d0, 0xe0dccc, 0x8a98b0, 0xb89a8a];

    const tree = (x, z, s) => {
      solid.push(P(new THREE.CylinderGeometry(0.07 * s, 0.1 * s, 0.6 * s, 6), 0x5a3a26, [x, 0.3 * s, z]));
      if (forest) for (let i = 0; i < 3; i++) solid.push(P(new THREE.ConeGeometry((0.62 - i * 0.14) * s, 0.75 * s, 7), i % 2 ? 0x2e6a3c : 0x245a32, [x, (0.75 + i * 0.38) * s, z], [0, rnd(0, 3), 0]));
      else { const c = level.map === 'sakuragi' ? pick([0xffb0cc, 0xff98bc, 0xffc8dc]) : pick([0x4a9a50, 0x3a8a48, 0x62aa52]); for (let i = 0; i < 3; i++) solid.push(P(new THREE.IcosahedronGeometry(0.38 * s, 0), c, [x + rnd(-0.22, 0.22) * s, (0.78 + rnd(-0.06, 0.24)) * s, z + rnd(-0.22, 0.22) * s])); }
    };
    const lamp = (x, z) => {
      solid.push(P(new THREE.CylinderGeometry(0.03, 0.045, 1.3, 6), 0x30343e, [x, 0.65, z]), P(new THREE.BoxGeometry(0.26, 0.05, 0.1), 0x30343e, [x, 1.31, z]));
      glows.push(P(new THREE.SphereGeometry(0.075, 8, 6), 0xffe0a0, [x, 1.25, z]));
    };
    const car = (x, z, a) => {
      const c = pick([0xd84040, 0x3a6ad8, 0xe8e8f0, 0x2a2a32, 0xf0b030]);
      const at = (dx, y, dz) => [x + dx * Math.cos(a) + dz * Math.sin(a), y, z - dx * Math.sin(a) + dz * Math.cos(a)];
      solid.push(P(new THREE.BoxGeometry(0.62, 0.25, 1.2), c, at(0, 0.24, 0), [0, a, 0]), P(new THREE.BoxGeometry(0.56, 0.22, 0.62), 0x2a3a52, at(0, 0.47, -0.08), [0, a, 0]), P(new THREE.BoxGeometry(0.58, 0.05, 0.54), c, at(0, 0.6, -0.08), [0, a, 0]));
      for (const sx of [-0.31, 0.31]) for (const sz of [-0.38, 0.38]) solid.push(P(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 10), 0x14141a, at(sx, 0.13, sz), [0, a, Math.PI / 2]));
    };

    // isi petak: di dalam arena rendah supaya tidak menutupi pandangan
    for (let gx = -30; gx <= 30; gx += 2.3) for (let gz = -24; gz <= 22; gz += 2.3) {
      const x = gx + rnd(-0.25, 0.25), z = gz + rnd(-0.25, 0.25);
      const inside = Math.abs(x) < 15.5 && Math.abs(z) < 10;
      if (inRiver(x, z)) continue;
      const w = rnd(1.15, 1.85), d = rnd(1.15, 1.85);
      if (!free(x, z, Math.max(w, d) * 0.55)) { if (free(x, z, 0.15) && rnd() < 0.5) (rnd() < 0.5 ? tree(x, z, 0.75) : lamp(x, z)); continue; }
      if (forest) { for (let i = 0; i < 2; i++) tree(x + rnd(-0.8, 0.8), z + rnd(-0.8, 0.8), inside ? rnd(0.7, 1.0) : rnd(1.1, 2.2)); if (rnd() < 0.2) solid.push(P(new THREE.DodecahedronGeometry(rnd(0.25, 0.6), 0), 0x6a6a74, [x, 0.2, z])); continue; }
      if (inside && rnd() < 0.62) { if (rnd() < 0.55) pick([() => tree(x, z, rnd(0.8, 1.15)), () => tree(x, z, 1), () => car(x, z, rnd() < 0.5 ? 0 : Math.PI / 2), () => lamp(x, z)])(); continue; }
      if (port && (inside || z > 4)) {
        const n = 1 + Math.floor(rnd(0, inside ? 2 : 3));
        const a = rnd() < 0.5 ? 0 : Math.PI / 2;
        for (let i = 0; i < n; i++) solid.push(P(new THREE.BoxGeometry(1.7, 0.62, 0.74), pick([0xc8503c, 0x2f6aa8, 0x3c8a58, 0xd8a030]), [x, 0.32 + i * 0.64, z], [0, a, 0]));
        continue;
      }
      const front = (z > 9 && Math.abs(x) < 20) || (x < -14 && Math.abs(z) < 14); // sisi dekat kamera
      const far = Math.hypot(Math.max(0, Math.abs(x) - 15.5), Math.max(0, Math.abs(z) - 10));
      const h = inside ? rnd(0.3, 0.8) : front ? rnd(0.4, 1) : Math.min(rnd(2.5, level.map === 'tokyo' ? 11 : 6.5), 0.8 + far * 0.6);
      const col = pick(palette);
      towers.push(building(x, z, w, h, d, col));
      solid.push(P(new THREE.BoxGeometry(w * 1.06, 0.09, d * 1.06), shadeHex(col, 0.55), [x, h + 0.045, z]));
      if (rnd() < 0.5) solid.push(P(new THREE.BoxGeometry(w * 0.3, 0.2, d * 0.3), 0x8890a0, [x + rnd(-0.2, 0.2), h + 0.19, z + rnd(-0.2, 0.2)]));
      if (rnd() < (level.map === 'shibuya' ? 0.55 : 0.14) && th.win > 0.5) glows.push(P(new THREE.BoxGeometry(w * 0.75, 0.3, 0.05), pick([0xff3a8a, 0x3ad8ff, 0xffd23a, 0x8a5aff, 0x3aff9a]), [x, h * 0.72, z + d / 2 + 0.04]));
    }
    // sekolah dengan menara jam di Sakuragi
    if (level.map === 'sakuragi') {
      towers.push(building(-2, -12.8, 11, 2.7, 2.6, 0xf0e4d0), building(-2, -12.8, 2.2, 4.4, 2.8, 0xe8d8c0));
      solid.push(P(new THREE.ConeGeometry(1.9, 1.2, 4), 0x9a4a3a, [-2, 5, -12.8], [0, Math.PI / 4, 0]));
      glows.push(P(new THREE.CircleGeometry(0.62, 20), 0xfff0c8, [-2, 3.6, -11.38]));
    }
    // gunung di Okutama
    if (forest) for (let i = 0; i < 9; i++) { const h = rnd(9, 20); solid.push(P(new THREE.ConeGeometry(h * 0.9, h, 6), pick([0x24364a, 0x1c2c40, 0x2c4050]), [-70 + i * 18 + rnd(-6, 6), h / 2 - 1, -46 - rnd(0, 20)])); }
    if (river) {
      const wm = new THREE.MeshLambertMaterial({ color: 0x1c5a8a, transparent: true, opacity: 0.92, emissive: 0x0a2438 });
      const w1 = riverX !== null ? new THREE.PlaneGeometry(3, 70) : new THREE.PlaneGeometry(90, 26);
      const m = new THREE.Mesh(w1.rotateX(-Math.PI / 2), wm);
      m.position.set(riverX ?? 0, riverX !== null ? 0.0 : 0.005, riverX !== null ? 0 : 25);
      this.level.add(m);
      for (let i = 0; i < 60; i++) water.push(P(new THREE.PlaneGeometry(rnd(0.3, 1), 0.04).rotateX(-Math.PI / 2), 0x9ad8ff, riverX !== null ? [riverX + rnd(-1.2, 1.2), 0.008, rnd(-20, 20)] : [rnd(-30, 30), 0.012, rnd(12.5, 26)]));
      if (riverX !== null) for (const path of map.paths) for (let i = 0; i < path.length - 1; i++) { // pagar jembatan
        const [a, b] = [path[i], path[i + 1]];
        if (a[1] === b[1] && Math.min(a[0], b[0]) < riverX && Math.max(a[0], b[0]) > riverX) for (const s of [-1.06, 1.06]) {
          solid.push(P(new THREE.BoxGeometry(3.4, 0.09, 0.1), 0xd84030, [riverX, 0.46, a[1] + s]));
          for (let k = -1.6; k <= 1.61; k += 0.8) solid.push(P(new THREE.BoxGeometry(0.09, 0.46, 0.09), 0xd84030, [riverX + k, 0.23, a[1] + s]));
        }
      }
    }
    const put = (list, mat, shadow) => { if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list), mat); m.userData.shadow = shadow; this.level.add(m); };
    put(towers, glass, true);
    put(solid, vmat, true);
    this.cityGlow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new THREE.Color(1, 1, 1).multiplyScalar(th.win > 0.5 ? 1.9 : 1) });
    put(glows, this.cityGlow, false);
    put(water, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.35 }), false);
  }

  // gerbang Ordo di awal jalan
  buildPortals(map) {
    const seen = new Set();
    for (const p of map.paths) {
      const [a, b] = p;
      const key = a.join();
      if (seen.has(key)) continue;
      seen.add(key);
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      const x = a[0] + (dx / l) * 0.9, z = a[1] + (dz / l) * 0.9;
      const g = new THREE.Group();
      g.position.set(x, 1.05, z);
      g.rotation.y = Math.atan2(dx, dz);
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { t: { value: 0 } },
        vertexShader: 'varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `uniform float t; varying vec2 u; void main(){ float r = length(u); if (r > 1.0) discard; float a = atan(u.y, u.x);
          float s = 0.5 + 0.5 * sin(a * 3.0 + r * 12.0 - t * 5.0); vec3 c = mix(vec3(0.03,0.0,0.07), vec3(0.75,0.15,1.6), s * smoothstep(0.15, 1.0, r));
          gl_FragColor = vec4(c, smoothstep(1.0, 0.82, r) * 0.95); }`,
      });
      g.add(new THREE.Mesh(new THREE.CircleGeometry(1.05, 40), mat));
      g.add(new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.08, 8, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xd040ff).multiplyScalar(1.8), toneMapped: false })));
      this.level.add(g);
      this.portals.push({ g, mat, x, z });
    }
  }

  buildWeather(th) {
    this.weather = null;
    if (!th.rain && !th.embers) return;
    const n = this.quality === 'tinggi' ? (th.rain ? 1500 : 300) : (th.rain ? 500 : 100);
    const pos = new Float32Array(n * (th.rain ? 6 : 3));
    const pts = [];
    for (let i = 0; i < n; i++) pts.push({ x: rnd(-24, 24), y: rnd(0, 18), z: rnd(-18, 18), s: rnd(0.6, 1.4) });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const obj = th.rain
      ? new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaab8ff, transparent: true, opacity: 0.32 }))
      : new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(0xff7a30).multiplyScalar(2), size: 0.11, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    obj.frustumCulled = false;
    this.level.add(obj);
    this.weather = { obj, pts, rain: !!th.rain };
  }

  shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); }
  cinematic(x, z, dur = 1.6, dist = 13, follow = null) { this.cine = { x, z, t: 0, dur, dist, follow, az: this.cam.az + (Math.random() < 0.5 ? -0.35 : 0.35) }; }

  update(dt, time) {
    for (const s of this.spinners || []) s.o.rotation.z += s.y * dt;
    for (const p of this.portals || []) p.mat.uniforms.t.value = time;
    if (this.barrier) { const u = this.barrier.material.uniforms; u.t.value = time; u.hit.value = Math.max(0, u.hit.value - dt * 2); }
    for (const p of this.pads || []) {
      const pulse = this.placing && !p.used ? 0.5 + 0.5 * Math.sin(time * 7) : 0;
      p.r.material.opacity = p.used ? 0.25 : 0.65 + pulse * 0.35;
      p.d.material.opacity = p.used ? 0.06 : 0.16 + pulse * 0.4;
      p.r.material.color.set(this.placing && !p.used ? 0x8affc0 : 0x3fd8ff);
      p.d.material.color.copy(p.r.material.color);
    }
    const w = this.weather;
    if (w) {
      const a = w.obj.geometry.attributes.position.array;
      w.pts.forEach((p, i) => {
        if (w.rain) { p.y -= 20 * p.s * dt; p.x -= 3 * dt; if (p.y < 0) { p.y = 18; p.x = (p.x + 48 + 24) % 48 - 24; } a.set([p.x, p.y, p.z, p.x + 0.09, p.y + 0.6 * p.s, p.z], i * 6); }
        else { p.y += 0.9 * p.s * dt; p.x += Math.sin(time * p.s + i) * 0.4 * dt; if (p.y > 14) p.y = 0; a.set([p.x, p.y, p.z], i * 3); }
      });
      w.obj.geometry.attributes.position.needsUpdate = true;
    }
    if (this.theme?.bolt && Math.random() < dt * 0.16) this.flash = 1;
    this.flash = Math.max(0, this.flash - dt * 3.2);
    if (this.sky) this.sky.material.uniforms.flash.value = this.flash * (0.6 + 0.4 * Math.sin(time * 60));
    this.hemi.intensity = (this.theme?.hi || 1) + this.flash * 1.6;
    this.updateCamera(dt, time);
  }

  updateCamera(dt, time) {
    const c = this.cam, v = this.view;
    const o = this.center || { x: 0, z: 0 };
    let tx = o.x + c.pan.x, tz = o.z + c.pan.z, ty = 0, az = c.az, pol = c.pol, dist = c.dist * c.zoom, k = 5;
    if (this.mode === 'atas') { pol = 0.16; dist *= 1.02; }
    else if (this.mode === 'sinematik') { az = c.az + Math.sin(time * 0.13) * 0.75; pol = 1.0 + Math.sin(time * 0.09) * 0.1; dist *= 0.72; tx += Math.sin(time * 0.07) * 4; }
    else if (this.mode === 'aksi' && this.follow) {
      const f = this.follow;
      tx = f.position.x; tz = f.position.z; ty = 0.9; dist = 8.5 * c.zoom; pol = 1.12;
      az = c.az + Math.sin(time * 0.3) * 0.12;
    }
    if (this.attract) { az = time * 0.08; pol = 0.98; dist = 21; tx = 0; tz = 0; k = 2; }
    if (this.cine) {
      const q = this.cine;
      q.t += dt;
      tx = q.follow ? q.follow.x : q.x; tz = q.follow ? q.follow.z : q.z; ty = 0.8; dist = q.dist * (this.camera.aspect < 0.9 ? 1.35 : 1) + q.t * 0.8; pol = 1.05; az = q.az + q.t * 0.22; k = 7;
      if (q.t >= q.dur) this.cine = null;
    }
    const a = 1 - Math.exp(-dt * k);
    v.target.x += (tx - v.target.x) * a; v.target.y += (ty - v.target.y) * a; v.target.z += (tz - v.target.z) * a;
    let daz = az - v.az; daz = Math.atan2(Math.sin(daz), Math.cos(daz));
    v.az += daz * a; v.pol += (pol - v.pol) * a; v.dist += (dist - v.dist) * a;
    const sp = Math.sin(v.pol), cp = Math.cos(v.pol);
    this.camera.position.set(v.target.x + Math.sin(v.az) * sp * v.dist, v.target.y + cp * v.dist, v.target.z + Math.cos(v.az) * sp * v.dist);
    if (this.shakeAmt > 0.002) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeAmt;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeAmt;
      this.camera.position.z += (Math.random() - 0.5) * this.shakeAmt;
      this.shakeAmt *= Math.exp(-dt * 7);
    }
    this.camera.lookAt(v.target);
    if (this.scene.fog) { this.scene.fog.near = v.dist + 14; this.scene.fog.far = v.dist + 115; }
  }

  // input dari jari/mouse
  rotate(dx, dy) { this.cam.az -= dx * 0.006; this.cam.pol = Math.max(0.2, Math.min(1.25, this.cam.pol - dy * 0.004)); if (this.mode !== 'aksi') this.mode = 'taktis'; }
  zoomBy(f) { this.cam.zoom = Math.max(0.35, Math.min(1.45, this.cam.zoom * f)); }
  panBy(dx, dy) {
    const s = (this.view.dist * 1.1) / this.h, a = this.view.az, p = this.cam.pan;
    p.x = Math.max(-14, Math.min(14, p.x - (dx * Math.cos(a) + dy * Math.sin(a)) * s));
    p.z = Math.max(-10, Math.min(10, p.z - (-dx * Math.sin(a) + dy * Math.cos(a)) * s));
  }

  project(x, y, z) {
    _v.set(x, y, z).project(this.camera);
    return { x: (_v.x * 0.5 + 0.5) * this.w, y: (-_v.y * 0.5 + 0.5) * this.h, visible: _v.z < 1 };
  }
  // pad terdekat dari titik sentuh (di bidang tanah atau badan karakter)
  padAt(px, py) {
    this.ray.setFromCamera({ x: (px / this.w) * 2 - 1, y: -(py / this.h) * 2 + 1 }, this.camera);
    const { origin: o, direction: d } = this.ray.ray;
    let best = null;
    for (const p of this.pads || []) for (const [y, r] of [[0.2, 1.1], [1.1, 0.85], [1.9, 0.65]]) {
      const t = (y - o.y) / d.y;
      if (t < 0) continue;
      const q = Math.hypot(o.x + d.x * t - p.g.position.x, o.z + d.z * t - p.g.position.z);
      if (q < r && (!best || q < best.q)) best = { q, i: p.i };
    }
    return best ? best.i : null;
  }

  render() { this.composer ? this.composer.render() : this.renderer.render(this.scene, this.camera); }
}
const _v = new THREE.Vector3();
const shadeHex = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
