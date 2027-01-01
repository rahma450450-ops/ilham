// Model 3D prosedural: anggota UPAE, Ordo Kurotsuki, dan monster.
// Tiap bagian tubuh digabung jadi satu mesh (warna per titik) supaya ringan di HP.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const grad = new THREE.DataTexture(new Uint8Array([95, 95, 95, 255, 165, 165, 165, 255, 255, 255, 255, 255]), 3, 1);
grad.minFilter = grad.magFilter = THREE.NearestFilter;
grad.needsUpdate = true;

export const toonMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad, emissive: 0x1e1a24 });
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const flashMat = new THREE.MeshToonMaterial({ color: 0xffd8c8, gradientMap: grad, emissive: 0x6a3428 });
const iceMat = new THREE.MeshToonMaterial({ color: 0x9fdcff, gradientMap: grad, emissive: 0x1a5a8a });
const offMat = new THREE.MeshToonMaterial({ color: 0x55566a, gradientMap: grad });
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x0a0810, side: THREE.BackSide });
outlineMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.022;'); };

// ------------------------------------------------------------ pembantu geometri
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export function P(geo, color, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], [sx = 1, sy = 1, sz = 1] = []) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  g.applyMatrix4(_m);
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  _c.set(color);
  for (let i = 0; i < n; i++) col.set([_c.r, _c.g, _c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const cyl = (rt, rb, h, n = 10) => new THREE.CylinderGeometry(rt, rb, h, n);
const cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
const ring = (r, t) => new THREE.TorusGeometry(r, t, 6, 18);

function mesh(name, geos, mat = toonMat, outline = false) {
  const m = new THREE.Mesh(mergeGeometries(geos), mat);
  m.name = name;
  if (outline && mat === toonMat) { const o = new THREE.Mesh(m.geometry, outlineMat); o.name = 'outline'; m.add(o); }
  return m;
}
const group = (name, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); return g; };
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

// ------------------------------------------------------------ wajah
const faceCache = new Map();
function faceTexture(L) {
  const key = [L.eye, L.female, L.scar, L.glasses, L.smirk, L.hairColor].join();
  if (faceCache.has(key)) return faceCache.get(key);
  const c = document.createElement('canvas'); c.width = 256; c.height = 192;
  const g = c.getContext('2d');
  const eye = '#' + L.eye.toString(16).padStart(6, '0');
  for (const s of [-1, 1]) {
    const x = 128 + s * 52, y = 82, h = L.female ? 27 : 19;
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 29, h, 0, 0, 7); g.fill();
    g.fillStyle = eye; g.beginPath(); g.ellipse(x, y + 2, 17, h - 1, 0, 0, 7); g.fill();
    g.fillStyle = '#140c18'; g.beginPath(); g.ellipse(x, y + 1, 8, h * 0.55, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 7, y - 8, 6.5, 0, 7); g.fill();
    g.strokeStyle = '#140c18'; g.lineWidth = L.female ? 10 : 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - s * 30, y - h * 0.35); g.quadraticCurveTo(x, y - h * 1.35, x + s * 33, y - h * 0.55); g.stroke();
    g.lineWidth = 7; g.strokeStyle = '#2a1a1e';
    g.beginPath(); g.moveTo(x - s * 26, y - h - (L.female ? 20 : 11)); g.lineTo(x + s * 28, y - h - (L.female ? 20 : 25)); g.stroke();
  }
  g.strokeStyle = '#7a3a34'; g.lineWidth = 6; g.beginPath();
  if (L.female) g.arc(128, 132, 16, 0.4, Math.PI - 0.4); else { g.moveTo(110, 146); g.quadraticCurveTo(128, 150, 148, L.smirk ? 138 : 146); }
  g.stroke();
  if (L.scar) { g.strokeStyle = '#a8503f'; g.lineWidth = 7; g.beginPath(); g.moveTo(206, 40); g.lineTo(182, 140); g.stroke(); }
  if (L.glasses) { g.strokeStyle = '#15151f'; g.lineWidth = 6; for (const x of [76, 180]) g.strokeRect(x - 38, 56, 76, 56); g.beginPath(); g.moveTo(114, 80); g.lineTo(142, 80); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3 });
  faceCache.set(key, m);
  return m;
}
const faceGeo = new THREE.SphereGeometry(0.212, 20, 14, Math.PI / 2 - 0.92, 1.84, 0.98, 1.16);

