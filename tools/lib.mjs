// Library bersama untuk pipeline aset (Node). Semua keluaran: paket .txt (stream meshopt dalam base64) + .json + webp.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { metalRough } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';
import * as T from 'three';
import fs from 'fs';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
MeshoptSimplifier.useExperimentalFeatures = true;
export const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder, 'draco3d.decoder': await draco3d.createDecoderModule() });
export { T, sharp, fs };

export async function load(file) {
  const doc = await io.read(file);
  if (doc.getRoot().listExtensionsUsed().some(e => e.extensionName === 'KHR_materials_pbrSpecularGlossiness')) await doc.transform(metalRough());
  return doc;
}
// matriks dunia semua node; pose = Map(node -> {t,r,s}) untuk menimpa transform lokal
export function worlds(doc, pose) {
  const W = new Map(), root = doc.getRoot(), sc = root.getDefaultScene() || root.listScenes()[0];
  const walk = (n, pm) => {
    const p = pose && pose.get(n), t = p?.t || n.getTranslation(), r = p?.r || n.getRotation(), s = p?.s || n.getScale();
    const m = new T.Matrix4().compose(new T.Vector3(...t), new T.Quaternion(...r), new T.Vector3(...s)).premultiply(pm);
    W.set(n, m); n.listChildren().forEach(c => walk(c, m));
  };
  sc.listChildren().forEach(n => walk(n, new T.Matrix4())); return W;
}
// pose dari animasi pada waktu t (interpolasi linear/slerp)
export function samplePose(anim, t) {
  const P = new Map();
  for (const ch of anim.listChannels()) {
    const n = ch.getTargetNode(), path = ch.getTargetPath(); if (!n || path === 'weights') continue;
    const s = ch.getSampler(), I = s.getInput(), O = s.getOutput(), k = I.getCount(); s._in ||= I.getArray();
    const A = s._in; let lo = 0, hi = k - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; A[m] <= t ? lo = m : hi = m; }
    if (k === 1) hi = lo; const f = hi === lo ? 0 : Math.min(1, Math.max(0, (t - A[lo]) / (A[hi] - A[lo] || 1)));
    const cub = s.getInterpolation() === 'CUBICSPLINE', ix = i => cub ? i * 3 + 1 : i, a = O.getElement(ix(lo), []), b = O.getElement(ix(hi), []);
    const e = P.get(n) || {}; P.set(n, e);
    if (path === 'rotation') e.r = new T.Quaternion(...a).slerp(new T.Quaternion(...b), f).normalize().toArray();
    else e[path === 'translation' ? 't' : 's'] = a.map((v, i) => v + (b[i] - v) * f);
  }
  return P;
}
// kumpulkan semua primitif jadi segitiga dunia (skin sudah diterapkan). -> [{pos,nor,uv,idx,mat,ji,jw,skin}]
export function gather(doc, W, filter) {
  const out = [];
  for (const [n, m] of W) {
    const mesh = n.getMesh(); if (!mesh) continue; const skin = n.getSkin(); let J = null;
    if (skin) { const ib = skin.getInverseBindMatrices(); J = skin.listJoints().map((j, i) => new T.Matrix4().multiplyMatrices(W.get(j), new T.Matrix4().fromArray(ib.getElement(i, [])))); }
    for (const p of mesh.listPrimitives()) {
      if (p.getMode() !== 4 || (filter && !filter(p, n))) continue;
      const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), c = P.getCount();
      const C = p.getAttribute('COLOR_0');
      const pos = new Float32Array(c * 3), nor = new Float32Array(c * 3), uv = new Float32Array(c * 2), col = C ? new Float32Array(c * 3) : null;
      const JI = p.getAttribute('JOINTS_0'), JW = p.getAttribute('WEIGHTS_0'), ji = J && JI ? new Uint16Array(c * 4) : null, jw = ji ? new Float32Array(c * 4) : null;
      const v = new T.Vector3(), q = new T.Vector3(), a = [], nm = new T.Matrix3().getNormalMatrix(m), M = new T.Matrix4(), M3 = new T.Matrix3();
      for (let i = 0; i < c; i++) {
        P.getElement(i, a); v.set(a[0], a[1], a[2]); if (N) { N.getElement(i, a); q.set(a[0], a[1], a[2]); }
        if (ji) {
          const wi = JW.getElement(i, []), ii = JI.getElement(i, []); let s = wi[0] + wi[1] + wi[2] + wi[3] || 1; M.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);
          for (let k = 0; k < 4; k++) { ji[i * 4 + k] = ii[k]; jw[i * 4 + k] = wi[k] / s; if (wi[k]) for (let e = 0; e < 16; e++) M.elements[e] += J[ii[k]].elements[e] * wi[k] / s; }
          v.applyMatrix4(M); q.applyMatrix3(M3.getNormalMatrix(M)).normalize();
        } else { v.applyMatrix4(m); q.applyMatrix3(nm).normalize(); }
        v.toArray(pos, i * 3); q.toArray(nor, i * 3); if (U) { U.getElement(i, a); uv[i * 2] = a[0]; uv[i * 2 + 1] = a[1]; } if (C) { C.getElement(i, a); col.set(a.slice(0, 3), i * 3); }
      }
      let idx = p.getIndices() ? Uint32Array.from(p.getIndices().getArray()) : Uint32Array.from({ length: c }, (_, i) => i);
      if (!ji && m.determinant() < 0) { idx = idx.slice(); for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } }
      if (!N) computeNormals(pos, idx, nor);
      out.push({ pos, nor, uv, col, idx, mat: p.getMaterial(), ji, jw, skin, node: n, name: n.getName() + '/' + mesh.getName() });
    }
  }
  return out;
}
export function computeNormals(pos, idx, nor) {
  nor.fill(0); const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < idx.length; i += 3) { const [x, y, z] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; a.fromArray(pos, x); b.fromArray(pos, y).sub(a); c.fromArray(pos, z).sub(a); b.cross(c);
    for (const k of [x, y, z]) { nor[k] += b.x; nor[k + 1] += b.y; nor[k + 2] += b.z; } }
  for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
}
// gabung daftar bagian -> satu geometri. extra: nama atribut {k:size}
export function merge(parts, keys) {
  const nv = parts.reduce((s, p) => s + p.pos.length / 3, 0), ni = parts.reduce((s, p) => s + p.idx.length, 0);
  const g = { idx: new Uint32Array(ni) }; for (const [k, s] of Object.entries(keys)) g[k] = new Float32Array(nv * s);
  let vo = 0, io2 = 0; for (const p of parts) { for (const [k, s] of Object.entries(keys)) if (p[k]) g[k].set(p[k], vo * s); for (let i = 0; i < p.idx.length; i++) g.idx[io2 + i] = p.idx[i] + vo; vo += p.pos.length / 3; io2 += p.idx.length; }
  return g;
}
// las vertex identik lalu buang yang tak terpakai
export function weld(g, keys) {
  const nv = g.pos.length / 3, map = new Map(), rm = new Uint32Array(nv), ks = Object.entries(keys); let n = 0; const keep = [];
  for (let i = 0; i < nv; i++) { let h = ''; for (const [k, s] of ks) for (let j = 0; j < s; j++) h += Math.round(g[k][i * s + j] * (k === 'pos' ? 20000 : k === 'nor' ? 60 : 4096)) + ','; let r = map.get(h); if (r === undefined) { r = n++; map.set(h, r); keep.push(i); } rm[i] = r; }
  const o = {}; for (const [k, s] of ks) { o[k] = new Float32Array(n * s); keep.forEach((i, j) => { for (let c = 0; c < s; c++) o[k][j * s + c] = g[k][i * s + c]; }); }
  const ix = []; for (let i = 0; i < g.idx.length; i += 3) { const a = rm[g.idx[i]], b = rm[g.idx[i + 1]], c = rm[g.idx[i + 2]]; if (a !== b && b !== c && a !== c) ix.push(a, b, c); } o.idx = Uint32Array.from(ix); return o;
}
// sederhanakan ke target segitiga; atribut nor+uv ikut menjaga bentuk. sloppy = untuk LOD jauh
export function simplify(g, keys, tris, { err = 0.05, sloppy = false } = {}) {
  let idx = g.idx; const nv = g.pos.length / 3;
  if (idx.length / 3 > tris) {
    const at = new Float32Array(nv * 5); for (let i = 0; i < nv; i++) { at.set(g.nor.subarray(i * 3, i * 3 + 3), i * 5); at[i * 5 + 3] = g.uv[i * 2]; at[i * 5 + 4] = g.uv[i * 2 + 1]; }
    let r = MeshoptSimplifier.simplifyWithAttributes(idx, g.pos, 3, at, 5, [0.4, 0.4, 0.4, 0.6, 0.6], null, Math.floor(tris) * 3, err, [])[0];
    // LOD jauh: pangkas serpihan kecil saja (galat kecil), lalu sederhanakan sisanya
    if (sloppy && r.length / 3 > tris * 1.25) { const p = MeshoptSimplifier.simplifyPrune(idx, g.pos, 3, sloppy === true ? 0.045 : sloppy); r = MeshoptSimplifier.simplifyWithAttributes(p, g.pos, 3, at, 5, [0.15, 0.15, 0.15, 0.3, 0.3], null, Math.floor(tris) * 3, err, ['Permissive'])[0]; }
    idx = r;
  }
  return compact(g, keys, idx);
}
export function compact(g, keys, idx) { // susun ulang untuk cache GPU + buang vertex mati
  const ix = Uint32Array.from(idx), [remap, n] = MeshoptEncoder.reorderMesh(ix, true, true); const o = {};
  for (const [k, s] of Object.entries(keys)) { o[k] = new Float32Array(n * s); for (let i = 0; i < remap.length; i++) { const r = remap[i]; if (r !== 0xffffffff) for (let c = 0; c < s; c++) o[k][r * s + c] = g[k][i * s + c]; } }
  o.idx = ix; return o;
}
export const bbox = pos => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { const k = i % 3; b[k] = Math.min(b[k], pos[i]); b[k + 3] = Math.max(b[k + 3], pos[i]); } return b; };

