// Rig tulang 2D: pose -> sendi (IK dua tulang), transisi halus, dan ragdoll.
// Koordinat lokal: kaki di (0,0), y ke atas, menghadap +x.
export const BONE = { spine: 0.48, neck: 0.08, head: 0.25, thigh: 0.47, shin: 0.47, upper: 0.33, fore: 0.33 };

const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = k => k * k * (3 - 2 * k);
export const outCubic = k => 1 - (1 - k) ** 3;
export const inCubic = k => k * k * k;
export const outBack = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

const P = o => ({ hx: 0, hy: 0.9, lean: 0.06, head: 0, hfx: 0.12, hfy: -0.56, hbx: -0.08, hby: -0.58, ffx: 0.17, ffy: 0, fbx: -0.19, fby: 0, wa: -1.1, spin: 0, ...o });

export function mix(a, b, k) {
  const o = {};
  for (const key in a) o[key] = a[key] + (b[key] - a[key]) * k;
  return o;
}
// deretan kunci gerakan: [waktu, pose, easing]
function track(k, frames) {
  for (let i = 1; i < frames.length; i++) {
    const [t1, p1, e] = frames[i];
    if (k <= t1) { const [t0, p0] = frames[i - 1]; return mix(p0, p1, (e || smooth)(clamp((k - t0) / (t1 - t0)))); }
  }
  return frames[frames.length - 1][1];
}

// sikap diam (santai) dan siaga (dekat musuh) menurut jenis senjata
function stance(style, combat) {
  switch (style) {
    case 'sword': return combat ? P({ hy: 0.85, lean: 0.14, hfx: 0.3, hfy: -0.3, hbx: 0.16, hby: -0.36, ffx: 0.28, fbx: -0.28, wa: 0.95 }) : P({ hfx: 0.06, hfy: -0.26, wa: 2.45 });
    case 'gun': return combat ? P({ hy: 0.86, lean: 0.1, hfx: 0.36, hfy: -0.08, hbx: 0.56, hby: -0.08, ffx: 0.27, fbx: -0.27, wa: 0 }) : P({ hfx: 0.24, hfy: -0.34, hbx: 0.42, hby: -0.3, wa: -0.2 });
    case 'staff': return P({ hy: combat ? 0.87 : 0.9, lean: combat ? 0.1 : 0.05, hfx: 0.32, hfy: -0.28, wa: 1.5 });
    case 'pick': return P({ hfx: 0.22, hfy: -0.36, wa: 1.9 });
    default: return combat ? P({ hy: 0.85, lean: 0.15, hfx: 0.3, hfy: -0.16, hbx: 0.14, hby: -0.24, ffx: 0.27, fbx: -0.27, wa: 0.4 }) : P({});
  }
}

export function idle(style, t, seed, combat) {
  const p = stance(style, combat), f = combat ? 5 : 2.2;
  p.hy += Math.sin(t * f + seed) * 0.014;
  p.lean += Math.sin(t * 2.1 + seed - 0.9) * 0.014;
  p.hfy += Math.sin(t * f + seed - 0.6) * 0.016;
  p.hby += Math.sin(t * f + seed - 1.1) * 0.016;
  p.head = Math.sin(t * 0.7 + seed) * 0.06;
  return p;
}

