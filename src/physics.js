import RAPIER from '../vendor/rapier.mjs';
import { THREE, G, V, Q, GRP, grp, clamp, rnd, lerp, pick, bus, UP } from './core.js';
import { template, instance } from './assets.js'; import { fx, rubble, decal } from './fx.js'; import { sfx, play } from './audio.js';
export { RAPIER as R };
export const H = 1 / 60;
export async function initPhysics() { await RAPIER.init(); newWorld(); }
export function newWorld() { G.world?.free?.(); const w = G.world = new RAPIER.World({ x: 0, y: -14, z: 0 }); w.timestep = H; w.integrationParameters.numSolverIterations = 4; G.fixed = w.createRigidBody(RAPIER.RigidBodyDesc.fixed()); G.acc = 0; }
// ---------- Entitas ----------
let uid = 0;
export class Ent {
  constructor(o) { Object.assign(this, { id: ++uid, kind: 'prop', hp: Infinity, p0: V(), p1: V(), q0: Q(), q1: Q(), v1: V(), burn: 0 }, o); const b = this.body; if (b) { this.sync(true); G.byBody.set(b.handle, this); } G.ents.add(this); if (this.obj) G.scene.add(this.obj); }
  sync(both) { const p = this.body.translation(), r = this.body.rotation(); this.p1.set(p.x, p.y, p.z); this.q1.set(r.x, r.y, r.z, r.w); if (both) { this.p0.copy(this.p1); this.q0.copy(this.q1); } }
  get pos() { return this.p1; }
  vel() { const v = this.body.linvel(); return V(v.x, v.y, v.z); }
  mass() { return this.body.mass(); }
  impulse(j, at) { if (!this.body.isDynamic()) return; const m = this.body.mass(); if (this.v1 && m > 0) this.v1.addScaledVector(j, 1 / m); at ? this.body.applyImpulseAtPoint(j, at, true) : this.body.applyImpulse(j, true); }
  damage(n, o = {}) { if (this.dead || this.hp === Infinity) return; this.hp -= n; if (this.hp <= 0) this.die?.(o); }
  remove() { if (this.dead) return; this.dead = true; this.onRemove?.(); for (const c of [...G.constraints]) if (c.a === this || c.b === this) c.remove(); G.byBody.delete(this.body.handle); G.ents.delete(this); if (this.obj) { this.obj.removeFromParent(); } G.world.removeRigidBody(this.body); }
}
export const entOf = col => { const b = col?.parent?.(); return b ? G.byBody.get(b.handle) : undefined; };
const ray = () => new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }); const R0 = ray();
export function raycast(o, d, max, { groups, pred, excl } = {}) { R0.origin.x = o.x; R0.origin.y = o.y; R0.origin.z = o.z; R0.dir.x = d.x; R0.dir.y = d.y; R0.dir.z = d.z; const h = G.world.castRayAndGetNormal(R0, max, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, groups, undefined, excl, pred); if (!h) return null; const t = h.timeOfImpact; return { t, point: V(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t), normal: V(h.normal.x, h.normal.y, h.normal.z), col: h.collider, ent: entOf(h.collider) }; }
// ---------- Daftar prop ----------
const P = (label, file, o = {}) => ({ label, file: 'prop/' + file + '.glb', ...o });
export const PROPS = {
  krat: P('Krat Kayu', 'krat', { shape: 'box', dens: 190, hp: 70, brk: 'wood', scale: 1 }), krat_kecil: P('Krat Pipih', 'krat_kecil', { shape: 'box', dens: 190, hp: 60, brk: 'wood' }),
  kardus: P('Kardus', 'kardus', { shape: 'box', dens: 45, hp: 25, brk: 'card' }), kardus2: P('Kardus Kecil', 'kardus2', { shape: 'box', dens: 50, hp: 20, brk: 'card' }),
  palet: P('Palet', 'palet', { shape: 'box', dens: 170, hp: 60, brk: 'wood' }), drum: P('Drum Besi', 'drum', { shape: 'cyl', dens: 150, snd: 'metal', color: 0x3a5a78 }),
  drum_ledak: P('Drum Peledak', 'drum', { shape: 'cyl', dens: 150, snd: 'metal', color: 0xc0261a, hp: 30, boom: 1.5 }), tabung: P('Tabung Gas', 'tabung', { dens: 260, snd: 'metal', hp: 15, boom: 1.1, jet: true, scale: 2 }),
  jerigen: P('Jerigen', 'jerigen', { shape: 'cyl', dens: 220 }), apar: P('APAR', 'apar', { dens: 260, snd: 'metal' }), tangki: P('Tangki Air', 'tangki', { shape: 'box', dens: 190, snd: 'metal' }),
  ban: P('Ban', 'ban', { dens: 160, bounce: .55 }), mesin: P('Mesin V8', 'mesin', { shape: 'box', dens: 480, snd: 'metal' }), aki: P('Aki', 'aki', { shape: 'box', dens: 900 }),
  sampah: P('Tong Sampah', 'sampah', { shape: 'box', dens: 45 }), kontainer: P('Dumpster', 'kontainer', { size: 1.9, shape: 'box', dens: 130, snd: 'metal' }),
  pagar: P('Pagar Besi', 'pagar', { shape: 'box', dens: 190, snd: 'metal' }), barier: P('Barier', 'barier', { shape: 'box', dens: 60 }), rambu: P('Rambu Licin', 'rambu', { dens: 60 }),
  kursi: P('Kursi', 'kursi', { dens: 60, hp: 60 }), meja: P('Meja Baja', 'meja', { parts: 'meja', dens: 140, snd: 'metal' }), sofa: P('Sofa', 'sofa', { size: 1.9, dens: 55 }), piano: P('Piano', 'piano', { size: 1.95, dens: 230 }),
  tv: P('TV Tabung', 'tv', { size: .8, shape: 'box', dens: 170, hp: 30, brk: 'glass' }), tv2: P('TV Kaki', 'tv2', { size: 1.25, shape: 'box', dens: 80, hp: 40, brk: 'glass' }), toilet: P('Toilet', 'toilet', { size: .95, dens: 170, hp: 50, brk: 'stone' }),
  loker: P('Loker', 'loker', { shape: 'box', dens: 70, snd: 'metal' }), lemari: P('Lemari Arsip', 'lemari', { shape: 'box', dens: 190, snd: 'metal' }),
  ranjang: P('Ranjang RS', 'ranjang', { shape: 'box', dens: 65, snd: 'metal' }), kursi_roda: P('Kursi Roda', 'kursi_roda', { shape: 'box', dens: 60, snd: 'metal' }), infus: P('Tiang Infus', 'infus', { dens: 60, snd: 'metal' }), troli: P('Troli', 'troli', { shape: 'box', dens: 65, snd: 'metal' }), lampu_bedah: P('Lampu Bedah', 'lampu_bedah', { dens: 60, snd: 'metal' }),
  truk: P('Truk Rongsok', 'truk', { size: 5.3, shape: 'box', dens: 110, snd: 'metal' }),
  bom: P('Bom Nuklir', 'nuklir', { size: 2.4, shape: 'capz', dens: 700, snd: 'metal', nuke: true }),
};
export const CATS = { Dasar: ['krat', 'krat_kecil', 'kardus', 'kardus2', 'palet', 'drum', 'jerigen', 'tangki', 'ban', 'pagar', 'barier', 'rambu'], Perabot: ['kursi', 'meja', 'sofa', 'piano', 'tv', 'tv2', 'toilet', 'loker', 'lemari', 'sampah', 'kontainer'], Medis: ['ranjang', 'kursi_roda', 'infus', 'troli', 'lampu_bedah', 'apar'], Mesin: ['mesin', 'aki', 'truk'], Ledakan: ['drum_ledak', 'tabung', 'bom'] };
const tplOf = d => template(d.file + (d.size || '') + (d.scale || ''), d.file, { size: d.size, scale: d.scale || 1 });
export const preload = names => Promise.all(names.map(n => tplOf(PROPS[n])));
const tinted = new Map();
export async function spawnProp(name, pos, quat, o = {}) {
  const d = PROPS[name], t = await tplOf(d), s = t.size, W = G.world; if (o.gen && o.gen !== G.mapGen) return null;
  const bd = (o.fixed ? RAPIER.RigidBodyDesc.fixed() : RAPIER.RigidBodyDesc.dynamic()).setTranslation(pos.x, pos.y + (o.onGround ? s.y / 2 + .02 : 0), pos.z).setCanSleep(true).setCcdEnabled(Math.max(s.x, s.y, s.z) < 1).setLinearDamping(.05).setAngularDamping(.25); if (quat) bd.setRotation(quat);
  const body = W.createRigidBody(bd); body.userData = name; const CD = RAPIER.ColliderDesc, G1 = grp(GRP.PROP, 0xffff);
  const add = c => W.createCollider(c.setDensity(d.dens * (d.shape === 'box' ? .6 : 1)).setFriction(.75).setRestitution(d.bounce ?? .08).setCollisionGroups(G1), body);
  if (d.parts === 'meja') { add(CD.cuboid(s.x / 2, .03, s.z / 2).setTranslation(0, s.y / 2 - .03, 0)); add(CD.cuboid(s.x / 2 - .02, .02, s.z / 2 - .02).setTranslation(0, -s.y * .22, 0)); for (const x of [-1, 1]) for (const z of [-1, 1]) add(CD.cuboid(.025, s.y / 2 - .03, .025).setTranslation(x * (s.x / 2 - .03), -.03, z * (s.z / 2 - .03))); }
  else if (d.shape === 'box') { const r = Math.min(.015, s.x / 10); add(CD.roundCuboid(s.x / 2 - r, s.y / 2 - r, s.z / 2 - r, r)); }
  else if (d.shape === 'cyl') add(CD.cylinder(s.y / 2, Math.min(s.x, s.z) / 2)); else if (d.shape === 'capz') add(CD.capsule(s.z / 2 - s.y / 2, s.y / 2 * .85).setRotation(Q().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)));
  else add(CD.convexHull(t.pts) || CD.cuboid(s.x / 2, s.y / 2, s.z / 2));
  const obj = instance(t); const col = o.color ?? d.color; if (col !== undefined) for (const m of obj.children) { const k = m.material.uuid + col; if (!tinted.has(k)) { const c = m.material.clone(); if (d.color !== undefined) { c.map = null; c.metalness = .35; c.roughness = .45; } c.color.set(col); tinted.set(k, c); } m.material = tinted.get(k); }
  const e = new Ent({ name, body, obj, size: s, def: d, hp: d.hp ?? Infinity, metal: d.snd === 'metal', radius: s.length() / 2 });
  e.die = i => breakProp(e, i); if (d.nuke) { e.arm = t => { if (!e.fuse) { e.fuse = t; play('mechanical-lever-36', { pos: e.pos }); bus.emit('toast', `Bom nuklir aktif: ${Math.ceil(t)} detik!`); } }; e.use = () => e.arm(10); e.hint = 'Aktifkan bom nuklir (10 dtk)'; e.damage = () => e.arm(4); }
  return e;
}
export function tint(e, color) { e.obj?.traverse(m => { if (m.isMesh) { const c = m.material.clone(); c.color.set(color); m.material = c; } }); }
function breakProp(e, info = {}) {
  if (e.dead) return; const d = e.def, p = e.pos.clone(); if (d.boom) { if (d.jet && !e.jet && Math.random() < .7) { e.jet = rnd(1.2, 2.6); e.hp = 1e9; play('jet-engine-01', { pos: p, vol: .7, rate: 1.7, dur: e.jet }); return; } e.remove(); setTimeout(() => G.playing !== null && explosion(p, d.boom), rnd(20, 130)); return; }
  const v = e.vel(), col = { wood: [.5, .38, .24], card: [.55, .42, .28], glass: [.4, .42, .45], stone: [.8, .8, .78] }[d.brk] || [.4, .4, .4];
  play(d.brk === 'glass' ? 'glass-shatter-01' : d.brk === 'stone' ? 'glass-shatter-01' : 'impact-crate-break-08', { pos: p, vol: .9, rate: rnd(.9, 1.15) }); fx.dust(p, .9, col, 9); shards(e, col, v); e.remove();
}
const shardGeo = new THREE.BoxGeometry(1, 1, 1), shardMats = {};
function shards(e, col, v) { const n = G.qname === 'low' ? 5 : 9, s = e.size, src = e.obj.children[0]?.material; const m = shardMats[e.name] ||= src || new THREE.MeshStandardMaterial({ color: new THREE.Color(...col) }); for (let i = 0; i < n; i++) { const w = V(s.x * rnd(.12, .5), Math.max(.02, Math.min(s.x, s.y, s.z) * .07), s.z * rnd(.08, .2)), p = V(rnd(-.4, .4) * s.x, rnd(-.4, .4) * s.y, rnd(-.4, .4) * s.z).applyQuaternion(e.q1).add(e.pos), o = new THREE.Mesh(shardGeo, m); o.scale.copy(w); o.castShadow = true; o.receiveShadow = true; debris(o, w, p, v.clone().add(V(rnd(-3, 3), rnd(1, 4), rnd(-3, 3))), rnd(5, 9)); } }
export function debris(obj, w, p, v, ttl, dens = 200) { const W = G.world, b = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setLinvel(v.x, v.y, v.z).setAngvel(V(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)))); W.createCollider(RAPIER.ColliderDesc.cuboid(w.x / 2, w.y / 2, w.z / 2).setDensity(dens).setCollisionGroups(grp(GRP.DEBRIS, GRP.STATIC | GRP.PROP)), b); return new Ent({ kind: 'debris', body: b, obj, ttl, size: w }); }
// ---------- Ledakan ----------
export function explosion(pos, k = 1, o = {}) {
  if (!o.silent) fx.explode(pos, k); const r = o.r ?? 8.5 * k, pw = o.pw ?? 1, d = V();
  for (const e of [...G.ents]) { if (e.dead) continue; d.copy(e.pos).sub(pos); const l = d.length() - (e.radius || .3) * .5; if (l > r) continue; const f = Math.pow(clamp(1 - Math.max(l, 0) / r, 0, 1), 1.2); d.normalize(); d.y += .35; d.normalize(); const dv = 17 * f * Math.sqrt(k) * pw; if (e.blast) { e.blast(d, dv, 165 * f * k * pw); continue; } const m = e.mass(); e.body.isDynamic() && e.impulse(d.clone().multiplyScalar(Math.min(m, 900) * dv * (m > 900 ? .75 : 1)), e.pos.clone().add(V(rnd(-.2, .2), rnd(-.2, .2), rnd(-.2, .2)).multiplyScalar(e.radius || .3))); e.damage(130 * f * k * pw, { boom: true }); if (f > .35 && Math.random() < .3 && e.def?.brk) ignite(e, rnd(3, 7)); }
  G.player?.blast(pos, r, k * pw); G.map.blast?.(pos, r, k * pw); if (k >= 1) bus.emit('noise', pos, 60);
}
export function ignite(e, t = 8) { if (e.kind === 'debris' || e.dead) return; if (!e.burn) { e.fireSnd = play('gentle-fire-crackling-01', { pos: e.pos, vol: .5, loop: true }); } e.burn = Math.max(e.burn, t); }
// ---------- Sambungan (las, tali, roda) ----------
export function link(a, b, joint, o = {}) { const c = { a, b, joint, ...o, remove() { if (c.dead) return; c.dead = true; try { if (joint?.isValid?.()) G.world.removeImpulseJoint(joint, true); } catch { } c.obj?.removeFromParent(); c.obj?.geometry?.dispose(); G.constraints.splice(G.constraints.indexOf(c), 1); } }; G.constraints.push(c); return c; }
const local = (e, p) => e ? p.clone().sub(e.pos).applyQuaternion(e.q1.clone().invert()) : p.clone();
export const toLocal = local;
export function weld(a, b) { const A = a.body, B = b?.body || G.fixed, qa = a.q1, qb = b ? b.q1 : Q(), an = b ? local(b, a.pos) : a.pos.clone(); const j = G.world.createImpulseJoint(RAPIER.JointData.fixed(V(), Q(), an, qb.clone().invert().multiply(qa)), A, B, true); j.setContactsEnabled(false); return link(a, b, j, { type: 'las' }); }
const ropeMat = new THREE.MeshStandardMaterial({ color: 0x5b4a33, roughness: .95 });
export function rope(a, pa, b, pb, len, o = {}) { const la = local(a, pa), lb = local(b, pb), l = len ?? pa.distanceTo(pb) * 1.04; const j = G.world.createImpulseJoint(RAPIER.JointData.rope(l, la, lb), a?.body || G.fixed, b?.body || G.fixed, true); const m = new THREE.Mesh(new THREE.BufferGeometry(), o.mat || ropeMat); m.castShadow = true; m.frustumCulled = false; G.scene.add(m); return link(a, b, j, { type: 'tali', obj: m, la, lb, len: l, r: o.r || .022 }); }
const w1 = V(), w2 = V(), cc = V();
function drawRope(c) { const A = c.a ? w1.copy(c.la).applyQuaternion(c.a.q1).add(c.a.pos) : w1.copy(c.la), B = c.b ? w2.copy(c.lb).applyQuaternion(c.b.q1).add(c.b.pos) : w2.copy(c.lb); const sag = Math.sqrt(Math.max(0, c.len * c.len - A.distanceToSquared(B))) * .5; cc.lerpVectors(A, B, .5); cc.y -= sag; const cv = new THREE.QuadraticBezierCurve3(A.clone(), cc.clone(), B.clone()); c.obj.geometry.dispose(); c.obj.geometry = new THREE.TubeGeometry(cv, 10, c.r, 5); }
// ---------- Langkah simulasi ----------
const tv = V();
export function step(dt) {
  G.acc = Math.min(G.acc + dt, H * 4); let n = 0; while (G.acc >= H && n < (G.qname === 'low' ? 2 : 3)) { G.acc -= H; n++; one(); } if (G.acc > H) G.acc = H * .99; G.alpha = G.acc / H;
}
function one() {
  for (const f of G.stepFns) f(H); const wy = G.map.waterY;
  for (const e of G.ents) { if (e.still) continue; e.p0.copy(e.p1); e.q0.copy(e.q1); const b = e.body; if (wy !== undefined && e.p1.y < wy + .3 && b.isDynamic() && !b.isSleeping() && G.map.inWater?.(e.p1)) buoy(e, b, wy); }
  G.world.step();
  for (const e of [...G.ents]) {
    if (e.dead) continue; if (e.tick) e.tick(H); if (e.dead) continue; if (e.ttl !== undefined && (e.ttl -= H) < 0) { e.remove(); continue; }
    if (e.burn) burning(e); if (e.fuse) fusing(e); if (e.jet) jetting(e); if (e.dead) continue;
    const b = e.body; if (b.isSleeping() || b.isFixed()) { if (!e.still) { e.sync(true); e.place(1); e.still = true; } continue; } e.still = false; e.sync();
    if (e.p1.y < -60) { e.kind === 'npc' ? e.die?.({}) : 0; e.remove(); continue; }
    if (e.kind === 'prop') { const v = b.linvel(); tv.set(v.x, v.y, v.z); const dv = tv.distanceTo(e.v1); if (dv > 1.6 && !e.held) { const k = clamp(dv / 9, .12, 1); sfx.hit(e.pos, k, e.metal); if (dv > 7 && !e.soft) { e.damage((dv - 6) * 9); if (e.dead) continue; if (e.def.nuke && dv > 11) e.arm(3); if (dv > 9) fx.dust(e.pos, .5, [.5, .47, .42], 3); } } e.v1.copy(tv); }
  }
}
Ent.prototype.place = function (a) { const o = this.obj; if (!o) return; o.position.lerpVectors(this.p0, this.p1, a); o.quaternion.slerpQuaternions(this.q0, this.q1, a); };
function buoy(e, b, wy) { const d = clamp((wy - e.p1.y) / (e.radius || .5) + .5, 0, 1), m = b.mass(), dens = e.def?.dens ?? 300, f = dens > 420 ? .35 : 1.5; const v = b.linvel(); b.applyImpulse({ x: -v.x * m * .02 * d, y: (14 * f * d - v.y * 2.2 * d) * m * H, z: -v.z * m * .02 * d }, true); const w = b.angvel(); b.setAngvel({ x: w.x * .98, y: w.y * .98, z: w.z * .98 }, true); if (e.burn) e.burn = .01; }
function burning(e) { e.burn -= H; e.bt = (e.bt || 0) - H; if (e.bt < 0) { e.bt = G.qname === 'low' ? .11 : .055; const s = e.size || V(.5, 1.5, .5); fx.flame(V(rnd(-.4, .4) * s.x, rnd(-.3, .4) * s.y, rnd(-.4, .4) * s.z).applyQuaternion(e.q1).add(e.pos), clamp((e.radius || .7) * .9, .4, 1.6)); e.fireSnd?.move(e.pos); } e.damage(H * 14, { fire: true }); if (e.burn <= 0) { e.burn = 0; e.fireSnd?.stop(.5); } }
const orr = Ent.prototype.remove; Ent.prototype.remove = function () { this.fireSnd?.stop(); orr.call(this); };
function fusing(e) { const b = Math.ceil(e.fuse * (e.fuse < 3 ? 4 : 1)); e.fuse -= H; if (Math.ceil(e.fuse * (e.fuse < 3 ? 4 : 1)) !== b) { sfx.beep(e.fuse < 3 ? 1300 : 900, e.pos); bus.emit('fuse', e.fuse); } if (e.fuse <= 0) { const p = e.pos.clone(); e.remove(); bus.emit('nuke', p); } }
function jetting(e) { e.jet -= H; const d = V(0, 0, 1).applyQuaternion(e.q1), m = e.mass(); e.impulse(d.clone().multiplyScalar(m * 62 * H), e.pos.clone().add(V(rnd(-.03, .03), rnd(-.03, .03), rnd(-.03, .03)))); fx.smokeTrail(e.pos.clone().addScaledVector(d, -.3), .7); if (e.jet <= 0) { const p = e.pos.clone(); e.remove(); explosion(p, e.def.boom); } }
export function renderEnts() { const a = G.alpha; for (const e of G.ents) if (!e.still) (e.render ? e.render(a) : e.place(a)); for (const c of G.constraints) if (c.obj && c.la) drawRope(c); }
export function undo() { const f = G.undo.pop(); if (f) { f(); bus.emit('toast', 'Dibatalkan'); sfx.click(700); } }
export const addUndo = f => { G.undo.push(f); if (G.undo.length > 100) G.undo.shift(); };
