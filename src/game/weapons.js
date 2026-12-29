// Senjata: model tangan beranimasi, tembak, isi ulang, bidik, tebas, lempar.
import * as M from '../m.js'; import { fpsPose } from '../fpsanim.js'; import { IT } from './items.js';
const { DEG, damp, lerp, clamp, sin, cos } = M, rnd = (a, b) => a + Math.random() * (b - a);
const LG = { m: 'linggis', melee: 1, sw: [[1.17, 1.85, 1.37], [1.85, 2.48, 2.03], [2.48, 3.18, 2.63], [3.18, 3.92, 3.33]], draw: [4.15, 4.57], hol: [3.92, 4.15], idle: [0, 1.17], hip: [0.02, 0.26, -0.18, -4] };
// matriks prop -> ruang ikat linggis: kolom sumbu X,Y,Z lalu titik pegang (ruang linggis) dan pusat gagang (ruang prop)
const hold = (X, Y, Z, g, h, s = 1) => { const m = M.m4(); for (let i = 0; i < 3; i++) { m[i] = X[i] * s; m[4 + i] = Y[i] * s; m[8 + i] = Z[i] * s; m[12 + i] = g[i] - (X[i] * h[0] + Y[i] * h[1] + Z[i] * h[2]) * s; } return m; };
const GR = [-0.135, 0.02, 0.185];
export const WP = {
  linggis: { ...LG, sl: 1, dmg: 40, reach: 2, arc: 0.72, st: 10, spd: 1.22, stag: 0.8, nz: 5, hit: 'hit_metal' },
  golok: { ...LG, sl: 1, dmg: 54, reach: 1.85, arc: 0.74, st: 8, spd: 1.5, stag: 0.55, nz: 4, cut: 1, hit: 'knife', prop: 'w_golok', L: hold([0, 1, 0], [0, 0, 1], [1, 0, 0], GR, [-0.215, 0.044, 0], 0.8) },
  kapak: { ...LG, sl: 1, dmg: 105, reach: 2.05, arc: 0.7, st: 17, spd: 0.98, stag: 1.6, nz: 6, cut: 1, hit: 'hit_metal', prop: 'w_kapak', L: hold([0, -1, 0], [0, 0, 1], [-1, 0, 0], GR, [0.1, 0.2, 0], 0.62) },
  pistol: { m: 'pistol', sl: 2, am: 'p9', cap: 12, dmg: 34, rpm: 400, spr: [0.021, 0.0028], rec: [0.021, 0.008], fall: [16, 60], snd: 'shot_pistol', nz: 52, fire: [7.48, 7.8], relE: [0.42, 2.15], rel: [0.42, 2.15], draw: [4.65, 5.93], hol: [4.35, 4.62], idle: 5.93, bash: [6.83, 7.48], hip: [0.1, 0.25, -0.05, -6], ads: [0, 0.171, -0.12], zoom: 0.8, mz: [0, 0.147, 0.43], sfx: [[0.57, 'reload_mag', 0.7], [1.37, 'reload_mag', 1], [1.67, 'dry', 1]], sld: [38, 43], kick: 0.035 },
  shotgun: { m: 'shotgun', sl: 3, am: 'shell', cap: 6, dmg: 17, pel: 9, rpm: 60, spr: [0.05, 0.036], rec: [0.062, 0.02], fall: [8, 30], snd: 'shot_shotgun', nz: 78, fire: [0, 1.13], pump: 0.55, relS: [1.13, 1.42], relL: [1.42, 2.5, 1.95], relX: [2.6, 2.95], draw: [3.35, 4.25], hol: [2.95, 3.28], idle: 4.25, bash: [5.32, 6], hip: [0.1, 0.23, -0.2, -4], ads: [0, 0.183, -0.2], zoom: 0.84, mz: [0, 0.135, 0.83], kick: 0.075, drawS: [3.67, 'pump'] },
  karabin: { m: 'karabin', sl: 4, am: 'p556', cap: 30, dmg: 33, rpm: 690, auto: 1, spr: [0.026, 0.0022], rec: [0.0125, 0.008], fall: [30, 120], snd: 'shot_rifle', nz: 68, fire: [0, 0.22], relE: [2.28, 4.48], rel: [0.28, 2.28], draw: [4.6, 5.92], hol: [4.6, 4.6], idle: 5.92, bash: [6.82, 7.4], hip: [0.1, 0.24, -0.2, -4], ads: [0, 0.222, -0.12], zoom: 0.62, mz: [0, 0.153, 0.67], sfx: [[0.77, 'reload_rifle', 0.7], [1.47, 'reload_rifle', 1], [1.83, 'dry', 1]], sfxE: [[2.77, 'reload_rifle', 0.7], [3.47, 'reload_rifle', 1], [3.8, 'reload_mag', 1]], kick: 0.022 },
  ak: { m: 'ak', sl: 5, am: 'p762', cap: 30, dmg: 42, rpm: 590, auto: 1, spr: [0.031, 0.0032], rec: [0.019, 0.013], fall: [28, 110], snd: 'shot_rifle', rate: 0.86, nz: 74, fire: [0, 0.25], relE: [0.25, 3.25], rel: [3.25, 5.08], draw: [5.2, 6.62], hol: [5.2, 5.2], idle: 6.62, bash: [7.38, 8.1], hip: [0.1, 0.24, -0.2, -4], ads: [0, 0.187, -0.2], zoom: 0.68, mz: [0, 0.131, 0.765], sfx: [[3.77, 'reload_rifle', 0.7], [4.6, 'reload_rifle', 1]], sfxE: [[0.77, 'reload_rifle', 0.7], [1.6, 'reload_rifle', 1], [2.3, 'reload_mag', 1]], kick: 0.03 },
  molotov: { ...LG, sl: 6, thr: 1, prop: 'i_botol', L: hold([1, 0, 0], [0, 1, 0], [0, 0, 1], GR, [0, 0.045, 0], 1.1) },
  bom: { ...LG, sl: 6, thr: 1, prop: 'i_kaleng', L: hold([1, 0, 0], [0, 1, 0], [0, 0, 1], GR, [0, 0.015, 0], 0.95) },
  botol: { ...LG, sl: 6, thr: 1, prop: 'i_botol', L: hold([1, 0, 0], [0, 1, 0], [0, 0, 1], GR, [0, 0.045, 0], 1.1) },
};
const SLOT = { 1: ['kapak', 'golok', 'linggis'], 2: ['pistol'], 3: ['shotgun'], 4: ['karabin'], 5: ['ak'], 6: ['molotov', 'bom', 'botol'] };
export class Arms {
  constructor(g, F, V) { this.g = g; this.F = F; this.V = V; this.id = null; this.mag = { pistol: 0, shotgun: 0, karabin: 0, ak: 0 }; this.st = 'kosong'; this.t = 0; this.fr = 0; this.pf = 0; this.pk = 0; this.ads = 0; this.cd = 0; this.combo = 0; this.bloom = 0; this.kz = 0; this.kp = 0; this.sw = [0, 0]; this.last = [0, 0]; this.vis = 0; this.slow = 1; this.m = M.m4(); const p = F.W.pistol, d = new Float32Array(200 * 4), rel = f => { fpsPose(p, f * p.fps, d); const A = this.J(d, 38), B = this.J(d, 43); return M.mmul(M.m4(), M.minv(M.m4(), A), B); }; this.back = rel(0.42); }
  J(d, i) { const o = i * 12, m = M.m4(); for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) m[c * 4 + r] = d[o + r * 4 + c]; return m; }
  put(d, i, m) { const o = i * 12; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) d[o + r * 4 + c] = m[c * 4 + r]; }
  get w() { return WP[this.id]; }
  avail(s) { return (SLOT[s] || []).filter(k => this.g.bag.has(k)); }
  json() { return { id: this.id, mag: { ...this.mag } }; }
  load(o) { this.mag = { ...this.mag, ...o.mag }; if (o.id && this.g.bag.has(o.id)) this.equip(o.id, 1); }
  slot(s) { const a = this.avail(s); if (!a.length) return false; const i = a.indexOf(this.id); this.equip(a[(i + 1) % a.length]); return true; }
  all() { return [1, 2, 3, 4, 5, 6].flatMap(s => this.avail(s)); }
  next(d) { const L = this.all(); if (!L.length) return; const i = L.indexOf(this.id); this.equip(L[(i + d + L.length) % L.length]); }
  equip(id, now) { if (id === this.id && !now) return; if (!id) { this.id = null; this.st = 'kosong'; this.V.on = false; return; } if (this.id && !now && this.st !== 'simpan') { this.to = id; this.seg(this.w.hol, 1.7, 'simpan'); return; } if (this.st === 'simpan' && !now) { this.to = id; return; } this.id = id; this.to = null; this.pk = 0; this.gone = 0; this.seg(this.w.draw, 1.25, 'cabut'); this.pk = 0; this.ev = this.w.drawS ? [[...this.w.drawS, 0.8]] : []; if (id === 'karabin' || id === 'ak') this.ev = [[this.w.draw[0] + 0.65, 'reload_mag', 0.8]]; this.g.audio.play(this.w.melee ? 'pickup_metal' : 'pickup_gun', { v: 0.35, wet: 0.1 }); this.g.ui?.weapon(); }
  // peluru habis: pindah ke senjata api lain yang masih ada isinya, kalau tidak ke senjata tangan
  other() { const L = [1, 2, 3, 4, 5].flatMap(s => this.avail(s)), G = L.filter(k => k !== this.id && WP[k].am && (this.mag[k] > 0 || this.g.bag.n(WP[k].am) > 0)), T = L.filter(k => WP[k].melee); const k = G.at(-1) || T.at(-1); if (k) this.equip(k); }
  drop() { if (this.id && !this.g.bag.has(this.id)) { const L = [1, 2, 3, 4, 5, 6].flatMap(s => this.avail(s)); this.id = null; L.length ? this.equip(L[0], 1) : this.equip(null); } }
  seg(s, rate, st) { this.pf = this.fr; this.pk = 1; this.a = s[0]; this.t = s[0]; this.e = s[1]; this.rt = rate; this.st = st; this.ev = []; }
  busy() { return this.st !== 'diam' && this.st !== 'kosong'; }
  ammo() { const w = this.w; return w && w.am ? [this.mag[this.id], this.g.bag.n(w.am)] : null; }
  reload() { const w = this.w; if (!w || !w.am || (this.st !== 'diam' && this.st !== 'tembak')) return; const m = this.mag[this.id], n = this.g.bag.n(w.am); if (m >= w.cap || !n) { if (!n && !m) this.g.ui.toast('Peluru habis'); return; } if (w.relS) { this.seg(w.relS, 1.2, 'isi1'); return; } const e = m === 0; this.seg(e ? w.relE : w.rel, 1.08, 'isi'); this.ev = (e && w.sfxE || w.sfx).map(x => [...x]); this.emp = e; }
  fill(n) { const w = this.w, k = Math.min(n, w.cap - this.mag[this.id], this.g.bag.n(w.am)); this.mag[this.id] += k; this.g.bag.del(w.am, k); this.g.ui.weapon(); }
  // satu bingkai. I: masukan
  update(dt, I) {
    const g = this.g, p = g.pl, w = this.w, A = g.audio; this.cd -= dt; this.bloom = damp(this.bloom, 0, 6, dt); this.kz = damp(this.kz, 0, 11, dt); this.kp = damp(this.kp, 0, 10, dt); this.slow = this.st === 'tebas' ? 0.8 : 1; const free = !g.lock && !p.dead && !p.inCar;
    if (!w) { this.V.on = false; this.ads = damp(this.ads, 0, 10, dt); return; }
    const can = free && !p.run, aim = free && I.aim && w.ads && this.st !== 'isi' && this.st !== 'cabut' && this.st !== 'simpan' && !this.st.startsWith('isi') && !p.run; this.ads = damp(this.ads, aim ? 1 : 0, 13, dt); p.zoom = lerp(1, w.zoom || 1, this.ads);
    // maju waktu animasi
    if (this.st !== 'diam') { const t0 = this.t; this.t += dt * this.rt; for (const e of this.ev) if (e[0] >= t0 && e[0] < this.t) A.play(e[1], { v: 0.55 * (e[2] || 1), wet: 0.12 }); if (this.hitT && this.t >= this.hitT) { this.hitT = 0; this.st === 'lempar' ? this.release() : this.st === 'pukul' ? this.shove() : this.strike(); } if (this.t >= this.e) this.end(); } else if (w.melee) { this.t += dt * 0.8; if (this.t > w.idle[1]) this.t = w.idle[0]; } if (!this.id) return;
    // pelatuk
    if (free) {
      if (I.fire && w.melee && !w.thr && this.cd <= 0 && (this.st === 'diam' || this.st === 'tebas' && this.t > this.e - 0.16)) { if (p.stam > w.st * 0.6) { const s = w.sw[this.combo++ % 4], r = w.spd * (p.stam < 25 ? 0.75 : 1); this.seg([s[0], s[1]], r, 'tebas'); this.hitT = s[2] - 0.05; p.stam = Math.max(0, p.stam - w.st); A.play('swing', { v: 0.55, rate: r * 0.85, d: 0.03 }); } }
      else if (I.fire && w.thr && this.st === 'diam' && !this.gone) { const s = w.sw[0]; this.seg([s[0], s[1]], 1.35, 'lempar'); this.hitT = s[2] - 0.06; if (this.id === 'molotov') A.play('fuse', { v: 0.4 }); }
      else if (w.am && (w.auto ? I.fire : I.fireE) && this.cd <= 0) { if (this.st === 'isi1' || this.st === 'isi2') { if (this.mag[this.id] > 0) this.seg(w.relX, 1.5, 'isi3'); } else if (this.st === 'diam' || this.st === 'tembak') { if (this.mag[this.id] > 0) this.shoot(); else { A.play('dry', { v: 0.6, wet: 0.1 }); this.cd = 0.3; if (g.bag.n(w.am)) this.reload(); else { g.ui.toast('Peluru habis'); this.other(); } } } }
      if ((I.shove || I.aimE && w.melee && !w.thr) && this.cd <= 0 && p.stam > 12 && this.st === 'diam') { if (w.bash) { this.seg(w.bash, 1.25, 'pukul'); this.hitT = lerp(w.bash[0], w.bash[1], 0.38); } else this.shove(); } I.fireE = I.aimE = I.shove = false; if (I.reload) { I.reload = false; this.reload(); }
    } else { I.fireE = I.aimE = I.shove = false; }
    this.draw(dt);
  }
  end() {
    const w = this.w, g = this.g; this.pf = this.e; switch (this.st) {
      case 'simpan': { const n = this.to; this.id = n; this.to = null; this.st = 'diam'; this.equip(n, 1); return; }
      case 'isi': this.fill(99); break; case 'isi1': this.seg(w.relL, 1.55, 'isi2'); this.ev = [[w.relL[2], 'shell_in', 1]]; return;
      case 'isi2': this.fill(1); if (this.mag[this.id] < w.cap && g.bag.n(w.am)) { this.seg(w.relL, 1.55, 'isi2'); this.ev = [[w.relL[2], 'shell_in', 1]]; } else this.seg(w.relX, 1.1, 'isi3'); return;
      case 'lempar': if (!g.bag.has(this.id)) { this.st = 'diam'; this.drop(); return; } this.gone = 0; this.seg(w.draw, 1.2, 'cabut'); return;
    } this.st = 'diam'; this.pk = 1; this.t = w.melee ? w.idle[0] : w.idle;
  }
  shove() { const g = this.g, p = g.pl; this.cd = 0.75; p.stam -= 12; this.kz = -0.14; this.kp = 0.12; g.audio.play('swing', { v: 0.4, rate: 0.8 }); if (g.zom.push(p.cam, p.fwd(), 1.7)) g.audio.play('hit_flesh', { v: 0.6 }); }
  strike() {
    const g = this.g, p = g.pl, w = this.w, o = p.cam, d = p.fwd(); p.noise(w.nz); p.rec[0] -= 0.012; const z = g.zom.melee(o, d, w.reach, w.arc); if (z) { g.zom.hurt(z.z, w.dmg * rnd(0.9, 1.12) * (g.set.easy ? 1.25 : 1), z.part, d, { stag: w.stag, melee: 1, cut: w.cut, at: z.p }); p.shk += 0.12; g.audio.play(z.part === 'head' ? 'hit_head' : w.cut ? 'knife' : 'hit_flesh', { v: 0.85, p: z.p }); if (w.cut) g.audio.play('hit_flesh', { v: 0.5, p: z.p }); return; }
    const h = g.world.ray(o, d, w.reach, 1); if (h) { p.shk += 0.18; g.impact(h, d, { melee: 1, dmg: w.dmg, cut: w.cut }); if (h.k === 1 || h.f !== 2) p.noise(9); }
  }
  shoot() {
    const g = this.g, p = g.pl, w = this.w, o = p.cam; this.mag[this.id]--; this.cd = 60 / w.rpm; this.seg(w.fire, 1.05, 'tembak'); this.pk = 0.4; if (w.pump) this.ev = [[w.pump, 'pump', 1]]; g.audio.play(w.snd, { v: 1.4, rate: w.rate || 1, wet: 0.5, pr: 1 }); g.audio.play('casing', { v: 0.18, d: w.pump ? 0.75 : 0.35 }); g.zom.noise(p.p, w.nz, 1); const mv = p.moveN, cr = p.cr ? 0.7 : 1, sp = lerp(w.spr[0] * (0.75 + mv * 0.9 + (p.gr ? 0 : 1.6)) * cr, w.spr[1] * (1 + mv * 1.2), this.ads) + this.bloom; const f = p.fwd(), rq = p.q, R = M.qrot(rq, [1, 0, 0]), U = M.qrot(rq, [0, 1, 0]), F = M.qrot(rq, [0, 0, -1]); let hit = 0; for (let i = 0; i < (w.pel || 1); i++) { const a = rnd(0, 6.283), q = Math.sqrt(Math.random()) * sp, d = M.norm(M.mad(M.mad(F, R, cos(a) * q), U, sin(a) * q)); hit |= this.bullet(o, d, w, i); } if (hit) g.ui.mark(hit > 1); this.bloom = Math.min(0.05, this.bloom + w.rec[0] * 0.35);
    p.rec[0] += w.rec[0] * rnd(0.8, 1.2) * lerp(1, 0.72, this.ads); p.pit = clamp(p.pit + w.rec[0] * 0.42, -1.5, 1.5); p.rec[1] += w.rec[1] * rnd(-1, 1); p.yaw += w.rec[1] * rnd(-0.35, 0.35); p.shk += w.rec[0] * 6; this.kz += w.kick; this.kp += w.kick * 1.6; this.flash = 1; g.ui.weapon(); void f;
  }
  bullet(o, d, w, i) {
    const g = this.g, h = g.world.ray(o, d, 260), T = h ? h.t : 260, gl = g.world.glassHit.map(q => q[0]), z = g.zom.ray(o, d, T); let e = z ? z.t : T; for (const t of gl) if (t < e) { const q = M.mad(o, d, t); g.smash(q, d); } const fo = t => lerp(1, 0.38, clamp((t - w.fall[0]) / (w.fall[1] - w.fall[0]))); if (z) { const dead = g.zom.hurt(z.z, w.dmg * fo(z.t) * rnd(0.92, 1.08), z.part, d, { gun: 1, at: z.p, stag: w.pel ? 0.35 : 0.3, i }); if (i < 2) g.audio.play('bullet_flesh', { v: 0.7, p: z.p }); return dead ? 2 : 1; } if (h) { h.t = T; h.p = M.mad(o, d, T); g.impact({ ...h, n: [...h.n], p: h.p }, d, { gun: 1, dmg: w.dmg, i }); } return 0;
  }
  release() { const g = this.g, p = g.pl, d = p.fwd(), R = M.qrot(p.q, [1, 0, 0]); g.throwIt(this.id, M.mad(M.mad(p.cam, d, 0.35), R, 0.16), M.add(M.mul(M.norm([d[0], d[1] + 0.16, d[2]]), this.id === 'bom' ? 14 : 15.5), [p.v[0] * 0.6, 0, p.v[2] * 0.6])); g.bag.del(this.id); this.gone = 1; g.audio.play('molotov_throw', { v: 0.5 }); g.ui.weapon(); }
  // titik ujung laras di dunia (disamakan dengan proyeksi model tangan)
  muzzle(at) { const c = this.g.pl.cam, w = this.w, r = this.g.r.cam, v = at || M.mpt(this.m, w.mz || [0, 0.15, 0.5]), k = Math.tan(r.fov * DEG / 2) / Math.tan(r.vmFov * DEG / 2), q = M.qinv(this.g.pl.q), e = M.qrot(q, v.slice(0, 3)), z = M.qrot(this.g.pl.q, [e[0] * k, e[1] * k, e[2]]); return M.add(c, z); }
  draw(dt) {
    const g = this.g, p = g.pl, w = this.w, W = this.F.W[w.m], V = this.V, fps = W.fps; let f = this.t * fps; this.fr = this.t; this.pk = Math.max(0, this.pk - dt / 0.11); fpsPose(W, f, V.d, this.pf * fps, this.pk * this.pk);
    if (w.sld) { const [b, s] = w.sld, em = this.mag[this.id] === 0, B = this.J(V.d, b); if (this.st === 'isi' && !this.emp) this.put(V.d, s, B); else if (em && this.st !== 'isi' && this.st !== 'tembak') this.put(V.d, s, M.mmul(M.m4(), B, this.back)); }
    // ayun, goyang, tendang balik
    const a = this.ads, h = w.hip, ad = w.ads || h, y = M.wrapA(p.yaw - this.last[0]), pt = p.pit - this.last[1]; this.last = [p.yaw, p.pit]; const k = 1 / Math.max(dt, 0.004) * 0.0011; this.sw[0] = damp(this.sw[0], clamp(y * k, -0.05, 0.05), 9, dt); this.sw[1] = damp(this.sw[1], clamp(pt * k, -0.04, 0.04), 9, dt); const m = p.moveN * (p.gr ? 1 : 0.2) * (1 - a * 0.85) * g.set.bob, bs = p.run ? 1.9 : 1, t = g.t; this.low = damp(this.low || 0, p.run ? 1 : 0, 9, dt); const tk = g.tg && String(g.tg.id || '').startsWith('mbicara') || g.story.busy && !g.zom.L.some(z => z.d < 24 && (z.st === 'kejar' || z.st === 'serang')); this.cal = damp(this.cal || 0, tk && this.ads < 0.1 && this.st === 'diam' ? 1 : 0, 5, dt); const lw = this.low * (w.melee ? 0.5 : 1), cl = this.cal * this.cal * (3 - 2 * this.cal), bx = cos(p.bob) * 0.011 * m * bs + this.sw[0] * (1 - a * 0.6), by = Math.abs(sin(p.bob)) * -0.013 * m * bs + sin(t * 1.35) * 0.0022 * (1 - a * 0.7) + this.sw[1] * (1 - a * 0.6) - lw * 0.045 - cl * 0.15 - (p.sy || 0) * 0.12, bz = this.kz - (p.cr ? 0.0 : 0);
    const cx = lerp(h[0], ad[0], a), cy = lerp(h[1], ad[1], a), cz = lerp(h[2], ad[2], a), cp = lerp(h[3] || 0, ad[3] || 0, a) * DEG; const Vm = M.mview(M.m4(), [cx, cy, cz], M.qyxz(cp, Math.PI, 0)), S = M.mtrs(M.m4(), [bx, by, bz], M.qyxz(this.kp * (1 - a * 0.35) + this.sw[1] * 0.8 - lw * 0.32 - cl * 0.5, this.sw[0] * 1.4 + lw * 0.42, bx * 1.2 + lw * 0.16)), R = M.mtrs(M.m4(), [0, 0, 0], p.q); M.mmul(this.m, M.mmul(M.m4(), R, S), Vm); let add = null; if (w.prop) { add = { k: w.prop, m: M.mmul(M.m4(), M.mmul(M.m4(), this.m, this.J(V.d, 38)), w.L) }; if (this.gone) add = { k: w.prop, m: M.mtrs(M.m4(), [0, -9, 0], [0, 0, 0, 1], 0.001) }; } V.set(W, this.m, add); V.on = !p.inCar && !p.dead; this.lit = null; if (this.id === 'molotov' && add && !this.gone && V.on && !g.view) { const q = this.lit = this.muzzle(M.mpt(add.m, [0, 0.228, 0])); this.fl = (this.fl || 0) - dt; if (this.fl <= 0) { this.fl = 0.035; g.fx.add(1, q, [rnd(-0.03, 0.03) + p.v[0], rnd(0.16, 0.3), rnd(-0.03, 0.03) + p.v[2]], rnd(0.18, 0.32), rnd(0.028, 0.045), [1, 0.9, 0.8], 0.9); } }
    if (this.flash) { this.flash = 0; const q = this.muzzle(); g.fx.fx('muzzle', q, p.fwd(), w.pel ? 7 : 3, w.pel ? 1.5 : 1); g.flashAt = q; g.flashT = 0.055; }
    V.bl[0] = damp(V.bl[0], g.set.soft ? 0 : clamp((g.zom.near || 0) * 0.25), 0.4, dt); V.bl[1] = damp(V.bl[1], g.indoor ? 0 : g.env.wet, 0.4, dt);
  }
}
export const wname = id => IT[id]?.n || '';
