// node tools/build_clips.mjs <scratch> -> assets/clips.{bin,json}: semua animasi di skeleton kanonik, 30 fps, lokal quaternion + offset pinggul (dalam satuan tinggi pinggul)
import { load, worlds, samplePose, Pack, T } from './lib.mjs';
import { BONES, PARENT, mapBones, canon, globals, toLocal } from './humanoid.mjs';
const S = process.argv[2], FPS = 30, B = Object.fromEntries(BONES.map((b, i) => [b, i])), Y = new T.Vector3(0, 1, 0), pack = new Pack(), out = [];
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const FEET = [B.lFoot, B.rFoot];
class Src { // sumber gerak: contoh(t) -> {g: rotasi global, p: posisi pinggul, W}
  constructor(doc, rig, tref, anim) { this.doc = doc; const r = doc.getRoot(); this.anim = r.listAnimations().find(a => a.getName() === anim) || r.listAnimations()[0]; const joints = r.listSkins()[0]?.listJoints() || r.listNodes(); this.map = mapBones(joints, rig); const Wr = worlds(doc, tref === undefined ? new Map() : samplePose(this.anim, tref)); this.ref = canon(this.map, Wr); const o = this.ref.off; this.off = o; this.hip = this.ref.hip - Math.min(this.ref.P.lFoot.y, this.ref.P.rFoot.y) * 0; let m = 0; for (const s of this.anim.listSamplers()) { const t = s.getInput().getArray(); m = Math.max(m, t[t.length - 1]); } this.dur = m; }
  at(t) { const W = worlds(this.doc, samplePose(this.anim, t)), g = globals(this.map, W, this.ref), p = new T.Vector3().setFromMatrixPosition(W.get(this.map.hips)).applyQuaternion(this.ref.face); for (let i = 0; i < g.length; i++) if (!g[i]) g[i] = g[PARENT[i]].clone(); return { g, p }; }
  frames(t0, t1) { const n = Math.round((t1 - t0) * FPS), a = []; for (let i = 0; i <= n; i++) a.push(this.at(t0 + i / FPS)); return a; }
  fk(f) { const P = [f.p.clone()]; for (let i = 1; i < 21; i++) P[i] = this.off[i].clone().applyQuaternion(f.g[PARENT[i]]).add(P[PARENT[i]]); return P; }
}
const yawOf = q => { const v = new T.Vector3(1, 0, 0).applyQuaternion(q); return Math.atan2(-v.z, v.x); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const rotY = (f, a, c) => { const q = new T.Quaternion().setFromAxisAngle(Y, a); return { g: f.g.map(x => q.clone().multiply(x)), p: f.p.clone().sub(c).applyQuaternion(q) }; };
function emit(name, fr, src, meta) { // fr: [{g, p(relatif, x/z sudah tanpa gerak akar)}]
  const n = fr.length, Q = new Int16Array(n * 21 * 4), H = new Int16Array(n * 4), prev = [];
  fr.forEach((f, k) => { toLocal(f.g).forEach((q, i) => { if (prev[i] && prev[i].dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); prev[i] = q; const o = (i * n + k) * 4; Q[o] = Math.round(q.x * 32767); Q[o + 1] = Math.round(q.y * 32767); Q[o + 2] = Math.round(q.z * 32767); Q[o + 3] = Math.round(q.w * 32767); }); H.set([f.p.x, f.p.y, f.p.z].map(v => Math.max(-32767, Math.min(32767, Math.round(v / src.hip * 8192)))), k * 4); });
  out.push({ name, n, fps: FPS, ...meta, Q: pack.vbuf(Q, n * 21, 8), H: pack.vbuf(H, n, 8) });
  console.log(name.padEnd(12), n + 'f', JSON.stringify(meta));
}
// cari potongan loop terbaik
function loops(name, src, t0, t1, { min = 0.8, max = 2.2, count = 1, turn = 0.16, face = false } = {}) {
  const fr = src.frames(t0, t1), N = fr.length, P = fr.map(f => src.fk(f)), yaw = fr.map(f => yawOf(f.g[B.upper]) * 0.5 + yawOf(f.g[B.hips]) * 0.5);
  for (let i = 1; i < N; i++) yaw[i] = yaw[i - 1] + wrap(yaw[i] - yaw[i - 1]);
  const K = [B.head, B.lFore, B.lHand, B.rFore, B.rHand, B.lCalf, B.lFoot, B.rCalf, B.rFoot, B.chest], D = K.length * 3, F = new Float32Array(N * D);
  const sm = yaw.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - 12); j <= Math.min(N - 1, i + 12); j++) { s += yaw[j]; c++; } return s / c; });
  for (let i = 0; i < N; i++) { const c = Math.cos(-sm[i]), s = Math.sin(-sm[i]); K.forEach((b, k) => { const x = P[i][b].x - P[i][0].x, z = P[i][b].z - P[i][0].z; F[i * D + k * 3] = x * c + z * s; F[i * D + k * 3 + 1] = P[i][b].y; F[i * D + k * 3 + 2] = -x * s + z * c; }); }
  const plen = [0]; for (let i = 1; i < N; i++) plen[i] = plen[i - 1] + Math.hypot(P[i][0].x - P[i - 1][0].x, P[i][0].z - P[i - 1][0].z);
  const cand = []; const L0 = Math.round(min * FPS), L1 = Math.round(max * FPS);
  for (let a = 10; a + L0 < N - 4; a += 2) for (let L = L0; L <= L1 && a + L < N - 4; L++) {
    const b = a + L, chord = Math.hypot(P[b][0].x - P[a][0].x, P[b][0].z - P[a][0].z), len = plen[b] - plen[a], dy = Math.abs(sm[b] - sm[a]); if (!face && (dy > turn || chord < len * 0.955)) continue;
    let c = 0; for (let k = 0; k < D; k++) { const d = F[a * D + k] - F[b * D + k], v = (F[(a + 2) * D + k] - F[(a - 2) * D + k]) - (F[(b + 2) * D + k] - F[(b - 2) * D + k]); c += d * d + v * v * 1.5; }
    cand.push([Math.sqrt(c) / src.hip + dy * 0.15 + (face ? 0 : (1 - chord / len)), a, L, chord]);
  }
  cand.sort((x, y) => x[0] - y[0]); const used = []; let made = 0;
  for (const [c, a, L, chord] of cand) {
    if (used.some(u => Math.abs(u - a) < 45)) continue; used.push(a);
    const b = a + L, dir = face ? null : Math.atan2(P[b][0].x - P[a][0].x, P[b][0].z - P[a][0].z), base = face ? sm[a] : dir, dyaw = sm[b] - sm[a], dur = L / FPS, v = chord / dur;
    const get = i => { const t = (i - a) / L, r = rotY(fr[i], -(base + dyaw * (t - (face ? 0 : 0.5))), P[a][0]); r.p.y = P[i][0].y; if (face) { r.p.x = r.p.z = 0; const q = new T.Vector3().subVectors(P[i][0], P[a][0].clone().lerp(P[b][0], t)).applyAxisAngle(Y, -base); r.p.x = q.x; r.p.z = q.z; } else r.p.z -= chord * t; return r; };
    const seq = [], X = Math.min(8, L >> 2, a); for (let i = 0; i < L; i++) { let f = get(a + i); const w = i - (L - X); if (w > 0) { const o = get(a + i - L), k = w / X, e = k * k * (3 - 2 * k); f = { g: f.g.map((q, j) => q.clone().slerp(o.g[j], e)), p: f.p.clone().lerp(new T.Vector3(o.p.x, o.p.y, o.p.z + (face ? 0 : 0)), e) }; } seq.push(f); }
    if (!face) { let mx = 0, mz = 0; seq.forEach(f => { mx += f.p.x / L; mz += f.p.z / L; }); seq.forEach(f => { f.p.x -= mx; f.p.z -= mz; }); }
    emit(name + (count > 1 ? made + 1 : ''), seq, src, { loop: 1, v: +(face ? 0 : v / src.hip).toFixed(4), cost: +c.toFixed(3), at: +(t0 + a / FPS).toFixed(2) });
    if (++made >= count) break;
  }
  if (!made) console.log('!! gagal', name);
}
function shot(name, src, t0, t1, { inplace = 0.5, meta = {} } = {}) { const fr = src.frames(t0, t1), y0 = yawOf(fr[0].g[B.hips]) * (meta.keepYaw ? 0 : 1), c = fr[0].p.clone(); emit(name, fr.map(f => { const r = rotY(f, -y0, c); r.p.y = f.p.y; r.p.x *= inplace; r.p.z *= inplace; return r; }), src, { ...meta }); }
function inplace(name, src, t0, t1) { // loop yang sudah di tempat: kecepatan dari kaki yang menapak
  const fr = src.frames(t0, t1); fr.pop(); const P = fr.map(f => src.fk(f)), c = P[0][0]; let s = 0, n = 0; for (let i = 1; i < fr.length; i++) { const l = FEET.reduce((a, b) => P[i][a].y < P[i][b].y ? a : b), d = -(P[i][l].z - P[i - 1][l].z) * FPS; if (d > 0) { s += d; n++; } }
  emit(name, fr.map(f => ({ g: f.g, p: new T.Vector3(f.p.x - c.x, f.p.y, f.p.z - c.z) })), src, { loop: 1, v: +(n && !/idle/.test(name) ? s / n / src.hip : 0).toFixed(4) });
}
const st = async f => new Src(await load(`${S}/mocap/${f}.glb`), 'st'), R = (n, f) => (!only || only.test(n)) && f();
const L = [['z_walk', 'Zombie_FW', { count: 2 }], ['z_dragL', 'DragLeftLeg_FW'], ['z_dragR', 'DragRightLeg_FW'], ['z_limp', 'LimpLeft_FW'], ['z_drunk', 'Drunk_FW', { max: 3 }], ['z_sad', 'Depressed_FW'], ['r_bent', 'BentForward_FR', { min: 0.5, max: 1.6 }], ['r_wild', 'WildArms_FR', { min: 0.5, max: 1.6 }], ['r_rush', 'Rushed_FR', { min: 0.45, max: 1.4 }], ['r_zombie', 'Zombie_FR', { min: 0.5, max: 1.8 }], ['n_walk', 'Neutral_FW'], ['n_run', 'Neutral_FR', { min: 0.5, max: 1.4 }], ['n_swat', 'Swat_FW']];
for (const [n, f, o] of L) if (!only || only.test(n)) { const s = await st(f); loops(n, s, 1, Math.min(s.dur - 1, 70), o); }
for (const [n, f] of [['z_idle', 'Zombie_ID'], ['z_sway', 'Drunk_ID'], ['n_idle', 'Neutral_ID']]) if (!only || only.test(n)) { const s = await st(f); loops(n, s, 1, s.dur - 0.5, { min: 4, max: 7, face: true }); }
const G = await load(`${S}/glb/f37f43b23fd541df8a2926571acfce70.glb`), gh = new Src(G, 'gh', 0); gh.map.upper = undefined;
R('g_idle', () => loops('g_idle', gh, 0.4, 3.0, { min: 1.4, max: 2.4, face: true })); R('g_eat', () => loops('g_eat', gh, 5.1, 6.6, { min: 0.8, max: 1.2, face: true }));
for (const [n, a, b, o] of [['a_claw', 9.75, 11.0], ['a_double', 11.0, 12.35], ['a_scream', 3.35, 4.45], ['h_a', 7.0, 7.75], ['h_b', 7.95, 8.95], ['h_down', 9.0, 9.72]]) R(n, () => shot(n, gh, a, b, o));
for (const [n, an, k] of [['p_idle', 'Idle', 0], ['p_walk', 'Walk_InPlace', 0], ['p_walk2', 'Walk1_InPlace', 0], ['p_run', 'Run_InPlace', 0], ['a_px', 'Attack', 1], ['d_back', 'FallingBack', 1], ['d_front', 'FallingForward', 1]]) { if (only && !only.test(n)) continue; const s = new Src(await load(`${S}/glb/73ef58af341e46afba1da53366ed79cf.glb`), 'bh', undefined, an); k ? shot(n, s, 0, s.dur, { inplace: 1, meta: { keepYaw: 1 } }) : inplace(n, s, 0, s.dur); }

