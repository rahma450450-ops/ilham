'use strict';
// Alat bantu umum: matematika, derau, pemuat aset, penggabung geometri.
const $ = id => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sudut = a => Math.atan2(Math.sin(a), Math.cos(a));

function acak(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash2(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
}
function fbm(x, y, o = 3) {
  let s = 0, a = .5, n = 0;
  for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; }
  return s / n;
}

// Aset dibaca dari berkas di samping halaman, atau dari ASET (versi satu berkas).
async function aset(path) {
  const b = window.ASET && ASET[path];
  if (b) {
    const s = atob(b), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u.buffer;
  }
  const r = await fetch(path);
  if (!r.ok) throw new Error(path + ' ' + r.status);
  return r.arrayBuffer();
}
async function tekstur(path, srgb = true, ulang = true) {
  const url = URL.createObjectURL(new Blob([await aset(path)], { type: 'image/jpeg' }));
  const im = new Image(); im.src = url; await im.decode();
  const t = new THREE.Texture(im);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (ulang) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
async function muatGLB(path) {
  const buf = await aset(path), c = self.createImageBitmap;
  // Paksa pemuat gambar biasa: fetch ke blob: bisa ditolak oleh kebijakan halaman.
  return new Promise((ok, no) => {
    self.createImageBitmap = undefined;
    try { new THREE.GLTFLoader().parse(buf, '', ok, no); } finally { self.createImageBitmap = c; }
  });
}

// Bld menggabung banyak bentuk kecil jadi satu mesh per bahan.
class Bld {
  constructor() { this.b = {}; }
  add(mat, geo, p = [0, 0, 0], r = [0, 0, 0], s = 1, col = '#fff') {
    geo = geo.clone();
    if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    const sc = Array.isArray(s) ? V3(...s) : V3(s, s, s);
    geo.applyMatrix4(new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), sc));
    const n = geo.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(col);
    if (!geo.attributes.color) {
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    for (const k of Object.keys(geo.attributes)) if (!/^(position|normal|uv|color)$/.test(k)) geo.deleteAttribute(k);
    (this.b[mat] ??= []).push(geo);
    return this;
  }
  // Kotak dengan skala tekstur nyata (meter per ulangan).
  kotak(mat, w, h, d, p, r, col, m = 1.6) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    const dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < 24; i++) { const q = dim[i >> 2]; uv.setXY(i, uv.getX(i) * q[0] / m, uv.getY(i) * q[1] / m); }
    return this.add(mat, g, p, r, 1, col);
  }
  silinder(mat, r1, r2, h, p, r, col, seg = 12) { return this.add(mat, new THREE.CylinderGeometry(r1, r2, h, seg), p, r, 1, col); }
  pipa(mat, pts, rad, col, seg = 8, n = 0) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'catmullrom', .35);
    return this.add(mat, new THREE.TubeGeometry(c, n || pts.length * 4, rad, seg), undefined, undefined, 1, col);
  }
  batang(mat, a, b, rad, col, seg = 6) {
    const A = V3(...a), B = V3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(rad, rad, d.length(), seg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()));
    return this.add(mat, g, A.add(B).multiplyScalar(.5).toArray(), undefined, 1, col);
  }
  jadi(mats, bayang = true) {
    const g = new THREE.Group();
    for (const k in this.b) {
      const m = new THREE.Mesh(THREE.mergeGeometries(this.b[k]), mats[k]);
      if (!mats[k]) throw new Error('bahan hilang: ' + k);
      m.castShadow = bayang; m.receiveShadow = true; m.name = k; g.add(m);
    }
    return g;
  }
}