// jalan/lari: kaki menapak tidak meluncur karena fase dihitung dari jarak tempuh
export const stride = run => (run ? 0.42 : 0.28);
function foot(c, s, lift) {
  if (c < 0.5) return [s - (c / 0.5) * 2 * s, 0];
  const q = (c - 0.5) / 0.5;
  return [-s + smooth(q) * 2 * s, Math.sin(q * Math.PI) * lift];
}
export function locomotion(style, phase, run, carry) {
  const c = ((phase % 1) + 1) % 1, s = stride(run), lift = run ? 0.3 : 0.15;
  const [ffx, ffy] = foot(c, s, lift), [fbx, fby] = foot((c + 0.5) % 1, s, lift);
  const bob = Math.abs(Math.sin(c * Math.PI * 2)), sw = Math.cos(c * Math.PI * 2), a = run ? 0.32 : 0.2, lag = Math.cos(c * Math.PI * 2 - 0.5);
  const p = P({ hy: (run ? 0.83 : 0.875) + bob * (run ? 0.085 : 0.045), lean: (run ? 0.26 : 0.09) + Math.sin(c * Math.PI * 4) * 0.025, ffx, ffy, fbx, fby });
  p.head = -p.lean * 0.45 + Math.sin(c * Math.PI * 4 - 0.8) * 0.04;
  p.hfx = 0.03 - lag * a; p.hfy = (run ? -0.4 : -0.55) + Math.max(0, -lag) * (run ? 0.16 : 0.05);
  p.hbx = 0.0 + lag * a; p.hby = (run ? -0.4 : -0.56) + Math.max(0, lag) * (run ? 0.16 : 0.05);
  if (style === 'sword') { p.hfx = 0.08; p.hfy = -0.25 + bob * 0.04; p.wa = 2.45 + sw * 0.05; }
  else if (style === 'gun') { p.hfx = 0.26; p.hfy = -0.33 + bob * 0.04; p.hbx = 0.44; p.hby = -0.29 + bob * 0.04; p.wa = -0.18; }
  else if (style === 'staff') { p.hfx = 0.28 - lag * 0.05; p.hfy = -0.3; p.wa = 1.45 + sw * 0.06; }
  else if (style === 'pick') { p.hfx = 0.16; p.hfy = -0.3; p.wa = 2.2 + sw * 0.05; }
  if (carry) { p.lean = 0.3; p.head = -0.14; p.hbx = -0.2; p.hby = 0.02; p.hfx = -0.02; p.hfy = -0.06; }
  return p;
}