// ------------------------------------------------------------ rambut
function hairGeos(L) {
  const c = L.hairColor, d = shade(c, 0.78), out = [];
  const R = 0.225;
  const capTop = (len = 0.5, grow = 1) => out.push(P(new THREE.SphereGeometry(R * grow, 18, 10, 0, Math.PI * 2, 0, Math.PI * len), c, [0, 0.015, -0.012], [-0.42, 0, 0]));
  const spike = (a, up, len, r = 0.07, col = c) => {
    const dir = new THREE.Vector3(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const e = new THREE.Euler().setFromQuaternion(q);
    const p = dir.clone().multiplyScalar(R * 0.82 + len * 0.3);
    out.push(P(cone(r, len, 5), col, [p.x, p.y + 0.01, p.z], [e.x, e.y, e.z]));
  };
  const bang = (x, len, tilt = 0) => out.push(P(cone(0.058, len, 4), c, [x, 0.17 - len * 0.22, 0.19 - Math.abs(x) * 0.28], [Math.PI - 0.28, 0, tilt], [1, 1, 0.45]));
  const back = (y, h, w, z = -0.13) => out.push(P(cap(w, h), d, [0, y, z], [0.08, 0, 0], [1.35, 1, 0.55]));
  switch (L.hair) {
    case 'messy':
      capTop(0.52, 1.05);
      for (let i = 0; i < 9; i++) spike(Math.PI * 0.55 + i * 0.4, 0.15 + (i % 3) * 0.28, 0.2, 0.08, i % 2 ? c : d);
      for (let i = 0; i < 4; i++) spike(i * 1.6 + 0.4, 1.0, 0.18);
      bang(-0.11, 0.17, -0.3); bang(0, 0.2, 0.15); bang(0.11, 0.16, 0.3);
      break;
    case 'spiky':
      capTop(0.5, 1.05);
      for (let i = 0; i < 11; i++) spike(i * 0.575 + 0.3, 0.55 + (i % 2) * 0.35, 0.24, 0.07, i % 3 ? c : d);
      spike(0, 1.35, 0.26); bang(-0.06, 0.13, -0.2); bang(0.08, 0.14, 0.25);
      break;
    case 'shaggy':
      capTop(0.56, 1.09);
      for (let i = 0; i < 9; i++) spike(Math.PI * 0.5 + i * 0.39, -0.55 + (i % 2) * 0.25, 0.2, 0.08, i % 2 ? c : d);
      bang(-0.12, 0.2, -0.2); bang(-0.03, 0.23, 0.2); bang(0.07, 0.19, 0.1); bang(0.14, 0.2, 0.3);
      break;
    case 'pony':
      capTop(0.56, 1.08); bang(-0.1, 0.19, -0.5); bang(0.04, 0.15, 0.6); bang(0.13, 0.22, 0.2);
      for (let i = 0; i < 6; i++) out.push(P(ball(0.11 - i * 0.012, 8, 6), i % 2 ? c : d, [0, 0.17 - i * 0.1, -0.24 - Math.sin(i * 0.55) * 0.09], [0, 0, 0], [1, 1.35, 1]));
      out.push(P(ring(0.06, 0.022), 0xeafff6, [0, 0.16, -0.23]));
      back(-0.06, 0.08, 0.1);
      break;
    case 'twin':
      capTop(0.56, 1.08); bang(-0.08, 0.15, -0.4); bang(0.08, 0.15, 0.4);
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) out.push(P(ball(0.07 - i * 0.007, 8, 6), i % 2 ? c : d, [s * (0.2 + i * 0.012), -0.06 - i * 0.09, -0.09], [0, 0, 0], [1, 1.3, 1]));
      break;
    case 'bob':
      capTop(0.6, 1.12); bang(-0.11, 0.17); bang(-0.035, 0.17); bang(0.04, 0.17); bang(0.115, 0.17);
      for (const s of [-1, 1]) out.push(P(cap(0.07, 0.17), c, [s * 0.185, -0.06, -0.02], [0, 0, s * -0.1], [0.7, 1, 1.25]));
      back(-0.06, 0.12, 0.13);
      break;
    case 'long':
      capTop(0.58, 1.1); bang(-0.13, 0.26, -0.15); bang(0.13, 0.26, 0.15); bang(0.02, 0.13, 0.3);
      for (const s of [-1, 1]) out.push(P(cap(0.055, 0.34), c, [s * 0.19, -0.16, -0.02], [0, 0, s * -0.08]));
      back(-0.3, 0.46, 0.14, -0.17);
      break;
    case 'tied':
      capTop(0.54, 1.08); bang(-0.13, 0.25, -0.25); bang(-0.02, 0.2, 0.35); bang(0.12, 0.23, 0.15);
      out.push(P(ball(0.11), d, [0, 0.14, -0.22])); spike(Math.PI, 0.8, 0.2); spike(Math.PI, 0.1, 0.22);
      back(-0.1, 0.16, 0.09);
      break;
    case 'slick':
      capTop(0.54, 1.07);
      for (const x of [-0.1, 0, 0.1]) out.push(P(cap(0.05, 0.22), x ? c : d, [x, 0.18, -0.06], [Math.PI / 2 - 0.35, 0, 0], [1, 1, 0.7]));
      break;
    case 'buzz': capTop(0.47, 1.035); break;
    default: capTop();
  }
  // tutup belakang kepala sampai tengkuk (wajah tetap terbuka)
  out.push(P(new THREE.SphereGeometry(R * 0.995, 16, 10, Math.PI * 1.1, Math.PI * 0.8, Math.PI * 0.3, Math.PI * 0.42), L.hair === 'buzz' ? c : d, [0, 0, -0.012]));
  return out;
}

