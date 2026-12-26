// Modul panggung duel 3D: karakter tampil sebagai standee di atas kartunya. Hanya menampilkan
// peristiwa dari battle.js, tidak menghitung apa pun.
import { T, W, Kit, canvasTex } from './world.js';
import { drawStandee, drawCard } from './art.js';
import { ELEMENTS, defOf } from './cards.js';
import { CFG } from './storage.js';
import { play as snd } from './audio.js';

const POS = [[-1.95, 1.05], [1.95, -1.15]], N = 180;
const ease = x => 1 - (1 - x) ** 3;
export class Arena {
  constructor(battle, title) {
    this.b = battle; const s = this.scene = new T.Scene(), el = ELEMENTS[battle.cur(1).el]; s.background = new T.Color('#123f42'); s.fog = new T.Fog('#123f42', 13, 26);
    this.cam = new T.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 60); this.shake = 0; this.anims = []; this.tex = [];
    s.add(new T.HemisphereLight(0xfff4e0, 0x35585a, 1.9)); const d = new T.DirectionalLight(0xffe6c0, 1.6); d.position.set(-3, 8, 5); s.add(d);
    const k = new Kit(); k.cyl(5.1, 5.5, 0.5, '#0c3436', 0, -0.42, 0, 40); k.cyl(4.7, 4.7, 0.1, '#e9d3a4', 0, -0.14, 0, 40); k.cyl(4.35, 4.35, 0.1, '#1f7a78', 0, -0.12, 0, 40); k.cyl(1.45, 1.45, 0.1, '#e9d3a4', 0, -0.108, 0, 30); k.cyl(1.3, 1.3, 0.1, '#ee5a41', 0, -0.1, 0, 30); k.box(8.7, 0.02, 0.07, '#e9d3a4', 0, -0.06, 0, 0.5);
    POS.forEach(([x, z], i) => { k.cyl(1.32, 1.4, 0.14, '#e9d3a4', x, -0.02, z, 30); k.cyl(1.2, 1.2, 0.14, i ? el.c : ELEMENTS[battle.cur(0).el].c, x, 0.0, z, 30); });
    for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.26 - 0.1, R = 10; k.box(1.7, 3.2, 0.1, i % 2 ? '#ee5a41' : '#ffc65a', Math.cos(a) * R, 3.9, Math.sin(a) * R, -a + Math.PI / 2 + Math.PI); } k.cyl(15, 15, 0.1, '#0e3335', 0, -0.72, 0, 30); s.add(k.mesh());
    // Penonton: badan, kepala, dan rambut, masing-masing satu InstancedMesh agar hemat draw call.
    const C = ['#f2b632', '#ef6f8e', '#4fb39a', '#5d8fd1', '#fff1d6', '#c25a5a'], SK = ['#f0c49a', '#d79a6b', '#b8784c', '#8d5a3a'], HR = ['#2a1a16', '#3b2417', '#54331f', '#1d1d26', '#1d6f72', '#ee5a41'], col = new T.Color(); this.cp = [];
    for (let i = 0; i < 66; i++) { const row = i % 3, a = Math.PI + 0.25 + (i / 66) * (Math.PI - 0.5) + row * 0.02, R = 7 + row * 0.95; this.cp.push([Math.cos(a) * R, 0.2 + row * 0.66, Math.sin(a) * R, i * 1.7]); }
    this.crowd = [[new T.CylinderGeometry(0.2, 0.36, 0.7, 9).translate(0, -0.05, 0), C, 7], [new T.SphereGeometry(0.25, 12, 9).translate(0, 0.5, 0), SK, 5], [new T.SphereGeometry(0.275, 12, 6, 0, 7, 0, 1.5).rotateX(-0.45).translate(0, 0.52, -0.02), HR, 11]].map(([geo, pal, m]) => {
      const q = new T.InstancedMesh(geo, new T.MeshLambertMaterial(), 66); q.frustumCulled = false; for (let i = 0; i < 66; i++) q.setColorAt(i, col.set(pal[(i * m + (i >> 2)) % pal.length])); s.add(q); return q; });
    this.g = [[], []]; battle.s.forEach((p, side) => p.u.forEach((u, i) => this.g[side].push(this.unit(u, side, i)))); this.layout(true);
    const pg = new T.BufferGeometry(); this.pp = new Float32Array(N * 3).fill(-99); this.pc = new Float32Array(N * 3); this.pv = Array.from({ length: N }, () => [0, 0, 0, 0]); pg.setAttribute('position', new T.BufferAttribute(this.pp, 3)); pg.setAttribute('color', new T.BufferAttribute(this.pc, 3)); this.pn = 0;
    const dot = canvasTex(32, 32, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(16, 16, 14, 0, 7); c.fill(); }); this.tex.push(dot); this.pts = new T.Points(pg, new T.PointsMaterial({ size: 0.2, vertexColors: true, map: dot, transparent: true, depthWrite: false })); this.pts.frustumCulled = false; s.add(this.pts); this.title = title;
  }
  unit(u, side, i) {
    const g = new T.Group(), d = defOf(u.key), t = canvasTex(360, 280, c => drawStandee(c, d)), ct = canvasTex(225, 315, c => { c.scale(0.75, 0.75); drawCard(c, u.key); }); this.tex.push(t, ct);
    const st = new T.Mesh(new T.PlaneGeometry(2.7, 2.1), new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.04, side: T.DoubleSide })); st.position.y = 1.12; if (side) st.scale.x = -1;
    const cd = new T.Mesh(new T.PlaneGeometry(1.05, 1.47), new T.MeshLambertMaterial({ map: ct, transparent: true })); cd.rotation.x = -Math.PI / 2; cd.position.y = 0.09; const sh = new T.Mesh(new T.CircleGeometry(0.85, 20), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.1; sh.scale.y = 0.45;
    const bub = new T.Mesh(new T.SphereGeometry(1.25, 18, 12), new T.MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: 0, depthWrite: false })); bub.position.y = 1.05; g.add(cd, sh, st, bub); this.scene.add(g); return { g, st, cd, sh, bub, u, i, side, k: 1, dx: 0, dy: 0, tilt: 0, flash: 0 };
  }
  layout() { for (const side of [0, 1]) { let n = 0; for (const o of this.g[side]) { const act = o.i === this.b.s[side].a; o.act = act; if (act) o.home = [...POS[side]]; else { o.home = side ? [3.95 - n * 0.5, -0.05 + n * 1.0 - 1.9] : [-4.05 + n * 0.1, -0.2 - n * 1.15 + 0.1]; n++; } } } }
  wait(ms) { return new Promise(r => setTimeout(r, ms * (this.fast ? 0.55 : 1))); }
  anim(ms, f) { return new Promise(r => this.anims.push({ t: 0, d: ms * (this.fast ? 0.55 : 1) / 1000, f, r })); }
  act(side) { return this.g[side].find(o => o.act); }
  burst(side, color, n, up = 1) {
    n = Math.round(n * { mati: 0, sedikit: 0.4, penuh: 1 }[CFG.fx]); const [x, z] = POS[side], c = new T.Color(color);
    for (let i = 0; i < n; i++) { const j = this.pn++ % N, a = Math.random() * 6.3, v = 1 + Math.random() * 2.6; this.pp.set([x + (Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 1.1, z + 0.2], j * 3); this.pv[j] = [Math.cos(a) * v, up * (1 + Math.random() * 3), Math.sin(a) * v * 0.6, 0.6 + Math.random() * 0.5]; const w = Math.random() * 0.4; this.pc.set([c.r + (1 - c.r) * w, c.g + (1 - c.g) * w, c.b + (1 - c.b) * w], j * 3); }
    this.pts.geometry.attributes.color.needsUpdate = true;
  }
  async play(e) {
    const o = e.side != null && this.act(e.side), dir = e.side ? -1 : 1;
    if (e.t === 'move') { if (e.abl) { snd('magic'); this.burst(e.side, ELEMENTS[o.u.el].c, 22, 1.4); await this.anim(260, k => { o.dy = Math.sin(k * Math.PI) * 0.35; }); } await this.anim(230, k => { o.dx = dir * ease(k) * 1.5; o.dy = Math.sin(k * Math.PI) * 0.3; }); this.anim(300, k => { o.dx = dir * (1 - ease(k)) * 1.5; }); return; }
    if (e.t === 'hit') { snd(e.crit || e.weak ? 'crit' : 'hit'); this.burst(e.side, ELEMENTS[e.el].c, e.crit ? 40 : 22); if (CFG.fx !== 'mati') this.shake = e.crit ? 0.28 : 0.12; o.flash = 1; return this.anim(330, k => { o.dx = -dir * Math.sin(k * Math.PI) * 0.4; o.tilt = -dir * Math.sin(k * Math.PI) * 0.22; }); }
    if (e.t === 'splash') { const q = this.g[e.side][e.idx]; snd('hit'); return this.anim(240, k => { q.dy = Math.sin(k * Math.PI) * 0.25; }); }
    if (e.t === 'dot' || e.t === 'recoil') { snd('hit'); if (e.el) this.burst(e.side, ELEMENTS[e.el].c, 14); o.flash = 0.7; return this.wait(330); }
    if (e.t === 'heal') { if (e.idx != null && e.idx !== this.b.s[e.side].a && !this.g[e.side][e.idx].act) return this.wait(60); snd('heal'); this.burst(e.side, '#8ff0a0', 18, 1.6); return this.wait(330); }
    if (e.t === 'guard' || e.t === 'shield') { snd('guard'); this.burst(e.side, '#bfeaff', 12); return this.anim(360, k => { o.dy = -Math.sin(k * Math.PI) * 0.08; if (e.t === 'guard') o.bub.material.opacity = Math.sin(k * Math.PI) * 0.4; }); }
    if (['buff', 'debuff', 'energy', 'dotset', 'stun', 'stunned'].includes(e.t)) { this.burst(e.side, { buff: '#ffd24a', energy: '#ffd24a', debuff: '#8a7aa8', dotset: '#ff8a4a' }[e.t] || '#fff3a0', 12, e.t === 'debuff' ? 0.3 : 1); if (e.t[0] === 's') { snd('bad'); return this.anim(420, k => { o.tilt = Math.sin(k * 14) * 0.14 * (1 - k); }); } return this.wait(260); }
    if (e.t === 'miss') { snd('flip'); return this.anim(300, k => { o.dx = -dir * Math.sin(k * Math.PI) * 0.9; }); }
    if (e.t === 'ko') { const q = this.g[e.side][e.idx]; snd('ko'); return this.anim(520, k => { q.tilt = -dir * ease(k) * 1.5; q.k = 1 - k * 0.45; q.st.material.opacity = 1 - k * 0.75; q.dead = 1; }); }
    if (e.t === 'swap') { snd('flip'); await this.anim(170, k => { if (!o.dead) o.k = 1 - k * 0.6; }); for (const q of this.g[e.side]) q.act = false; this.layoutTo(e.side, e.snap[e.side].a); const q = this.act(e.side); for (const z of this.g[e.side]) if (!z.dead) z.k = 1; return this.anim(340, k => { q.k = 0.4 + ease(k) * 0.6; q.dy = (1 - ease(k)) * 1.4; }); }
  }
  layoutTo(side, a) { let n = 0; for (const o of this.g[side]) { o.act = o.i === a; if (o.act) o.home = [...POS[side]]; else { o.home = side ? [3.95 - n * 0.5, -1.95 + n] : [-4.05 + n * 0.1, -0.1 - n * 1.15]; n++; } } }
  screen(side) { const o = this.act(side), v = new T.Vector3(o.home[0], 2.15, o.home[1]).project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
  update(dt, t) {
    for (const a of [...this.anims]) { a.t += dt; const k = Math.min(1, a.t / a.d); a.f(k); if (k >= 1) { this.anims = this.anims.filter(x => x !== a); a.r(); } }
    const M = new T.Matrix4(); this.cp.forEach((p, i) => { M.setPosition(p[0], p[1] + Math.abs(Math.sin(t * 2.4 + p[3])) * 0.13, p[2]); for (const c of this.crowd) c.setMatrixAt(i, M); }); for (const c of this.crowd) c.instanceMatrix.needsUpdate = true;
    for (const S of this.g) for (const o of S) {
      const [hx, hz] = o.home, sc = (o.act ? 1 : 0.42) * o.k, q = 1 - Math.exp(-dt * 9); o.g.position.x += (hx - o.g.position.x) * q; o.g.position.z += (hz - o.g.position.z) * q; o.s = (o.s ?? sc) + (sc - (o.s ?? sc)) * q; o.g.scale.setScalar(o.s);
      o.st.position.set(o.dx, 1.12 + Math.max(-0.1, o.dy) + (o.dead ? 0 : Math.sin(t * 2.2 + o.i + o.side) * 0.035), 0); o.st.rotation.z = o.tilt; o.flash = Math.max(0, o.flash - dt * 3.4); o.st.material.color.setRGB(1 + o.flash * 1.5, 1 - o.flash * 0.45, 1 - o.flash * 0.45); const has = o.u.shield > 0 && o.u.hp > 0; if (!this.anims.length) o.bub.material.opacity += ((has ? 0.2 : 0) - o.bub.material.opacity) * q;
    }
    let live = false; for (let i = 0; i < N; i++) { const v = this.pv[i]; if (v[3] <= 0) { if (this.pp[i * 3 + 1] > -90) { this.pp[i * 3 + 1] = -99; live = true; } continue; } v[3] -= dt; v[1] -= dt * 6; for (let j = 0; j < 3; j++) this.pp[i * 3 + j] += v[j] * dt; live = true; } if (live) this.pts.geometry.attributes.position.needsUpdate = true;
    this.shake = Math.max(0, this.shake - dt * 0.8); const as = this.cam.aspect, r = as > 1.4 ? (innerHeight < 480 ? 8.6 : 7.8) : as > 1 ? 9 : Math.min(16, 9.2 / as), sx = (Math.random() - 0.5) * this.shake; this.cam.position.set(Math.sin(t * 0.25) * 0.35 + sx, r * 0.42 + sx, r * 0.92); this.cam.lookAt(0, as > 1.2 ? (innerHeight < 480 ? 1.0 : 0.75) : 0.2, 0);
  }
  end() { this.scene.traverse(o => { o.geometry?.dispose(); if (o.material && !o.material.vertexColors) o.material.dispose?.(); }); this.tex.forEach(t => t.dispose()); }
}