// serangan: ancang-ancang -> pukul cepat -> ikutan -> kembali
export function attack(kind, k, style, alt) {
  const r = stance(style, true);
  const f = o => ({ ...r, ...o });
  switch (kind) {
    case 'slash': return track(k, [[0, r], [0.34, f({ hx: -0.12, lean: -0.16, hy: 0.88, hfx: -0.18, hfy: 0.34, hbx: 0.1, hby: 0.1, wa: 2.7, head: 0.08 }), outCubic], [0.47, f({ hx: 0.22, lean: 0.5, hy: 0.76, hfx: 0.56, hfy: -0.36, hbx: -0.2, hby: -0.25, ffx: 0.55, fbx: -0.34, wa: -0.75 }), inCubic], [0.66, f({ hx: 0.25, lean: 0.55, hy: 0.74, hfx: 0.34, hfy: -0.58, hbx: -0.28, hby: -0.22, ffx: 0.55, fbx: -0.34, wa: -1.35 }), outCubic], [1, r]]);
    case 'stomp': return track(k, [[0, r], [0.36, f({ hy: 0.99, lean: -0.22, hfx: 0.02, hfy: 0.5, hbx: -0.16, hby: 0.46, ffx: 0.3, ffy: 0.14, head: -0.15 }), outCubic], [0.47, f({ hx: 0.14, hy: 0.6, lean: 0.75, hfx: 0.4, hfy: -0.68, hbx: 0.22, hby: -0.7, ffx: 0.52, fbx: -0.36, head: 0.2 }), inCubic], [0.7, f({ hx: 0.14, hy: 0.62, lean: 0.72, hfx: 0.4, hfy: -0.68, hbx: 0.22, hby: -0.7, ffx: 0.52, fbx: -0.36 })], [1, r]]);
    case 'claw': case 'bite': return track(k, [[0, r], [0.28, f({ hx: -0.16, hy: 0.72, lean: 0.1, hfx: -0.2, hfy: 0.18, hbx: -0.3, hby: 0.0, fbx: -0.4 }), outCubic], [0.46, f({ hx: 0.42, hy: 0.86, lean: 0.55, hfx: 0.62, hfy: -0.18, hbx: 0.46, hby: -0.38, ffx: 0.66, fbx: -0.18, fby: 0.14 }), inCubic], [0.65, f({ hx: 0.4, hy: 0.74, lean: 0.6, hfx: 0.24, hfy: -0.55, hbx: 0.5, hby: -0.05, ffx: 0.66, fbx: -0.2 })], [1, r]]);
    case 'gun': { const aim = stance('gun', true); return track(k, [[0, aim], [0.4, { ...aim, hx: 0.02 }], [0.47, { ...aim, hx: -0.05, lean: -0.02, hfx: 0.27, hfy: -0.02, hbx: 0.47, hby: 0.03, wa: 0.28, head: -0.08 }, outCubic], [1, aim]]); }
    case 'mist': case 'bluefire': case 'analyze': case 'sonic': case 'bolt': case 'thunderbolt':
      return track(k, [[0, r], [0.3, f({ hx: -0.08, lean: -0.05, hfx: -0.06, hfy: -0.2, hbx: -0.18, hby: -0.26, wa: style === 'staff' ? 1.9 : r.wa }), outCubic], [0.46, f({ hx: 0.1, hy: 0.82, lean: 0.24, hfx: 0.6, hfy: -0.05, hbx: 0.5, hby: -0.18, ffx: 0.4, wa: style === 'staff' ? 0.55 : r.wa }), outBack], [0.7, f({ hx: 0.08, hy: 0.83, lean: 0.2, hfx: 0.58, hfy: -0.08, hbx: 0.48, hby: -0.2, ffx: 0.4, wa: style === 'staff' ? 0.6 : r.wa })], [1, r]]);
    case 'punch': {
      const p = track(k, [[0, r], [0.28, f({ hx: -0.1, lean: -0.08, hfx: -0.2, hfy: -0.1, hbx: 0.3, hby: -0.14 }), outCubic], [0.46, f({ hx: 0.22, lean: 0.4, hfx: 0.66, hfy: -0.02, hbx: -0.16, hby: -0.2, ffx: 0.5, fbx: -0.3 }), inCubic], [0.64, f({ hx: 0.2, lean: 0.36, hfx: 0.6, hfy: -0.05, hbx: -0.16, hby: -0.2, ffx: 0.5, fbx: -0.3 })], [1, r]]);
      if (alt) { const { hfx, hfy } = p; p.hfx = p.hbx; p.hfy = p.hby; p.hbx = hfx; p.hby = hfy; }
      return p;
    }
    default: // lemparan (bola api, es, kunai, dodgeball, sabit angin, rantai)
      return track(k, [[0, r], [0.3, f({ hx: -0.14, lean: -0.22, hy: 0.88, hfx: -0.38, hfy: 0.2, hbx: 0.42, hby: -0.06, wa: 2.4, head: 0.1 }), outCubic], [0.46, f({ hx: 0.16, lean: 0.34, hy: 0.82, hfx: 0.65, hfy: 0.04, hbx: -0.24, hby: -0.28, ffx: 0.46, fbx: -0.32, fby: 0.08, wa: 0.1 }), inCubic], [0.68, f({ hx: 0.18, lean: 0.42, hy: 0.8, hfx: 0.42, hfy: -0.48, hbx: -0.28, hby: -0.2, ffx: 0.46, fbx: -0.3, wa: -0.9 }), outCubic], [1, r]]);
  }
}

// mengeluarkan jurus: k 0..1
export function cast(k, style) {
  const r = stance(style, true);
  const power = { ...r, hy: 0.74, lean: -0.14, head: -0.16, hfx: 0.3, hfy: 0.36, hbx: -0.36, hby: 0.2, ffx: 0.38, fbx: -0.38, wa: style === 'sword' ? 2.5 : 1.4 };
  const burst = { ...r, hx: 0.18, hy: 0.78, lean: 0.35, head: 0.1, hfx: 0.65, hfy: -0.06, hbx: 0.4, hby: -0.2, ffx: 0.5, fbx: -0.38, wa: style === 'sword' ? -0.6 : 0.2 };
  return track(k, [[0, r], [0.22, power, outBack], [0.5, power], [0.62, burst, inCubic], [0.85, burst], [1, r]]);
}

