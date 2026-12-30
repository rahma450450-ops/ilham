// Mesin gerak: mocap + pose kunci dengan IK, tatapan, kedipan, dan ayunan rambut. Semua fungsi waktu, jadi aman dilompat (seek).
import * as THREE from 'three';
import { BONES, B, REST } from './chara.js';
import { clamp, lerp, smooth } from './geo.js';
import { ACTS } from './acts.js';

const Q = () => new THREE.Quaternion(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180;
const PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 0, 17, 18], N = BONES.length;
const OFF = REST.map((r, i) => PAR[i] < 0 ? V(...r) : V(...r).sub(V(...REST[PAR[i]])));
export const Clips = { data: null, meta: null, fps: 20, async load(url) { const [m, b] = await Promise.all([fetch(url + 'clips.json').then(r => r.json()), fetch(url + 'gerak.json').then(r => r.json())]); const U = b.map(x => atob(x)), D = new Uint8Array(U.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of U) for (let k = 0; k < x.length; k++) D[i++] = x.charCodeAt(k); this.meta = m.clips; this.fps = m.fps; this.data = new Int16Array(D.buffer); } };
export const hash = (a, b = 0) => { let h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((b | 0) + 0x7F4A7C15, 0xC2B2AE35); h ^= h >>> 15; h = Math.imul(h, 0x2545F491); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const strh = s => { let h = 0; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };

export class Frame { constructor() { this.q = BONES.map(Q); this.p = V(0, .93, 0); this.hl = 'rileks'; this.hr = 'rileks'; this.air = 0; this.look = 1; } }
const S = 83, qa = Q(), qb = Q(), e0 = new THREE.Euler();
function sampleClip(name, t, out, { mir = false, rootXZ = 0 } = {}) {
  const c = Clips.meta[name]; if (!c) throw new Error('klip tidak ada: ' + name); const d = c.d; t = c.loop ? ((t % d) + d) % d : clamp(t, 0, d);
  const f = t / d * (c.n - 1), i = Math.min(c.n - 2, Math.floor(f)), a = f - i, A = c.o + i * S, D = Clips.data, C = A + S;
  for (let b = 0; b < N; b++) { const k = b * 4; let sb = b; if (mir && b > 5) sb = b < 14 ? (b < 10 ? b + 4 : b - 4) : (b < 17 ? b + 3 : b - 3); const o = sb * 4; qa.set(D[A + o], D[A + o + 1], D[A + o + 2], D[A + o + 3]); qb.set(D[C + o], D[C + o + 1], D[C + o + 2], D[C + o + 3]); const q = out.q[b]; q.set(lerp(qa.x, qb.x, a), lerp(qa.y, qb.y, a), lerp(qa.z, qb.z, a), lerp(qa.w, qb.w, a)).normalize(); if (mir) { q.y = -q.y; q.z = -q.z; } }
  const px = lerp(D[A + 80], D[C + 80], a) / 4096, py = lerp(D[A + 81], D[C + 81], a) / 4096, pz = lerp(D[A + 82], D[C + 82], a) / 4096;
  out.p.set((mir ? -px : px) * .93 * (rootXZ || .0001), py * .93, pz * .93 * (rootXZ || .0001)); return out;
}
// ---- kinematika maju di ruang badan ----
const wp = REST.map(() => V()), wq = REST.map(Q);
function fk(fr, from = 0) { for (let i = from; i < N; i++) { const p = PAR[i]; if (p < 0) { wp[0].copy(fr.p); wq[0].copy(fr.q[0]); } else { wp[i].copy(OFF[i]).applyQuaternion(wq[p]).add(wp[p]); wq[i].copy(wq[p]).multiply(fr.q[i]); } } }
const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), t6 = V(), q1 = Q(), q2 = Q();
export function basisQ(ax, n0, u, n, out) { t5.crossVectors(ax, n0); mA.makeBasis(ax, n0, t5); t6.crossVectors(u, n); mB.makeBasis(u, n, t6); mB.multiply(mA.transpose()); return out.setFromRotationMatrix(mB); }
export const AX = { L: V(1, 0, 0), R: V(-1, 0, 0), K: V(0, -1, 0) }, N0 = { L: V(0, -1, 0), R: V(0, 1, 0), K: V(1, 0, 0) };
function ik(fr, up, lo, end, target, pole, kind, w = 1) {
  const a = OFF[lo].length(), b = OFF[end].length(), s = wp[up]; t1.subVectors(target, s); let d = t1.length(); const m = (a + b) * .9985; d = clamp(d, Math.abs(a - b) + .02, m); t1.normalize();
  t2.copy(pole).addScaledVector(t1, -pole.dot(t1)); if (t2.lengthSq() < 1e-6) t2.set(0, 1, .01).addScaledVector(t1, -t1.y); t2.normalize();
  const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca); t3.copy(t1).multiplyScalar(ca).addScaledVector(t2, sa); // arah atas
  t4.copy(t1).multiplyScalar(d).addScaledVector(t3, -a).normalize(); const n = V().crossVectors(t2, t1).normalize();
  basisQ(AX[kind], N0[kind], t3, n, q1); q2.copy(wq[PAR[up]]).invert().multiply(q1); fr.q[up].slerp(q2, w); const upW = wq[PAR[up]].clone().multiply(fr.q[up]);
  basisQ(AX[kind], N0[kind], t4, n, q1); q2.copy(upW).invert().multiply(q1); fr.q[lo].slerp(q2, w); if (kind !== 'K') fr.q[end].slerp(q1.identity(), w * .8);
}
const eul = (a, q) => q.setFromEuler(e0.set(a[0] * D2R, a[1] * D2R, a[2] * D2R, 'YXZ'));
const DEF = { h: [0, .92, 0], hr: [0, 0, 0], sp: [0, 0, 0], nk: [0, 0, 0], L: [.27, .87, .05], R: [-.27, .87, .05], Lp: [.3, 0, -1], Rp: [-.3, 0, -1], LF: [.10, .085, 0, 8], RF: [-.10, .085, 0, -8], Lh: [0, 0, 0], Rh: [0, 0, 0], Kl: [.12, 0, 1], Kr: [-.12, 0, 1] };
const chestRest = V(...REST[3]), tg = V(), tp = V();
function chestSpace(v, out) { return out.set(v[0], v[1], v[2]).sub(chestRest).applyQuaternion(wq[3]).add(wp[3]); }
function applyPose(P, fr, w = 1) { // pose kunci: pinggul, tulang punggung, kaki dan tangan lewat IK
  if (P.h || P.full) { const h = P.h ?? DEF.h; fr.p.lerp(tg.set(...h), w); eul(P.hr ?? DEF.hr, qa); fr.q[0].slerp(qa, w); }
  if (P.sp || P.full) { const s = P.sp ?? DEF.sp; eul([s[0] * .34, s[1] * .34, s[2] * .34], qa); for (const b of [1, 2, 3]) if (P.add && !P.full) { qb.identity().slerp(qa, w); fr.q[b].multiply(qb); } else fr.q[b].slerp(qa, w); }
  if (P.nk || P.full) { const s = P.nk ?? DEF.nk; eul([s[0] * .45, s[1] * .45, s[2] * .45], qa); for (const b of [4, 5]) if (P.add && !P.full) { qb.identity().slerp(qa, w); fr.q[b].multiply(qb); } else fr.q[b].slerp(qa, w); }
  if (P.full) for (const b of [6, 10]) fr.q[b].slerp(qa.identity(), w);
  fk(fr);
  if (P.LF || P.full) { const f = P.LF ?? DEF.LF; ik(fr, 14, 15, 16, tg.set(f[0], f[1], f[2]), tp.set(...(P.Kl ?? DEF.Kl)).applyAxisAngle(AX.K, -(f[3] ?? 0) * D2R * .5), 'K', w); foot(fr, 14, 15, 16, f, w); }
  if (P.RF || P.full) { const f = P.RF ?? DEF.RF; ik(fr, 17, 18, 19, tg.set(f[0], f[1], f[2]), tp.set(...(P.Kr ?? DEF.Kr)).applyAxisAngle(AX.K, -(f[3] ?? 0) * D2R * .5), 'K', w); foot(fr, 17, 18, 19, f, w); }
  if (P.L || P.full) { fr.q[6].slerp(qa.identity(), w * .5); fk(fr, 6); chestSpace(P.L ?? DEF.L, tg); tp.set(...(P.Lp ?? DEF.Lp)).applyQuaternion(wq[3]); ik(fr, 7, 8, 9, tg, tp, 'L', w); eul(P.Lh ?? DEF.Lh, qa); fr.q[9].slerp(qa, w); }
  if (P.R || P.full) { fr.q[10].slerp(qa.identity(), w * .5); fk(fr, 6); chestSpace(P.R ?? DEF.R, tg); tp.set(...(P.Rp ?? DEF.Rp)).applyQuaternion(wq[3]); ik(fr, 11, 12, 13, tg, tp, 'R', w); eul(P.Rh ?? DEF.Rh, qa); fr.q[13].slerp(qa, w); }
  if (w > .5) { if (P.hands) { fr.hl = P.hands[0]; fr.hr = P.hands[1]; } if (P.air != null) fr.air = P.air; if (P.look != null) fr.look = P.look; }
}
function foot(fr, a, b, c, f, w) { const pw = wq[PAR[a]].clone().multiply(fr.q[a]).multiply(fr.q[b]); eul([f[4] ?? 0, f[3] ?? 0, 0], q1); q2.copy(pw).invert().multiply(q1); fr.q[c].slerp(q2, w); }
const EASE = { lin: x => x, io: x => x * x * (3 - 2 * x), out: x => 1 - (1 - x) ** 3, in: x => x ** 3, snap: x => 1 - (1 - x) ** 5, over: x => { const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; } };
const mixArr = (a, b, t) => a.map((v, i) => lerp(v, b[i] ?? v, t)), KEYS = ['h', 'hr', 'sp', 'nk', 'L', 'R', 'Lp', 'Rp', 'LF', 'RF', 'Lh', 'Rh', 'Kl', 'Kr'], TP = {};
function keyPose(keys, t, loop) { // keys: [[t, pose, ease], ...]
  const end = keys[keys.length - 1][0]; if (loop) t = ((t % end) + end) % end; let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++; const [ta, A] = keys[i], [tb, Bp, ez] = keys[Math.min(i + 1, keys.length - 1)], x = tb > ta ? clamp((t - ta) / (tb - ta)) : 1, k = EASE[ez ?? 'io'](x);
  for (const f of KEYS) { const a = A[f] ?? DEF[f], b = Bp[f] ?? DEF[f]; TP[f] = a.length === b.length ? mixArr(a, b, k) : k < .5 ? a : b; } const H = x > .35 ? Bp : A; TP.full = true; TP.hands = H.hands ?? ['rileks', 'rileks']; TP.air = H.air ?? 0; TP.look = H.look ?? 1; return TP;
}
export function evalAct(a, t, fr, seed = 0) {
  const A = typeof a.n === 'string' ? ACTS[a.n] : a.n; if (!A) throw new Error('aksi tidak ada: ' + a.n); const tt = t * (a.sp ?? 1) * (A.sp ?? 1) + (a.o ?? 0) + (A.phase ? seed * A.phase : 0);
  fr.hl = fr.hr = 'rileks'; fr.air = A.air ?? 0; fr.look = A.look ?? 1;
  if (A.keys) { fr.p.set(0, .93, 0); for (const q of fr.q) q.identity(); applyPose(keyPose(A.keys, tt, A.loop), fr); }
  else { sampleClip(A.clip ?? 'idle', tt + (A.o ?? 0), fr, { mir: a.mir ?? A.mir, rootXZ: A.root ?? 0 }); if (A.hands) [fr.hl, fr.hr] = A.hands; }
  if (A.pose) applyPose(typeof A.pose === 'function' ? A.pose(tt, seed) : A.pose, fr, 1);
  return fr;
}
const fA = new Frame(), fB = new Frame();
export function blendActs(list, t, seed) { // list: [{t0,n,fade,...}] urut waktu
  let i = list.length - 1; while (i > 0 && list[i].t0 > t) i--; const c = list[i]; evalAct(c, t - c.t0, fA, seed); const fd = c.fade ?? .28;
  if (i > 0 && t - c.t0 < fd) { const p = list[i - 1]; evalAct(p, t - p.t0, fB, seed); const w = EASE.io(clamp((t - c.t0) / fd)); for (let b = 0; b < N; b++) fA.q[b].copy(fB.q[b].slerp(fA.q[b], w)); fA.p.copy(fB.p.lerp(fA.p, w)); fA.air = lerp(fB.air, fA.air, w); fA.look = lerp(fB.look, fA.look, w); if (w < .4) { fA.hl = fB.hl; fA.hr = fB.hr; } }
  return fA;
}
const gv = V(), gq = Q(), gm = new THREE.Matrix4();
export class Actor {
  constructor(ch) { this.c = ch; this.seed = strh(ch.id) & 1023; this.r = this.seed / 1023; this.last = -9; this.lookY = 0; this.lookP = 0; this.vel = null; this.reach = null; }
  // st: {pos:[x,y,z], rot, acts, t, ex, look:Vector3|null, vis, jaw, hurt, tilt:[x,z]}
  update(st, t, dt) {
    const c = this.c, fr = blendActs(st.acts, st.t, this.r), cut = st.cut || dt <= 0 || dt > .25;
    // napas halus
    const br = Math.sin(t * 1.9 + this.r * 9) * .012 * (st.pant ?? 1); qa.setFromEuler(e0.set(-br, 0, 0)); fr.q[2].multiply(qa); fr.q[4].multiply(qb.copy(qa).invert());
    fk(fr);
    c.root.position.set(st.pos[0], st.pos[1] ?? 0, st.pos[2]); c.root.rotation.set((st.tilt?.[0] ?? 0) * D2R, st.rot, (st.tilt?.[1] ?? 0) * D2R, 'YXZ');
    // menapak tanah: titik terendah tubuh tidak menembus lantai
    const low = Math.min(wp[16].y - .085, wp[19].y - .085, wp[0].y - .115, wp[5].y - .06, wp[3].y - .11, wp[15].y - .062, wp[18].y - .062, wp[9].y - .02, wp[13].y - .02); const fix = -low * (1 - fr.air); if (fr.air < 1 || low < 0) { fr.p.y += low < 0 ? -low : fix; }
    // tatapan
    let ty = 0, tp_ = 0; if (st.look && fr.look > 0) { gm.copy(c.root.matrixWorld).compose(c.root.position, c.root.quaternion, c.root.scale).invert(); gv.copy(st.look).applyMatrix4(gm); const hd = gv.sub(gv2.copy(wp[5]).add(t1.set(0, .10 + fr.p.y - wp[0].y, 0))); gq.copy(wq[3]).invert(); hd.applyQuaternion(gq); ty = Math.atan2(hd.x, hd.z); tp_ = -Math.atan2(hd.y, Math.hypot(hd.x, hd.z)); if (Math.abs(ty) > 2.3) ty = Math.sign(ty) * .5; }
    const yy = clamp(ty, -1.05, 1.05) * .78 * fr.look, pp = clamp(tp_, -.5, .5) * .75 * fr.look, k = cut ? 1 : 1 - Math.exp(-dt * 7); this.lookY = lerp(this.lookY, yy, k); this.lookP = lerp(this.lookP, pp, k);
    qa.setFromEuler(e0.set(this.lookP * .4, this.lookY * .42, 0, 'YXZ')); fr.q[4].premultiply(qa); qa.setFromEuler(e0.set(this.lookP * .6, this.lookY * .58, 0, 'YXZ')); fr.q[5].premultiply(qa);
    for (let i = 0; i < N; i++) c.bones[i].quaternion.copy(fr.q[i]); c.bones[0].position.copy(fr.p); c.root.updateMatrixWorld(true);
    if (st.reach) this._reach(st.reach);
    c.setHands(fr.hl, fr.hr); this.chain(t, dt, cut);
    // wajah
    const n = Math.floor(t / 2.7 + this.r * 7), ph = (t / 2.7 + this.r * 7 - n) * 2.7, b0 = hash(this.seed, n) * 2.0 + .2, bl = Math.max(0, 1 - Math.abs(ph - b0) / .09); const dbl = hash(this.seed, n + 77) > .75 ? Math.max(0, 1 - Math.abs(ph - b0 - .26) / .08) : 0;
    c.setFace({ ex: st.ex ?? 'netral', blink: Math.max(bl, dbl, st.blink ?? 0), gx: clamp(ty * .9 - yy * .4 + (st.gx ?? 0), -1, 1), gy: clamp(-tp_ * 1.4 + (st.gy ?? 0), -1, 1), vis: st.vis ?? '-', jaw: st.jaw ?? 0, hurt: st.hurt ?? 0 });
    this.last = t;
  }
  _reach(list) { // tangan menyentuh titik dunia (memegang baju, kerah, dsb.)
    const c = this.c; for (const { h, p, w = 1, pole } of list) { const up = h === 'L' ? 7 : 11, S = c.scale; const get = i => c.bones[i].getWorldPosition(V()).sub(c.root.position).applyQuaternion(q1.copy(c.root.quaternion).invert()).multiplyScalar(1 / S); for (const i of [3, up - 1, up]) wp[i].copy(get(i)); const iq = c.root.quaternion.clone().invert(); wq[up - 1].copy(c.bones[up - 1].getWorldQuaternion(Q())).premultiply(iq); const tgt = p.clone().sub(c.root.position).applyQuaternion(iq).multiplyScalar(1 / S), f = { q: c.bones.map(b => b.quaternion) }; ik(f, up, up + 1, up + 2, tgt, V(...(pole ?? [h === 'L' ? .4 : -.4, -1, -.3])), h, w); }
    c.root.updateMatrixWorld(true);
  }
  chain(t, dt, cut) {
    const c = this.c; for (const ch of c.chains) { ch.p ??= ch.bones.map(() => V()); ch.o ??= ch.bones.map(() => V()); ch.bones.forEach((bi, i) => { const b = c.all[bi], rest = ch.rest[i]; b.quaternion.identity(); b.updateMatrixWorld(true); const o = V().setFromMatrixPosition(b.matrixWorld), rq = b.getWorldQuaternion(Q()), L = rest.length() * c.scale, rt = rest.clone().applyQuaternion(rq).normalize(); const down = V(rt.x * .25, -1, rt.z * .25).normalize(); rt.lerp(down, i ? .55 : .35).normalize(); const goal = rt.clone().multiplyScalar(L).add(o); const p = ch.p[i], pr = ch.o[i];
      if (cut || p.distanceTo(o) > L * 4) { p.copy(goal); pr.copy(goal); } else { const h = Math.min(dt, .05), v = p.clone().sub(pr).multiplyScalar(.90), n = p.clone().add(v); n.x += Math.sin(t * 1.7 + this.r * 6 + i) * .10 * h * h * 60 * .5; n.lerp(goal, 1 - Math.exp(-h * (i ? 7 : 11))); pr.copy(p); p.copy(n).sub(o).setLength(L).add(o); const dir = p.clone().sub(o).normalize(), gd = goal.clone().sub(o).normalize(), an = dir.angleTo(gd); if (an > .75) { dir.lerp(gd, 1 - .75 / an).normalize(); p.copy(o).addScaledVector(dir, L); } }
      const dirL = p.clone().sub(o).normalize().applyQuaternion(rq.invert()); b.quaternion.setFromUnitVectors(rest.clone().normalize(), dirL); b.updateMatrixWorld(true); }); }
  }
  headPos(out = V()) { return out.setFromMatrixPosition(this.c.bones[5].matrixWorld).add(gv.set(0, .095 * this.c.scale, 0)); }
  bonePos(i, out = V()) { return out.setFromMatrixPosition(this.c.bones[typeof i === 'string' ? B[i] : i].matrixWorld); }
}
const gv2 = V();