// ------------------------------------------------------------ manusia
export function humanoid(L, opt = {}) {
  const outline = opt.outline ?? true;
  const root = group('root'), fig = group('fig');
  root.add(fig);
  const skin = L.skin ?? 0xffd3b5, coat = L.coat, dk = shade(coat, 0.72), pants = L.pants;
  const bulk = L.bulk || 1, female = !!L.female;
  const sw = female ? 0.19 : 0.245 * Math.sqrt(bulk);

  // badan
  const body = group('body', 0, 0.74, 0);
  const torso = [
    P(cap(0.15, 0.2), coat, [0, 0.25, 0], [0, 0, 0], [(female ? 1.05 : 1.35) * bulk, 1, 0.9 * bulk]),
    P(cyl(0.16, 0.17, 0.14), pants, [0, 0.01, 0], [0, 0, 0], [(female ? 1.05 : 1.1) * bulk, 1, 0.82]),
    P(cyl(0.155, 0.17, 0.05), 0x14141a, [0, 0.08, 0], [0, 0, 0], [(female ? 1.06 : 1.15) * bulk, 1, 0.86]),
    P(cyl(0.062, 0.07, 0.1), skin, [0, 0.47, 0]),
    P(box(0.055, 0.28, 0.02), L.accent, [0, 0.25, 0.137 * bulk]),
    P(box(0.1, 0.17, 0.03), shade(coat, 1.35), [-0.062, 0.34, 0.132 * bulk], [0, 0, 0.5]),
    P(box(0.1, 0.17, 0.03), shade(coat, 1.35), [0.062, 0.34, 0.132 * bulk], [0, 0, -0.5]),
    P(ball(0.09), coat, [-sw * 0.86 * bulk, 0.37, 0]), P(ball(0.09), coat, [sw * 0.86 * bulk, 0.37, 0]),
  ];
  if (female) torso.push(P(ball(0.082), coat, [-0.065, 0.27, 0.085]), P(ball(0.082), coat, [0.065, 0.27, 0.085]));
  if (L.robe) torso.push(P(cyl(0.17, 0.34, 0.74, 12), coat, [0, -0.24, 0]));
  else for (const s of [-1, 1]) torso.push(P(box(0.14 * bulk, 0.26, 0.04), dk, [s * 0.11, -0.1, -0.13], [0.16, 0, 0]));
  body.add(mesh('torso', torso, toonMat, outline));

  // kepala
  const head = group('head', 0, 0.67, 0);
  const hg = [P(ball(0.2, 20, 14), skin, [0, 0, 0], [0, 0, 0], [1, 1.06, 0.98]), P(cone(0.11, 0.12, 12), skin, [0, -0.17, 0.045], [Math.PI, 0, 0], [1, 1, 0.8])];
  for (const s of [-1, 1]) hg.push(P(ball(0.04, 8, 6), skin, [s * 0.198, -0.02, -0.01], [0, 0, 0], [0.5, 1, 0.8]));
  if (L.ordoMask) hg.push(P(ball(0.208, 18, 12), 0xc9ccd8, [0, -0.035, 0.016], [0, 0, 0], [0.98, 0.92, 0.99]), P(box(0.03, 0.34, 0.02), 0x17171f, [0, -0.02, 0.222]));
  if (L.mouthMask || L.ninja) hg.push(P(ball(0.21, 18, 10), L.ninja ? L.accent : 0x22222c, [0, -0.08, 0.012], [0, 0, 0], [0.99, 0.55, 0.99]));
  if (L.ninja) hg.push(P(ring(0.21, 0.035), L.accent, [0, 0.1, 0], [Math.PI / 2, 0, 0]), P(box(0.13, 0.065, 0.03), 0xc0c8d4, [0, 0.11, 0.215]));
  if (L.helmet) hg.push(P(new THREE.SphereGeometry(0.255, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), 0x55633a, [0, 0.035, -0.01], [-0.2, 0, 0]), P(ring(0.25, 0.018), 0x2c3420, [0, 0.035, -0.01], [Math.PI / 2 - 0.2, 0, 0]));
  else hg.push(...hairGeos(L));
  head.add(mesh('skull', hg, toonMat, outline));
  if (L.ordoMask) {
    head.add(mesh('maskEyes', [-1, 1].map(s => P(box(0.075, 0.025, 0.02), L.eye, [s * 0.08, 0.0, 0.218], [0, s * 0.35, s * 0.25])), glowMat));
  } else if (!opt.noFace) {
    const f = new THREE.Mesh(faceGeo, faceTexture(L)); f.name = 'face'; f.scale.set(1, 1.06, 0.98); head.add(f);
  }
  if (L.lolli) head.add(mesh('lolli', [P(cyl(0.008, 0.008, 0.14), 0xffffff, [0.06, -0.1, 0.24], [1.25, 0, -0.5]), P(ball(0.036), 0xff5a7a, [0.095, -0.12, 0.3])]));
  body.add(head);

  // lengan
  for (const [nm, s] of [['armL', -1], ['armR', 1]]) {
    const arm = group(nm, s * (sw + 0.045) * bulk, 0.38, 0);
    const metal = L.metalArm && s < 0;
    const w = (female ? 0.052 : 0.065) * bulk;
    arm.add(mesh('upper', [P(cap(w, 0.17), metal ? 0x24242c : coat, [0, -0.13, 0])], toonMat, outline));
    const fore = group('fore' + nm.slice(3), 0, -0.26, 0);
    const fg = [
      P(cap(w * 0.92, 0.15), metal ? 0x1a1a22 : coat, [0, -0.11, 0]),
      P(ball(w * 1.08, 10, 8), metal ? 0x2c2c36 : L.gloves ?? skin, [0, -0.255, 0.005], [0, 0, 0], [0.9, 1.15, 1]),
    ];
    if (!metal) fg.push(P(cyl(w * 1.04, w * 1.04, 0.035), L.accent, [0, -0.19, 0]));
    fore.add(mesh('lower', fg, toonMat, outline));
    if (metal) fore.add(mesh('vents', [0, 1, 2].map(i => P(ring(w * 0.96, 0.009), 0xff6a1a, [0, -0.05 - i * 0.065, 0], [Math.PI / 2, 0, 0])), glowMat));
    arm.add(fore);
    body.add(arm);
    arm.rotation.z = s * 0.09;
    fore.rotation.x = -0.22;
  }
  fig.add(body);

  // kaki
  for (const [nm, s] of [['legL', -1], ['legR', 1]]) {
    const leg = group(nm, s * 0.105 * bulk, 0.74, 0);
    const w = (female ? 0.068 : 0.082) * bulk;
    leg.add(mesh('thigh', [P(cap(w, 0.22), pants, [0, -0.17, 0])], toonMat, outline));
    const shin = group('shin', 0, -0.36, 0);
    shin.add(mesh('calf', [P(cap(w * 0.82, 0.21), pants, [0, -0.15, 0]), P(cyl(w * 0.9, w * 0.95, 0.12), 0x1a171c, [0, -0.28, 0]), P(box(w * 2, 0.085, 0.23), 0x17141a, [0, -0.338, 0.045])], toonMat, outline));
    leg.add(shin);
    fig.add(leg);
  }

  // senjata
  const hand = body.getObjectByName('armR').getObjectByName('foreR');
  if (L.sword) {
    hand.add(mesh('weapon', [P(box(0.045, 1.25, 0.15), 0x15161c, [0, -0.25, 0.72], [Math.PI / 2, 0, 0]), P(cone(0.075, 0.2, 4), 0x15161c, [0, -0.25, 1.44], [Math.PI / 2, 0, 0], [0.32, 1, 1]), P(box(0.07, 0.05, 0.28), 0x4a4650, [0, -0.25, 0.08]), P(cyl(0.025, 0.025, 0.24), 0xd8d0c0, [0, -0.25, -0.06], [Math.PI / 2, 0, 0])], toonMat, outline));
    hand.add(mesh('edge', [P(box(0.052, 1.26, 0.012), 0xbfc6da, [0, -0.25 - 0.078, 0.72], [Math.PI / 2, 0, 0])], glowMat));
  }
  if (L.gun) {
    const long = L.gun === 'rifle';
    hand.add(mesh('weapon', [P(box(0.06, 0.08, long ? 0.62 : 0.2), 0x20222a, [0, -0.26, long ? 0.24 : 0.09]), P(box(0.05, 0.13, 0.06), 0x14151a, [0, -0.31, long ? 0.12 : 0.02])], toonMat, outline));
  }
  if (L.triangles) body.add(mesh('tri', [P(cone(0.085, 0.012, 3), L.triangles, [0, 0.31, 0.165], [Math.PI / 2, 0, 0]), P(cone(0.04, 0.012, 3), L.triangles, [-0.25, 0.45, 0.03], [0, 0, 0.3]), P(cone(0.04, 0.012, 3), L.triangles, [0.25, 0.45, 0.03], [0, 0, -0.3])], glowMat));

  const k = (L.scale || 1) * 1.05;
  fig.scale.setScalar(k);
  root.userData = { rig: 'human', height: 1.65 * k };
  return root;
}