// ---- penulis paket ----
export class Pack {
  constructor() { this.chunks = []; this.off = 0; this.items = {}; }
  put(u8) { const o = this.off; this.chunks.push(u8); this.off += u8.length; const p = (4 - this.off % 4) % 4; if (p) { this.chunks.push(new Uint8Array(p)); this.off += p; } return [o, u8.length]; }
  vbuf(arr, count, stride) { return this.put(MeshoptEncoder.encodeVertexBuffer(new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), count, stride)); }
  // g: pos nor uv [lay] [bi bw] idx
  geom(g) {
    const n = g.pos.length / 3, b = bbox(g.pos), e = [0, 1, 2].map(i => Math.max(1e-6, b[i + 3] - b[i])), P = new Uint16Array(n * 4), N = new Int8Array(n * 4), U = new Uint16Array(n * 2);
    let u0 = 1e9, u1 = -1e9; for (const v of g.uv) { u0 = Math.min(u0, v); u1 = Math.max(u1, v); } const ue = Math.max(1e-6, u1 - u0);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 4 + k] = Math.round((g.pos[i * 3 + k] - b[k]) / e[k] * 65535); N[i * 4 + k] = Math.round(g.nor[i * 3 + k] * 127); } P[i * 4 + 3] = g.lay ? g.lay[i] : 0; if (g.jig) N[i * 4 + 3] = Math.round(g.jig[i] * 127); U[i * 2] = Math.round((g.uv[i * 2] - u0) / ue * 65535); U[i * 2 + 1] = Math.round((g.uv[i * 2 + 1] - u0) / ue * 65535); }
    const r = { n, i: g.idx.length, b: b.map(x => +x.toFixed(5)), u: [+u0.toFixed(6), +ue.toFixed(6)], P: this.vbuf(P, n, 8), N: this.vbuf(N, n, 4), U: this.vbuf(U, n, 4) };
    if (g.bi) { r.J = this.vbuf(Uint8Array.from(g.bi), n, 4); const w = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { let s = 0, mx = 0; for (let k = 0; k < 4; k++) { w[i * 4 + k] = Math.round(g.bw[i * 4 + k] * 255); s += w[i * 4 + k]; if (w[i * 4 + k] > w[i * 4 + mx]) mx = k; } w[i * 4 + mx] += 255 - s; } r.W = this.vbuf(w, n, 4); }
    r.I = this.put(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(g.idx.buffer, g.idx.byteOffset, g.idx.byteLength), g.idx.length, 4)); return r;
  }
  save(path, meta) { const u = new Uint8Array(this.off); let o = 0; for (const c of this.chunks) { u.set(c, o); o += c.length; } fs.writeFileSync(path + '.txt', Buffer.from(u).toString('base64')); fs.writeFileSync(path + '.json', JSON.stringify(meta)); console.log(path, (u.length / 1e6).toFixed(2) + 'MB bin,', (fs.statSync(path + '.json').size / 1e3).toFixed(0) + 'KB json'); }
}
// ---- gambar ----
export async function rgba(tex, w, h, fallback = [255, 255, 255, 255]) { // -> Uint8 RGBA ukuran w x h
  if (!tex) { const b = Buffer.alloc(w * h * 4); for (let i = 0; i < w * h; i++) b.set(fallback, i * 4); return b; }
  return sharp(Buffer.from(tex.getImage())).ensureAlpha().resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer();
}
export const webp = (buf, w, h, ch, file, q, aq = 80) => sharp(buf, { raw: { width: w, height: h, channels: ch } }).webp({ quality: q, alphaQuality: aq, effort: 6, smartSubsample: true }).toFile(file);
