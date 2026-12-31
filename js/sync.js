// Local multiplayer: the host runs the match and streams poses, ball and events; a guest plays them back and sends its controls.
// A guest always sees its own team as team 0 on the near side: for team 1 the whole court is turned by 180 degrees.
import * as THREE from 'three';
import { Match, SERVES } from './match.js';
import { Flight } from './ball.js';
import { C, N } from './anim.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;
// ---------- encoding ----------
const CLIP = new Map(), CLIPN = {}; (function walk(o, path) { for (const k in o) { const v = o[k]; if (!v || typeof v !== 'object') continue; if (typeof v.dur === 'number') { CLIP.set(v, path + k); CLIPN[path + k] = v; } else walk(v, path + k + '.'); } })(C, '');
const r4 = x => Number.isNaN(x) ? { $n: 1 } : Math.round(x * 1e4) / 1e4, vec = v => ({ $v: [r4(v.x), r4(v.y), r4(v.z)] });
let ids = 0; const idOf = o => o.$id ||= ++ids;
class Codec {
  constructor(players) { this.pl = players; this.ix = new Map(players.map((p, i) => [p, i])); this.sent = new Set(); }
  flight(f) { this.sent.add(idOf(f)); return { $f: f.$id, p: vec(f.p0), v: vec(f.v0), a: vec(f.axis), l: f.land ? vec(f.land) : 0, b: f.by ? this.ix.get(f.by) : -1, n: [f.t0, f.g, f.side, f.wob, f.ws, f.wp, f.spin, f.tz ?? NaN, f.tl ?? NaN, f.speed ?? 0, f.dist ?? 0].map(r4), k: f.kind, c: f.crossed ? 1 : 0, i: f.in ? 1 : 0, s: f.serve || '', x: f.special ? 1 : 0 }; }
  enc(v, d = 0) {
    if (v === null || v === undefined) return null; if (typeof v === 'number') return r4(v); if (typeof v !== 'object') return typeof v === 'function' ? null : v; if (v.isVector3) return vec(v); if (this.ix.has(v)) return { $p: this.ix.get(v) };
    if (v instanceof Flight) return this.sent.has(v.$id) ? { $f: v.$id } : this.flight(v); if (CLIP.has(v)) return { $c: CLIP.get(v) }; const s = SERVES.indexOf(v); if (s >= 0) return { $s: s }; if (d > 4) return null; if (Array.isArray(v)) return v.map(x => this.enc(x, d + 1));
    const o = {}; for (const k in v) if (k !== '$id' && v[k] !== undefined && typeof v[k] !== 'function') o[k] = this.enc(v[k], d + 1); return o;
  }
}
class Decoder {
  constructor(players, flip) { this.pl = players; this.flip = flip; this.s = flip ? -1 : 1; this.fl = new Map(); }
  p(i) { return this.pl[this.i(i)]; } i(i) { return this.flip ? (i + 7) % 14 : i; } team(t) { return this.flip && t !== null ? 1 - t : t; }
  v(a) { return V(a[0] * this.s, a[1], a[2] * this.s); }
  dec(o) {
    if (o === null || typeof o !== 'object') return o; if (Array.isArray(o)) return o.map(x => this.dec(x)); if (o.$n) return NaN; if (o.$v) return this.v(o.$v); if ('$p' in o) return this.p(o.$p); if (o.$c) return CLIPN[o.$c]; if ('$s' in o) return SERVES[o.$s]; if (o.$f) return this.flight(o);
    const q = {}; for (const k in o) q[k] = this.dec(o[k]); return q;
  }
  flight(o) {
    let f = this.fl.get(o.$f); if (o.p) { const n = o.n.map(x => this.dec(x)); if (!f) { f = Object.create(Flight.prototype); this.fl.set(o.$f, f); if (this.fl.size > 24) this.fl.delete(this.fl.keys().next().value); const v0 = this.dec(o.v); Object.assign(f, { p0: this.dec(o.p), v0, axis: this.dec(o.a), n: V(v0.z, 0, -v0.x).normalize() }); }
      Object.assign(f, { t0: n[0], g: n[1], side: n[2], wob: n[3], ws: n[4], wp: n[5], spin: n[6], tz: n[7], tl: n[8], speed: n[9], dist: n[10], kind: o.k, crossed: !!o.c, in: !!o.i, serve: o.s || undefined, special: !!o.x, land: o.l ? this.dec(o.l) : null, by: o.b >= 0 ? this.p(o.b) : null }); }
    return f || null;
  }
}
// ---------- pose frames ----------
const PB = 26 + N * 2, HB = 40, FS = HB + 14 * PB, POSE = 4000, STATES = ['idle', 'pre', 'aim', 'toss', 'rally', 'dead'];
const i16 = v => clamp(Math.round(v), -32767, 32767);
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s); }, un64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
// ---------- host ----------
export class HostSync {
  /** seats: Map(client id -> player index); tx(message, id?) */
  constructor(g, seats, tx) { Object.assign(this, { g, seats, tx, rt: 0, last: -1, meta: '', step: new Uint8Array(14) }); this.host = true; this.cd = new Codec(g.players); this.buf = new Uint8Array(FS); this.dv = new DataView(this.buf.buffer); for (const i of seats.values()) if (g.players[i].ctl) g.players[i].ctl.lag = .14; }
  who(id) { const i = this.seats.get(id); return i === undefined ? null : this.g.players[i]; }
  drop(id) { const p = this.who(id); this.seats.delete(id); if (p && p !== this.g.user) p.ctl = null; return p; }
  json(o) { o.rt = r4(this.rt); this.tx(JSON.stringify(o)); }
  sendMeta() {
    const M = this.g.M, cd = this.cd, ix = p => cd.ix.get(p), c = M.contact; let q = null; if (this.ms !== M.state || M.stateT < this.mt) { this.ms = M.state; this.mark = r4(M.now - M.stateT); } this.mt = M.stateT;
    if (c) q = { id: idOf(c), T: r4(c.T), p: ix(c.p), k: c.kind, o: vec(c.pos), d: r4(c.d || 0), s: c.sky ? 1 : 0, u: r4(c.uOut || 0), l: c.leave ? 1 : 0, q: c.q === undefined ? null : r4(c.q), a: c.armed ? 1 : 0, st: c.started ? 1 : 0, y: c.style ? CLIP.get(c.style) : '' };
    const m = { s: STATES.indexOf(M.state), t: this.mark, sv: M.server ? ix(M.server) : -1, si: M.serving, sd: M.side, ts: M.toSide ?? 0, tc: M.touches, sc: M.score, sk: M.streak, ov: M.over ?? null, ct: M.court.map(a => a.map(ix)), at: (M.attackers || []).map(ix), c: q, f: M.f ? cd.flight(M.f) : null, h: this.g.players.filter(p => p.ctl).map(p => [ix(p), p.ctl.uBlock ? [r4(p.ctl.uBlock.T), r4(p.ctl.uBlock.t0)] : 0, p.jump ? [r4(p.jump.t0), p.jump.d, p.jump.H] : 0]) };
    const s = JSON.stringify(m); if (s === this.meta) return; this.meta = s; this.json({ k: 'm', m });
  }
  event(e, d) { if (!this.g.M || e === 'sub') return; this.sendMeta(); const x = e === 'pre' ? { server: d.server, to: V(d.server.tx, 0, d.server.tz) } : d; const o = { k: 'e', e, d: this.cd.enc(x) }; if (e === 'point') o.st = this.stats(); this.json(o); }
  stats() { return this.g.players.map(p => [p.st.pts, p.st.ace, p.st.blk, p.st.dig, p.st.err]); }
  /** faces, bubbles and symbols are picked at random here, so guests get the finished choice */
  fx(f, p, ...a) { const i = this.cd.ix.get(p); if (i !== undefined) this.json({ k: 'x', f, p: i, a }); }
  tick(real) {
    const g = this.g, M = g.M; this.rt += real; g.players.forEach((p, i) => { if (p.an.stepped) this.step[i] = 1; }); if (this.rt - this.last < 1 / 32) return; this.last = this.rt; this.sendMeta();
    const D = this.dv, b = g.ball, w = b.mesh.quaternion; let o = HB; D.setFloat64(0, this.rt); D.setFloat32(8, M.now); D.setUint8(12, b.mode === 'fly' ? 1 : 0); [b.p.x, b.p.y, b.p.z].forEach((v, i) => D.setInt16(14 + i * 2, i16(v * 800))); [w.x, w.y, w.z, w.w].forEach((v, i) => D.setInt16(20 + i * 2, i16(v * 32767)));
    g.players.forEach((p, i) => {
      const a = p.an, r = p.av.root, ik = a.ikW > 0 ? a.ik : null; D.setInt16(o, i16(p.x * 1000)); D.setInt16(o + 2, i16(p.y * 1000)); D.setInt16(o + 4, i16(p.z * 1000)); D.setInt16(o + 6, i16(wrap(r.rotation.y) * 10000)); D.setUint8(o + 8, clamp(p.woo * 255, 0, 255)); D.setUint8(o + 9, clamp(a.lookW * 255, 0, 255));
      D.setUint8(o + 10, (this.step[i] ? 1 : 0) | (p.gaze ? 2 : 0) | (M.now < p.busy ? 4 : 0) | (ik?.L ? 8 : 0) | (ik?.R ? 16 : 0) | (p.dizzy > M.now ? 32 : 0) | (p.y > .02 ? 64 : 0)); D.setUint8(o + 11, clamp(a.ikW * 255, 0, 255));
      [ik?.L, ik?.R].forEach((q, j) => { for (let c = 0; c < 3; c++) D.setInt16(o + 12 + j * 6 + c * 2, q ? i16(q.getComponent(c) * 1000) : 0); }); for (let j = 0; j < N; j++) D.setInt16(o + 26 + j * 2, i16(a.p[j] * POSE)); o += PB; });
    this.step.fill(0); this.tx('F' + b64(this.buf));
  }
  /** controls from a guest; everything is checked, a phone on the network is not trusted blindly */
  input(id, m) {
    const g = this.g, M = g.M, p = this.who(id); if (!M || !p || !p.ctl || p === g.user) return; const k = p.ctl;
    if (m.k === 'i') { const x = num(m.x, -1, 1), z = num(m.z, -1, 1), l = Math.max(1, Math.hypot(x, z)); k.inp = { mx: x / l, mz: z / l }; k.assist = num(m.a, 0, 2, 1) | 0; const late = M.now - num(m.t, 0, 1e7, M.now); if (late >= 0 && late < 1) k.lag += (Math.min(.36, late + .05) - k.lag) * (late + .05 > k.lag ? .3 : .02); k.spirit = num(m.s, 0, 1); if (typeof m.ax === 'number') k.aim.set(num(m.ax, -4.25, 4.25), 0, num(m.az, -8.75, 8.75)); if (M.state === 'aim' && M.server === p) { p.an.wind = num(m.w, 0, 1); p.an.point = typeof m.d === 'number' ? num(m.d, -1, 1) : null; } }
    else if (m.k === 'p') { const c = M.contact; if (m.tip && c && c.p === p && c.kind === 'spike') c.style = C.tip; M.press(p, num(m.t, 0, 1e7, M.now)); }
    else if (m.k === 'r') M.release(p); else if (m.k === 'sh') M.shove(p); else if (m.k === 'st') k.setPick = g.players[num(m.i, 0, 13, 0) | 0] || null;
    else if (m.k === 'ft' && M.server === p) M.tooLate();
    else if (m.k === 'sv' && M.state === 'aim' && M.server === p) { const s = Math.sign(M.sgn(p.team)); M.serve({ type: SERVES[num(m.y, M.cfg.sky ? 4 : 0, 5, 4) | 0], lv: num(m.l, 1, 10, 1) | 0, skin: m.q === 1, power: num(m.w, .03, 1, .5), dir: num(m.d, -1, 1), aim: V(num(m.ax, -4.25, 4.25), 0, -s * clamp(-s * num(m.az, -9, 9), 1.2, 8.75)) }); }
  }
}
// ---------- guest ----------
/** Match without a brain: its fields are filled from the stream, its buttons go to the host */
export class Remote extends Match {
  update() { } begin() { } readyServe() { }
  link(n) { this.net = n; this.waiting = false; this.mark = 0; }
  press() { if (this.state === 'rally' || this.state === 'toss') this.user.ctl.holdT = this.now; const c = this.contact, own = c && c.p === this.user; if (own) c.armed = true; this.net.send({ k: 'p', t: r4(this.now), tip: own && c.style === C.tip ? 1 : 0 }); }
  release() { if (this.user.ctl.holdT === null) return; this.user.ctl.holdT = null; this.net.send({ k: 'r' }); }
  shove() { const u = this.user; if (this.state !== 'rally' || u.jump || !this.court[0].some(p => p !== u && Math.hypot(p.x - u.x, p.z - u.z) < 1.5)) return false; this.net.send({ k: 'sh' }); return true; }
  tooLate() { this.waiting = true; this.net.send({ k: 'ft' }); }
  serve({ type, power, dir, aim, lv, skin }) { const s = this.net.d.s; this.waiting = true; this.net.send({ k: 'sv', l: lv, q: skin ? 1 : 0, y: SERVES.indexOf(type), w: r4(power), d: r4(dir), ax: r4(aim.x * s), az: r4(aim.z * s) }); }
  get setPick() { return this.user.ctl.setPick; } set setPick(p) { this.user.ctl.setPick = p; if (p) this.net.send({ k: 'st', i: this.net.d.i(this.players.indexOf(p)) }); }
}
export class GuestSync {
  constructor(g, flip, tx) { Object.assign(this, { g, tx, q: [], play: null, end: 0, delay: .08, gap: 0, f0: null, f1: null, inT: 0, was: '' }); this.guest = true; this.d = new Decoder(g.players, flip); g.M.link(this); }
  send(o) { this.tx(JSON.stringify(o)); }
  /** raw message from the host */
  take(s) {
    const now = performance.now(); if (s[0] === 'F') { const u = un64(s.slice(1)); if (u.length !== FS) return; const D = new DataView(u.buffer), rt = D.getFloat64(0); if (!isFinite(rt)) return; this.q.push({ rt, D }); this.end = Math.max(this.end, rt); if (this.at) this.gap = Math.max(this.gap * .995, Math.min(.4, (now - this.at) / 1000 - .03)); this.at = now; this.delay += (clamp(.05 + this.gap, .06, .22) - this.delay) * .05; }
    else { const o = JSON.parse(s); if (typeof o.rt === 'number') this.q.push({ rt: o.rt, o }); }
  }
  step(real) {
    const g = this.g, M = g.M; if (this.play === null) { if (!this.end) return; this.play = this.end - this.delay; } const aim = this.end - this.delay, e = aim - this.play; const skip = e > .7; if (skip) this.play = aim; else this.play = Math.min(this.end, this.play + real * (1 + clamp(e * 2.5, -.3, .5)));
    g.mute = skip; while (this.q.length && this.q[0].rt <= this.play + 1e-6) { const m = this.q.shift(); if (m.D) this.f0 = m.D; else { try { this.apply(m.o, g, M); } catch (err) { console.warn('sync', m.o.k, m.o.e, err); } if (!g.active) return; } } g.mute = false;
    this.f1 = (this.q.find(m => m.D) || {}).D || null; if (this.f0) this.pose(real); this.input(real);
  }
  pose(real) {
    const g = this.g, M = g.M, A = this.f0, B = this.f1 || A, ta = A.getFloat64(0), tb = B.getFloat64(0), k = tb > ta ? clamp((this.play - ta) / (tb - ta), 0, 1) : 0, s = this.d.s, b = g.ball, half = this.d.flip ? Math.PI : 0, L = (o, q) => { const x = A.getInt16(o), y = B.getInt16(o); return Math.abs(y - x) > q ? y : x + (y - x) * k; };
    M.now = lerp(A.getFloat32(8), B.getFloat32(8), k); M.stateT = M.now - M.mark; const x = L(14, 4000) / 800 * s, y = L(16, 4000) / 800, z = L(18, 4000) / 800 * s; const dt = Math.max(real, .004); b.v.set((x - b.p.x) / dt, (y - b.p.y) / dt, (z - b.p.z) / dt); b.p.set(x, y, z); b.mode = A.getUint8(12) ? 'fly' : 'held'; b.f = M.f;
    const Q = this.qa ||= new THREE.Quaternion(), R = this.qb ||= new THREE.Quaternion(); Q.set(...[0, 1, 2, 3].map(i => A.getInt16(20 + i * 2) / 32767)); R.set(...[0, 1, 2, 3].map(i => B.getInt16(20 + i * 2) / 32767)); Q.slerp(R, k).normalize(); if (half) Q.premultiply(R.set(0, 1, 0, 0)); b.mesh.quaternion.copy(Q);
    for (let i = 0; i < 14; i++) {
      const o = HB + i * PB, p = this.d.p(i), a = p.an, r = p.av.root, fl = A.getUint8(o + 10), nx = L(o, 1500) / 1000 * s, nz = L(o + 4, 1500) / 1000 * s, ya = A.getInt16(o + 6) / 10000, yb = B.getInt16(o + 6) / 10000, m = Math.min(1, dt * 12); p.vx += (clamp((nx - p.x) / dt, -8, 8) - p.vx) * m; p.vz += (clamp((nz - p.z) / dt, -8, 8) - p.vz) * m; p.x = nx; p.y = L(o + 2, 1500) / 1000; p.z = nz; p.yaw = wrap(ya + wrap(yb - ya) * k + half);
      p.woo = A.getUint8(o + 8) / 255; a.woo = p.woo; p.gaze = fl & 2 ? 1 : 0; p.busy = fl & 4 ? M.now + 1 : 0; p.dizzy = fl & 32 ? M.now + 1 : 0; r.position.set(p.x, p.y, p.z); r.rotation.y = p.yaw; a.stepped = !!(fl & 1) && this.seen !== A;
      a.ikW = fl & 24 ? A.getUint8(o + 11) / 255 : 0; if (a.ikW) { const h = p.ikP ||= { L: V(), R: V() }; for (let j = 0; j < 2; j++) h[j ? 'R' : 'L'].set(A.getInt16(o + 12 + j * 6) / 1000 * s, A.getInt16(o + 14 + j * 6) / 1000, A.getInt16(o + 16 + j * 6) / 1000 * s); a.ik = { L: fl & 8 ? h.L : null, R: fl & 16 ? h.R : null }; } else a.ik = null;
      a.look = b.p; a.lookW = A.getUint8(o + 9) / 255; for (let j = 0; j < N; j++) a.p[j] = lerp(A.getInt16(o + 26 + j * 2), B.getInt16(o + 26 + j * 2), k) / POSE; r.updateMatrixWorld(); a.solve(a.p, dt);
    } this.seen = A;
  }
  apply(o, g, M) {
    const D = this.d, sw = a => D.flip ? [a[1], a[0]] : a; if (o.k === 'm') {
      const m = o.m; M.state = STATES[m.s] || 'idle'; M.mark = +m.t; if (M.state !== 'aim') M.waiting = false; M.server = m.sv >= 0 ? D.p(m.sv) : null; M.serving = D.team(m.si); M.side = D.team(m.sd); M.toSide = D.team(m.ts); M.touches = m.tc; M.score = sw(m.sc); M.streak = sw(m.sk); M.over = D.team(m.ov); M.court = sw(m.ct).map(a => a.map(i => D.p(i))); for (const p of M.players) { p.slot = M.court[p.team].indexOf(p); p.in = p.slot >= 0; } M.attackers = m.at.map(i => D.p(i)); M.f = m.f ? D.flight(m.f) : null;
      const c = m.c; if (!c) M.contact = null; else { const q = M.contact && M.contact.$id === c.id ? M.contact : M.contact = { $id: c.id }; Object.assign(q, { T: c.T, p: D.p(c.p), kind: c.k, pos: D.dec(c.o), d: c.d, sky: !!c.s, uOut: c.u || undefined, leave: !!c.l, started: !!c.st, q: c.q === null ? undefined : c.q }); if (c.a) q.armed = true; if (q.style !== C.tip) q.style = CLIPN[c.y]; }
      for (const [i, ub, j] of m.h) { const p = D.p(i); p.ctl ||= { aim: V(), holdT: null }; p.ctl.uBlock = ub ? { T: ub[0], t0: ub[1] } : null; p.jump = j ? { t0: j[0], d: j[1], H: j[2] } : null; } return;
    }
    if (o.k === 'x') { const p = D.p(o.p); if (p && ['feel', 'say', 'sym'].includes(o.f)) g.shown(o.f, p, o.a); return; } if (o.k === 'r') { g.focus = D.p(o.f); g.hero = D.p(o.h); g.goat = D.p(o.g); if (!g.mute) g.reacted(); return; } if (o.k === 'end') { this.stat(o.st); return g.guestEnd(D.team(o.o)); }
    if (o.k !== 'e') return; const e = o.e; let d = D.dec(o.d); if (o.st) this.stat(o.st); if (e === 'pre') { if (g.phase === 'intro') { g.phase = 'play'; g.phaseT = 0; g.hud.versus(null); g.shots = []; g.shot = null; g.placeEye(1); g.snap(); } M.lastX = null; d.server.tx = d.to.x; d.server.tz = d.to.z; d.user = d.server === g.user; for (const p of g.players) { p.av.baseExpr = M.mood(p); p.av.setExpr(p.av.baseExpr); p.lookAt = null; } } else if (e === 'aim') { d.user = d.server === g.user; M.waiting = false; g.shots = []; if (g.shot) { g.shot = null; g.snap(); } } else if (e === 'point') { d.team = D.team(d.team); d.over = D.team(d.over); } else if (e === 'serveStart') M.srv = d, d.p.face = Math.atan2(d.aim.x - d.p.x, d.aim.z - d.p.z); else if (e === 'cross') M.lastX = d; else if (e === 'net' || e === 'tape') d.x *= D.s; else if (e === 'yours' && d.aim && d.p === g.user) M.aim.copy(d.aim); else if (e === 'spike' && d.special && d.p === g.user) M.spirit = 0;
    if (e === 'yours') d = M.contact || d; if (g.mute && !['pre', 'aim', 'point', 'serveStart', 'serveHit'].includes(e)) return; g.on(e, d);
  }
  stat(st) { st.forEach((a, i) => { const s = this.d.p(i).st;[s.pts, s.ace, s.blk, s.dig, s.err] = a; }); }
  input(real) {
    const g = this.g, M = g.M, I = g.inp, s = this.d.s; this.inT += real; if (this.inT < 1 / 32) return; this.inT = 0; const m = { k: 'i', t: 0, x: r4((I.mx || 0) * s), z: r4((I.mz || 0) * s), a: g.save.set.assist, s: r4(M.spirit) }; if (g.aiming()) { m.ax = r4(M.aim.x * s); m.az = r4(M.aim.z * s); if (M.state === 'aim') { m.w = r4(g.user.an.wind || 0); if (g.sway) m.d = r4(g.dir); } } const t = JSON.stringify(m); this.quiet = (this.quiet || 0) + 1; if (t !== this.was || this.quiet > 8) { this.was = t; this.quiet = 0; m.t = r4(M.now); this.tx(JSON.stringify(m)); }
  }
}