export function imp(L) {
  const root = group('root'), fig = group('fig'); root.add(fig);
  const body = group('body', 0, 0.48, 0);
  body.add(mesh('torso', [P(ball(0.22), L.skin, [0, 0, 0], [0, 0, 0], [1, 1.1, 0.9]), P(ball(0.16), 0xffd0e0, [0, -0.02, 0.1])], toonMat, true));
  const head = group('head', 0, 0.44, 0);
  head.add(mesh('skull', [P(ball(0.3, 20, 14), L.skin, [0, 0, 0], [0, 0, 0], [1.05, 0.95, 0.95]),
    P(cone(0.065, 0.24, 8), 0xf0e4cc, [-0.18, 0.28, 0], [0, 0, 0.45]), P(cone(0.065, 0.24, 8), 0xf0e4cc, [0.18, 0.28, 0], [0, 0, -0.45]),
    P(cone(0.07, 0.17, 5), L.hairColor, [0, 0.31, 0.06], [0.3, 0, 0])], toonMat, true));
  head.add(mesh('eyes', [-1, 1].map(s => P(ball(0.072, 12, 8), L.eye, [s * 0.11, 0.0, 0.25], [0, 0, 0], [0.9, 1.15, 0.5])), glowMat));
  head.add(mesh('pupil', [-1, 1].map(s => P(box(0.018, 0.1, 0.012), 0x2a0814, [s * 0.11, 0.0, 0.292])).concat(P(box(0.11, 0.035, 0.012), 0x5a0a20, [0, -0.13, 0.27]))));
  body.add(head);
  for (const [nm, s] of [['wingL', -1], ['wingR', 1]]) {
    const w = group(nm, s * 0.12, 0.12, -0.18);
    w.add(mesh('w', [P(cone(0.24, 0.5, 3), 0x6a1f4a, [s * 0.26, 0.06, 0], [0, 0, -s * Math.PI / 2], [1, 1, 0.14])], toonMat, true));
    body.add(w);
  }
  for (const [nm, s] of [['armL', -1], ['armR', 1]]) { const a = group(nm, s * 0.23, 0.06, 0); a.add(mesh('u', [P(cap(0.05, 0.14), L.skin, [0, -0.09, 0])], toonMat, true)); body.add(a); }
  const tail = []; for (let i = 0; i < 6; i++) tail.push(P(ball(0.035 - i * 0.003, 6, 5), L.skin, [Math.sin(i * 0.6) * 0.08, -0.1 - i * 0.03, -0.2 - i * 0.07]));
  tail.push(P(cone(0.06, 0.1, 3), 0x8a2458, [Math.sin(3.6) * 0.08, -0.28, -0.66], [-Math.PI / 2, 0, 0], [1, 1, 0.3]));
  body.add(mesh('tail', tail));
  for (const [nm, s] of [['legL', -1], ['legR', 1]]) { const l = group(nm, s * 0.11, 0.3, 0); l.add(mesh('u', [P(cap(0.06, 0.12), L.skin, [0, -0.1, 0]), P(box(0.11, 0.07, 0.17), 0x8a2458, [0, -0.22, 0.04])], toonMat, true)); fig.add(l); }
  fig.add(body);
  root.userData = { rig: 'imp', height: 1.35 };
  return root;
}

// ------------------------------------------------------------ monster
function legSet(root, specs, build) {
  specs.forEach(([x, y, z], i) => { const l = group('q' + i, x, y, z); l.add(mesh('leg', build(), toonMat)); root.add(l); });
}

