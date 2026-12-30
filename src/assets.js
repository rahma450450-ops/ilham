import { THREE, G, V } from './core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), tl = new THREE.TextureLoader();
const glbs = new Map(), texs = new Map(), mats = new Map(), tpls = new Map();
export const progress = { total: 0, done: 0, cb: () => {} };
const track = p => { progress.total++; progress.cb(); return p.finally(() => { progress.done++; progress.cb(); }); };
export const glb = f => { if (!glbs.has(f)) glbs.set(f, track(loader.loadAsync('assets/' + f))); return glbs.get(f); };
export function tex(f, srgb) {
  const k = f + (srgb ? '#s' : ''); if (texs.has(k)) return texs.get(k);
  let ok; const p = track(new Promise(r => ok = r)); const t = tl.load('assets/tex/' + f, ok, undefined, () => { console.warn('tekstur gagal', f); ok(); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = G.touch ? 4 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.userData.ready = p; texs.set(k, t); return t;
}
export const texReady = () => Promise.all([...texs.values()].map(t => t.userData.ready));
// Material PBR dari set tekstur Poly Haven (d = warna, n = normal, a = AO/roughness/metal)
export function pbr(name, o = {}) {
  const k = name + JSON.stringify(o); if (mats.has(k)) return mats.get(k);
  const a = tex(name + '_a.webp');
  const m = new THREE.MeshStandardMaterial({ map: tex(name + '_d.webp', true), normalMap: tex(name + '_n.webp'), roughnessMap: a, metalnessMap: a, aoMap: a, metalness: o.metal ?? 1, roughness: o.rough ?? 1, color: o.color ?? 0xffffff, side: o.side ?? THREE.FrontSide });
  if (o.gain) m.color.multiplyScalar(o.gain); if (o.ns) m.normalScale.set(o.ns, o.ns); if (o.env !== undefined) m.envMapIntensity = o.env;
  m.name = name; mats.set(k, m); return m;
}
// Panggang GLB jadi geometri float per material, terpusat di titik tengahnya
const tmp = V();
export function bake(root, { scale = 1, rotY = 0, rotX = 0, size, center = true } = {}) {
  root.updateMatrixWorld(true); const by = new Map(), pre = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rotX, rotY, 0, 'YXZ'));
  root.traverse(o => {
    if (!o.isMesh) return; const g = o.geometry, n = g.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
    const M = pre.clone().multiply(o.matrixWorld), NM = new THREE.Matrix3().getNormalMatrix(M);
    for (let i = 0; i < n; i++) {
      tmp.fromBufferAttribute(g.attributes.position, i).applyMatrix4(M).toArray(P, i * 3);
      if (g.attributes.normal) tmp.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(NM).normalize().toArray(N, i * 3);
      if (g.attributes.uv) { U[i * 2] = g.attributes.uv.getX(i); U[i * 2 + 1] = g.attributes.uv.getY(i); }
    }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    b.setIndex(g.index ? Array.from(g.index.array) : [...Array(n).keys()]); if (!g.attributes.normal) b.computeVertexNormals();
    by.has(o.material) ? by.get(o.material).push(b) : by.set(o.material, [b]);
  });
  const parts = [...by].map(([mat, gs]) => ({ mat, geo: gs.length > 1 ? mergeGeometries(gs) : gs[0] }));
  const box = new THREE.Box3(); for (const p of parts) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
  const s = box.getSize(V()), k = size ? size / Math.max(s.x, s.y, s.z) : scale, c = box.getCenter(V());
  for (const p of parts) { if (center) p.geo.translate(-c.x, -c.y, -c.z); p.geo.scale(k, k, k); p.geo.computeBoundingSphere(); p.geo.computeBoundingBox(); }
  return { parts, size: s.multiplyScalar(k), center: c.multiplyScalar(k) };
}
export async function template(key, file, o) {
  if (!tpls.has(key)) tpls.set(key, glb(file).then(g => {
    const t = bake(g.scene, o); if (o?.tint) for (const p of t.parts) { p.mat = p.mat.clone(); p.mat.color.set(o.tint); }
    for (const p of t.parts) { if (o?.fix) o.fix(p.mat); p.mat.envMapIntensity = 1; }
    const pts = []; for (const p of t.parts) { const a = p.geo.attributes.position, st = Math.max(1, Math.floor(a.count / 260)); for (let i = 0; i < a.count; i += st) pts.push(a.getX(i), a.getY(i), a.getZ(i)); }
    // sudut ekstrem selalu ikut supaya hull tidak menyusut
    for (const p of t.parts) { const a = p.geo.attributes.position; for (const ax of [0, 1, 2]) { let lo = 0, hi = 0; for (let i = 1; i < a.count; i++) { const v = a.array[i * 3 + ax]; if (v < a.array[lo * 3 + ax]) lo = i; if (v > a.array[hi * 3 + ax]) hi = i; } for (const i of [lo, hi]) pts.push(a.getX(i), a.getY(i), a.getZ(i)); } }
    t.pts = new Float32Array(pts); t.key = key; return t;
  }));
  return tpls.get(key);
}
export function instance(t, cast = true) { const g = new THREE.Group(); for (const p of t.parts) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = cast; m.receiveShadow = true; g.add(m); } return g; }
export async function anims() {
  const [h, b] = await Promise.all([fetch('assets/anims.json').then(r => r.json()), fetch('assets/anims.bin').then(r => r.arrayBuffer())]);
  const A = new Int16Array(b), nb = h.bones.length, S = 3 + nb * 4, out = {};
  for (const c of h.clips) {
    const t = new Float32Array(c.n), P = new Float32Array(c.n * 3), qs = h.bones.map(() => new Float32Array(c.n * 4));
    for (let i = 0; i < c.n; i++) { const o = c.off + i * S; t[i] = i / h.fps; for (let k = 0; k < 3; k++) P[i * 3 + k] = A[o + k] / 8000; for (let j = 0; j < nb; j++) for (let k = 0; k < 4; k++) qs[j][i * 4 + k] = A[o + 3 + j * 4 + k] / 32767; }
    const clip = new THREE.AnimationClip(c.name, (c.n - 1) / h.fps, [new THREE.VectorKeyframeTrack('Bip01.position', t, P), ...h.bones.map((n, j) => new THREE.QuaternionKeyframeTrack('Bip01_' + n.replace(' ', '_') + '.quaternion', t, qs[j]))]);
    clip.speed = c.speed; out[c.name] = clip;
  }
  return out;
}
