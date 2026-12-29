// Pemain orang pertama: gerak, kamera, kebutuhan tubuh, langkah kaki, luka.
import * as M from '../m.js'; import * as W from '../world/plan.js';
const { clamp, damp, hypot, sin, cos, lerp } = M;
const WOOD = new Set(['kamar', 'ruang tamu', 'rapat', 'komandan']), CON = new Set(['gudang', 'genset', 'sel', 'tangga', 'lift', 'usaha']);
export class Player {
  constructor(g) { this.g = g; this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.yaw = 0; this.pit = 0; this.h = 1.74; this.ey = 1.63; this.sy = 0; this.hp = 100; this.food = 82; this.water = 70; this.stam = 100; this.batt = 100; this.flash = false; this.bleed = 0; this.regen = 0; this.dead = false; this.gr = true; this.cr = false; this.bob = 0; this.stp = 0; this.rec = [0, 0]; this.shk = 0; this.roll = 0; this.hurtT = 0; this.sp = 0; this.tired = 0; this.air = 0; this.lean = 0; this.moveN = 0; this.q = [0, 0, 0, 1]; this.cam = [0, 1.6, 0]; this.god = false; this.inCar = null; this.dirs = []; }
  get eye() { return this.cam; }
  spawn(p, yaw, pit = 0) { this.p = [...p]; this.v = [0, 0, 0]; this.yaw = yaw; this.pit = pit; this.sy = 0; this.gr = true; this.look(0); }
  fwd() { const c = cos(this.pit); return [-sin(this.yaw) * c, sin(this.pit), -cos(this.yaw) * c]; }
  json() { return { p: this.p.map(v => +v.toFixed(2)), yaw: this.yaw, hp: this.hp, food: this.food, water: this.water, batt: this.batt, bleed: this.bleed }; }
  load(o) { Object.assign(this, { hp: Math.max(35, o.hp), food: Math.max(20, o.food), water: Math.max(20, o.water), batt: o.batt, bleed: 0 }); this.spawn(o.p, o.yaw); }
  update(dt, I) {
    const { g } = this, w = g.world; if (this.dead) { this.ey = damp(this.ey, 0.28, 3, dt); this.roll = damp(this.roll, 0.9, 2.5, dt); this.look(dt); return; }
    // lihat
    const s = g.set.sens * (this.zoom || 1); this.yaw = M.wrapA(this.yaw - I.dx * 0.0022 * s); this.pit = clamp(this.pit - I.dy * 0.0022 * s * (g.set.inv ? -1 : 1), -1.5, 1.5); I.dx = I.dy = 0;
    if (this.inCar) { this.body(dt); return; }
    let mx = I.mx, mz = I.mz; const l = hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } if (g.lock) { mx = mz = 0; }
    // jongkok / lari / tenaga
    const wantCr = I.crouch; if (wantCr && !this.cr) this.cr = true; else if (!wantCr && this.cr && w.ceilAt(this.p[0], this.p[2], this.p[1], 1.1) > this.p[1] + 1.8) this.cr = false; this.h = this.cr ? 1.1 : 1.74;
    const heavy = g.bag.w > g.bag.cap ? 0.62 : 1, run = I.run && mz > 0.3 && !this.cr && this.stam > 2 && !this.tired && g.arms.ads < 0.4; if (run) { this.stam -= dt * 11 * (this.food < 15 ? 1.6 : 1); if (this.stam <= 2) { this.tired = 1; g.audio.play('breath', { v: 0.5, wet: 0 }); } } else this.stam = Math.min(100, this.stam + dt * (l > 0.1 ? 9 : 17) * (this.water < 15 ? 0.5 : 1)); if (this.stam > 32) this.tired = 0; this.run = run && l > 0.3;
    const sp = (this.cr ? 1.6 : run ? 5.7 : 3.25) * heavy * lerp(1, 0.55, g.arms.ads) * (this.hp < 25 ? 0.85 : 1) * (g.arms.slow || 1), c = cos(this.yaw), sn = sin(this.yaw), tx = (mx * c - mz * sn) * sp, tz = (-mx * sn - mz * c) * sp, k = this.gr ? 11 : 1.6; this.v[0] = damp(this.v[0], tx, k, dt); this.v[2] = damp(this.v[2], tz, k, dt);
    const o0 = this.p[0], o2 = this.p[2]; if (Math.abs(this.v[0]) + Math.abs(this.v[2]) > 1e-3) w.slide(this.p, this.v[0] * dt, this.v[2] * dt, 0.27, this.h - 0.06); const mvx = this.p[0] - o0, mvz = this.p[2] - o2, mv = hypot(mvx, mvz); this.sp = damp(this.sp, mv / Math.max(dt, 1e-4), 12, dt); if (mv < hypot(this.v[0], this.v[2]) * dt * 0.7) { this.v[0] = mvx / dt; this.v[2] = mvz / dt; }
    // batas dunia
    this.p[0] = clamp(this.p[0], -2474, 2474); this.p[2] = clamp(this.p[2], -2530, W.Z[W.R1] + 150);
    // tegak
    const y0 = this.p[1], fl = w.floorAt(this.p[0], this.p[2], y0, 0.13, 0.48, 6); if (this.gr) { if (fl > y0 - 0.55) { this.p[1] = fl; this.sy += y0 - fl; this.v[1] = 0; if (I.jump && !this.cr && this.stam > 8) { this.v[1] = 4.55; this.gr = false; this.stam -= 7; this.air = 0; g.audio.play('st_' + this.surf(), { v: 0.4 }); } } else { this.gr = false; this.air = 0; } }
    if (!this.gr) { this.air += dt; this.v[1] -= 14.5 * dt; let y = this.p[1] + this.v[1] * dt; if (this.v[1] > 0 && y + this.h > w.ceilAt(this.p[0], this.p[2], this.p[1], this.h) - 0.04) { this.v[1] = 0; y = this.p[1]; } if (y <= fl && this.v[1] <= 0) { const f = -this.v[1]; y = fl; this.gr = true; this.v[1] = 0; if (f > 2.5) { g.audio.play('land', { v: clamp(f / 9, 0.15, 0.9) }); this.sy += clamp(f * 0.012, 0, 0.16) * -1; this.noise(4 + f * 1.4); } if (f > 9.3) this.hurt((f - 9.3) * 13, null, 'jatuh'); } this.p[1] = y; }
    I.jump = false; if (this.p[1] < W.WATER - 1.4) this.p[1] = Math.max(this.p[1], W.WATER - 1.4);
    // langkah
    if (this.gr) { this.stp += mv; const L = run ? 1.55 : this.cr ? 0.95 : 0.98; this.bob += mv / L * Math.PI; if (this.stp > L) { this.stp = 0; const u = this.surf(), v = run ? 0.62 : this.cr ? 0.13 : 0.32; g.audio.play('st_' + u, { v, wet: 0.2 }); if (g.env.wet > 0.55 && !g.indoor && Math.random() < 0.5) g.audio.play('st_water', { v: v * 0.55 }); this.noise(run ? 13 : this.cr ? 1.8 : 5.5); } }
    this.moveN = damp(this.moveN, Math.min(1, this.sp / 3.2), 8, dt); this.body(dt); this.look(dt);
  }
  noise(r) { this.g.zom.noise(this.p, r); }
  surf() {
    const { g, p } = this, r = g.world.roomAt(p); if (r) return WOOD.has(r.n) ? 'wood' : CON.has(r.n) ? 'concrete' : 'tile'; const [x, y, z] = p; if (y < W.WATER + 0.25) return 'water'; if (z < W.ZN - 6) return W.roadD(x, z)[0] < 4 ? 'concrete' : 'grass'; if (z > W.Z[W.R1] + 8) return 'dirt'; const [i, j] = W.cell(x, z); if (x - W.X[i] < W.rw(i) / 2 + 3 || z - W.Z[j] < W.rw(j) / 2 + 3) return 'concrete'; const n = W.zone(i, j), kp = n === 'ruko' && W.block(i, j).kampung; if (kp && x > kp.K[0] && x < kp.K[2] && z > kp.K[1] && z < kp.K[3]) return 'dirt'; return n === 'taman' ? 'grass' : n === 'kampung' ? 'dirt' : 'concrete';
  }
  // kebutuhan tubuh
  body(dt) {
    const { g } = this, k = g.set.easy ? 0.6 : 1; this.food = Math.max(0, this.food - dt * 0.03 * k * (this.run ? 1.7 : 1)); this.water = Math.max(0, this.water - dt * 0.04 * k * (this.run ? 1.8 : 1)); let d = 0; if (this.food <= 0) d += 0.35; if (this.water <= 0) d += 0.55; if (this.bleed > 0) { d += 0.8 * this.bleed; this.bt = (this.bt || 0) + dt; if (this.bt > 1.1 && !g.set.soft) { this.bt = 0; g.stain([this.p[0], this.p[1] + 0.3, this.p[2]], [0, -1, 0], 0.16); } } if (d) this.hp -= d * dt; if (this.regen > 0) { const r = Math.min(this.regen, dt * 4); this.regen -= r; this.hp = Math.min(100, this.hp + r); } if (this.food > 45 && this.water > 45 && !this.bleed && g.t - this.hurtT > 9) this.hp = Math.min(100, this.hp + dt * 0.55); if (this.hp <= 0 && !this.dead) this.die(this.bleed ? 'Kehabisan darah.' : 'Kelaparan dan kehausan.');
    if (this.flash) { this.batt -= dt * 0.16; if (this.batt <= 0) { if (g.bag.has('baterai')) { g.bag.del('baterai'); this.batt = 100; g.ui.toast('Baterai senter diganti'); } else { this.batt = 0; this.flash = false; g.audio.play('flash', { v: 0.4 }); g.ui.toast('Baterai senter habis'); } } }
    if (this.hp < 30) { this.hb = (this.hb || 0) - dt; if (this.hb <= 0) { this.hb = 0.75 + this.hp * 0.012; g.audio.play('heart', { v: 0.55, wet: 0, fix: 1 }); } }
    this.dirs = this.dirs.filter(q => (q[1] -= dt) > 0);
  }
  look(dt) {
    const { g } = this; this.ey = damp(this.ey, this.cr ? 0.96 : 1.63, 10, dt); this.sy = damp(this.sy, 0, 13, dt); this.shk = damp(this.shk, 0, 5, dt); this.rec[0] = damp(this.rec[0], 0, 7, dt); this.rec[1] = damp(this.rec[1], 0, 7, dt); if (!this.dead) this.roll = damp(this.roll, clamp(-(this.v[0] * cos(this.yaw) - this.v[2] * sin(this.yaw)) * 0.0035, -0.02, 0.02), 6, dt);
    const a = (this.run ? 0.045 : 0.024) * this.moveN * (this.gr ? 1 : 0) * g.set.bob * (1 - g.arms.ads * 0.7), t = g.t, n = this.shk; const bx = cos(this.bob) * a * 0.6, by = -Math.abs(sin(this.bob)) * a + a * 0.5, c = cos(this.yaw), s = sin(this.yaw); this.cam = [this.p[0] + bx * c, this.p[1] + this.ey + this.sy + by, this.p[2] - bx * s]; const nx = n * (sin(t * 47) + sin(t * 31.7)) * 0.5, ny = n * (sin(t * 39 + 2) + sin(t * 28.3)) * 0.5; this.q = M.qyxz(clamp(this.pit + this.rec[0] + ny * 0.05, -1.55, 1.55), this.yaw + this.rec[1] + nx * 0.05, this.roll + nx * 0.03 + cos(this.bob) * a * 0.12);
  }
  hurt(d, from, why) {
    const { g } = this; if (this.dead || this.god || g.lock === 2) return; d *= g.set.easy ? 0.6 : g.set.hard ? 1.35 : 1; this.hp -= d; this.hurtT = g.t; this.shk = Math.min(1.6, this.shk + d * 0.05); this.rec[0] += (Math.random() - 0.3) * d * 0.004; this.rec[1] += (Math.random() - 0.5) * d * 0.006; g.audio.play('hurt', { v: 0.8, wet: 0.1 }); g.ui.hit(d); if (from) this.dirs.push([[from[0], from[2]], 1.4]); if (why === 'cakar' && Math.random() < 0.16 + d * 0.006 && !g.set.easy) { if (!this.bleed) g.ui.toast('Kamu berdarah. Pakai perban (H).', 'bad'); this.bleed = Math.min(2, this.bleed + 1); } if (this.hp <= 0) this.die(why === 'jatuh' ? 'Jatuh terlalu tinggi.' : why === 'ledak' ? 'Kena ledakan.' : why === 'api' ? 'Terbakar.' : 'Mereka terlalu banyak.');
  }
  die(m) { if (this.dead) return; this.hp = 0; this.dead = true; this.g.audio.play('player_die', { v: 0.9, wet: 0.1 }); this.g.onDie(m); }
}
