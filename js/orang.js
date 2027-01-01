'use strict';
// Orang: Ambo' (pemain), Indo' (ibu), Ana' (anak). Animasi dari GLB, tangan dipaskan dengan IK dua ruas.
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
class Orang {
  constructor(scene, gltf, o) {
    Object.assign(this, { nama: o.nama, x: o.x, z: o.z, yaw: o.yaw || 0, tuju: null, kec: 1.25, v: 0, bungkuk: 0, ucap: '', ucapT: 0, tinggiB: o.t });
    const g = this.g = new THREE.Group(); g.add(gltf.scene); scene.add(g); this.tulang = {};
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(n => { if (n.isBone) { this.tulang[n.name] = n; n.userData.rw = n.getWorldQuaternion(new THREE.Quaternion()); n.userData.rl = n.quaternion.clone(); } if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; n.frustumCulled = false; if (/Broom/.test(n.material.name)) { (this.sapu ??= []).push(n); } } });
    this.mixer = new THREE.AnimationMixer(gltf.scene); this.act = {}; gltf.animations.forEach(a => { this.act[a.name] = this.mixer.clipAction(a); });
    this.main('Idle', 0);
  }
  main(n, t = .28, ts = 1) { const a = this.act[n]; if (!a) return; a.timeScale = ts; if (this.kini === a) return; a.reset().setEffectiveWeight(1).play(); a.timeScale = ts; if (this.kini && t) { this.kini.crossFadeTo(a, t, false); } else if (this.kini) this.kini.stop(); this.kini = a; }
  kata(t, arti = '', d = 3.8) { this.ucap = t; this.arti = arti; this.ucapT = d; }
  jalanKe(x, z, kec = 1.25, anim = 'Walk') { this.tuju = { x, z }; this.kec = kec; this.anim = anim; }
  // Gerak menuju sasaran; true bila sudah sampai.
  gerak(dt, diam = 'Idle') {
    this.ucapT -= dt; if (!this.tuju) { this.v = damp(this.v, 0, 10, dt); this.main(diam); return true; }
    const dx = this.tuju.x - this.x, dz = this.tuju.z - this.z, d = Math.hypot(dx, dz);
    if (d < .22) { this.tuju = null; this.v = 0; this.main(diam); return true; }
    let a = Math.atan2(dx, dz); const ob = tabrakPadat(this.x + Math.sin(a) * .5, this.z + Math.cos(a) * .5, .25); if (ob && d > .9) a += (Math.sin(Math.atan2(ob[0] - this.x, ob[1] - this.z) - a) > 0 ? -1 : 1) * 1.15;
    this.yaw += sudut(a - this.yaw) * (1 - Math.exp(-7 * dt)); this.v = damp(this.v, this.kec, 5, dt); const s = Math.min(this.v * dt, d); this.x += Math.sin(a) * s; this.z += Math.cos(a) * s;
    const lari = this.v > 2.3 && this.anim === 'Walk'; this.main(lari ? 'Run' : this.anim, .25, this.v / ((lari ? 3 : 1.25) * this.tinggiB / 1.6)); return false;
  }
  hadap(x, z, dt) { this.yaw += sudut(Math.atan2(x - this.x, z - this.z) - this.yaw) * (1 - Math.exp(-6 * dt)); }
  taruh(dt) {
    this.y = damp(this.y ?? tinggi(this.x, this.z), tinggi(this.x, this.z) - (sawah.petakDi(this.x, this.z) >= 0 ? .07 : 0), 12, dt); this.g.position.set(this.x, this.y + (this.naik || 0), this.z); this.g.rotation.y = this.yaw; this.mixer.update(dt);
    if (this.bungkuk) { const a = V3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); this.g.updateMatrixWorld(true); this.putar('Spine', a, this.bungkuk * .5); this.putar('Spine1', a, this.bungkuk * .3); this.putar('Spine2', a, this.bungkuk * .2); this.putar('Neck', a, -this.bungkuk * .4); }
    if (this.sapu) for (const s of this.sapu) s.visible = this.kini === this.act.Sweep;
  }
  putar(n, sumbu, a) { const b = this.tulang[n]; if (!b) return; b.parent.getWorldQuaternion(_q); _q2.setFromAxisAngle(sumbu, a); const w = b.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.copy(_q.invert().multiply(_q2).multiply(w)); b.updateMatrixWorld(true); }
  // Tangan s ('Left'/'Right') memegang titik p; f arah jari, n arah telapak, pole arah siku, k genggaman.
  pegang(s, p, f, n, pole, k = 1) {
    const T = this.tulang, a = T[s + 'Arm'], b = T[s + 'ForeArm'], c = T[s + 'Hand']; if (!c) return; f = f.clone().normalize(); n = n.clone().addScaledVector(f, -n.dot(f)).normalize();
    const u = this.tinggiB / 1.6, goal = p.clone().addScaledVector(f, -.082 * u).addScaledVector(n, -.032 * u), A = a.getWorldPosition(V3()), B = b.getWorldPosition(V3()), C = c.getWorldPosition(V3());
    const la = A.distanceTo(B), lb = B.distanceTo(C), D = goal.clone().sub(A), d = clamp(D.length(), .05, (la + lb) * .998); D.normalize();
    const m = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - m * m)), P = pole.clone().addScaledVector(D, -pole.dot(D)).normalize(), E = A.clone().addScaledVector(D, m).addScaledVector(P, h);
    const arah = (bone, dari, ke) => { const w = bone.getWorldQuaternion(new THREE.Quaternion()), pw = bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); bone.quaternion.copy(pw.multiply(new THREE.Quaternion().setFromUnitVectors(dari.normalize(), ke.normalize())).multiply(w)); bone.updateMatrixWorld(true); };
    arah(a, B.sub(A), E.clone().sub(A)); const B2 = b.getWorldPosition(V3()), C2 = c.getWorldPosition(V3()); arah(b, C2.sub(B2), goal.clone().sub(B2));
    const sx = s === 'Left' ? 1 : -1, basis = (X, Y) => new THREE.Matrix4().makeBasis(X, Y, V3().crossVectors(X, Y)), R = new THREE.Quaternion().setFromRotationMatrix(basis(f, n).multiply(basis(V3(sx, 0, 0), V3(0, -1, 0)).transpose()));
    c.quaternion.copy(c.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(R).multiply(c.userData.rw)); c.updateMatrixWorld(true);
    const ax = V3(0, 0, -sx); for (const j of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i < 4; i++) { const q = T[`${s}Hand${j}${i}`]; if (q) q.quaternion.copy(q.userData.rl).multiply(_q.setFromAxisAngle(ax.clone().applyQuaternion(_q2.copy(q.userData.rw).invert()), (i === 1 ? .95 : 1.1) * k)); }
    for (let i = 1; i < 4; i++) { const q = T[`${s}HandThumb${i}`]; if (q) q.quaternion.copy(q.userData.rl).multiply(_q.setFromAxisAngle(V3(.25, -sx * .9, -sx * .5).normalize().applyQuaternion(_q2.copy(q.userData.rw).invert()), (i === 1 ? .25 : .55) * k)); }
    c.updateMatrixWorld(true);
  }
  // titik dunia dari koordinat badan (kiri, atas, depan)
  lokal(l, y, f) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return V3(this.x + l * c + f * s, this.g.position.y + y, this.z - l * s + f * c); }
  arahB(l, y, f) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return V3(l * c + f * s, y, -l * s + f * c); }
}