function wolf(tint, glow = 0xff3a2a, ss = false) {
  const root = group('root'), fig = group('fig'); root.add(fig);
  const fur = tint ?? 0x4a4e5c, plate = ss ? 0x2a1418 : 0x8a92a6, dk = shade(fur, 0.6);
  const body = group('body', 0, 0.62, 0);
  const t = [P(cap(0.24, 0.5), fur, [0, 0, -0.02], [Math.PI / 2, 0, 0], [1, 1, 1.05]), P(ball(0.31), fur, [0, 0.05, 0.27], [0, 0, 0], [1, 1.05, 0.95]), P(ball(0.23), dk, [0, -0.01, -0.34])];
  for (let i = 0; i < 6; i++) t.push(P(cone(0.08, 0.24 - i * 0.012, 4), plate, [0, 0.35 - i * 0.022, 0.34 - i * 0.16], [-0.45, 0, 0], [0.7, 1, 1]));
  for (const s of [-1, 1]) t.push(P(box(0.08, 0.24, 0.34), plate, [s * 0.28, 0.08, 0.25], [0, 0, s * 0.25]), P(box(0.06, 0.18, 0.24), plate, [s * 0.22, 0.04, -0.27], [0, 0, s * 0.25]));
  body.add(mesh('torso', t, toonMat, ss));
  const head = group('head', 0, 0.22, 0.52);
  head.add(mesh('skull', [P(ball(0.21), fur, [0, 0.04, 0.02]), P(box(0.18, 0.13, 0.3), fur, [0, 0.01, 0.25]), P(box(0.16, 0.05, 0.25), dk, [0, -0.11, 0.22], [0.22, 0, 0]), P(ball(0.045), 0x0a080c, [0, 0.05, 0.41]),
    P(cone(0.07, 0.24, 4), fur, [-0.12, 0.25, -0.03], [-0.25, 0, 0.25]), P(cone(0.07, 0.24, 4), fur, [0.12, 0.25, -0.03], [-0.25, 0, -0.25]), P(box(0.2, 0.05, 0.17), plate, [0, 0.17, 0.09], [0.35, 0, 0]),
    ...[-0.06, -0.02, 0.02, 0.06].map(x => P(cone(0.014, 0.065, 4), 0xf4f0e0, [x, -0.07, 0.38], [Math.PI, 0, 0]))], toonMat, ss));
  head.add(mesh('eyes', [-1, 1].map(s => P(box(0.065, 0.03, 0.02), glow, [s * 0.095, 0.08, 0.203], [0, s * 0.4, s * 0.3])), glowMat));
  body.add(head);
  body.add(mesh('tail', [P(cone(0.1, 0.55, 6), dk, [0, 0.1, -0.68], [-2.0, 0, 0])], toonMat));
  if (ss) body.add(mesh('veins', [0, 1, 2, 3, 4].map(i => P(box(0.022, 0.3, 0.022), glow, [(i % 2 ? 1 : -1) * 0.3, 0.04, 0.35 - i * 0.17], [0.7 * (i % 3 - 1), 0, (i % 2 ? -1 : 1) * 0.35])), glowMat));
  fig.add(body);
  legSet(fig, [[-0.2, 0.55, 0.3], [0.2, 0.55, 0.3], [-0.2, 0.55, -0.32], [0.2, 0.55, -0.32]], () => [P(cap(0.085, 0.16), fur, [0, -0.13, 0]), P(cap(0.065, 0.18), dk, [0, -0.38, 0.03]), P(box(0.15, 0.08, 0.2), plate, [0, -0.515, 0.08])]);
  root.userData = { rig: 'quad', height: 1.25 };
  return root;
}

function mantis() {
  const root = group('root'), fig = group('fig'); root.add(fig);
  const g1 = 0x3e8a4a, g2 = 0x245a38, pu = 0x8a3ab0;
  const body = group('body', 0, 0.62, 0);
  body.add(mesh('torso', [P(cap(0.13, 0.4), g1, [0, 0.18, 0.06], [0.7, 0, 0]), P(ball(0.24), g2, [0, -0.03, -0.38], [0, 0, 0], [1, 0.75, 1.7]), P(box(0.05, 0.03, 0.6), pu, [0, 0.15, -0.38])], toonMat, true));
  const head = group('head', 0, 0.52, 0.34);
  head.add(mesh('skull', [P(cone(0.19, 0.24, 3), g1, [0, 0, 0], [Math.PI, 0, 0], [1.2, 1, 0.8]), P(cyl(0.008, 0.008, 0.36), g2, [-0.09, 0.26, 0], [-0.4, 0, 0.4]), P(cyl(0.008, 0.008, 0.36), g2, [0.09, 0.26, 0], [-0.4, 0, -0.4])], toonMat, true));
  head.add(mesh('eyes', [-1, 1].map(s => P(ball(0.072), 0xffd23a, [s * 0.14, 0.06, 0.06], [0, 0, 0], [0.8, 1.2, 0.8])), glowMat));
  body.add(head);
  for (const [nm, s] of [['armL', -1], ['armR', 1]]) {
    const a = group(nm, s * 0.17, 0.28, 0.18);
    a.add(mesh('u', [P(cap(0.05, 0.26), g2, [s * 0.08, 0.08, 0.08], [0.6, 0, -s * 0.6])], toonMat, true));
    a.add(mesh('blade', [P(cone(0.09, 0.72, 4), 0x9ae070, [s * 0.18, -0.02, 0.42], [2.25, 0, 0], [0.28, 1, 1])], toonMat, true));
    a.add(mesh('edge', [P(cone(0.03, 0.7, 4), 0xd0ff60, [s * 0.18, -0.065, 0.43], [2.25, 0, 0], [0.4, 1, 0.6])], glowMat));
    body.add(a);
  }
  fig.add(body);
  legSet(fig, [[-0.14, 0.55, 0], [0.14, 0.55, 0], [-0.16, 0.55, -0.34], [0.16, 0.55, -0.34]], () => [P(cyl(0.028, 0.028, 0.4), g2, [0, -0.08, 0]), P(cyl(0.02, 0.02, 0.4), g1, [0, -0.38, 0.06], [-0.3, 0, 0])]);
  fig.children.slice(1).forEach((l, i) => { l.position.x *= 2; l.rotation.z = (i % 2 ? 1 : -1) * 0.3; l.userData.rz = l.rotation.z; });
  root.userData = { rig: 'quad', height: 1.4 };
  return root;
}

