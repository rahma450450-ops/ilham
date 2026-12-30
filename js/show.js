// Mesin pertunjukan: frame(t) menggambar film pada detik t. Tidak bergantung urutan, jadi bisa dilompat ke mana saja.
import * as THREE from 'three';
import { V, lerp, clamp, smooth } from './geo.js';
import { U } from './toon.js';
import { Stage } from './stage.js';
import { getSet, hasSet } from './sets.js';
import { CAST } from './cast.js';
import { Chara } from './chara.js';
import { Clips, Actor, hash } from './rig.js';
import { Med, Wolf } from './monster.js';
import { FX } from './fx.js';
import { Prop, kain } from './props.js';
import { Overlay } from './overlay.js';
import { compile, find } from './film.js';
import { direct, warp, mouth, parseCam, solveCam, hashS } from './director.js';
const MON = { med: 1, wolf: 1 }, noise = (t, k) => Math.sin(t * 1.3 + k * 7.1) * .5 + Math.sin(t * 2.17 + k * 3.7) * .3 + Math.sin(t * 3.9 + k * 1.3) * .2;
const v0 = V(), v1 = V(), v2 = V(), c0 = new THREE.Color();
export class Show {
  constructor(cv3, cv2, { base = './', q = 1, shadow = 2048, samples = 4 } = {}) { this.base = base; this.q = q; this.st = new Stage(cv3, { shadow, samples }); this.ov = new Overlay(cv2); this.fx = new FX(this.st.scene); this.ch = new Map(); this.mon = {}; this.props = []; this.last = -99; this.heads = {};  }
  async load(step = () => {}) {
    const f = [['400', 'bangers-latin-400-normal', 'Bangers'], ['500', 'kanit-latin-500-normal'], ['600', 'kanit-latin-600-normal'], ['800', 'kanit-latin-800-normal']] ; await Promise.all(f.map(async ([w, n, fam = 'Kanit']) => { try { const b = await (await fetch(`${this.base}fonts/${n}.woff2`)).arrayBuffer(); document.fonts.add(await new FontFace(fam, b, { weight: w }).load()); } catch { /* huruf bawaan perangkat dipakai */ } })); step(.1);
    const [voice] = await Promise.all([fetch(this.base + 'data/suara.json').then(r => r.json()), Clips.load(this.base + 'anim/')]); this.voice = voice; this.film = compile(voice); step(.4); return this.film;
  }
  size(w, h, dpr2 = 1, w2 = w, h2 = h) { this.st.size(w, h); this.ov.size(w2, h2, dpr2); }
  // ---- aset ----
  need(S) { const id = new Set(); for (const k of Object.keys(S.cast)) id.add(k); for (const sh of S.shots) for (const k of Object.keys(sh.o.do ?? {})) id.add(k); for (const k of Object.keys(S.mon ?? {})) id.add(k); return [...id]; }
  chara(id, S) { if (MON[id]) { const k = id + (S.mon?.[id]?.hantu ? 'h' : ''); return this.mon[k] ??= id === 'med' ? new Med() : new Wolf(!!S.mon[id].hantu); } let a = this.ch.get(id); if (!a) { if (!CAST[id]) throw new Error('tokoh tidak ada: ' + id); a = new Actor(new Chara(id, CAST[id], this.q)); this.ch.set(id, a); } return a; }
  // Bangun aset satu bab sedikit demi sedikit, lalu "panaskan" tiap adegan (kompilasi shader + unggah geometri) sebelum tampil.
  *prepare(E) {
    for (const S of E.scenes) { if (!hasSet(S.set)) { getSet(S.set); yield S.set; } for (const id of this.need(S)) { const had = MON[id] ? this.mon[id + (S.mon?.[id]?.hantu ? 'h' : '')] : this.ch.has(id); if (!had) { this.chara(id, S); yield id; } } }
    for (const S of E.scenes) { this.warm = true; try { this.frame(S.shots[0].t0 + .02); } finally { this.warm = false; } this.last = -99; yield 'uji ' + S.set; }
  }
  enter(S) {
    if (this.S === S) return; if (this.S) for (const a of Object.values(this.A)) (a.c?.root ?? a.root).removeFromParent(); this.fx.clear(); for (const p of this.props) p.detach(); this.props = []; this.masks?.forEach(m => m.removeFromParent()); this.masks = []; this.S = S; this.A = {};
    if (!S.T) { direct(S); S.fx = []; for (const sh of S.shots) (sh.o.fx ?? []).forEach(([name, at, o], i) => S.fx.push({ k: sh.id + '_' + i, name, t0: sh.t0 + at, o, end: sh.t1, sEnd: S.t1, sh })); }
    const set = this.set = getSet(S.set); this.st.use(set); this.st.mood(S.mood, set); set.enter?.(S); for (const id of this.need(S)) { const a = this.A[id] = this.chara(id, S), r = a.c?.root ?? a.root; r.visible = false; this.st.scene.add(r); const T = S.T[id], ps = new Set(T.prop.map(x => x[1]).filter(Boolean)); a.held = {}; for (const n of ps) { const p = new Prop(n); p.attach(a, this.st.scene); a.held[n] = p; this.props.push(p); } if (T.kain) { const m = kain(a.c); this.masks.push(m); } }
    this.last = -99; this.shot = null; this.heads = {};
  }
  headApprox(id, t, o) { const T = this.S.T[id], p = T.posAt(t), a = this.A[id]; return o.set(p[0], p[1] + (id === 'med' ? 3.1 : id === 'wolf' ? 1.3 : a.c.eyeY), p[2]); }
  target(v, t) { if (!v) return null; if (Array.isArray(v)) return v0.set(...v).clone(); if (v === 'cam') return this.st.cam.position.clone(); if (this.A[v]) return this.heads[v]?.clone() ?? this.headApprox(v, t, V()); return null; }
  pose(sh, t, dt, cut) { // t sudah dilambatkan bila shot "slow"
    const S = this.S, T = S.T, look = {}; for (const id in this.A) { const tr = T[id]; look[id] = tr.at(tr.look, t)[1]; }
    const heads = {}; for (const id in this.A) {
      const a = this.A[id], tr = T[id], hid = tr.at(tr.hide, t)[1], root = a.c?.root ?? a.root; let vis = !hid && !(sh.near?.has(id) && !this.shift); const acts = tr.acts, cur = acts[Math.max(0, acts.findLastIndex(x => x.t0 <= t))]; if (tr.mon && cur.n === 'hancur' && t - cur.t0 > .42) vis = false; root.visible = vis; if (!vis) { for (const p of Object.values(a.held)) p.o.visible = false; continue; }
      const p = tr.posAt(t); if (this.shift) p[0] += this.shift; const lk = look[id] && look[id] !== id ? this.target(look[id], t) : null, st = { pos: p, rot: tr.rotAt(t), acts, t, look: lk, cut };
      if (tr.mon) { if (sh.who === 'monster') st.jaw = mouth(sh, t, this.voice)?.jaw ?? 0; a.update(st, t, dt); }
      else {
        st.ex = tr.at(tr.ex, t)[1]; st.hurt = tr.at(tr.hurt, t)[1]; if (id === sh.who || (sh.who === 'hamhin' && (id === 'ham' || id === 'hin'))) { const m = mouth(sh, t, this.voice); if (m) { st.vis = m.vis; st.jaw = m.jaw; } }
        if (cur.n === 'terkapar') st.look = null; a.update(st, t, dt); const now = tr.at(tr.prop, t)[1]; for (const n in a.held) { const on = n === now; a.held[n].o.visible = on; if (a.held[n].o2) a.held[n].o2.visible = on; if (on) a.held[n].sync(); }
      }
      heads[id] = a.headPos(V());
    }
    if (sh.o.grab) { const [x, y] = sh.o.grab.map(i => this.A[i]), go = (a, b) => { const c = b.bonePos(3, V()), d = a.bonePos(3, V()).sub(c).setY(0).normalize(), s = V(-d.z, 0, d.x); return [['L', 1], ['R', -1]].map(([h, k]) => ({ h, p: c.clone().addScaledVector(d, .145).addScaledVector(s, .065 * k).add(v0.set(0, .07, 0)) })); }; const g1 = go(x, y), g2 = go(y, x); g2.forEach(q => q.p.y -= .06); x.c.setHands('kepal', 'kepal'); y.c.setHands('kepal', 'kepal'); x._reach(g1); y._reach(g2); }
    this.heads = heads; return heads;
  }
  camera(sh, t, x) {
    const o = sh.o, dur = sh.t1 - sh.t0, C = this.st.cam; let c = sh.cam;
    const f = clamp(x / dur), e = lerp(f, f * f * (3 - 2 * f), .6); let fov;
    if (c.obj) { const q = c.obj; v1.set(...q.p); v2.set(...q.l); if (q.p2) v1.lerp(v0.set(...q.p2), e); if (q.l2) v2.lerp(v0.set(...q.l2), e); fov = q.fov ?? 40; if (this.shift) { v1.x += this.shift; v2.x += this.shift; } }
    else { v1.copy(c.p); v2.copy(c.l); fov = c.fov; const id = c.lead; if (id) { const T = this.S.T[id], p = T.posAt(t), q = c.p0; v0.set(p[0] - q[0], (p[1] - q[1]) * .8, p[2] - q[2]); v1.add(v0); v2.add(v0); } const h = hashS(sh.id + 'k'), z = o.ex === 'teriak' ? .10 : .055; const k = h > .22 ? e * z : z * (1 - e); v1.lerp(v2, k); if (h > .7) { v0.subVectors(v2, v1).cross(C.up).normalize(); v1.addScaledVector(v0, (e - .5) * .10); } }
    const hh = c.obj ? .012 : .007; v1.x += noise(t, sh.id) * hh; v1.y += noise(t + 9, sh.id + 1) * hh; v2.x += noise(t + 3, sh.id + 2) * hh * .8; v2.y += noise(t + 5, sh.id + 3) * hh * .8;
    let roll = 0, amp = 0; for (const s of [o.shake, o.shake2]) if (s && x >= s[0] && x < s[0] + s[2]) { const u = (x - s[0]) / s[2]; amp += s[1] * (1 - u) ** 1.5; } if (amp) { const j = Math.floor(t * 30); const L = v1.distanceTo(v2), g = Math.min(2.2, .5 + L * .16); v1.x += (hash(j, 1) - .5) * amp * 1.6; v1.y += (hash(j, 2) - .5) * amp * 1.6; v2.x += (hash(j, 3) - .5) * amp * g * 1.8; v2.y += (hash(j, 4) - .5) * amp * g * 1.8; roll = (hash(j, 5) - .5) * amp * .35; }
    if (v1.y < .12) v1.y = .12; C.position.copy(v1); C.up.set(Math.sin(roll), Math.cos(roll), 0); C.lookAt(v2); C.up.set(0, 1, 0); if (C.fov !== fov) { C.fov = fov; } const gs = o.title === 'kredit1' ? -.2 : o.card === 'gigi' ? -.17 : ['kelas', 'kelas2', 'poin', 'medc', 'meteor'].includes(o.card) ? .15 : o.screen ? .17 : o.freeze ? .13 : o.tag ? .07 : 0; if (gs) C.setViewOffset(1600, 900, gs * 1600 * smooth(0, .5, x), 0, 1600, 900); else if (C.view) C.clearViewOffset(); C.updateProjectionMatrix(); C.updateMatrixWorld(); this.amp = amp; return v2;
  }
  frame(t, dt = null) {
    const F = this.film; t = clamp(t, 0, F.total - .001); const E = find(F.eps, t); this.E = E; const real = t; let intro = null; if (E.intro && t < E.intro.t1) { intro = E.intro; }
    const S = intro ? E.scenes[0] : find(E.scenes, t), sh = intro ? S.shots[0] : find(S.shots, t); this.enter(S);
    const x = intro ? 0 : t - sh.t0, o = sh.o, dur = sh.t1 - sh.t0; let tl = intro ? sh.t0 : warp(sh, t); if (o.freeze) tl = sh.t0 + Math.min(x, .22);
    const d = t - this.last, cont = d > 0 && d < .25 && this.shot === sh; dt ??= cont ? d : 0; const cut = !cont; this.last = t; U.time.value = tl % 1000 + (intro ? t - E.t0 : 0); this.shift = o.geser ? 5.2 - (t - sh.t0) * .74 : 0;
    if (cut && !sh.cam) { if (typeof o.cam === 'string') { const ts = warp(sh, sh.t0 + Math.min(.6, dur * .5)); this.pose(sh, ts, 0, true); this.pose(sh, ts, 0, true); const rot = {}, sp = parseCam(o.cam); for (const id in this.heads) { rot[id] = S.T[id].rotAt(ts); const a = this.A[id]; if (a.c && ['cu', 'mcu', 'low'].includes(sp.kind) && id === sp.a) { v0.set(0, 0, 1).transformDirection(a.c.bones[5].matrixWorld); let q = (Math.atan2(v0.x, v0.z) - rot[id]) % (2 * Math.PI); if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; if (Math.abs(q) < 1.9) rot[id] += q * .72; } } if (!this.heads[sp.a]) throw new Error(`kamera: ${sp.a} tidak tampak (${o.cam}, shot ${sh.id})`); if (sp.b && !this.heads[sp.b]) throw new Error('kamera: ' + sp.b + ' tidak tampak'); const hd = Object.fromEntries(Object.entries(this.heads).map(([k, v]) => [k, v.clone()])); const r = solveCam(sp, hd, rot, this.set.bounds, 16 / 9, sh.id); sh.cam = { p: r.p, l: r.l, fov: r.fov, s: r.s, kind: sp.kind, lead: sp.a, p0: S.T[sp.a].posAt(ts) }; } else sh.cam = { obj: o.cam, kind: 'obj' }; const near = sh.near = new Set(); if (sh.cam.obj) { const q = o.cam; for (const id in S.T) if (!MON[id]) for (const f of [0, .35, .7, 1]) { const p = S.T[id].posAt(warp(sh, sh.t0 + dur * f)), x = lerp(q.p[0], q.p2?.[0] ?? q.p[0], f), y = lerp(q.p[1], q.p2?.[1] ?? q.p[1], f), z = lerp(q.p[2], q.p2?.[2] ?? q.p[2], f); const tt = warp(sh, sh.t0 + dur * f), ac = S.T[id].acts.findLast(q => q.t0 <= tt)?.n; if (Math.hypot(p[0] - x, p[2] - z) < .60 && y < 1.95 && !['terkapar', 'merangkak', 'berlutut', 'duduklantai'].includes(ac)) near.add(id); } } }
    if (cut) this.heads = {}; this.pose(sh, tl, dt, cut); if (cut) this.pose(sh, tl, 0, true); const lookAt = this.camera(sh, tl, x); this.shot = sh;
    const C = this.st.cam; this.fx.sync(S.fx, intro ? sh.t0 + .001 : o.slow ? t : tl, C); this.st.focus(lookAt.clone().lerp(C.position, .25), this.set.indoor ? 6 : clamp(C.position.distanceTo(lookAt) * 1.1, 6, 13)); this.st.sky.position.copy(C.position).setY(0);
    this.post(sh, t, x, dur, S, E, intro); this.st.render(); if (!this.warm) this.over(sh, t, x, dur, S, E, intro); return { sh, S, E, intro };
  }
  post(sh, t, x, dur, S, E, intro) {
    const P = this.st.P, o = sh.o, c = sh.cam, lead = c.lead && this.heads[c.lead], M = this.st.M, k = { cu: 1, mcu: .85, ots: .8, low: .6, two: .55, ms: .5 }[c.kind] ?? .25; const fd = lead ? this.st.cam.position.distanceTo(lead) : this.st.cam.position.distanceTo(v2); P.dof.value.set(fd, k, fd * .35 + .5, fd * 1.6 + 2.5);
    P.rad.value.set(0, .5, .5); P.flash.value.set(1, 1, 1, 0); P.inv.value = 0; P.ca.value = 0; P.soft.value = S.set === 'mimpi' ? .55 : 0; U.sil.value = 0; P.cold.value = o.dingin ? .75 * smooth(0, .35, x) : 0; P.lift.value.set(M.g.l); P.vig.value = .32; this.st.sun.intensity = this.st.sunI; if (S.alarm) { const a = .5 + .5 * Math.sin(t * 5.2); P.lift.value.lerp(c0.set('#7a1018'), a * .55); }
    if (o.putih) { const u = x - o.putih[0]; if (u >= 0 && u < o.putih[1]) P.flash.value.set(1, 1, 1, 1 - (u / o.putih[1]) ** 1.5); }
    if (o.impact && x >= o.impact[0]) { const u = x - o.impact[0], n = Math.floor(u * 24); if (u < o.impact[1]) { if (n % 4 < 2) { U.sil.value = 1; U.silCol.value.set(n % 8 < 4 ? '#0a0610' : '#fff8ee'); } else P.rad.value.x = .16; } if (u < .5) { P.rad.value.x = Math.max(P.rad.value.x, .14 * (1 - u / .5)); P.ca.value = .02 * (1 - u / .5); } }
    if (this.amp > .03) P.ca.value = Math.max(P.ca.value, Math.min(.014, this.amp * .1)); this.speed = 0; for (const f of S.fx) if (f.name === 'speed' && f.sh === sh && t >= f.t0 && t < f.t0 + (f.o.d ?? 1)) { this.speed = 1; P.rad.value.x = Math.max(P.rad.value.x, .05); } if (o.ex === 'teriak' && sh.who && t > sh.lt && t < sh.lt + Math.min(sh.ld, 1.6) && ['cu', 'low', 'mcu'].includes(c.kind) && !intro) this.speed = Math.max(this.speed, .75);
    if (o.freeze) { P.sc.value.set(.25, 1.15); P.cold.value = .35; } else P.sc.value.set(M.g.s, M.g.c);
  }
  over(sh, t, x, dur, S, E, intro) {
    const O = this.ov, o = sh.o, F = this.film; O.begin(); if (this.speed) O.speed(t, this.speed, .5, .44);
    if (o.impact && x >= o.impact[0] && x < o.impact[0] + Math.min(.16, o.impact[1])) O.speed(t, 1); for (const [s, at, d, q] of o.txt ?? []) if (x >= at && x < at + d) O.sfx(s, x - at, d, q);
    if (!intro) { if (o.screen) O.screen(x, dur); if (o.card) O.card(o.card, x, dur); if (o.freeze) O.freeze(o.freeze, x, dur); if (o.tag) O.tag(o.tag, x, Math.min(dur, 3.6)); if (S.loc && t - S.t0 < 4.2) O.loc(S.loc, t - S.t0 - .3, 3.6); if (o.title === 'logo') O.logo(x, dur); if (o.title === 'studio') O.studio(x, dur); if (o.title === 'ep') O.ep(E, x); }
    if (o.hitam && !intro) O.black(smooth(0, .8, x)); if (o.title === 'bersambung' && !intro) O.bersambung(x, dur); if (o.title === 'kredit1') O.credits(1, x, dur); if (o.title === 'kredit2') O.credits(2, x, dur); if (o.gelap && !intro) O.black(smooth(dur - o.gelap, dur - .1, x));
    if (intro) O.intro(E, t - intro.t0, intro.t1 - intro.t0); // transisi antaradegan
    const next = F.scenes[S.id + 1], prev = F.scenes[S.id - 1], ls = prev?.shots.at(-1).o; if (!intro) { const l = S.shots.at(-1), dl = l.t1 - t, ds = t - S.t0, tr = l.o.trans; if (sh === l && next && next.ep === E) { if (tr === 'wipe') { if (dl < .4) O.wipe(1 - dl / .4); } else O.black(1 - dl / (tr === 'fade' ? .8 : .3)); } else if (sh === l && !o.gelap) O.black(1 - dl / .5); if (prev) { if (prev.ep === E) { if (ls.trans === 'wipe') { if (ds < .4) O.wipe(1 + ds / .4); } else O.black(1 - ds / (ls.trans === 'fade' ? .8 : .35)); } else if (!E.intro) O.black(1 - ds / .6); } else O.black(1 - ds / 1.0); if (o.gelap == null && ls?.gelap && prev.ep === E) O.black(1 - ds / .6); } else O.black(1 - (t - E.t0) / .25);
  }
}