function bikinBingkung(M) {
  const b = new Bld(); b.batang('kayu', [0, 0, 0], [0, 0, 1.12], .017, '#a98a62', 8); b.kotak('besi', .2, .012, .27, [0, -.13, 1.06], [1.12, 0, 0], '#8b8e90'); b.kotak('besi', .2, .013, .03, [0, -.245, .995], [1.12, 0, 0], '#d9dadb'); b.silinder('besi', .03, .03, .07, [0, 0, 1.1], [1.57, 0, 0], '#55585a', 10); return b.jadi(M);
}
function bikinBekal(M) {
  // baskom berbungkus kain + rantang susun
  const b = new Bld(); b.add('kain', new THREE.LatheGeometry([[0, 0], [.13, 0], [.19, .06], [.2, .1], [.16, .12], [0, .15]].map(p => new THREE.Vector2(...p)), 20), undefined, undefined, 1, '#e9e2cf');
  for (let i = 0; i < 3; i++) { b.silinder('besi', .075, .075, .058, [0, .16 + i * .064, 0], undefined, '#dfe2e4', 18); b.silinder('besi', .08, .08, .01, [0, .188 + i * .064, 0], undefined, '#b9bdc0', 18); } b.pipa('besi', [[-.084, .15, 0], [-.088, .34, 0], [0, .42, 0], [.088, .34, 0], [.084, .15, 0]], .006, '#c9ccd0', 6); return b.jadi(M);
}
// Caping bambu untuk Indo' dan Ana'.
function bikinCaping(M, r = .24, warna = '#d9bd84') { const b = new Bld(); b.add('bambu', new THREE.LatheGeometry([[r, 0], [r * .97, .012], [r * .55, .075], [r * .2, .135], [0, .165]].map(p => new THREE.Vector2(...p)), 28), undefined, undefined, 1, warna); b.add('kain', new THREE.TorusGeometry(r, .006, 5, 30), [0, 0, 0], [1.5708, 0, 0], 1, '#8a6a3c'); const g = b.jadi({ ...M, bambu: M.caping }); return g; }