// ---- pose buatan: merangkak, duduk, tergeletak (proporsi avatar standar) ----
const M = await st('Neutral_ID'), off = M.off, len = b => off[b].length(), q = (x, y = 0, z = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ')), H0 = M.hip;
function ik(P0, tgt, l1, l2, side, pole) { // -> rotasi global lengan atas & bawah (tulang sepanjang ±X)
  const d = tgt.clone().sub(P0), D = Math.min(d.length(), (l1 + l2) * 0.999), u = d.normalize(), n = new T.Vector3().crossVectors(u, pole).normalize(), w = new T.Vector3().crossVectors(n, u), ca = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), a = Math.acos(Math.max(-1, Math.min(1, ca)));
  const e = P0.clone().addScaledVector(u, Math.cos(a) * l1).addScaledVector(w, Math.sin(a) * l1), end = P0.clone().addScaledVector(u, D), mk = dir => { const x = dir.clone().normalize().multiplyScalar(side), y = n.clone().multiplyScalar(side).negate(), z = new T.Vector3().crossVectors(x, y).normalize(); y.crossVectors(z, x); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
  return [mk(e.clone().sub(P0)), mk(end.clone().sub(e))];
}
const fkP = (g, p) => { const P = [p.clone()]; for (let i = 1; i < 21; i++) P[i] = off[i].clone().applyQuaternion(g[PARENT[i]]).add(P[PARENT[i]]); return P; };
const blank = () => BONES.map(() => new T.Quaternion());
R('z_crawl', () => { const n = 54, fr = []; for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, g = blank(), sw = Math.sin(t) * 0.16; g[0] = q(1.42, sw * 0.8, sw * 0.7); g[B.spine] = q(1.32, sw * 0.4, 0); g[B.chest] = q(1.2, -sw * 0.4, -sw * 0.5); g[B.upper] = q(1.08, -sw, -sw); g[B.neck] = q(0.7, -sw * 0.6, 0); g[B.head] = q(0.18 + Math.sin(t * 2) * 0.05, sw * 1.2, sw); g[B.jaw] = q(0.38, sw, 0); g[B.lClav] = g[B.upper].clone(); g[B.rClav] = g[B.upper].clone();
    for (const [s, ph] of [['l', 0], ['r', Math.PI]]) { const f = Math.sin(t + ph) * (s === 'l' ? 0.16 : 0.12), th = g[0].clone().multiply(q(-0.05 - Math.max(0, Math.sin(t + ph + 1)) * (s === 'l' ? 0.35 : 0.1), 0, s === 'l' ? 0.16 : -0.12)); g[B[s + 'Thigh']] = th; g[B[s + 'Calf']] = th.clone().multiply(q(0.1 + Math.max(0, Math.sin(t + ph + 1)) * (s === 'l' ? 0.7 : 0.15))); g[B[s + 'Foot']] = g[B[s + 'Calf']].clone().multiply(q(0.9)); }
    const p = new T.Vector3(sw * 0.12, 0.17 + Math.abs(sw) * 0.08, Math.sin(t * 2) * 0.02), P = fkP(g, p); for (const [s, sd, ph] of [['l', 1, 0], ['r', -1, Math.PI]]) { const u = (t + ph) / (Math.PI * 2) % 1, pull = u < 0.62, x = pull ? u / 0.62 : (u - 0.62) / 0.38, z = pull ? 0.98 - 0.55 * x : 0.43 + 0.55 * x, y = 0.035 + (pull ? 0 : Math.sin(x * Math.PI) * 0.2); const [a, b] = ik(P[B[s + 'Arm']], new T.Vector3(sd * (0.24 + 0.06 * Math.sin(x * 3)), y, z), len(B[s + 'Fore']), len(B[s + 'Hand']), sd, new T.Vector3(sd, 0.35, -0.2)); g[B[s + 'Arm']] = a; g[B[s + 'Fore']] = b; g[B[s + 'Hand']] = q(0.1, sd * -1.35, 0).premultiply(q(pull ? 0 : 0.5)); }
    fr.push({ g, p }); } emit('z_crawl', fr, { hip: H0 }, { loop: 1, v: +(0.55 * 0.5 / 0.62 / (n / FPS) * 1.24 * 2 * 0.62 / H0).toFixed(4) }); });