export const hurt = () => P({ hx: -0.1, hy: 0.86, lean: -0.32, head: -0.32, hfx: -0.06, hfy: -0.28, hbx: -0.34, hby: -0.22, ffx: 0.1, fbx: -0.38, wa: -0.6 });
export function stun(t, seed) {
  const a = Math.sin(t * 5 + seed);
  return P({ hx: a * 0.07, hy: 0.84, lean: 0.14 + a * 0.12, head: Math.sin(t * 5 + seed - 1) * 0.3, hfx: 0.16 + a * 0.06, hfy: -0.6, hbx: 0.02 + a * 0.06, hby: -0.62, ffx: 0.26, fbx: -0.24, wa: -1.4 });
}
export const airborne = t => P({ hy: 0.9, lean: -0.55, head: -0.3, hfx: 0.24, hfy: 0.4 + Math.sin(t * 14) * 0.1, hbx: -0.42, hby: 0.28, ffx: 0.4, ffy: 0.34, fbx: -0.08, fby: 0.16 });
export function dig(k) {
  const r = P({ hy: 0.86, lean: 0.2, hfx: 0.3, hfy: -0.3, hbx: 0.18, hby: -0.34, ffx: 0.3, fbx: -0.24, wa: 0.9 });
  return track(k, [[0, r], [0.5, { ...r, hx: -0.08, lean: -0.14, hy: 0.93, hfx: -0.1, hfy: 0.4, hbx: -0.18, hby: 0.3, wa: 2.5 }, outCubic], [0.68, { ...r, hx: 0.12, lean: 0.55, hy: 0.76, hfx: 0.52, hfy: -0.48, hbx: 0.34, hby: -0.52, wa: -0.75 }, inCubic], [1, r]]);
}
export function victory(t, seed, style) {
  const j = Math.max(0, Math.sin(t * 6 + seed)), c = stance(style, false);
  return { ...c, hy: 0.88 + j * 0.28, lean: -0.08, head: -0.12, hfx: 0.24, hfy: 0.46 + j * 0.08, hbx: -0.24, hby: style === 'sword' ? -0.4 : 0.42, ffy: j * 0.26, fby: j * 0.3, ffx: 0.2, fbx: -0.2, wa: style === 'sword' ? 1.7 : c.wa };
}

// transisi halus: setiap ganti gerakan, campur dari pose terakhir
export function blend(vs, key, target, dt, dur = 0.16) {
  if (vs.key !== key) { vs.from = vs.pose || target; vs.bt = 0; vs.key = key; }
  vs.bt += dt;
  vs.pose = vs.bt < dur ? mix(vs.from, target, smooth(vs.bt / dur)) : target;
  return vs.pose;
}

// ------------------------------------------------------------ penyelesaian sendi
function ik(ax, ay, tx, ty, l1, l2, bend) {
  let d = Math.hypot(tx - ax, ty - ay) || 0.001;
  const a = Math.atan2(ty - ay, tx - ax);
  d = clamp(d, 0.05, l1 + l2 - 0.001);
  const j = a + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [ax + Math.cos(j) * l1, ay + Math.sin(j) * l1, ax + Math.cos(a) * d, ay + Math.sin(a) * d];
}
export function solve(p) {
  const s = Math.sin(p.lean), c = Math.cos(p.lean);
  const hip = [p.hx, p.hy];
  const chest = [hip[0] + s * BONE.spine, hip[1] + c * BONE.spine];
  const neck = [chest[0] + s * BONE.neck, chest[1] + c * BONE.neck];
  const ha = p.lean * 0.5 + p.head;
  const head = [neck[0] + Math.sin(ha) * BONE.head * 0.92, neck[1] + Math.cos(ha) * BONE.head * 0.92];
  const sx = chest[0], sy = chest[1] - 0.02;
  const aF = ik(sx, sy, sx + p.hfx, sy + p.hfy, BONE.upper, BONE.fore, -1);
  const aB = ik(sx, sy, sx + p.hbx, sy + p.hby, BONE.upper, BONE.fore, -1);
  const lF = ik(hip[0], hip[1], p.ffx, p.ffy + 0.04, BONE.thigh, BONE.shin, 1);
  const lB = ik(hip[0], hip[1], p.fbx, p.fby + 0.04, BONE.thigh, BONE.shin, 1);
  return {
    hip, chest, neck, head, sh: [sx, sy], ang: ha, wa: p.wa,
    elF: [aF[0], aF[1]], haF: [aF[2], aF[3]], elB: [aB[0], aB[1]], haB: [aB[2], aB[3]],
    knF: [lF[0], lF[1]], ftF: [lF[2], lF[3]], knB: [lB[0], lB[1]], ftB: [lB[2], lB[3]],
  };
}