/* ---------- Hewan ---------- */
class Ayam {
  constructor(scene, M, x, z, w, s = 1) {
    const b = new Bld(), S = (r, p, sc, c) => b.add('kain', new THREE.SphereGeometry(r, 10, 8), p, undefined, sc, c);
    S(.1, [0, .2, 0], [.85, .9, 1.25], w); S(.06, [0, .29, .1], [.8, 1.4, .8], w); S(.042, [0, .37, .13], 1, w); b.add('kain', new THREE.ConeGeometry(.016, .045, 6), [0, .365, .185], [1.57, 0, 0], 1, '#e0a030'); S(.02, [0, .415, .135], [.4, 1, 1.3], '#c8281c'); S(.014, [0, .335, .165], [.6, 1.3, .6], '#c8281c');
    for (let i = -2; i <= 2; i++) b.add('kain', new THREE.ConeGeometry(.028, .2, 5), [i * .018, .3 - Math.abs(i) * .02, -.16], [-.75, 0, i * .12], [1, 1, .4], i % 2 ? '#2a2018' : w); for (const q of [-1, 1]) { b.batang('kain', [q * .035, .12, 0], [q * .035, 0, 0], .007, '#d9a040', 5); b.kotak('kain', .035, .008, .05, [q * .035, .004, .015], undefined, '#d9a040'); S(.07, [q * .07, .21, -.01], [.35, .7, 1.2], '#3a2a1c'); }
    this.g = b.jadi(M); this.g.scale.setScalar(s); scene.add(this.g); Object.assign(this, { x, z, yaw: Math.random() * 6, t: 0, v: 0, ph: 0 });
  }
  langkah(dt, tx, tz) {
    const d = Math.hypot(tx - this.x, tz - this.z); this.t -= dt; if (d < 2.6) { this.yaw = Math.atan2(this.x - tx, this.z - tz); this.v = 2.4; this.t = .8; } else if (this.t < 0) { this.t = 1 + Math.random() * 3; this.v = Math.random() < .5 ? .35 : 0; this.yaw += (Math.random() - .5) * 2.4; if (Math.hypot(this.x - 1, this.z - 4) > 11) this.yaw = Math.atan2(1 - this.x, 4 - this.z); }
    const nx = this.x + Math.sin(this.yaw) * this.v * dt, nz = this.z + Math.cos(this.yaw) * this.v * dt; if (!tabrakPadat(nx, nz, .1)) { this.x = nx; this.z = nz; } else this.yaw += 2; this.ph += dt * (this.v * 14 + 2);
    this.g.position.set(this.x, tinggi(this.x, this.z) + Math.abs(Math.sin(this.ph)) * this.v * .015, this.z); this.g.rotation.set(this.v < .1 ? Math.max(0, Math.sin(this.ph * 1.7)) * .75 : 0, this.yaw, 0);
  }
}
// Kuntul putih yang ikut di belakang traktor mencari makan.
class Kuntul {
  constructor(scene, M, i) {
    const b = new Bld(), w = '#fbfaf4'; b.add('kain', new THREE.SphereGeometry(.1, 10, 8), [0, .42, 0], [.3, 0, 0], [.75, .8, 1.6], w); b.pipa('kain', [[0, .47, .12], [0, .58, .2], [0, .64, .14], [0, .74, .19]], .022, w, 7); b.add('kain', new THREE.SphereGeometry(.032, 8, 7), [0, .75, .2], undefined, [1, 1, 1.4], w); b.add('kain', new THREE.ConeGeometry(.011, .1, 6), [0, .745, .285], [1.6, 0, 0], 1, '#e8b030'); for (const q of [-1, 1]) b.batang('kain', [q * .03, .36, -.02], [q * .03, 0, 0], .0065, '#2a2a28', 5);
    this.g = new THREE.Group(); this.g.add(b.jadi(M)); this.say = [-1, 1].map(q => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .12, q * .3, .02, .1, 0, 0, -.14, q * .3, .02, .1, q * .58, 0, -.06, q * .28, 0, -.12, 0, 0, -.14, q * .3, .02, .1, q * .28, 0, -.12], 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: w, side: THREE.DoubleSide })); m.position.set(q * .05, .47, 0); this.g.add(m); return m; });
    scene.add(this.g); const a = Math.random() * 6.28; Object.assign(this, { x: 119 + Math.cos(a) * 14 * Math.random(), z: -318 + Math.sin(a) * 5, yaw: a, t: i * .4, terbang: 0, ph: Math.random() * 9, dari: null });
  }
  langkah(dt, tr) {
    this.t -= dt; this.ph += dt; const d = Math.hypot(tr.x - this.x, tr.z - this.z); let y = tinggi(this.x, this.z) - .03, rx = 0;
    if (!this.terbang && (d < 2.6 || (d > 17 && this.t < 0 && tr.pid >= 0))) { const a = tr.yaw + Math.PI + (Math.random() - .5) * 1.5, r = 4 + Math.random() * 5; const P = PETAK[tr.pid] || PETAK[2]; this.dari = { x: this.x, z: this.z }; this.ke = { x: clamp(tr.x + Math.sin(a) * r, P.cx - P.hx + 1, P.cx + P.hx - 1), z: clamp(tr.z + Math.cos(a) * r, P.cz - P.hz + .5, P.cz + P.hz - .5) }; this.terbang = .001; this.lama = 1.3 + Math.hypot(this.ke.x - this.x, this.ke.z - this.z) / 5; }
    if (this.terbang) { this.terbang += dt / this.lama; const t = Math.min(1, this.terbang); this.x = lerp(this.dari.x, this.ke.x, smooth(0, 1, t)); this.z = lerp(this.dari.z, this.ke.z, smooth(0, 1, t)); y = tinggi(this.x, this.z) + Math.sin(t * Math.PI) * 2.6; this.yaw = Math.atan2(this.ke.x - this.dari.x, this.ke.z - this.dari.z); if (t >= 1) { this.terbang = 0; this.t = 2 + Math.random() * 4; } }
    else if (this.t < 0) { this.t = 1.5 + Math.random() * 3; this.yaw += (Math.random() - .5) * 2; } else if (this.t < 1) { this.x += Math.sin(this.yaw) * .3 * dt; this.z += Math.cos(this.yaw) * .3 * dt; } else rx = Math.max(0, Math.sin(this.ph * 1.3) - .72) * 2.6;
    this.g.position.set(this.x, y, this.z); this.g.rotation.set(rx, this.yaw, 0, 'YXZ'); this.say.forEach((s, i) => { s.visible = !!this.terbang; s.rotation.z = (i ? 1 : -1) * Math.sin(this.ph * 15) * .7; });
  }
}