const seated = (n, sp, hands, head = 0) => { const fr = []; for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, br = Math.sin(t) * 0.02, g = blank(); g[0] = q(-0.18); g[B.spine] = q(-0.05 + sp + br); g[B.chest] = q(0.05 + sp + br); g[B.upper] = q(0.12 + sp + br); g[B.neck] = q(0.18 + sp + head); g[B.head] = q(0.08 + head + Math.sin(t * 2) * 0.015, Math.sin(t) * 0.1, 0); g[B.jaw] = g[B.head].clone(); g[B.lClav] = g[B.upper].clone(); g[B.rClav] = g[B.upper].clone(); for (const [s, d] of [['l', 1], ['r', -1]]) { g[B[s + 'Thigh']] = q(-1.5, d * 0.16, 0); g[B[s + 'Calf']] = q(-0.05, d * 0.1, 0); g[B[s + 'Foot']] = q(0, d * 0.2, 0); }
    const p = new T.Vector3(0, 0.53, 0), P = fkP(g, p); for (const [s, sd] of [['l', 1], ['r', -1]]) { const h = hands(sd, t), [a, b] = ik(P[B[s + 'Arm']], h, len(B[s + 'Fore']), len(B[s + 'Hand']), sd, new T.Vector3(sd * 0.8, -0.5, -0.6)); g[B[s + 'Arm']] = a; g[B[s + 'Fore']] = b; g[B[s + 'Hand']] = b.clone(); } fr.push({ g, p }); } return fr; };