function bear() {
  const root = group('root'), fig = group('fig'); root.add(fig);
  const ob = 0x24202c, ob2 = 0x3a3446, lava = 0xff7a20;
  const body = group('body', 0, 0.7, 0);
  body.add(mesh('torso', [P(ball(0.48, 10, 8), ob, [0, 0.14, 0.05], [0, 0, 0], [1.1, 1, 1]), P(ball(0.34, 10, 8), ob2, [0, -0.08, -0.34]),
    ...Array.from({ length: 7 }, (_, i) => P(cone(0.13, 0.42 - (i % 3) * 0.07, 5), ob2, [((i % 3) - 1) * 0.27, 0.56 - Math.abs((i % 3) - 1) * 0.1, 0.16 - Math.floor(i / 3) * 0.27], [-0.4, 0, -((i % 3) - 1) * 0.5]))], toonMat, true));
  body.add(mesh('cracks', Array.from({ length: 10 }, (_, i) => { const a = i * 0.63; return P(box(0.03, 0.26, 0.03), lava, [Math.sin(a) * 0.5, 0.1 + ((i * 7) % 5) * 0.07 - 0.15, Math.cos(a) * 0.46 + 0.05], [0.5 * Math.sin(i * 3), a, 0.8 * Math.cos(i * 2)]); }), glowMat));
  const head = group('head', 0, 0.16, 0.56);
  head.add(mesh('skull', [P(ball(0.24, 10, 8), ob, [0, 0, 0]), P(box(0.22, 0.16, 0.2), ob2, [0, -0.07, 0.2]), P(cone(0.08, 0.14, 6), ob2, [-0.18, 0.2, -0.02]), P(cone(0.08, 0.14, 6), ob2, [0.18, 0.2, -0.02])], toonMat, true));
  head.add(mesh('eyes', [-1, 1].map(s => P(box(0.08, 0.035, 0.02), 0xffd040, [s * 0.1, 0.04, 0.23], [0, s * 0.35, s * 0.25])).concat(P(box(0.14, 0.025, 0.02), lava, [0, -0.11, 0.305])), glowMat));
  body.add(head);
  fig.add(body);
  legSet(fig, [[-0.38, 0.72, 0.28], [0.38, 0.72, 0.28], [-0.28, 0.5, -0.38], [0.28, 0.5, -0.38]], () => [P(cap(0.15, 0.18), ob, [0, -0.15, 0]), P(cap(0.13, 0.1), ob2, [0, -0.38, 0.03]), P(box(0.3, 0.13, 0.34), ob, [0, -0.5, 0.08]), ...[-1, 0, 1].map(k => P(cone(0.03, 0.12, 4), 0xd8d0e0, [k * 0.09, -0.52, 0.29], [Math.PI / 2, 0, 0]))]);
  fig.children[3].position.y = fig.children[4].position.y = 0.56;
  root.userData = { rig: 'quad', height: 1.55 };
  return root;
}

function soulless() {
  const L = { coat: 0xe9e4da, pants: 0xcfc8bc, accent: 0x2a2a30, hairColor: 0x282428, hair: 'none', eye: 0, skin: 0xd8d4cc, robe: true, scale: 1.18 };
  const r = humanoid(L, { noFace: true });
  const head = r.getObjectByName('head');
  head.clear();
  head.add(mesh('skull', [P(ball(0.18, 16, 12), 0xd8d4cc, [0, 0.07, 0], [0, 0, 0], [0.92, 1.7, 0.95]), P(cone(0.08, 0.34, 8), 0xcac4bc, [0, -0.27, 0.07], [Math.PI, 0, 0]),
    P(box(0.012, 0.25, 0.012), 0x9a1a22, [-0.035, -0.26, 0.15]), P(box(0.012, 0.25, 0.012), 0x9a1a22, [0.035, -0.26, 0.15]),
    P(box(0.08, 0.055, 0.02), 0x08060a, [-0.07, 0.05, 0.165]), P(box(0.08, 0.055, 0.02), 0x08060a, [0.07, 0.05, 0.165]),
    P(ring(0.09, 0.016), 0x222226, [0, 0.36, -0.02], [1.3, 0, 0])], toonMat, true));
  head.add(mesh('earrings', [P(ball(0.032), 0xff2030, [-0.18, -0.1, 0]), P(ball(0.032), 0xff2030, [0.18, -0.1, 0])], glowMat));
  const body = r.getObjectByName('body');
  body.add(mesh('beads', Array.from({ length: 11 }, (_, i) => { const a = (i - 5) * 0.27; return P(ball(0.034, 8, 6), 0xf0c030, [Math.sin(a) * 0.19, 0.28 + (1 - Math.cos(a)) * 0.16, 0.16 - Math.abs(a) * 0.035]); })));
  body.add(mesh('belt', [P(cyl(0.2, 0.21, 0.09), 0x16141a, [0, 0.04, 0]), P(cone(0.06, 0.012, 3), 0xd02028, [0, 0.04, 0.205], [Math.PI / 2, 0, 0])]));
  for (const n of ['armL', 'armR']) r.getObjectByName(n).getObjectByName('lower').add(mesh('sleeve', [P(cyl(0.07, 0.15, 0.24), 0xe9e4da, [0, -0.1, 0]), P(ring(0.145, 0.014), 0x3a8a50, [0, -0.22, 0], [Math.PI / 2, 0, 0])]));
  return r;
}

