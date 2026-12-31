// Rally logic: 6 v 6 + libero, rotations, first-person player, AI team mates and opponents.
import * as THREE from 'three';
import { Flight, drive } from './ball.js';
import { NET, BALL_R } from './world.js';
import { C, P } from './anim.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = THREE.MathUtils.clamp, gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / .75;
// ideal/tol: green zone of the power meter. sway: seconds per swing of the arm, zone: how straight it must be, veer: how hard a crooked arm sends the ball sideways
export const SKY_MIN = 5, SKY_MAX = 12, SUP_MIN = 30, SUP_MAX = 70, skyH = (p, t) => t && t.sup ? SUP_MIN + (SUP_MAX - SUP_MIN) * p : SKY_MIN + (SKY_MAX - SKY_MIN) * p;
export const SERVES = [
  { id: 'under', name: 'Servis Bawah', tag: 'Aman', rule: 'Kaki di tanah. Pelan dan paling aman.', ideal: .55, tol: .24, sway: 2.7, zone: .32, veer: .34 },
  { id: 'float', name: 'Float Serve', tag: 'Goyang', rule: 'Kaki di tanah. Kelewat kuat pasti keluar.', ideal: .62, tol: .17, sway: 2.4, zone: .26, veer: .42, v0: 12.5, v1: 4 },
  { id: 'jumpFloat', jump: true, name: 'Jump Float', tag: 'Lompat', rule: 'Atur kencang, lalu LOMPAT dan PUKUL sendiri.', ideal: .62, tol: .20, sway: 2.2, zone: .23, veer: .48, v0: 13, v1: 8 },
  { id: 'jumpTop', jump: true, name: 'Jump Serve', tag: 'Kencang', rule: 'Lari, LOMPAT, PUKUL. Tahan lompat biar tinggi.', ideal: .70, tol: .20, sway: 2.0, zone: .20, veer: .54, v0: 17, v1: 14 },
  { id: 'sky', name: 'SKYBALL', tag: 'Melambung', rule: 'Kaki di tanah. Tangan harus lurus ke depan.', ideal: .80, tol: .16, sway: 2.0, zone: .17, veer: .72 },
  { id: 'sky', sup: true, name: 'SUPER SKYBALL', tag: 'Tembus awan', rule: 'Paling susah. Miring sedikit langsung keluar.', ideal: .80, tol: .13, sway: 1.7, zone: .14, veer: .80 }
];
/** a serve as a player of this level feels it: beginners have narrow zones and the ball bends further. Level 5 is neutral. */
export const tuned = (t, lv = 5) => ({ ...t, tol: t.tol * (.78 + .045 * lv), zone: t.zone * (.7 + .06 * lv), veer: t.veer * (1.45 - .09 * lv) });
/** which power skin belongs to which serve (the Super Skyball keeps its lightning) */
export const powerOf = t => t.sup ? '' : { jumpTop: 'dragon', jumpFloat: 'dragon', sky: 'hammer', float: 'fist' }[t.id] || '';
export const SERVE_TIME = 8;
/** sideways angle of the ball for an arm that points `dir` (-1..1) away from straight ahead */
export const veerOf = (type, dir) => Math.sign(dir) * Math.max(0, Math.abs(dir) - type.zone) * type.veer;
const SLOT = [[3, 7], [3, 2.3], [0, 2.1], [-3, 2.3], [-3, 7], [0, 7.7]];
export class Player {
  constructor(info, team, av, an) { Object.assign(this, { info, team, av, an, x: 0, z: 0, y: 0, vx: 0, vz: 0, yaw: 0, tx: 0, tz: 0, face: null, busy: 0, jump: null, dizzy: 0, in: false, st: { pts: 0, ace: 0, blk: 0, dig: 0, err: 0 }, spd: 4.7, ex: {}, auto: true }); this.h = info.height; }
  get reach() { return this.h * 1.235; }
  pos(o) { return o.set(this.x, this.y, this.z); }
  clip(c, o) { this.an.play(c, o); }
}
/** what one person at a phone or keyboard contributes: aim, button state, energy. A player without it is run by the computer. */
export const control = () => ({ aim: V(0, 0, -6), holdT: null, uBlock: null, setPick: null, spirit: 0, assist: null, inp: null, lag: 0 });
export class Match {
  /** cfg: {teams:[t,t], skill:[a,b], to, assist, userId} ; hooks: on(event, data) */
  constructor(cfg, players, ball, on) {
    Object.assign(this, { cfg, players, ball, on, now: 0, score: [0, 0], serving: cfg.first ?? 0, state: 'idle', touches: 0, side: 0, contact: null, streak: [0, 0], rally: 0, stateT: 0, trace: [] });
    this.user = cfg.ghost || players.find(p => p.team === 0 && p.info.id === cfg.userId); this.user.ctl = control(); for (const h of cfg.humans || []) { const p = players[h]; if (p !== this.user) p.ctl = control(); } this.rot = [0, 1].map(t => { const by = r => players.filter(p => p.team === t && p.info.pos === r); const [s] = by('S'), [o1, o2] = by('OH'), [m1, m2] = by('MB'), [op] = by('OPP'); return [s, o1, m1, op, o2, m2]; }); this.lib = [0, 1].map(t => players.find(p => p.team === t && p.info.pos === 'L'));
    if (cfg.first === 0 && !cfg.ghost) while (this.rot[0][0] !== this.user && !(this.user.info.pos === 'L' && this.rot[0][0].info.pos === 'MB') && !cfg.keepRot) this.rotate(0); this.setCourt(true);
  }
  // the local player's controls under their short names
  get aim() { return this.user.ctl.aim; } get holdT() { return this.user.ctl.holdT; } set holdT(v) { this.user.ctl.holdT = v; } get uBlock() { return this.user.ctl.uBlock; } set uBlock(v) { this.user.ctl.uBlock = v; }
  get setPick() { return this.user.ctl.setPick; } set setPick(v) { this.user.ctl.setPick = v; } get spirit() { return this.user.ctl.spirit; } set spirit(v) { this.user.ctl.spirit = v; }
  assist(p) { return p.ctl?.assist ?? this.cfg.assist; }
  noBlocks() { for (const p of this.players) if (p.ctl) p.ctl.uBlock = null; }
  sgn(t) { return t ? -1 : 1; }
  W(t, lx, lz, y = 0) { const s = this.sgn(t); return V(lx * s, y, lz * s); }
  rotate(t) { const r = this.rot[t]; r.push(r.shift()); }
  /** court list by slot with the libero covering back-row middles */
  setCourt(snap) {
    this.court = [0, 1].map(t => this.rot[t].map((p, i) => { const L = this.lib[t]; if (L && p.info.pos === 'MB' && !(this.cfg.humans && p.ctl) && (i === 4 || i === 5 || (i === 0 && (this.serving !== t || L.ctl)))) return L; return p; }));
    for (const p of this.players) { const i = this.court[p.team].indexOf(p); p.slot = i; const was = p.in; p.in = i >= 0; if (was !== p.in && !snap) this.on('sub', p); }
    this.formation(0, 'base'); this.formation(1, 'base'); if (snap) for (const p of this.players) { p.x = p.tx; p.z = p.tz; p.yaw = this.netYaw(p.team); }
  }
  netYaw(t) { return t ? 0 : Math.PI; }
  isFront(p) { return p.slot >= 1 && p.slot <= 3; }
  go(p, x, z, face) { p.tx = x; p.tz = z; if (face !== undefined) p.face = face; }
  formation(t, mode) {
    const s = this.sgn(t), c = this.court[t], set = (p, x, z) => { if (this.contact && this.contact.p === p) return; this.go(p, x * s, z * s, null); };
    const bench = this.players.filter(p => p.team === t && !p.in); bench.forEach((p, i) => this.go(p, -6.6, s * (4.6 + i * 1.1), Math.PI / 2));
    if (mode === 'base') { c.forEach((p, i) => set(p, ...SLOT[i])); return; }
    const front = c.filter(p => this.isFront(p)), back = c.filter(p => !this.isFront(p)), key = { OH: -1, MB: 0, L: 0, S: 1, OPP: 1 }; front.sort((a, b) => key[a.info.pos] - key[b.info.pos] || a.slot - b.slot); back.sort((a, b) => key[a.info.pos] - key[b.info.pos]);
    if (mode === 'recv') { const st = c.find(p => p.info.pos === 'S'), pass = c.filter(p => p !== st && (!this.isFront(p) || p.info.pos === 'OH')).slice(0, 4); const xs = pass.length > 3 ? [-3.2, -1.1, 1.2, 3.2] : pass.length > 2 ? [-2.9, 0, 2.9] : [-2, 2]; pass.sort((a, b) => (SLOT[a.slot][0] - SLOT[b.slot][0]) || 0); pass.forEach((p, i) => set(p, xs[i], pass.length > 3 && (i === 0 || i === 3) ? 5.6 : 6.6)); set(st, this.isFront(st) ? 1.6 : 2.0, this.isFront(st) ? 1.3 : 3.0); c.filter(p => p !== st && !pass.includes(p)).forEach((p, i) => set(p, p.info.pos === 'MB' ? -.4 : 3.4, 1.9)); }
    else if (mode === 'def') { front.forEach((p, i) => set(p, [-2.9, 0, 2.9][i], .95)); back.forEach((p, i) => set(p, [-3.1, 0, 3.1][i], [6.2, 7.6, 6.2][i])); }
    else if (mode === 'atk') { const k = [[-3.9, 3.8], [-.5, 3.1], [3.7, 3.6]]; front.forEach((p, i) => { if (p.info.pos === 'S') return set(p, .7, 1.0); set(p, ...k[i]); }); back.forEach((p, i) => { if (p.info.pos === 'S') return set(p, .7, 1.1); set(p, [-2.4, 0, 2.6][i], [5.4, 6.2, 5.4][i]); }); }
  }
  // ---------- flow ----------
  begin() { this.state = 'pre'; for (const p of this.players) if (p.ctl) p.ctl.holdT = null; this.stateT = 0; this.touches = 0; this.contact = null; this.rally = 0; this.lastX = null; this.armed = null; this.setCourt(false); const srv = this.server = this.court[this.serving][0], t = this.serving, s = this.sgn(t); this.go(srv, 1.6 * s, 10.1 * s, this.netYaw(t)); this.formation(1 - t, 'recv'); for (const p of this.players) { p.dizzy = 0; p.woo = p.an.woo = p.an.brace = p.an.wind = 0; p.an.point = null; p.gaze = 0; p.push = null; p.an.stop(.25); p.an.setIdle(P.stand, .3); p.ex = {}; p.av.baseExpr = this.mood(p); p.av.setExpr(p.av.baseExpr); p.av.setPale(0); } this.on('pre', { server: srv, user: srv === this.user }); }
  mood(p) { const d = this.score[p.team] - this.score[1 - p.team], k = this.streak[1 - p.team]; return d <= -4 ? { angry: .55 } : k >= 3 ? { browAngry: .7 } : d >= 4 ? { fun: .7 } : {}; }
  readyServe() { this.state = 'aim'; this.stateT = 0; const t = this.serving; for (const p of this.court[1 - t]) p.an.setIdle(P.ready); for (const p of this.court[t]) if (p !== this.server) p.an.setIdle(this.isFront(p) ? P.net : P.ready); this.server.an.setIdle(P.serveWait); this.on('aim', { server: this.server, user: this.server === this.user }); }
  aiServeChoice() { const k = this.cfg.skill[this.serving]; const w = [Math.max(.05, .5 - k * .5), .3, .1 + k * .28, .05 + k * .36, .03 + k * .06, .01 + k * .03]; const fav = this.server.info.serve; if (fav !== undefined) w[fav] += .5; let r = rnd(w.reduce((a, b) => a + b)), i = 0; while ((r -= w[i]) > 0) i++; if (this.cfg.sky) i = rnd() < .25 ? 5 : 4; const S = SERVES[i], t = 1 - this.serving, aim = this.W(t, rnd(-3.6, 3.6), rnd(5.2, 8.2)); return { type: S, power: clamp(S.ideal + gauss() * S.tol * (1.75 - k * .7), .05, 1), dir: gauss() * (S.zone + .26 - k * .12), aim, skin: rnd() < .22 }; }
  serve({ type, power, aim, special, dir = 0, lv, skin }) {
    const p = this.server, c = C.serve[type.id], t = p.team, s = this.sgn(t); this.state = 'toss'; this.srv = { type, power, aim, dir, c, t0: this.now, special, p, lv, pw: skin ? powerOf(type) : '', man: type.jump && p.ctl && lv ? { uj: c.jump + .6, TB: c.contact + .6, tj: 0 } : null }; p.an.point = null; p.an.wind = 0; p.face = Math.atan2(aim.x - p.x, aim.z - p.z); p.clip(c, { fade: .15 }); p.busy = this.now + c.dur; this.srvRun = c.run || 0; if (c.jump && !this.srv.man) p.jump = { t0: this.now + c.jump, H: type.id === 'jumpTop' ? .72 : .42, d: type.id === 'jumpTop' ? .68 : .52 }; this.on('serveStart', this.srv);
  }
  handBall(p, o) { const h = p.an.handPos.L, r = p.an.handPos.R; o.copy(h).lerp(r, .35); o.y += .10; o.z += .05; return p.av.root.localToWorld(o); }
  servePoint(p, c, type) { const f = V(Math.sin(p.yaw), 0, Math.cos(p.yaw)), low = type.id === 'under' || type.id === 'sky', dT = Math.max(0, c.contact - .55), run = c.run ? c.run * .92 : 0, side = low ? -.02 : .12; const o = V(p.x, 0, p.z).addScaledVector(f, (low ? .50 : .30)); o.x -= Math.cos(p.yaw) * side; o.z += Math.sin(p.yaw) * side; o.y = low ? p.h * .56 : p.reach + (c.jump ? (type.id === 'jumpTop' ? .66 : .38) : -.02); return o; }
  updateToss() {
    const s = this.srv, p = s.p, c = s.c, u = this.now - s.t0, m = s.man, end = m ? m.TB : c.contact; if (c.run) { if (u > c.toss && u < end + (m ? 0 : .2)) { const f = c.run / (end - c.toss); p.x += Math.sin(p.yaw) * f * this.dt * 1.0; p.z += Math.cos(p.yaw) * f * this.dt; p.vx = Math.sin(p.yaw) * f; p.vz = Math.cos(p.yaw) * f; } p.tx = p.x; p.tz = p.z; }
    if (u < c.toss) { this.ball.hold(this.handBall(p, V())); return; }
    if (!s.tossed) { s.tossed = 1; const f = V(Math.sin(p.yaw), 0, Math.cos(p.yaw)); const q = this.servePoint(p, c, s.type); if (c.run) q.addScaledVector(f, c.run); s.cp = q; const T = end - c.toss; const from = this.ball.p.clone(); if (m) p.an.rate = (c.jump - .02 - c.toss) / (m.uj - c.toss); const fl = m ? Flight.time(from, q, T, this.now, { g: 6, spin: 6 }) : c.tossH > 2 ? Flight.time(from, q, T, this.now, { g: 2 * (c.tossH + 1.6) / (T * T) * 2.2, spin: 6 }) : Flight.time(from, q, T, this.now, { spin: 3, g: c.tossH > .5 ? 16 : 7 }); this.ball.fly(fl); this.on('toss', s); }
    if (m) { p.busy = this.now + .4; if (!m.tj && p.an.ct >= c.jump - .02) p.an.rate = 0; if (this.ball.p.y < .3) this.fault('gagal'); return; }
    if (u >= c.contact) this.serveHit();
  }
  /** jump serves in human hands: first press jumps (keep holding for height), second press hits */
  jumpServe(u, at) {
    const s = this.srv, m = s.man, c = s.c; if (!m.tj) { if (this.now < s.t0 + c.toss + .15) return; u.ctl.holdT = at; m.tj = this.now; u.jump = { t0: this.now + .01, H: .5, d: .74, grow: 1 }; u.clip(c, { at: c.jump, fade: .06 }); this.on('jump', u); return; }
    if (!u.jump || this.now < u.jump.t0 + .06) return; const dt = at - (s.t0 + m.TB), a = this.assist(u), w = a > 1 ? .34 : a > 0 ? .27 : .22; if (dt < -w) { this.on('early', u); return; } if (dt > w) return;
    const e = Math.abs(dt) < w * .3 ? 0 : dt / w; s.dir = e; s.off = Math.abs(e) > .7 ? -Math.sign(e) * .5 : 0; s.high = clamp((u.jump.H - .5) / .45, 0, 1); this.on('timing', { q: !e ? 1 : Math.abs(e) < .7 ? .78 : .48, dt, u }); this.serveHit();
  }
  /** a broken serve rule gives the point away */
  fault(why) { const p = this.server; this.state = 'rally'; this.contact = null; this.ball.p.y = Math.max(BALL_R, this.ball.p.y); this.ball.loose(V(0, 0, 0)); p.jump = null; this.dead(1 - p.team, why, null, p); }
  tooLate() { if (this.state === 'aim' && this.stateT > SERVE_TIME - .5) this.fault('lama'); }
  serveHit() {
    const { power, aim, p, special, lv, off: o2 = 0, high = 0 } = this.srv, type = tuned(this.srv.type, lv), dir = clamp(this.srv.dir + (lv ? gauss() * Math.max(0, .2 - .04 * lv) : 0), -1.2, 1.2), t = p.team, s = this.sgn(t), id = type.id, p0 = this.ball.p.clone(); const err = clamp((power - type.ideal) / type.tol, type.jump && lv ? -.3 : -3, 3), side = -s; let tgt = V(aim.x, BALL_R, aim.z), f, off = Math.max(0, Math.abs(err) - .55) * Math.sign(err) + o2;
    tgt.z += side * off * 2.5; tgt.x += gauss() * .25 * (1 + Math.abs(err)); const pow = special ? 1.18 : 1;
    const veer = veerOf(type, dir), dx = tgt.x - p0.x, dz = tgt.z - p0.z, D = Math.hypot(dx, dz), fx = dx / D, fz = dz / D, lat = Math.tan(veer) * D; this.srv.veer = veer; // right of the server is (-fz, fx)
    const H = this.srv.H = id === 'sky' ? skyH(power, type) : 0; if (type.sup) { tgt.z += gauss() * .9; tgt.x += gauss() * .6; } else if (H > 10) { tgt.z += gauss() * (H - 10) * .35; tgt.x += gauss() * (H - 10) * .2; }
    // a crooked arm: the ball leaves nearly straight and then bends away
    const bend = T => { tgt.x -= fz * lat; tgt.z += fx * lat; return -lat * 1.5 / (T * T); };
    if (id === 'under') f = Flight.apex(p0, tgt, off < -1 ? 2.4 : 5 + power * 1.2, this.now, { spin: 5, side: bend(1.95) });
    else if (id === 'sky') { const T = Math.sqrt(2 * (H - p0.y) / 9.81) + Math.sqrt(2 * H / 9.81); f = Flight.apex(p0, tgt, H, this.now, { spin: 9, side: bend(T), wob: Math.min(.3, .05 + H * .012), ws: 1.5 }); }
    else if (id === 'float') { const v = (12.5 + power * 4) * pow; f = drive(p0, tgt, v, this.now, { wob: .30, ws: 6.5, spin: .6, g: 9.8, side: bend(D / v) }, NET + .22, off < -.6); }
    else if (id === 'jumpFloat') { const v = (type.v0 + type.v1 * power) * pow * (1 + high * .12); f = drive(p0, tgt, v, this.now, { wob: .38, ws: 8, spin: .5, g: 9.8 * Math.max(1, (v / 15) ** 2), side: bend(D / v) }, NET + .2, off < -.6); }
    else { const v = (type.v0 + type.v1 * power) * pow * (1 + high * .15); f = drive(p0, tgt, v, this.now, { g: 15.5 * Math.max(1, (v / 18) ** 2), spin: 34 + v, axis: V(-s, 0, 0), side: bend(D / v) }, NET + .16, off < -.5); }
    f.serve = id; f.special = special; f.dist = Math.hypot(tgt.x - p0.x, tgt.z - p0.z); this.state = 'rally'; this.touches = 0; this.side = t; this.lastTeam = t; this.lastP = p; this.launch(f, p, 'serve'); this.on('serveHit', { p, f, type: this.srv.type, H: H || f.apex, veer, dist: f.dist, special }); this.go(p, p.x * .4, 7.4 * s, null); this.formation(t, 'def');
  }
  launch(f, p, kind) {
    this.ball.fly(f); f.kind = kind; this.f = f; f.by = p; f.tz = f.tZ0(); f.tl = f.tY(BALL_R); f.land = f.pos(f.tl); f.crossed = !(f.tz > this.now && f.tz < f.tl); f.speed = f.v0.length(); this.contact = null; this.rally++; this.reactT = kind === 'spike' ? this.now + .19 : 0; this.lastP = p; const to = f.crossed ? this.side : 1 - this.side; this.toSide = to; f.in = Math.abs(f.land.x) < 4.5 + BALL_R && Math.abs(f.land.z) < 9 + BALL_R && Math.sign(f.land.z) === this.sgn(to);
    if (kind === 'net') { this.planSave(); return; } if (!f.crossed) { const y = f.pos(f.tz).y; f.netY = y; if (y < NET + .04) { this.contact = null; return; } this.formation(to, this.isFastBall(f) ? 'def' : 'recv'); this.planFirst(to); } else if (this.touches === 1) { this.formation(to, 'atk'); this.planSecond(to); } else if (this.touches === 2) this.planThird(to);
  }
  isFastBall(f) { return f.kind === 'spike'; }
  // where a player must stand to play the ball at pos, facing dir
  stand(pos, yaw, d) { return [pos.x - Math.sin(yaw) * d, pos.z - Math.cos(yaw) * d]; }
  candidates(t, tc, pos, skip = []) { const L = tc - this.now; return this.court[t].filter(p => !skip.includes(p) && p.dizzy < this.now + .2 && !(p.jump && this.now < p.jump.t0 + p.jump.d)).map(p => { const d = Math.hypot(p.x - pos.x, p.z - pos.z); return { p, d, need: d / p.spd, ok: d < p.spd * Math.max(0, L - .12) + 1.5 }; }); }
  planFirst(t) {
    const f = this.f; let tc = f.tY(.88), pos = f.pos(tc); if (!(tc > this.now)) return; const isU = c => !!c.p.ctl; const out = !f.in, far = Math.max(Math.abs(f.land.x) - 4.5, Math.abs(f.land.z) - 9);
    const cs = this.candidates(t, tc, pos, f.kind === 'spike' && this.blockers ? this.blockers : []); cs.forEach(c => { c.cost = c.d + (c.p.info.pos === 'L' ? -.8 : 0) + (c.p.info.pos === 'S' ? 1.6 : 0) + (this.isFront(c.p) && pos.z * this.sgn(t) > 4.5 ? 1 : 0) + (isU(c) ? -.7 : 0); }); cs.sort((a, b) => a.cost - b.cost); const c = cs[0]; if (!c) return; const k = this.cfg.skill[t];
    const sky = f.serve === 'sky'; this.contact = { T: tc, p: c.p, kind: 'dig', pos, d: c.d, out, sky }; if (sky && !out) this.lookers(t, c.p, pos, tc); if (out && far > .25 && !isU(c)) { const judge = rnd() < .45 + k * .45 + Math.min(.3, far * .2); if (judge) { this.contact.leave = true; this.on('leave', c.p); } }
    if (out && isU(c)) this.contact.uOut = far; if (!isU(c) && !this.contact.leave && cs[1] && !isU(cs[1]) && cs[1].d - c.d < .9 && Math.abs(cs[1].p.z - c.p.z) < 2 && f.kind !== 'spike' && rnd() < (sky ? .10 : .05) + .10 * (1 - k)) { this.contact.clash = cs[1].p; this.on('mine', [c.p, cs[1].p]); this.route(cs[1].p, pos, .7); }
    this.route(c.p, pos, .46); if (isU(c)) this.on('yours', this.contact);
  }
  /** Staring at a sky ball: team mates drift under it with their heads up and get in the way */
  lookers(t, p, pos, T) { const L = this.court[t].filter(q => q !== p && !q.ctl && q.dizzy < this.now).sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z)); for (const q of L.slice(0, 2)) { if (rnd() > .75) continue; const a = Math.atan2(q.x - pos.x, q.z - pos.z) + gauss() * .5, r = rnd(.45, .95); q.gaze = T + .15; this.go(q, clamp(pos.x + Math.sin(a) * r, -4.4, 4.4), pos.z + Math.cos(a) * r, null); q.an.setIdle(P.gaze, .3); } }
  route(p, pos, d) { const o = this.f.p0, yaw = Math.atan2(o.x - pos.x, o.z - pos.z); const [x, z] = this.stand(pos, yaw, d); this.go(p, x, z, yaw); }
  planSecond(t) {
    const f = this.f, s = this.sgn(t); const st = this.court[t].find(p => p.info.pos === 'S'); let tc = f.tY(2.02), pos = f.pos(tc); const L = tc - this.now; let p = st, c = this.candidates(t, tc, pos, [this.lastP]); let k = c.find(q => q.p === st); if (!k || !k.ok) { c.sort((a, b) => a.need - b.need - (a.p.ctl ? .15 : 0)); k = c[0]; } if (!k) return; p = k.p;
    let kind = 'set'; if (k.d > p.spd * Math.max(0, L - .1) || !(tc > this.now + .3)) { tc = f.tY(.88); pos = f.pos(tc); kind = 'dig2'; if (!(tc > this.now)) return; } const yaw = p.info.pos === 'S' && kind === 'set' ? Math.atan2(-s * 2.6, -s * .9) : Math.atan2(-pos.x * .6, -s * 2); this.contact = { T: tc, p, kind, pos, d: k.d }; const [x, z] = this.stand(pos, yaw, kind === 'set' ? .16 : .46); this.go(p, x, z, yaw); this.attackers = this.court[t].filter(q => q !== p && !(q.info.pos === 'L') && (this.isFront(q) || ['OH', 'OPP'].includes(q.info.pos))); if (p.ctl) this.on('yours', this.contact);
  }
  atkSpot(t, p) { const s = this.sgn(t); if (!this.isFront(p)) return { x: .2, z: 2.9, h: 4.3, name: 'belakang' }; const r = p.info.pos; if (r === 'MB') return { x: -.3, z: .85, h: 3.55, name: 'tengah' }; const right = r === 'OPP' || r === 'S' || (r === 'OH' && this.court[t].some(q => q !== p && this.isFront(q) && q.info.pos === 'OH' && q.slot > p.slot)); return right ? { x: 3.6, z: .85, h: 4.7, name: 'kanan' } : { x: -3.7, z: .85, h: 4.9, name: 'kiri' }; }
  doSet(p, q) {
    const t = p.team, s = this.sgn(t); let a = null; const A = this.attackers.filter(x => x !== p); const ap = x => { const l = Math.hypot(x.x - this.atkSpot(t, x).x * s, x.z - this.atkSpot(t, x).z * s); return l; }; if (p.ctl && p.ctl.setPick && A.includes(p.ctl.setPick)) a = p.ctl.setPick; else { const w = A.map(x => (x.ctl ? 2.6 : 1) * (this.isFront(x) ? 1 : .3) * (x.info.pos === 'MB' ? (q > .7 ? .9 : .1) : 1) * (1 + (x.info.atk || .5))); let r = rnd(w.reduce((m, n) => m + n, 0)), i = 0; while (i < A.length - 1 && (r -= w[i]) > 0) i++; a = A[i]; }
    if (!a) return this.free(p, .6); const sp = this.atkSpot(t, a), y = a.reach + (a.ctl ? .58 : .42); const tgt = this.W(t, sp.x + gauss() * (1 - q) * .8, Math.max(.45, sp.z + gauss() * (1 - q) * .7), y); this.touches = 2; this.side = t; const h = Math.max(y + .35, sp.h + (1 - q) * .8); const f = Flight.apex(this.ball.p, tgt, h, this.now, { spin: 2 }); this.atk = a; this.launch(f, p, 'set'); this.on('set', { p, to: a, q });
  }
  planThird(t) {
    const f = this.f; if (f.kind === 'set' && this.atk && this.atk !== this.lastP) { const a = this.atk, y = a.reach + .42, tc = f.tY(y), pos = f.pos(tc); if (tc - this.now > .45) { const s = this.sgn(t), ang = clamp(pos.x * s * .12, -.45, .45), yaw = Math.atan2(-s * ang, -s); const style = rnd() < .11 && !a.ctl ? C.tip : pick(C.smash); this.contact = { T: tc, p: a, kind: 'spike', pos, style, yaw }; const [x, z] = this.stand(pos, yaw, .32); this.contact.sx = x; this.contact.sz = z; const back = this.stand(pos, yaw, 3.1); this.contact.bx = back[0]; this.contact.bz = Math.abs(back[1]) < 8 ? back[1] : 8 * s; this.go(a, this.contact.bx, this.contact.bz, null); for (const q of this.court[t]) if (q !== a) { const cz = clamp(q.tz * s, pos.z * s, 4.6) * s; if (Math.abs(q.tx - x) < 2 && Math.abs(q.tz - cz) < 1.6) { let side = Math.sign(q.x - x || 1); if (Math.abs(x + side * 2.1) > 4.4) side = -side; q.tx = x + side * 2.1; } } this.planBlock(1 - t, pos, tc); if (a.ctl) { a.ctl.aim.copy(this.bestSpot(1 - t)); this.contact.aim = a.ctl.aim.clone(); this.on('yours', this.contact); } return; } }
    const tc = f.tY(.88), pos = f.pos(tc); if (!(tc > this.now)) return; const c = this.candidates(t, tc, pos, [this.lastP]).sort((a, b) => a.need - b.need - (a.p.ctl ? .1 : 0))[0]; if (!c) return; this.contact = { T: tc, p: c.p, kind: 'over', pos, d: c.d }; this.route(c.p, pos, .46); c.p.face = this.netYaw(t); if (c.p.ctl) this.on('yours', this.contact);
  }
  planSave() { const f = this.f, t = this.side; if (this.touches >= 3 || this.touches === 0) return; const tc = f.tY(.5), pos = f.pos(tc); const c = this.candidates(t, tc, pos, [this.lastP]).filter(c => c.d < 1.9).sort((a, b) => a.d - b.d)[0]; if (c && rnd() < .5) { this.contact = { T: tc, p: c.p, kind: this.touches === 2 ? 'over' : 'dig2', pos, d: c.d }; this.route(c.p, pos, .4); if (c.p.ctl) this.on('yours', this.contact); } }
  planBlock(t, pos, T) {
    const fr = this.court[t].filter(p => this.isFront(p)).sort((a, b) => Math.abs(a.x - pos.x) - Math.abs(b.x - pos.x)), s = this.sgn(t), k = this.cfg.skill[t]; this.blockers = []; const n = Math.abs(pos.z) > 2 ? 1 : 2; fr.slice(0, n).forEach((p, i) => { const x = clamp(pos.x + (i ? Math.sign(p.x - fr[0].x || 1) * .72 : 0), -4.2, 4.2); this.go(p, x, .42 * s, this.netYaw(t)); const J = T - .20 + (p.ctl ? 0 : gauss() * .06 * (1.3 - k)); if (p.ctl) { p.ctl.uBlock = { T, x, t0: T - .24 }; this.on('blockHint', p.ctl.uBlock); } else p.blockAt = J; this.blockers.push(p); });
  }
  bestSpot(t) { let best = null, bs = -1; for (let i = 0; i < 14; i++) { const q = this.W(t, rnd(-4, 4), rnd(3.2, 8.5)); let d = 9; for (const p of this.court[t]) d = Math.min(d, Math.hypot(p.x - q.x, p.z - q.z)); d += rnd(1.4); if (d > bs) { bs = d; best = q; } } return best; }
  // ---------- ball contacts ----------
  pass(p, q, first) {
    const t = p.team, s = this.sgn(t); this.touches = first ? 1 : this.touches + 1; this.side = t; this.lastTeam = t; const e = 1 - q; const tgt = this.W(t, .7 + gauss() * e * 3.0, clamp(1.25 + Math.abs(gauss()) * e * 4.2, .8, 8), 2.02); const f = Flight.apex(this.ball.p, tgt, 3.9 + rnd(.7) + e * 1.1, this.now, { spin: 4 }); this.launch(f, p, 'pass');
  }
  /** A ball dropping from 5-12 m hits hard: arms that do not hold firm send it anywhere */
  popChance(p, c, q) { const H = clamp((this.f.apex - 5) / 7, 0, 1); if (p.ctl) return c.hold === undefined ? .75 : clamp(1.02 - c.hold, .04, .9) * (.7 + .3 * H); return clamp(.40 + .22 * H - this.cfg.skill[p.team] * .22 - (p.info.pos === 'L' ? .10 : 0) - (q - .6) * .3 + (this.f.apex > 20 ? .12 : 0), .05, .7); }
  ricochet(p, k) { const t = p.team, s = this.sgn(t), a = rnd(6.283), r = rnd(1.6, 3.2 + (1 - clamp(k, 0, 1)) * 3.4); this.touches = 1; this.side = t; this.lastTeam = t; const tgt = V(clamp(p.x + Math.cos(a) * r, -7, 7), BALL_R, s * clamp(p.z * s + Math.sin(a) * r, -3, 12)); const f = Flight.apex(this.ball.p, tgt, 3.2 + rnd(2.6), this.now, { spin: 22 }); f.pop = 1; p.push = { x: -Math.cos(a) * 1.3, z: -Math.sin(a) * 1.3, until: this.now + .16 }; this.on('pop', { p, f }); this.launch(f, p, 'pass'); }
  shank(p) { const t = p.team, s = this.sgn(t); this.touches = Math.min(3, this.touches + 1); this.side = t; this.lastTeam = t; const a = rnd(6.28), r = rnd(3, 6.5); const tgt = V(p.x + Math.cos(a) * r, BALL_R, p.z + Math.abs(Math.sin(a)) * r * s); this.launch(Flight.apex(this.ball.p, tgt, 3 + rnd(2.4), this.now, { spin: 15 }), p, 'pass'); }
  free(p, q) { const t = p.team; this.touches = 3; this.side = t; this.lastTeam = t; const tgt = this.W(1 - t, rnd(-3, 3), rnd(5, 8)); this.launch(Flight.apex(this.ball.p, tgt, 4.6 + rnd(1), this.now, { spin: 4 }), p, 'free'); }
  spike(p, st, q, aim, pow, sp) {
    const t = p.team, s = this.sgn(t); this.touches = 3; this.side = t; this.lastTeam = t; const p0 = this.ball.p.clone(); const tgt = aim.clone(); tgt.y = BALL_R; const e = (1 - q); tgt.x += gauss() * e * 1.3; tgt.z += -s * gauss() * e * 1.5; let f;
    if (st === C.tip) { tgt.copy(this.W(1 - t, clamp(p0.x * s * -1 + gauss() * 1.6, -4, 4), rnd(1.6, 3.2))); tgt.y = BALL_R; f = Flight.apex(p0, tgt, p0.y + .55, this.now, { spin: 2 }); this.launch(f, p, 'tip'); }
    else { const v = (17 + 9 * pow * q) * (p.ctl && p.jump ? 1 + clamp((p.jump.H - .66) / .29, 0, 1) * .18 : 1) * (st.pow || 1) * (sp ? 1.25 : 1); const side = st.curve ? 5 * (Math.random() < .5 ? 1 : -1) : 0; f = drive(p0, tgt, v, this.now, { g: 14.5, side, spin: 40, axis: V(-s, 0, 0) }, NET + .24, e > .72 && rnd() < .5); f.special = sp; f.style = st; this.launch(f, p, 'spike'); } this.on('spike', { p, st, q, f, special: sp });
  }
  crossing() {
    const f = this.f, y = f.netY, x = f.pos(f.tz).x; f.crossed = true; this.noBlocks(); const t = 1 - this.side;
    if (f.kind === 'spike' || (f.kind === 'tip')) { for (const p of this.blockers || []) { const j = p.jump; const up = j && this.now > j.t0 - .02 && this.now < j.t0 + j.d; const top = up ? p.reach + p.y + .10 : 0; if (up && Math.abs(p.x - x) < (p.ctl ? .55 : .42) && y < top) { const user = !!p.ctl; let pr = user ? .85 : (.14 + .24 * this.cfg.skill[t]) * (f.special ? .25 : 1) * (f.by?.ctl ? .75 : 1); if (rnd() < pr) return this.block(p, f); } } }
    if (y < NET - .02 || Math.abs(x) > 4.55 && f.kind === 'spike') { if (y > NET - 1.05 && Math.abs(x) < 4.75) { const v = f.vel(this.now); this.on('net', { x, y, v: v.length(), kind: f.kind, by: f.by }); this.ball.p.z = this.sgn(this.side) * .13; if (f.kind === 'serve' || this.touches >= 3) { this.launchNet(v); return; } this.launchNet(v); return; } }
    else if (y < NET + .13) { this.on('tape', { x, y }); const v = f.vel(this.now); const n = new Flight(this.ball.p, V(v.x * .35, 1.8, v.z * .22), this.now, { spin: 10 }); const kd = f.kind; const T = this.touches; this.launchTape(n, f.by); return; }
    this.touches = 0; this.lastX = f; this.on('cross', f);
  }
  launchNet(v) { const s = this.sgn(this.side), f = new Flight(this.ball.p, V(v.x * .12, -.4, s * (.5 + Math.abs(v.z) * .03)), this.now, { spin: 6 }); this.launch(f, this.lastP, 'net'); }
  launchTape(n, by) { this.launch(n, by, 'tape'); n.crossed = true; this.toSide = 1 - this.side; const t = this.toSide; n.in = Math.sign(n.land.z) === this.sgn(t) && Math.abs(n.land.x) < 4.6; this.touches = 0; const tc = n.tY(.6), pos = n.pos(tc); const c = this.candidates(t, tc, pos).sort((a, b) => a.d - b.d)[0]; if (c && c.ok) { this.contact = { T: tc, p: c.p, kind: 'dig', pos, d: c.d }; this.route(c.p, pos, .4); if (c.p.ctl) this.on('yours', this.contact); } }
  block(p, f) {
    const t = p.team, s = this.sgn(t), r = rnd(), v = f.vel(this.now), sk = p.ctl ? .5 : .28; this.ball.p.z = s * .12; this.lastTeam = t; this.on('block', { p, f, stuff: r < sk });
    if (r < sk) { this.side = t; this.touches = 0; const tgt = V(clamp(this.ball.p.x + gauss() * 1.2, -4.2, 4.2), BALL_R, -s * rnd(.9, 3.4)); const n = Flight.time(this.ball.p, tgt, rnd(.26, .42), this.now, { spin: 12 }); this.lastTeam = t; n.blockBy = p; this.ball.fly(n); this.stuff(n, p); }
    else { this.side = 1 - t; this.touches = 0; const out = r > .88; const tgt = out ? V(Math.sign(this.ball.p.x || 1) * rnd(5.2, 7), BALL_R, s * rnd(2, 6)) : V(clamp(this.ball.p.x + gauss() * 2, -4, 4), BALL_R, s * rnd(3, 7.5)); const n = Flight.apex(this.ball.p, tgt, 3.4 + rnd(1.6), this.now, { spin: 14 }); this.side = t; this.launch(n, p, 'soft'); n.crossed = true; this.toSide = t; this.lastTeam = t; n.in = !out; this.contact = null; this.planFirst(t); }
  }
  stuff(n, p) { n.kind = 'stuff'; this.f = n; n.by = p; n.tl = n.tY(BALL_R); n.land = n.pos(n.tl); n.crossed = true; n.tz = NaN; n.in = true; n.speed = n.v0.length(); const t = 1 - p.team; this.toSide = t; this.side = t; this.touches = 0; this.contact = null; this.lastP = p; const tc = n.tY(.35), pos = n.pos(tc), c = this.candidates(t, tc, pos, [this.atk]).sort((a, b) => a.d - b.d)[0]; if (c && c.d < 1.7 && rnd() < .28) { this.contact = { T: tc, p: c.p, kind: 'dig', pos, d: c.d, cover: 1 }; this.route(c.p, pos, .4); if (c.p.ctl) this.on('yours', this.contact); } }
  // ---------- resolve AI + user touches ----------
  digQuality(p, c) { const now = this.now, f = this.f, k = this.cfg.skill[p.team], sp = f.vel(this.now).length(); let q = .66 + k * .42 + (p.info.def || .5) * .28 - Math.max(0, sp - 9) * (f.kind === 'spike' ? .056 : .040) - Math.max(0, c.d - 1.5) * .06 - (f.wob ? f.wob * .55 : 0) - (f.special ? .3 : 0) + gauss() * .17; if (c.sky) q -= Math.max(0, f.apex - 6) * .022 + (p.woo || 0) * .12 + (now - (p.bumpT ?? -9) < .8 ? .2 : 0); if (p.info.pos === 'L') q += .10; return q - Math.max(0, this.rally - 9) * .018; }
  resolve() {
    const c = this.contact, p = c.p, u = !!p.ctl, f0 = this.f; const reachD = Math.hypot(p.x - c.pos.x, p.z - c.pos.z); this.contact = null; if (c.leave) return;
    if (c.clash) { this.on('clash', [p, c.clash]); return; }
    let q; if (u) { q = c.q ?? -1; if (reachD > 2.3 && c.kind !== 'spike') q = -1; if (q < 0) { if (c.kind === 'spike') { this.missed(c); return; } if (reachD < 1.0 && c.kind !== 'set' && this.assist(p) < 1 && rnd() < .5) { this.faceHit(p); return; } this.on('miss', { p, c }); return; } }
    else if (c.kind === 'spike') { q = clamp(.62 + this.cfg.skill[p.team] * .32 + gauss() * .17, .2, 1); if (!(p.jump && this.now < p.jump.t0 + p.jump.d)) { this.missed(c); return; } if (rnd() < .025) { this.on('whiff', p); p.clip(C.whiff, { at: .46, fade: .05 }); p.dizzy = this.now + 1.2; return; } }
    else { q = this.digQuality(p, c); if (reachD > (c.dive ? 1.25 : f0.kind === 'spike' ? .85 : 1.5)) { this.on('miss', { p, c }); return; } if (c.kind !== 'dig') q = clamp(q + .25, .35, 1); }
    if (c.kind === 'spike') { const sp = u && p.ctl.spirit >= 1; if (sp) p.ctl.spirit = 0; const aim = u ? p.ctl.aim : this.bestSpot(1 - p.team); if (!u && rnd() < .07 * (1.4 - this.cfg.skill[p.team])) aim.z *= 1.22; this.spike(p, c.style, q, aim, u ? .55 + .45 * q : .4 + .6 * this.cfg.skill[p.team], sp); return; }
    if (c.kind === 'set') { this.on('touch', { p, kind: 'set', q }); this.doSet(p, clamp(q, .2, 1)); return; }
    if (c.kind === 'over') { this.on('touch', { p, kind: 'bump', q }); this.free(p, q); return; }
    if (c.sky && rnd() < this.popChance(p, c, q)) { this.on('touch', { p, kind: 'bump', q: Math.max(.2, q) }); this.ricochet(p, c.hold ?? q); return; }
    if (q < .16) { if (rnd() < .42 && reachD < 1.4) return this.faceHit(p); this.on('touch', { p, kind: 'bump', q: 0 }); this.shank(p); return; }
    this.on('touch', { p, kind: 'bump', q, dive: c.dive }); if (c.kind === 'dig') { p.st.dig++; this.pass(p, clamp(q, .1, 1), true); } else { this.touches++; this.side = p.team; const s = this.sgn(p.team); const at = this.attackers?.filter(a => a !== p && this.isFront(a)) || []; const hu = at.filter(a => a.ctl), a = hu.length && rnd() < .5 ? pick(hu) : pick(at.length ? at : this.court[p.team].filter(a => a !== p)); this.atk = a; const sp = this.atkSpot(p.team, a), tgt = this.W(p.team, sp.x + gauss() * .6, 1.2 + rnd(.8), a.reach + .42); const f = Flight.apex(this.ball.p, tgt, 5.6, this.now, { spin: 4 }); this.launch(f, p, 'set'); }
  }
  missed(c) { // attacker never got there: somebody else bumps it over
    const f = this.f, t = c.p.team; this.on('late', c.p); const tc = f.tY(.88), pos = f.pos(tc); if (!(tc > this.now + .1)) return; const k = this.candidates(t, tc, pos, [this.lastP]).filter(x => x.d < 4).sort((a, b) => a.need - b.need)[0]; if (!k) return; this.contact = { T: tc, p: k.p, kind: 'over', pos, d: k.d }; this.route(k.p, pos, .46); if (k.p.ctl) this.on('yours', this.contact);
  }
  faceHit(p) { const t = p.team, s = this.sgn(t); this.ball.p.set(p.x, p.h * .93, p.z); p.clip(C.faceHit, { at: .04, fade: .04 }); p.dizzy = this.now + 1.5; this.touches = Math.min(3, this.touches + 1); this.side = t; this.lastTeam = t; this.on('face', p); const tgt = this.W(t, rnd(-2.5, 2.5), rnd(2, 5), BALL_R); const last = this.touches >= 3; if (last) tgt.z *= -1; this.launch(Flight.apex(this.ball.p, tgt, 4.6, this.now, { spin: 18 }), p, last ? 'free' : 'pass'); }
  // ---------- user buttons ----------
  /** how firm the arms are for a falling sky ball: hold the button at least .4 s, but not so long that they tire */
  firm(p = this.user) { const t = p.ctl.holdT; if (t === null) return 0; const h = this.now - t; return h < .4 ? .3 + h * 1.6 : h < 1.7 ? 1 : Math.max(.55, 1 - (h - 1.7) * .5); }
  release(u = this.user) { const c = this.contact, k = u.ctl; if (k.holdT !== null && c && c.sky && c.p === u && c.T - this.now > .05) { c.armed = false; this.on('letgo', u); } k.holdT = null; }
  /** shove a team mate out of the way; takes over the ball when it was theirs */
  shove(u = this.user, o = null) {
    if (this.state !== 'rally' || u.jump || this.now < u.busy) return false; o ||= this.court[u.team].filter(p => p !== u && !p.jump && !(p.dizzy > this.now)).map(p => ({ p, d: Math.hypot(p.x - u.x, p.z - u.z) })).filter(q => q.d < 1.5).sort((a, b) => a.d - b.d)[0]?.p; if (!o) return false; const c = this.contact;
    const dx = o.x - u.x, dz = o.z - u.z, d = Math.hypot(dx, dz) || 1; u.yaw = Math.atan2(dx, dz); u.yv = 0; u.clip(C.push, { fade: .06 }); u.busy = this.now + .26; this.knock(o, dx / d, dz / d, 4.4); this.on('push', [u, o]);
    if (u.ctl && c && c.p === o && !o.ctl && c.kind !== 'spike' && this.lastP !== u && c.T - this.now > .3) { c.p = u; c.q = undefined; c.leave = c.clash = false; c.d = Math.hypot(u.x - c.pos.x, u.z - c.pos.z); if (c.kind === 'set') { c.kind = 'dig2'; } this.route(u, c.pos, .46); this.on('yours', c); } return true;
  }
  knock(p, nx, nz, v) { p.push = { x: nx * v, z: nz * v, until: this.now + .30 }; p.bumpT = this.now; p.gaze = 0; if (!p.ctl) { p.clip(C.stagger, { fade: .07 }); p.busy = this.now + .75; } p.tx = clamp(p.x + nx * 1.5, -6, 6); p.tz = p.z + nz * 1.5; }
  /** at: match time the person saw when pressing. On a phone across the wifi that is a moment ago. */
  press(u = this.user, at = this.now) {
    if (this.state === 'toss' && this.srv?.man && this.srv.p === u) return this.jumpServe(u, clamp(at, this.now - .45, this.now));
    const c = this.contact; at = clamp(at, this.now - .45, this.now); if (this.state === 'rally' || this.state === 'toss') u.ctl.holdT = at; if (this.state !== 'rally') return; const air = u.jump && this.now < u.jump.t0 + u.jump.d && this.now > u.jump.t0;
    if (c && c.p === u) {
      const dt = at - c.T; if (c.kind === 'spike') { if (!u.jump) return this.userJump(c, u); if (this.now < u.jump.t0 + .05) return; c.q = this.timing(dt, .09, .2, u); if (dt > -.13) { c.T = this.now; } return; }
      if (c.sky) { c.armed = true; return; } if (dt < -.55) { this.on('early', u); return; } c.q = this.timing(dt, .10, .26, u); c.armed = true; return;
    }
    if (c && c.p.team === u.team && !c.p.ctl && c.kind !== 'spike' && c.T - this.now < .6 && Math.hypot(u.x - c.pos.x, u.z - c.pos.z) < 1.3 && this.lastP !== u) { const o = c.p; c.p = u; c.q = c.sky ? undefined : .6; c.armed = true; o.tx = o.x; o.tz = o.z; this.on('steal', o); return; }
    if (u.ctl.uBlock || this.isFront(u) && this.f?.serve !== 'sky') this.userJump(null, u);
  }
  timing(dt, a, b, u) { const e = Math.abs(dt); const q = e < a ? 1 : e < b ? .78 : e < .4 ? .48 : .25; this.on('timing', { q, dt, u }); return q; }
  userJump(c, u = this.user) {
    if (u.jump || this.now < u.busy) return; if (c === undefined) c = this.contact && this.contact.p === u ? this.contact : null;
    if (c && c.kind === 'spike') { const lead = c.T - this.now; const t0 = this.now + clamp(lead - .32, .02, .55); if (lead > 1.1) { this.on('early', u); return; } this.startSpike(u, c, t0); return; }
    if (this.state === 'rally' || this.state === 'toss') { u.clip(C.block, { fade: .06 }); u.jump = { t0: this.now + .10, H: .55, d: .62 }; this.on('jump', u); if (!this.blockers) this.blockers = []; if (!this.blockers.includes(u)) this.blockers.push(u); }
  }
  startSpike(p, c, t0) { c.started = true; const at = Math.max(0, c.style.jump - (t0 - this.now)); p.clip(c.style, { at, fade: .08 }); p.jump = { t0, H: .66, d: .72, spin: c.style.spin, grow: p.ctl ? 1 : 0 }; const rate = (c.style.contact - c.style.jump) / Math.max(.12, c.T - t0); this.fixRate = { p, r: clamp(rate, .5, 1.6), t0 }; this.on('jump', p); }
  // ---------- end of rally ----------
  dead(team, why, hero, goat) {
    if (this.state !== 'rally') return; this.state = 'dead'; this.stateT = 0; this.contact = null; this.noBlocks(); this.score[team]++; this.streak[team]++; this.streak[1 - team] = 0; if (hero) { hero.st.pts++; if (why === 'ace') hero.st.ace++; if (why === 'block') hero.st.blk++; } if (goat) goat.st.err++;
    const side = this.serving !== team; if (side) { this.serving = team; this.rotate(team); } const a = this.score[0], b = this.score[1], to = this.cfg.to; const win = Math.max(a, b) >= to && Math.abs(a - b) >= 2 || Math.max(a, b) >= to + 6; this.over = win ? (a > b ? 0 : 1) : null; for (const p of this.players) { p.tx = p.x; p.tz = p.z; p.blockAt = null; }
    this.on('point', { team, why, hero, goat, over: this.over, rally: this.rally, f: this.f });
  }
  floor() {
    const f = this.f; const v = f.vel(this.now); this.on('floor', { p: this.ball.p.clone(), v: v.length(), in: f.in, f }); this.ball.loose(V(v.x * .7, -v.y * .55, v.z * .7)); const L = this.lastTeam, by = f.by, X = this.lastX;
    if (X && f.kind !== 'stuff' && f.kind !== 'soft' && this.touches === 1 && L !== X.by.team && (X.kind === 'spike' || X.kind === 'serve') && (f.kind === 'pass' || f.kind === 'net')) return this.dead(X.by.team, X.kind === 'spike' ? 'kill' : 'ace', X.by, by);
    if (f.kind === 'net') return this.dead(1 - L, by === this.lastP && this.rally <= 2 ? 'servisNet' : 'net', null, by); if (f.kind === 'stuff') return this.dead(f.blockBy.team, 'block', f.blockBy, null);
    if (f.in) { const t = this.toSide; if (t === L) return this.dead(1 - t, 'drop', this.lastAtk || null, by); return this.dead(L, f.kind === 'serve' ? 'ace' : f.kind === 'spike' ? 'kill' : f.kind === 'tip' ? 'tip' : 'drop', by, null); }
    if (f.kind === 'soft') return this.dead(1 - L, 'blockout', this.atk, null); if (f.kind === 'pass' && this.toSide === L) return this.dead(1 - L, 'shank', this.lastAtk, by); return this.dead(1 - L, f.kind === 'serve' ? 'servisOut' : 'out', null, by);
  }
  // ---------- per frame ----------
  update(dt, input) {
    this.now += dt; this.dt = dt; this.stateT += dt; const now = this.now, b = this.ball; if (this.state === 'toss') this.updateToss(); b.update(now, dt, v => this.on('bounce', v)); this.gazeUp(dt);
    if ((this.state === 'pre' || this.state === 'aim') && this.server) { b.hold(this.handBall(this.server, V())); }
    if (this.state === 'rally') { const f = this.f; if (!f.crossed && now >= f.tz) this.crossing(); this.drivers(); const c = this.contact; const u = c && c.p.ctl ? c.p : null; if (u && c.sky && c.q === undefined && now >= c.T && u.ctl.holdT !== null) { c.hold = this.firm(u); c.q = .35 + .6 * c.hold - (u.woo || 0) * .1; this.on('timing', { q: c.hold > .85 ? 1 : c.hold > .65 ? .78 : .48, dt: -1, hold: 1, u }); } if (c && now >= c.T && this.contact === c) { if (u && c.q === undefined && now < c.T + (c.sky ? .03 : .15) + u.ctl.lag) { } else { if (u && c.q === undefined) { const a = this.assist(u), d = Math.hypot(u.x - c.pos.x, u.z - c.pos.z); if (c.kind !== 'spike' && a > 0 && d < 1.2 && !(c.uOut > .1)) { c.q = a > 1 ? .62 : .36; if (c.sky && a > 1) c.hold = .7; } else if (c.kind === 'spike' && a > 1 && u.jump) c.q = .5; } if (c.kind === 'spike' || !this.isLate(c)) this.resolve(); else { this.contact = null; this.on('miss', { p: c.p, c }); } } } if (this.state === 'rally' && this.f.crossed && now >= this.f.tl) this.floor(); else if (this.state === 'rally' && !this.f.crossed && now >= this.f.tl) this.floor(); }
    this.user.ctl.inp = input; for (const p of this.players) this.move(p, dt, p.ctl ? p.ctl.inp : null); this.separate(dt);
  }
  isLate(c) { return false; }
  drivers() {
    const now = this.now, c = this.contact; if (c) {
      const p = c.p, u = !!p.ctl, L = c.T - now; if (c.kind === 'spike') { // approach run
        const run = .32 + 3.0 / p.spd; if (!c.started) { if (L < run + .12) this.go(p, c.sx, c.sz, c.yaw); if (!u && L < .32) this.startSpike(p, c, now + .02); if (u && this.assist(p) > 1 && L < .32 && !p.jump) this.startSpike(p, c, now + .02); }
        if (c.started && p.jump) { const k = clamp(1 - L / .4, 0, 1); p.x += (c.sx - p.x) * k * .12; p.z += (c.sz - p.z) * k * .12; }
      } else if (!c.started && !c.leave) { if (c.sky && !u && !c.shoved && L > .45) { const o = this.court[p.team].find(q => q !== p && !q.ctl && q.gaze && Math.hypot(q.x - p.x, q.z - p.z) < 1.05); if (o) { c.shoved = 1; if (rnd() < .5) { this.shove(p, o); p.busy = now + .24; } } } const d = Math.hypot(p.x - p.tx, p.z - p.tz), clip = c.kind === 'set' ? C.set : C.bump; const dive = !c.clash && c.kind !== 'set' && d > .95 && L < .40; if (dive && (!u || c.armed || this.assist(p) > 0)) { c.started = c.dive = true; p.clip(C.dive, { fade: .08 }); p.busy = now + 1.05; const a = Math.atan2(c.pos.x - p.x, c.pos.z - p.z); p.yaw = a; p.face = a; const D = Math.hypot(c.pos.x - p.x, c.pos.z - p.z); p.dv = { x: Math.sin(a) * clamp((D - .9) / .34, 0, 3.6), z: Math.cos(a) * clamp((D - .9) / .34, 0, 3.6), until: now + .36 }; this.on('dive', p); } else if (L <= clip.contact && d <= .9 && (!u || c.armed || this.assist(p) > 0)) { c.started = true; p.clip(clip, { at: Math.max(0, clip.contact - L), fade: .09 }); p.busy = now + .34; } }
    }
    for (const p of this.blockers || []) if (p.blockAt && now >= p.blockAt) { p.blockAt = null; if (!p.jump) { p.clip(C.block, { at: .06, fade: .06 }); p.jump = { t0: now + .04, H: .55, d: .62 }; this.on('jump', p); } }
  }
  /** heads tilted back at a high serve: dizziness builds up while it hangs, then fades */
  gazeUp(dt) { const f = this.f, up = this.state === 'rally' && f && f.serve === 'sky' && this.ball.p.y > 3.2; for (const p of this.players) { const on = up && p.team === this.toSide && p.in; p.woo = clamp((p.woo || 0) + (on ? dt * (p.info.pos === 'L' ? .34 : p.gaze ? .75 : .5) : -dt * .55), 0, 1); p.an.woo += (p.woo * (p.gaze ? 1 : .55) - p.an.woo) * Math.min(1, dt * 6); if (p.gaze && this.now > p.gaze) { p.gaze = 0; if (this.state === 'rally') { p.an.setIdle(P.ready, .25); const s = this.sgn(p.team); this.go(p, SLOT[Math.max(0, p.slot)][0] * s, SLOT[Math.max(0, p.slot)][1] * s, null); } } } }
  move(p, dt, inp) {
    const now = this.now; let gx = p.tx - p.x, gz = p.tz - p.z, d = Math.hypot(gx, gz), sp = p.spd * (this.state === 'rally' || this.state === 'toss' ? 1 : .62), wx = 0, wz = 0; const air = p.jump && now >= p.jump.t0, c0 = this.contact, brace = !!(p.ctl && c0 && c0.sky && c0.p === p && p.ctl.holdT !== null && !p.jump); p.an.brace += ((brace ? 1 : 0) - p.an.brace) * Math.min(1, dt * 10); if (brace !== !!p.braced) { p.braced = brace; if (this.state === 'rally') p.an.setIdle(brace ? P.brace : P.ready, .16); }
    const manual = inp && (inp.mx || inp.mz) && this.state !== 'aim' && this.state !== 'toss' && this.state !== 'pre' && !p.jump && now > p.busy && p.dizzy < now;
    if (manual) { const v = brace ? 2.2 : 5.3; wx = inp.mx * v; wz = inp.mz * v; p.manual = now; const s = this.sgn(p.team); if ((p.z + wz * dt) * s < .35) wz = 0; if (Math.abs(p.x + wx * dt) > 7.6) wx = 0; if (Math.abs(p.z + wz * dt) > 12.6) wz = 0; } else if (!(inp && this.assist(p) < 1 && this.state === 'rally') && !(inp && now - (p.manual || -9) < .5 && !(c0 && c0.p === p && c0.kind === 'spike'))) { if (d > .04) { const v = Math.min(sp * (brace ? .6 : p.gaze ? .75 : 1), d * 6.5); wx = gx / d * v; wz = gz / d * v; } }
    if (p.woo > .3 && this.state === 'rally' && !p.jump) { const k = (p.woo - .3) * (p.ctl ? 1.1 : .8), a = now * 2.6 + p.an.seed; wx += Math.sin(a) * k; wz += Math.cos(a * .8) * k * .6; } // unsteady legs
    if (p.dizzy > now || (now < p.busy && !p.dv) || this.state === 'toss' && p === this.server) wx = wz = 0; if (!manual && !p.dv && now < this.reactT && p.team === this.toSide && !p.jump) wx = wz = 0; if (p.dv) { if (now < p.dv.until) { wx = p.dv.x; wz = p.dv.z; } else p.dv = null; } if (p.push) { if (now < p.push.until) { wx = p.push.x; wz = p.push.z; } else p.push = null; }
    if (!(this.state === 'toss' && p === this.server)) {
      if (air) { wx = p.vx * .97; wz = p.vz * .97; if (p.jump.block !== undefined) wx = wz = 0; const k = Math.min(1, dt * 11); p.vx += (wx - p.vx) * k; p.vz += (wz - p.vz) * k; }
      else { const ex = wx - p.vx, ez = wz - p.vz, e = Math.hypot(ex, ez), A = dt * (p.dv || p.push ? 150 : 34), k = e > A ? A / e : 1; p.vx += ex * k; p.vz += ez * k; } // legs need a moment to push off and to brake
      p.x += p.vx * dt; p.z += p.vz * dt; } const s = this.sgn(p.team); if (p.in && p.z * s < .3) p.z = .3 * s;
    // facing: watch the ball, or run head-first over long distances
    const v = Math.hypot(p.vx, p.vz); let yaw; const b = this.ball.p; if (p.face !== null && p.face !== undefined && (d < 1.6 || this.state !== 'rally')) yaw = p.face; else if (v > 3.4 && d > 2 && !(inp && manual)) yaw = Math.atan2(p.vx, p.vz); else yaw = Math.atan2(b.x - p.x, b.z - p.z); if (this.state === 'rally' && p.in && Math.hypot(b.x - p.x, b.z - p.z) < .8 && (p.face === null || p.face === undefined)) yaw = this.netYaw(p.team); if (p.in && p !== this.server && (this.state === 'pre' || this.state === 'aim' || this.state === 'toss') && v < 2) yaw = this.netYaw(p.team);
    if (!air && !(now < p.busy && p.dv)) { let e = yaw - p.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); const w = 15; p.yv = (p.yv || 0) + (e * w * w - (p.yv || 0) * 2 * w) * Math.min(dt, .033); p.yv = clamp(p.yv, -13, 13); p.yaw += p.yv * dt; } else p.yv = 0;
    // vertical
    let y = 0, sy = 0; if (p.jump?.grow && p.ctl && p.ctl.holdT !== null && this.now > p.jump.t0 && this.now < p.jump.t0 + .22) p.jump.H = Math.min(.95, p.jump.H + this.dt * 2.2); if (p.jump) { const u = (now - p.jump.t0) / p.jump.d; if (u >= 1) { p.jump = null; this.on('land', p); } else if (u > 0) { y = 4 * p.jump.H * u * (1 - u); if (p.jump.spin) sy = p.jump.spin * THREE.MathUtils.smoothstep(u, .0, .62); } } p.y = y; p.an.airborne = y > .02;
    const r = p.av.root; r.position.set(p.x, y, p.z); r.rotation.y = p.yaw + sy; const cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), lv = this._lv ||= { x: 0, z: 0 }; lv.x = p.vx * cs - p.vz * sn; lv.z = p.vx * sn + p.vz * cs; if (air) lv.x = lv.z = 0;
    // hand IK towards the ball around the moment of contact
    let w = 0, T = b; const c = c0, cl = p.an.clip, both = (cl?.hands || 'both') === 'both', ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }; if (c && c.p === p && c.started) { const L = c.T - now; w = ease(1 - Math.abs(L) / (both ? .24 : .12)); T = L > .02 ? c.pos : b; } if (this.state === 'toss' && this.srv.p === p) { const L = this.srv.t0 + this.srv.c.contact - now; w = ease(1 - Math.abs(L) / .12); if (L > .02 && this.srv.cp) T = this.srv.cp; }
    const tu = p.touchT ? now - p.touchT : 9; if (tu < .2) { const k = .9 * ease(1 - tu / .2); if (k > w) { w = k; T = p.touchP; } }
    if (w > 0) { const hands = cl?.hands || 'both', q = p.ikP ||= { L: V(), R: V() }; p.an.ik = hands === 'both' ? { L: q.L, R: q.R } : hands === 'L' ? { L: q.L } : { R: q.R }; const set = cl === C.set; for (const [S, g] of [['L', 1], ['R', -1]]) { const off = set ? .10 : .055; q[S].set(T.x + cs * g * off, T.y - (set ? .05 : cl === C.bump ? .13 : .02), T.z - sn * g * off); const bk = cl === C.bump ? .10 : .14; q[S].x -= Math.sin(p.yaw) * bk; q[S].z -= Math.cos(p.yaw) * bk; } p.an.ikW = w * .92; } else { p.an.ik = null; p.an.ikW = 0; }
    p.an.look = p.lookAt || b; const lw = this.state === 'dead' || p.dizzy > now ? 0 : 1; p.an.lookW += (lw * (p.an.clip && p.an.clip.loop ? 0 : 1) - p.an.lookW) * Math.min(1, dt * 8); p.an.rate = this.fixRate && this.fixRate.p === p && p.jump && now >= this.fixRate.t0 && p.an.clip && p.an.ct < p.an.clip.contact ? this.fixRate.r : p.an.clip && p.an.clip.loop ? 1 : 1; p.an.update(dt, lv);
  }
  separate(dt) {
    const L = this.players, now = this.now, live = this.state === 'rally'; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.team !== b.team) continue; const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); if (d > .74 || d < .001) continue; const nx = dx / d, nz = dz / d, c = this.contact;
      // somebody was not looking: a real collision
      if (live && a.in && b.in && !a.jump && !b.jump && now - Math.max(a.bumpT ?? -9, b.bumpT ?? -9) > 1) { const cl = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz, wz = Math.max(a.woo || 0, b.woo || 0); if (cl > (wz > .35 ? 1.1 : (a.ctl && now - (a.manual || -9) < .2 || b.ctl && now - (b.manual || -9) < .2) ? 4 : 99) && !(a.dizzy > now) && !(b.dizzy > now)) { const o = c && c.p === a ? b : c && c.p === b ? a : a.ctl ? b : b.ctl ? a : (a.woo || 0) > (b.woo || 0) ? a : b, m = o === a ? b : a, g = o === a ? 1 : -1; this.bump(m, o, nx * g, nz * g, cl); } }
      if (d < .62) { const k = (.62 - d) * Math.min(1, dt * 12) / d, la = c?.p === a ? .15 : .5, lb = c?.p === b ? .15 : .5; a.x += dx * k * la; a.z += dz * k * la; b.x -= dx * k * lb; b.z -= dz * k * lb; }
    }
  }
  /** m runs into o: o is thrown aside (or falls over), m loses its footing for a moment */
  bump(m, o, nx, nz, v) { const c = this.contact, hard = !o.ctl && v > 2.6 && rnd() < .35; m.bumpT = this.now; this.knock(o, nx, nz, clamp(1.4 + v * .5, 1.8, 3.6)); m.vx *= .35; m.vz *= .35; if (!m.ctl && !(c && c.p === m)) { m.push = { x: -nx * 1.5, z: -nz * 1.5, until: this.now + .2 }; m.bumpT = this.now; m.clip(C.stagger, { fade: .07, at: .1 }); m.busy = this.now + .6; } if (hard) { o.clip(C.fall, { fade: .08 }); o.busy = o.dizzy = this.now + 2.1; } this.on('bump', { m, o, hard }); }
}
