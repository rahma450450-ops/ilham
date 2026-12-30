// Pembangun geometri statis: kotak ber-UV dunia, digabung per material, plus tabrakannya
import { THREE, G, V, Q, GRP, grp, UP } from './core.js'; import { R, raycast } from './physics.js'; import { template, instance } from './assets.js'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const SG = grp(GRP.STATIC, 0xffff);
const FACES = [[1, 0, 0, 2, 1], [-1, 0, 0, 2, 1], [0, 1, 0, 0, 2], [0, -1, 0, 0, 2], [0, 0, 1, 0, 1], [0, 0, -1, 0, 1]];
export class Builder {
  constructor() { this.by = new Map(); this.root = new THREE.Group(); G.scene.add(this.root); this.disp = []; }
  // kotak berpusat di (x,y,z); o: ry/rx/rz rotasi, col=false tanpa tabrakan, skip: daftar sisi yang dibuang
  box(x, y, z, w, h, d, mat, o = {}) {
    const T = mat.userData.tile || 3, s = [w / 2, h / 2, d / 2], c = [x, y, z], P = [], N = [], U = [], I = []; const q = (o.rx || o.ry || o.rz) ? Q().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')) : null, v = V();
    FACES.forEach((f, i) => { if (o.skip?.includes(i)) return; const ax = f[0] ? 0 : f[1] ? 1 : 2, sg = f[ax], [, , , a, b] = f, k = P.length / 3; for (const [u, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[ax] = s[ax] * sg; p[a] = s[a] * u; p[b] = s[b] * t; U.push((p[a] + (o.uv0 ? 0 : c[a])) / T * (a === 2 && sg > 0 || a === 0 && sg < 0 ? -1 : 1), (p[b] + (o.uv0 ? 0 : c[b])) / T); v.set(...p); if (q) v.applyQuaternion(q); P.push(v.x + x, v.y + y, v.z + z); v.set(f[0], f[1], f[2]); if (q) v.applyQuaternion(q); N.push(v.x, v.y, v.z); } const e1 = [0, 0, 0], e2 = [0, 0, 0]; e1[a] = 1; e2[b] = 1; const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (cr[ax] * sg > 0) I.push(k, k + 1, k + 2, k, k + 2, k + 3); else I.push(k, k + 2, k + 1, k, k + 3, k + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); if (!this.by.has(mat)) this.by.set(mat, []); this.by.get(mat).push(g);
    if (o.col !== false) return this.solid(x, y, z, w, h, d, q);
  }
  solid(x, y, z, w, h, d, q) { const c = R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setCollisionGroups(SG).setFriction(.85); if (q) c.setRotation(q); return G.world.createCollider(c, G.fixed); }
  finish(cast = true) { for (const [m, gs] of this.by) { const g = mergeGeometries(gs); gs.forEach(x => x.dispose()); const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; this.root.add(o); this.disp.push(g); } this.by.clear(); }
  add(o) { this.root.add(o); return o; }
  // banyak salinan model dalam satu draw call
  async scatter(key, file, opt, list, { cast = true, col } = {}) { const t = await template(key, file, opt); const m4 = new THREE.Matrix4(), q = Q(); for (const p of t.parts) { const im = new THREE.InstancedMesh(p.geo, p.mat, list.length); list.forEach((l, i) => { const s = l.s || 1; m4.compose(V(l.x, l.y + t.size.y / 2 * s - (l.sink || 0), l.z), q.setFromAxisAngle(UP, l.r || 0), V(s, s, s)); im.setMatrixAt(i, m4); }); im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); this.root.add(im); } if (col) for (const l of list) col(l, t); return t; }
  dispose() { this.root.removeFromParent(); this.disp.forEach(g => g.dispose()); this.root.traverse(o => o.isInstancedMesh && o.dispose()); }
}
const DN = V(0, -1, 0), gO = V(), SGR = grp(GRP.DEBRIS, GRP.STATIC); export const groundRay = (x, z, y = 200) => { const h = raycast(gO.set(x, y + .6, z), DN, 400, { groups: SGR }); return h ? h.point.y : -99; };
export const tile = (m, t) => { m.userData.tile = t; return m; };
export const walls = (S, h = 80) => { for (const [x, z, w, d] of [[S, 0, 2, S * 2], [-S, 0, 2, S * 2], [0, S, S * 2, 2], [0, -S, S * 2, 2]]) G.world.createCollider(R.ColliderDesc.cuboid(w / 2 + .5, h, d / 2 + .5).setTranslation(x, h / 2, z).setCollisionGroups(grp(GRP.STATIC, GRP.PLAYER | GRP.PROP | GRP.NPC)), G.fixed); };