function larva() {
  const root = group('root'), fig = group('fig'); root.add(fig);
  const body = group('body', 0, 0.38, 0);
  body.add(mesh('torso', [P(ball(0.27, 12, 10), 0x4a2a6a, [0, 0, 0], [0, 0, 0], [1, 0.95, 1.05]), P(cone(0.07, 0.25, 6), 0xe8d8c0, [-0.14, 0.27, 0.03], [0, 0, 0.5]), P(cone(0.07, 0.25, 6), 0xe8d8c0, [0.14, 0.27, 0.03], [0, 0, -0.5]),
    P(cone(0.06, 0.3, 5), 0x2a1440, [0, 0.14, -0.27], [-1.1, 0, 0])], toonMat, true));
  body.add(mesh('eyes', [-1, 1].map(s => P(ball(0.06, 8, 6), 0xff40d0, [s * 0.1, 0.05, 0.25], [0, 0, 0], [1.2, 0.8, 0.5])).concat(P(box(0.16, 0.025, 0.02), 0xff90e0, [0, -0.1, 0.27])), glowMat));
  fig.add(body);
  legSet(fig, [[-0.16, 0.22, 0.12], [0.16, 0.22, 0.12], [-0.16, 0.22, -0.14], [0.16, 0.22, -0.14]], () => [P(cap(0.05, 0.08), 0x2a1440, [0, -0.1, 0.02])]);
  root.userData = { rig: 'quad', height: 0.85 };
  return root;
}

function mutant() {
  const r = humanoid({ coat: 0x1c1824, pants: 0x17141e, accent: 0x3a2a54, hairColor: 0x100c16, hair: 'none', eye: 0, skin: 0x2a2434, bulk: 1.55, gloves: 0x16121c, scale: 1.25 }, { noFace: true });
  const head = r.getObjectByName('head');
  head.clear();
  head.add(mesh('skull', [P(ball(0.22, 12, 10), 0x221c2c, [0, 0.02, 0]), P(box(0.18, 0.14, 0.27), 0x221c2c, [0, -0.03, 0.22]), P(box(0.15, 0.05, 0.22), 0x120e18, [0, -0.15, 0.18], [0.3, 0, 0]),
    P(cone(0.075, 0.33, 4), 0x221c2c, [-0.14, 0.27, -0.03], [-0.2, 0, 0.35]), P(cone(0.075, 0.33, 4), 0x221c2c, [0.14, 0.27, -0.03], [-0.2, 0, -0.35]),
    ...[-0.06, -0.02, 0.02, 0.06].map(x => P(cone(0.017, 0.08, 4), 0xf0ecff, [x, -0.1, 0.34], [Math.PI, 0, 0]))], toonMat, true));
  head.add(mesh('eyes', [-1, 1].flatMap(s => [P(box(0.085, 0.045, 0.02), 0xffffff, [s * 0.1, 0.06, 0.212], [0, s * 0.4, s * 0.35]), P(cone(0.018, 0.012, 3), 0xff2020, [s * 0.1, 0.06, 0.226], [Math.PI / 2, 0, 0])]), glowMat));
  const body = r.getObjectByName('body');
  body.rotation.x = 0.22;
  body.add(mesh('spikes', Array.from({ length: 8 }, (_, i) => P(cone(0.09, 0.36, 4), 0x2e2440, [(i % 2 ? 1 : -1) * (0.09 + (i % 3) * 0.08), 0.5 - i * 0.05, -0.2], [-0.9, 0, (i % 2 ? -1 : 1) * 0.5])), toonMat, true));
  body.add(mesh('cracks', Array.from({ length: 12 }, (_, i) => P(box(0.018, 0.16, 0.018), 0xb040ff, [((i * 5) % 7 - 3) * 0.07, 0.08 + ((i * 3) % 5) * 0.08, (i % 3 ? 1 : -1) * 0.215], [0, 0, ((i * 11) % 7 - 3) * 0.35])), glowMat));
  for (const n of ['armL', 'armR']) r.getObjectByName(n).getObjectByName('lower').add(mesh('claws', [-1, 0, 1].map(k => P(cone(0.026, 0.22, 4), 0xe0c8ff, [k * 0.055, -0.4, 0.07], [Math.PI - 0.5, 0, 0])), glowMat));
  return r;
}

const AGENT = { coat: 0x17171f, pants: 0x101016, accent: 0x5a5e6c, hairColor: 0x101014, hair: 'slick', eye: 0xff4050, ordoMask: true };
const ENEMY_LOOK = {
  agent: AGENT,
  elite: { ...AGENT, coat: 0x2a1620, accent: 0xd02840, eye: 0xffa030, scale: 1.08 },
  hunter: { coat: 0xe6eaf2, pants: 0xb8c0d0, accent: 0x9aa6bc, hairColor: 0xe6eaf2, hair: 'buzz', eye: 0x40e0ff, ordoMask: true, bulk: 1.2, scale: 1.1, triangles: 0x40e0ff, gloves: 0x8a94a8 },
  aoi: { coat: 0x22212a, pants: 0x181820, accent: 0x30c0d8, hairColor: 0x15131c, hair: 'bob', eye: 0x35d0e0, female: true, smirk: true, scale: 1.08 },
  hayato: { coat: 0x2a1a38, pants: 0x1a1422, accent: 0x8a6acc, hairColor: 0x341a14, hair: 'spiky', eye: 0xd03838, smirk: true, bulk: 1.18, scale: 1.3 },
  ryoji: { coat: 0x2a2042, pants: 0x18142a, accent: 0xb890ff, hairColor: 0xcdd3e8, hair: 'long', eye: 0xb890ff, scale: 1.28 },
};