// ------------------------------------------------------------ ragdoll (Verlet)
const PTS = ['hip', 'chest', 'head', 'elF', 'haF', 'elB', 'haB', 'knF', 'ftF', 'knB', 'ftB'];
const LINKS = [['hip', 'chest'], ['chest', 'head'], ['chest', 'elF'], ['elF', 'haF'], ['chest', 'elB'], ['elB', 'haB'], ['hip', 'knF'], ['knF', 'ftF'], ['hip', 'knB'], ['knB', 'ftB']];
const SOFT = [['hip', 'head'], ['chest', 'knF'], ['chest', 'knB']];
const STEP = 1 / 60;

export function ragdoll(J, x, facing, sc, y, vx, vy, rand = Math.random) {
  const pt = {};
  const spin = (rand() - 0.5) * 3;
  for (const n of PTS) {
    const px = x + facing * J[n][0] * sc, py = y + J[n][1] * sc;
    const h = J[n][1] - 0.9;
    const ux = vx * (1 + h * 0.5) + h * spin + (rand() - 0.5) * 1.6, uy = vy + (rand() - 0.3) * 1.6 + h * 0.8;
    pt[n] = { x: px, y: py, px: px - ux * STEP, py: py - uy * STEP };
  }
  const len = (a, b) => Math.hypot(pt[a].x - pt[b].x, pt[a].y - pt[b].y);
  return { pt, facing, sc, t: 0, acc: 0, links: LINKS.map(([a, b]) => [a, b, len(a, b), 1]).concat(SOFT.map(([a, b]) => [a, b, len(a, b) * 0.7, 0])) };
}
export function stepRagdoll(r, dt) {
  r.t += dt; r.acc += dt;
  while (r.acc >= STEP) {
    r.acc -= STEP;
    for (const n of PTS) {
      const p = r.pt[n], vx = (p.x - p.px) * 0.992, vy = (p.y - p.py) * 0.992;
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy - 18 * STEP * STEP;
      const floor = 0.06 * r.sc;
      if (p.y < floor) { p.y = floor; p.px = p.x - vx * 0.65; p.py = p.y + vy * 0.3; }
    }
    for (let i = 0; i < 5; i++) for (const [a, b, l, rigid] of r.links) {
      const p = r.pt[a], q = r.pt[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.001;
      if (!rigid && d >= l) continue;
      const k = (d - l) / d * 0.5;
      p.x += dx * k; p.y += dy * k; q.x -= dx * k; q.y -= dy * k;
    }
  }
}
export function ragJoints(r) {
  const J = {};
  for (const n of PTS) J[n] = [r.pt[n].x, r.pt[n].y];
  J.sh = J.chest;
  J.neck = [J.chest[0] * 0.5 + J.head[0] * 0.5, J.chest[1] * 0.5 + J.head[1] * 0.5];
  J.ang = Math.atan2(J.head[0] - J.chest[0], J.head[1] - J.chest[1]);
  J.wa = 0;
  return J;
}