R('n_sit', () => emit('n_sit', seated(120, 0.06, (d, t) => new T.Vector3(d * 0.13, 0.68, 0.38)), { hip: H0 }, { loop: 1, v: 0 }));
R('n_sitlean', () => emit('n_sitlean', seated(120, 0.34, (d, t) => new T.Vector3(d * 0.1, 0.62, 0.52), -0.12), { hip: H0 }, { loop: 1, v: 0 }));
R('n_talk', () => { const f0 = M.frames(2, 2.01)[0], y = yawOf(f0.g[0]), base = rotY(f0, -y, f0.p), n = 180, fr = []; for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, g = base.g.map(x => x.clone()), tw = Math.sin(t) * 0.07; for (const b of [B.chest, B.upper, B.neck, B.lClav, B.rClav]) g[b].premultiply(q(Math.sin(t * 2) * 0.015, tw, 0)); g[B.head].premultiply(q(Math.sin(t * 3) * 0.07 + 0.03, tw * 1.6 + Math.sin(t * 2) * 0.06, Math.sin(t) * 0.05)); g[B.jaw] = g[B.head].clone(); const p = new T.Vector3(Math.sin(t) * 0.012, f0.p.y, 0), P = fkP(g, p), e = x => Math.max(0, Math.sin(x)) ** 1.5; for (const [s, sd] of [['l', 1], ['r', -1]]) { const w = sd > 0 ? e(t * 2) * 0.8 : e(t * 3 + 1), h = new T.Vector3(sd * (0.27 - w * 0.06 + Math.sin(t * 5 + sd) * 0.03 * w), 0.92 + w * 0.3 + Math.sin(t * 6 + sd) * 0.03 * w, 0.12 + w * 0.26), [a, b] = ik(P[B[s + 'Arm']], h, len(B[s + 'Fore']), len(B[s + 'Hand']), sd, new T.Vector3(sd * 0.7, -0.5, -0.8)); g[B[s + 'Arm']] = a; g[B[s + 'Fore']] = b; g[B[s + 'Hand']] = b.clone().multiply(q(sd * 0, 0, 0)); } fr.push({ g, p }); } emit('n_talk', fr, { hip: H0 }, { loop: 1, v: 0 }); });
R('n_aim', () => { const f0 = M.frames(2, 2.01)[0], y = yawOf(f0.g[0]), base = rotY(f0, -y, f0.p), n = 90, fr = []; for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, g = base.g.map(x => x.clone()), br = Math.sin(t) * 0.012; for (const b of [B.spine, B.chest, B.upper, B.lClav, B.rClav]) g[b].premultiply(q(0.1 + br, -0.35, 0)); g[B.head].premultiply(q(0.05, 0, 0.12)); g[B.jaw] = g[B.head].clone(); const p = new T.Vector3(0, f0.p.y - 0.04, 0), P = fkP(g, p); for (const [s, sd, h] of [['l', 1, new T.Vector3(0.02, 1.36 + br, 0.52)], ['r', -1, new T.Vector3(-0.12, 1.34 + br, 0.24)]]) { const [a, b] = ik(P[B[s + 'Arm']], h, len(B[s + 'Fore']), len(B[s + 'Hand']), sd, new T.Vector3(sd * 0.6, -0.9, -0.1)); g[B[s + 'Arm']] = a; g[B[s + 'Fore']] = b; g[B[s + 'Hand']] = b.clone(); } fr.push({ g, p }); } emit('n_aim', fr, { hip: H0 }, { loop: 1, v: 0 }); });
pack.save('assets/clips', { bones: BONES, clips: out });