const protos = new Map();
function cached(key, build) {
  if (!protos.has(key)) protos.set(key, build());
  const c = protos.get(key).clone(true);
  c.userData = { ...protos.get(key).userData };
  return c;
}
export function enemyModel(def) {
  const key = [def.model, def.tint, def.glow].join();
  return cached(key, () => {
    switch (def.model) {
      case 'wolf': return wolf(def.tint, def.glow, !!def.boss);
      case 'mantis': return mantis();
      case 'bear': return bear();
      case 'soulless': return soulless();
      case 'larva': return larva();
      case 'mutant': return mutant();
      case 'exec': return humanoid({ ...AGENT, coat: 0x14141c, accent: def.tint, eye: def.tint, scale: 1.15 });
      default: return humanoid(ENEMY_LOOK[def.model], { outline: !!def.boss });
    }
  });
}
export function heroModel(card, blackArm = false) {
  const L = { ...card.look, metalArm: blackArm };
  return L.imp ? imp(L) : humanoid(L);
}

// ------------------------------------------------------------ animasi
export function setSkin(model, mode) {
  if (model.userData.skin === mode) return;
  model.userData.skin = mode;
  const m = mode === 'flash' ? flashMat : mode === 'ice' ? iceMat : mode === 'off' ? offMat : null;
  model.traverse(o => {
    if (!o.isMesh || o.name === 'outline' || o.name === 'face') return;
    o.userData.mat ||= o.material;
    o.material = m && o.userData.mat === toonMat ? m : o.userData.mat;
  });
}

const parts = m => m.userData.parts || (m.userData.parts = ['fig', 'body', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'wingL', 'wingR', 'q0', 'q1', 'q2', 'q3', 'tail'].reduce((o, n) => { o[n] = model_find(m, n); return o; }, {}));
const model_find = (m, n) => m.getObjectByName(n);

// s = { move: kecepatan, attack: 0..1 (1 = baru menyerang), cast: 0..1, style }
export function animate(model, t, s) {
  const p = parts(model), rig = model.userData.rig;
  const w = t * (4 + s.move * 3), moving = s.move > 0.05;
  if (rig === 'quad') {
    [p.q0, p.q1, p.q2, p.q3].forEach((l, i) => { if (l) l.rotation.x = moving ? Math.sin(w * 1.25 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 : 0; });
    p.body.position.y = (model.userData.by ??= p.body.position.y) + (moving ? Math.abs(Math.sin(w * 1.25)) * 0.05 : Math.sin(t * 2) * 0.012);
    if (p.head) p.head.rotation.x = s.attack * 0.6 + Math.sin(t * 2.2) * 0.05;
    if (p.armL) { p.armL.rotation.x = -s.attack * 0.9 + Math.sin(t * 3) * 0.07; p.armR.rotation.x = -s.attack * 0.9 - Math.sin(t * 3) * 0.07; }
    if (p.tail) p.tail.rotation.y = Math.sin(t * 4) * 0.18;
    return;
  }
  if (rig === 'imp') {
    p.fig.position.y = 0.22 + Math.sin(t * 3.4) * 0.09;
    p.wingL.rotation.y = Math.sin(t * 14) * 0.6 - 0.2; p.wingR.rotation.y = -p.wingL.rotation.y;
    p.armL.rotation.x = p.armR.rotation.x = -0.4 - s.attack * 1.4 - s.cast * 1.6;
    p.head.rotation.z = Math.sin(t * 1.7) * 0.1;
    return;
  }
  const swing = moving ? Math.sin(w) * 0.62 : 0;
  p.legL.rotation.x = swing; p.legR.rotation.x = -swing;
  p.legL.children[1].rotation.x = moving ? Math.max(0, -Math.sin(w + 0.9)) * 0.9 : 0;
  p.legR.children[1].rotation.x = moving ? Math.max(0, Math.sin(w + 0.9)) * 0.9 : 0;
  // kuda-kuda saat diam
  if (!moving) { p.legL.rotation.z = -0.07; p.legR.rotation.z = 0.07; p.legL.rotation.x = -0.12; p.legR.rotation.x = 0.12; }
  p.fig.position.y = moving ? Math.abs(Math.cos(w)) * 0.045 : Math.sin(t * 2.1) * 0.012;
  const a = s.attack, c = s.cast;
  p.body.rotation.y = 0; p.head.rotation.y = Math.sin(t * 0.7) * 0.12 * (1 - a);
  let aL = [-swing * 0.75, -0.09, -0.22], aR = [swing * 0.75, 0.09, -0.22]; // [x, z, siku]
  const k = Math.sin(Math.min(1, a) * Math.PI);
  if (c > 0) { aL = [-2.5 * c, -0.55 * c, -0.5]; aR = [-2.5 * c, 0.55 * c, -0.5]; p.head.rotation.y = 0; }
  else if (a > 0) {
    if (s.style === 'slash') { aR = [-1.9 + (1 - a) * 2.2, 0.9 - (1 - a) * 1.7, -0.35]; p.body.rotation.y = (a - 0.45) * 1.3; }
    else if (s.style === 'gun') { aR = [-1.52 + k * 0.18, 0, -0.04]; aL = [-1.2, 0.45, -0.7]; }
    else if (s.style === 'throw') { aR = [-2.8 * a + 0.4, 0.2, -0.3 - a]; p.body.rotation.y = a * 0.6; }
    else { aR = [-1.55 * k - 0.15, 0.05, -1.3 * (1 - k) - 0.05]; aL = [-0.5 * k, -0.35, -1.2]; p.body.rotation.y = -0.4 * k; }
  } else if (s.style === 'gun' && !moving) { aR = [-0.65, 0.05, -0.75]; aL = [-0.55, 0.35, -0.9]; }
  else if (s.style === 'slash' && !moving) { aR = [-0.35, 0.2, -0.5]; }
  p.armL.rotation.set(aL[0], 0, aL[1]); p.foreL.rotation.x = aL[2];
  p.armR.rotation.set(aR[0], 0, aR[1]); p.foreR.rotation.x = aR[2];
}
