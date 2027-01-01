'use strict';
// Sawah kerja: tiga petak bertingkat, makin ke bawah makin sempit. Tanah berubah saat disalaga dan dirakkala.
const PETAK = [
  { cx: 110, cz: -331, hx: 8, hz: 4.7, y: 16.4, a: .5, nama: 'Petak lebar' },
  { cx: 110, cz: -320, hx: 8, hz: 3.8, y: 15.85, a: .8, nama: 'Petak tengah' },
  { cx: 110, cz: -310.3, hx: 9, hz: 2.6, y: 15.3, a: 1, nama: 'Petak sempit' }
];
const RAMP = [MASUK, [[115.6, -328, 16.4], [115.6, -322, 15.85]], [[104.3, -318, 15.85], [104.3, -311.6, 15.3]]];
const sawah = {
  siap: false, S: .25, W: 0, H: 0, batu: [],
  sd(i, x, z) {
    const p = PETAK[i], r = 1.3, qx = Math.abs(x - p.cx) - p.hx + r, qz = Math.abs(z - p.cz - p.a * Math.sin((x - p.cx) * .36 + .6)) - p.hz + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
  },
  petakDi(x, z) { for (let i = 0; i < 3; i++) if (this.sd(i, x, z) < 0) return i; return -1; },
  diRamp(x, z) { return RAMP.some(r => jalurMasuk(x, z, r).d < 1.7); },
  // true bila roda naik pematang di luar jalur lewat
  diPematang(x, z) { if (this.diRamp(x, z)) return false; for (let i = 0; i < 3; i++) { const s = this.sd(i, x, z); if (s > .12 && s < .5) return true; } return false; },
  tinggi(x, z) {
    const u = clamp((x - FR.x0) / this.S, 0, this.W - 1.001), v = clamp((z - FR.z0) / this.S, 0, this.H - 1.001), i = u | 0, j = v | 0, f = u - i, t = v - j, o = j * this.W + i, h = this.h;
    let y = lerp(lerp(h[o], h[o + 1], f), lerp(h[o + this.W], h[o + this.W + 1], f), t);
    for (const b of this.batu) { const d = Math.hypot(b.x - x, b.z - z); if (d < b.r) y = Math.max(y, b.y + b.t * Math.sqrt(1 - (d / b.r) ** 2)); }
    return y;
  },
  bikin(scene, T) {
    const S = this.S, W = this.W = (FR.x1 - FR.x0) / S + 1, H = this.H = (FR.z1 - FR.z0) / S + 1, N = W * H;
    Object.assign(this, { h: new Float32Array(N), h0: new Float32Array(N), st: new Uint8Array(N), id: new Int8Array(N).fill(-1), tepi: new Float32Array(N), skip: new Uint8Array(N), total: [0, 0, 0], n1: [0, 0, 0], n2: [0, 0, 0] });
    const col = new Float32Array(N * 3), aS = new Float32Array(N), cc = new THREE.Color(), g1 = new THREE.Color('#98a65a'), g2 = new THREE.Color('#b9b070'), tn = new THREE.Color('#fff');
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const o = j * W + i, x = FR.x0 + i * S, z = FR.z0 + j * S, sd = [0, 1, 2].map(k => this.sd(k, x, z));
      const tepi = Math.min(x - FR.x0, FR.x1 - x, z - FR.z0, FR.z1 - z); let a = 0, b = 0;
      for (let k = 0; k < 3; k++) { const w = 1 / Math.max(sd[k], .25) ** 2; a += w * PETAK[k].y; b += w; }
      let y = lerp(gridH(x, z), a / b, smooth(0, 4, tepi)) + (fbm(x * .5, z * .5, 2) - .5) * .16 * smooth(.5, 1.5, Math.min(...sd)), s = .1;
      for (let k = 0; k < 3; k++) if (sd[k] < 0) { this.id[o] = k; this.tepi[o] = -sd[k]; y = PETAK[k].y; }
        else if (sd[k] < 1.1) { const bd = PETAK[k].y + .2 + .05 * noise(x * 1.3, z * 1.3); y = Math.max(y, lerp(PETAK[k].y - .02, bd, smooth(0, .22, sd[k])) - 1.1 * smooth(.55, 1.1, sd[k])); s = Math.max(s, .5 - sd[k]); }
      for (const r of RAMP) { const q = jalurMasuk(x, z, r); if (q.d < 2 && this.id[o] < 0) { y = lerp(q.y, y, smooth(1.2, 2, q.d)); s = Math.max(s, smooth(1.9, 1.1, q.d)); } }
      this.h0[o] = y; cc.copy(g1).lerp(g2, fbm(x * .3, z * .3, 2)).lerp(tn, clamp(s) * .6); col.set([cc.r, cc.g, cc.b], o * 3); aS[o] = clamp(s + .1);
    }
    const P = new Float32Array(N * 3), uv = new Float32Array(N * 2), A = [], B = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const o = j * W + i; P.set([FR.x0 + i * S, this.h0[o], FR.z0 + j * S], o * 3); uv.set([(FR.x0 + i * S) * .42, (FR.z0 + j * S) * .42], o * 2);
      if (i < W - 1 && j < H - 1) { const q = [o, o + 1, o + W, o + W + 1], m = q.filter(k => this.id[k] >= 0).length; (m >= 2 ? B : A).push(o, o + W, o + 1, o + 1, o + W, o + W + 1); }
    }
    this.pos = new THREE.BufferAttribute(P, 3); this.aSt = new THREE.BufferAttribute(new Float32Array(N), 1); this.nor = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
    const geo = ix => { const g = new THREE.BufferGeometry(); g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aS', new THREE.BufferAttribute(aS, 1)); g.setAttribute('aSt', this.aSt); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(V3(110, 16, -321), 30); return g; };
    const luar = new THREE.Mesh(geo(A), dunia.matTanah); luar.receiveShadow = true; scene.add(luar);
    const mL = new THREE.MeshStandardMaterial({ map: T.lumpur, normalMap: T.lumpur_n, roughness: .8, envMapIntensity: .45 });
    mL.onBeforeCompile = s => {
      s.vertexShader = 'attribute float aSt; varying float vSt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSt=aSt;');
      s.fragmentShader = 'varying float vSt;\n' + s.fragmentShader
        .replace('#include <map_fragment>', `vec3 lm=texture2D(map,vMapUv).rgb, lm2=texture2D(map,vMapUv*.23).rgb; float a1=smoothstep(.25,.8,vSt), a2=smoothstep(1.25,1.8,vSt);
          float l=dot(lm,vec3(.33))*(.55+dot(lm2,vec3(.33))*3.2);
          vec3 mentah=vec3(.74,.49,.27)*(l*3.+.03), halus=vec3(.43,.27,.145)*(l*1.5+.1), balik=vec3(.58,.32,.17)*(l*3.1+.015);
          diffuseColor.rgb=mix(mix(mentah,halus,a1),balik,a2);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.95,.3,a1),.62,a2);')
        .replace('#include <normal_fragment_maps>', 'vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.; mapN.xy*=mix(mix(1.1,.35,a1),1.9,a2); normal=normalize(tbn*mapN);');
    };
    const lum = new THREE.Mesh(geo(B), mL); lum.receiveShadow = true; scene.add(lum); this.mesh = lum;
    // genangan air tipis per petak
    const wp = new Float32Array(N * 3); for (let o = 0; o < N; o++) { let k = this.id[o]; if (k < 0) { const x = P[o * 3], z = P[o * 3 + 2], q = [0, 1, 2].map(i => this.sd(i, x, z)); k = q.indexOf(Math.min(...q)); } wp.set([P[o * 3], PETAK[k].y + .022, P[o * 3 + 2]], o * 3); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); wg.setAttribute('uv', new THREE.BufferAttribute(uv.map(v => v * 1.3), 2)); const wn = new Float32Array(N * 3); for (let o = 0; o < N; o++) wn[o * 3 + 1] = 1; wg.setAttribute('normal', new THREE.BufferAttribute(wn, 3)); wg.setIndex(B);
    this.riak = riakAir(); this.air = new THREE.MeshStandardMaterial({ color: '#6b4d2c', roughness: .1, transparent: true, opacity: .45, normalMap: this.riak, normalScale: new THREE.Vector2(.12, .12), depthWrite: false, envMapIntensity: .85 });
    const wm = new THREE.Mesh(wg, this.air); wm.renderOrder = 2; wm.receiveShadow = true; scene.add(wm);
    // jerami sisa panen + rumput pematang
    const R = acak(12), jr = [], rp = []; this.jr = new Map();
    for (let o = 0; o < N; o++) {
      const x = P[o * 3], z = P[o * 3 + 2];
      if (this.id[o] >= 0) { if (this.tepi[o] > .15 && R() < .42) { (this.jr.get(o) || this.jr.set(o, []).get(o)).push(jr.length); jr.push({ x: x + (R() - .5) * .25, z: z + (R() - .5) * .25, y: PETAK[this.id[o]].y - .02, r: R() * 3, s: .6 + R() * .7 }); } }
      else { const m = Math.min(...[0, 1, 2].map(k => this.sd(k, x, z))); if (m < .75 ? R() < .5 : R() < .16) if (!this.diRamp(x, z) || R() < .08) rp.push({ x, z, y: this.h0[o] - .03, r: R() * 3, s: .45 + R() * .6, c: new THREE.Color().setHSL(.2 + R() * .06, .16, .72 + R() * .25) }); }
    }
    this.jrL = jr; const jm = this.jm = new THREE.InstancedMesh(geoSilang('jerami', .36, .2, 2, .55, 1.15), dunia.matPadi || (dunia.matPadi0 = new THREE.MeshLambertMaterial()), jr.length); jr.forEach((_, i) => jm.setColorAt(i, new THREE.Color('#fff').multiplyScalar(.75 + R() * .4))); jm.boundingSphere = new THREE.Sphere(V3(110, 16, -321), 24); scene.add(jm);
    this.rp = rp; this.siap = true;
    // batu
    const bg = THREE.mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('uv').deleteAttribute('normal')), q = bg.attributes.position; for (let i = 0; i < q.count; i++) { const v = V3().fromBufferAttribute(q, i), k = .74 + .5 * fbm(v.x * 1.6 + 5, v.y * 1.6 + v.z * 1.9, 3); q.setXYZ(i, v.x * k, v.y * k * .8, v.z * k); } bg.computeVertexNormals();
    const u = new Float32Array(q.count * 2); for (let i = 0; i < q.count; i++) u.set([q.getX(i) * .8 + q.getY(i) * .3, q.getZ(i) * .8 + q.getY(i) * .5], i * 2); bg.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    this.bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ map: T.batu, color: '#d6d2c6', roughness: .8 }), 24); this.bm.castShadow = this.bm.receiveShadow = true; this.bm.boundingSphere = jm.boundingSphere; scene.add(this.bm);
    this.ulang(1);
  },
  // Susun ulang sawah untuk musim ke-n: makin lama batunya makin banyak.
  ulang(n) {
    const R = acak(100 + n * 7); this.batu = []; const jb = [1 + n, 2 + n, 2 + n];
    jb.forEach((k, i) => { const p = PETAK[i]; for (let t = 0; k > 0 && t < 400; t++) { const x = p.cx + (R() - .5) * 2 * (p.hx - 1.6), z = p.cz + (R() - .5) * 2 * p.hz, s = this.sd(i, x, z); if (s > -.7 || this.batu.some(b => Math.hypot(b.x - x, b.z - z) < 3.6) || RAMP.some(r => jalurMasuk(x, z, r).d < 3)) continue; const r = .24 + R() * .2; this.batu.push({ x, z, r, i, y: p.y - .03, t: r * (.45 + R() * .4), a: R() * 6 }); k--; } });
    const M = new THREE.Matrix4(); this.bm.count = Math.min(24, this.batu.length);
    this.batu.slice(0, 24).forEach((b, i) => this.bm.setMatrixAt(i, M.compose(V3(b.x, b.y, b.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, b.a, 0)), V3(b.r * 1.12, b.t * 1.45, b.r * 1.12)))); this.bm.instanceMatrix.needsUpdate = true;
    this.total = [0, 0, 0]; this.n1 = [0, 0, 0]; this.n2 = [0, 0, 0]; this.st.fill(0); this.skip.fill(0);
    for (let o = 0; o < this.h.length; o++) {
      const k = this.id[o], x = this.pos.getX(o), z = this.pos.getZ(o); this.h[o] = this.h0[o];
      if (k >= 0) { this.h[o] += .03 + (fbm(x * 1.4, z * 1.4, 3) - .5) * .17 - .05 * smooth(.5, 0, this.tepi[o]); if (this.batu.some(b => Math.hypot(b.x - x, b.z - z) < b.r + .3)) this.skip[o] = 1; else this.total[k]++; }
      this.aSt.setX(o, 0);
    }
    this.jrL.forEach((p, i) => this.jm.setMatrixAt(i, M.compose(V3(p.x, p.y, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.r, 0)), V3(p.s, p.s, p.s)))); this.jm.instanceMatrix.needsUpdate = true;
    this.segar(0, this.W - 1, 0, this.H - 1);
  },
  segar(i0, i1, j0, j1) {
    const W = this.W, h = this.h; i0 = Math.max(0, i0 - 1); i1 = Math.min(W - 1, i1 + 1); j0 = Math.max(0, j0 - 1); j1 = Math.min(this.H - 1, j1 + 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const o = j * W + i, a = h[i ? o - 1 : o] - h[i < W - 1 ? o + 1 : o], b = h[j ? o - W : o] - h[j < this.H - 1 ? o + W : o], l = Math.hypot(a, this.S * 2, b);
      this.pos.array[o * 3 + 1] = h[o]; this.nor.array.set([a / l, this.S * 2 / l, b / l], o * 3);
    }
    this.pos.needsUpdate = this.nor.needsUpdate = this.aSt.needsUpdate = true;
  },
  setSt(o, s) {
    const k = this.id[o], a = this.st[o]; if (s <= a) return 0; this.st[o] = s; this.aSt.array[o] = s;
    if (!this.skip[o]) { if (a < 1) this.n1[k]++; if (s === 2) this.n2[k]++; }
    const J = this.jr.get(o); if (J && a < 1) { const M = new THREE.Matrix4().makeScale(0, 0, 0); for (const i of J) this.jm.setMatrixAt(i, M); this.jm.instanceMatrix.needsUpdate = true; }
    return 1;
  },
  // Alat menggarap tanah seluas w x len pada posisi dan arah tertentu. Mengembalikan jumlah titik baru.
  garap(x, z, yaw, w, len, alat) {
    const s = Math.sin(yaw), c = Math.cos(yaw), R = Math.hypot(w, len) / 2 + .3, S = this.S, W = this.W;
    const i0 = Math.max(0, Math.floor((x - R - FR.x0) / S)), i1 = Math.min(W - 1, Math.ceil((x + R - FR.x0) / S)), j0 = Math.max(0, Math.floor((z - R - FR.z0) / S)), j1 = Math.min(this.H - 1, Math.ceil((z + R - FR.z0) / S));
    let baru = 0, kena = 0, mentah = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const o = j * W + i, k = this.id[o]; if (k < 0) continue; const dx = FR.x0 + i * S - x, dz = FR.z0 + j * S - z, f = dx * s + dz * c, l = dx * c - dz * s;
      if (Math.abs(f) > len / 2 + .07 || Math.abs(l) > w / 2 + .08) continue; kena++; const y = PETAK[k].y;
      if (alat === 'salaga') { if (this.st[o] < 2) { baru += this.setSt(o, 1); this.h[o] = y - .03 + .018 * Math.sin(l * 19); } }
      else if (this.st[o] === 0 && alat === 'rakkala') { mentah++; baru += this.setSt(o, 1); this.h[o] = y + .02 + (noise(dx * 9 + x, dz * 9 + z) - .5) * .12; }
      else { baru += this.setSt(o, 2); const u = l / w * 2; this.h[o] = y + .02 + .1 * Math.sin(u * 3.4 + .4) + (noise(FR.x0 + i * 1.9, j * 1.7) - .5) * .15; }
    }
    if (kena) this.segar(i0, i1, j0, j1);
    return { baru, kena, mentah };
  },
  jejak(x, z) {
    const S = this.S, i = Math.round((x - FR.x0) / S), j = Math.round((z - FR.z0) / S), o = j * this.W + i; if (i < 1 || j < 1 || i > this.W - 2 || j > this.H - 2 || this.id[o] < 0) return;
    const y = PETAK[this.id[o]].y, t = this.st[o] ? y - .1 : y - .05; if (this.h[o] > t) { this.h[o] = Math.max(t, this.h[o] - .05); this.segar(i, i, j, j); }
  },
  persen(i, k) { return this.total[i] ? (k === 1 ? this.n1 : this.n2)[i] / this.total[i] : 0; },
  // Cari titik pinggir yang belum beres untuk Ibu, sedekat mungkin.
  cariSudut(x, z, traktor) {
    let b = -1, m = 1e9; for (let o = 0; o < this.st.length; o += 3) {
      const k = this.id[o]; if (k < 0 || this.st[o] === 2 || this.skip[o] || this.tepi[o] > .85) continue; const px = this.pos.getX(o), pz = this.pos.getZ(o);
      if (Math.hypot(px - traktor.x, pz - traktor.z) < 3.2) continue; const d = Math.hypot(px - x, pz - z) + this.tepi[o] * 2 + k * 3; if (d < m) { m = d; b = o; }
    }
    return b < 0 ? null : { x: this.pos.getX(b), z: this.pos.getZ(b) };
  },
  simpan() { let s = '', p = -1, n = 0; for (let o = 0; o < this.st.length; o++) if (this.id[o] >= 0) { if (this.st[o] === p) n++; else { if (n) s += p + n.toString(36) + ','; p = this.st[o]; n = 1; } } return s + p + n.toString(36); },
  muat(s) {
    let L = s.split(',').map(a => [+a[0], parseInt(a.slice(1), 36)]), q = 0;
    for (let o = 0; o < this.st.length; o++) if (this.id[o] >= 0) { while (L[q] && !L[q][1]) q++; if (!L[q]) break; L[q][1]--; const t = L[q][0], y = PETAK[this.id[o]].y; if (t) { this.setSt(o, t); this.h[o] = t === 1 ? y - .03 : y + .02 + (noise(o * .37, o * .011) - .5) * .24; } }
    this.segar(0, this.W - 1, 0, this.H - 1);
  }
};
function riakAir() {
  const N = 128, u = new Uint8Array(N * N * 4), h = (x, y) => { let s = 0; for (const [a, b, c, p] of [[1, 2, 1, 0], [3, -1, .6, 2], [-2, 4, .5, 4], [5, 3, .3, 1], [-4, 5, .28, 5]]) s += Math.sin((a * x + b * y) / N * 6.2832 + p) * c; return s; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = h(x - 1, y) - h(x + 1, y), dy = h(x, y - 1) - h(x, y + 1), l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4; u[i] = (dx / l * .5 + .5) * 255; u[i + 1] = (dy / l * .5 + .5) * 255; u[i + 2] = (1 / l * .5 + .5) * 255; u[i + 3] = 255; }
  const t = new THREE.DataTexture(u, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
