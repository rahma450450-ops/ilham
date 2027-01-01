// Tampilan pertempuran: kamera, animasi tiap pasukan, bangunan, efek, dan sentuhan.
import { FIELD, Battle } from './battle.js';
import { HEROES, LEVELS } from './data.js';
import * as A from './anim.js';
import { drawHuman, BEASTS, ENEMY_LOOKS, ENEMY_BEASTS, ENEMY_WEAPON, HERO_GEAR, STAFF_LOOK, OUT } from './draw.js';
import { FX, glow } from './fx.js';
import { Background } from './bg.js';

const TAU = Math.PI * 2;
const BEAST_H = { wolf: 1.4, raksasa: 1.4, abyssal: 1.4, bear: 1.7, mantis: 2.0, larva: 0.85, soulless: 2.5, imp: 1.85 };
const hex = n => '#' + n.toString(16).padStart(6, '0');
const HIT_COLOR = { api: '#ff8a2a', api_biru: '#5ab0ff', es: '#bfefff', angin: '#7affc8', tanah: '#d8a85a', logam: '#dfe6f5', kabut: '#c890ff', bayangan: '#9a8aff', sonik: '#ffe04a', pedang: '#ffffff', gelap: '#ff6ac8', fisik: '#ffe8b0', petir: '#c8a8ff', gravitasi: '#b070ff' };

export class Game {
  constructor(canvas, app) {
    this.canvas = canvas; this.g = canvas.getContext('2d'); this.app = app;
    this.fx = new FX(); this.bg = new Background();
    this.bg.onThunder = () => this.sfx('bossAbility_thunder', 0.35);
    this.v = { w: 800, h: 400, S: 44, gy: 280, camX: 0, dpr: 1, shx: 0, shy: 0, X: x => (x - this.v.camX) * this.v.S + this.v.shx, Y: y => this.v.gy - y * this.v.S + this.v.shy };
    this.battle = null; this.demoMode = true; this.views = new Map(); this.corpses = []; this.time = 0;
    this.follow = true; this.camV = 0; this.slow = 0; this.slowK = 1; this.selected = null; this.barrier = 0;
  }

  resize(w, h, dpr) {
    const v = this.v;
    v.w = w; v.h = h; v.dpr = Math.min(2, dpr || 1);
    const land = w > h;
    v.S = land ? Math.min(h / 8.8, w / 15) : Math.min(w / 9, h / 15);
    v.gy = Math.round(land ? h - Math.max(108, h * 0.27) : h * 0.66);
    this.canvas.width = Math.round(w * v.dpr); this.canvas.height = Math.round(h * v.dpr);
    this.bg.key = '';
    this.clampCam();
  }
  get viewW() { return this.v.w / this.v.S; }
  clampCam() {
    const max = FIELD.gate + 3 - this.viewW;
    this.v.camX = Math.max(-1.4, Math.min(max, this.v.camX));
  }

  // ------------------------------------------------------------ memuat
  reset(battle, level) {
    this.battle = battle; this.views.clear(); this.corpses = []; this.fx.clear(); this.selected = null;
    this.slow = 0; this.follow = true; this.camV = 0; this.barrier = 0; this.blockT = 0;
    this.bg.set(level);
  }
  load(battle) {
    this.demoMode = false;
    this.reset(battle, battle.level);
    this.v.camX = -1.4;
    this.app.audio.ambient(this.bg.theme.amb, 0.2);
  }
  // latar menu: pertempuran kecil yang berjalan sendiri
  demo(n) {
    this.demoMode = true;
    const level = LEVELS[n - 1];
    const b = new Battle(level, ['renji', 'qabu', 'kaito', 'yuna', 'genda', 'rukno'], {}, (t, d) => this.event(t, d));
    this.reset(b, level);
    b.crystals = 1e6;
    b.waves = []; b.nextIn = 1e9;
    for (const id of ['genda', 'qabu', 'rukno', 'yuna', 'kaito', 'renji']) { const u = b.deploy(id); if (u) u.x = 5 + Math.random() * 6; }
    this.demoT = 0;
    this.v.camX = 6;
    this.app.audio.ambient(this.bg.theme.amb, 0.12);
  }
  stepDemo(dt) {
    const b = this.battle;
    b.baseHp = b.baseMax; b.crystals = 1e6; b.over = false; b.wave = 1;
    if ((this.demoT -= dt) <= 0 && b.foes.length < 7) {
      this.demoT = 1.6;
      const id = ['agen', 'agen', 'elit', 'serigala', 'serigala', 'agen'][Math.floor(Math.random() * 6)];
      b.spawn(id, 20 + Math.random() * 2);
    }
    for (const u of b.allies) if (b.ultReady(u) && b.foes.length > 3 && Math.random() < dt * 0.25) { b.castUlt(u); break; }
    for (const u of b.allies) u.hp = u.max;
    if (!b.allies.some(u => u.id === 'qabu')) b.deploy('qabu');
  }

  sfx(name, vol) { if (!this.demoMode) this.app.audio.play(name, vol); }

  // ------------------------------------------------------------ kejadian dari pertempuran
  event(type, d) {
    const fx = this.fx, b = this.battle, ui = this.app.ui, quiet = this.demoMode;
    switch (type) {
      case 'deploy': fx.smoke(d.u.x, 0.3, '#cfe8ff', 8, 0.4); fx.ring(d.u.x, '#6ae8ff', 1.4, 0.45); fx.burst(d.u.x, 1, '#6ae8ff', 8, 3, 0.16); this.sfx('place'); break;
      case 'command': this.sfx(d.c === 'attack' ? 'wave' : 'select'); break;
      case 'wave':
        if (d.boss) { ui.banner(d.boss.name, 'BOSS DATANG — Gelombang ' + d.n + '/' + d.total, 'danger'); this.sfx('boss'); }
        else { ui.banner('GELOMBANG ' + d.n, d.n === d.total ? 'Gelombang terakhir! Gerbang Ordo bisa dihancurkan.' : 'dari ' + d.total, ''); this.sfx('wave'); }
        break;
      case 'spawn':
        fx.smoke(d.u.x, 0.8, '#3a1260', 4, 0.4); fx.burst(d.u.x, 1, '#b050ff', 6, 2.5, 0.22);
        if (d.u.def.boss) { fx.explosion(d.u.x, 1.2, 1.2, '#a030ff'); fx.quake(0.8); }
        break;
      case 'baseHit':
        this.barrier = 1; fx.sparks(FIELD.door - 0.2, 0.9 + Math.random(), '#8ae8ff', 6, 7, 1); fx.quake(0.18);
        this.sfx('breach'); if (!quiet && d.amt > 8) ui.hurt();
        break;
      case 'gateHit':
        fx.sparks(FIELD.gate - 0.8, 0.5 + Math.random() * 2, '#d890ff', 5, 6, -1);
        this.gateShake = 0.15; this.gateDmg = (this.gateDmg || 0) + d.amt; this.sfx('gate');
        break;
      case 'gateBlock':
        if (this.time - (this.blockT || -9) > 2.5) { this.blockT = this.time; fx.text(FIELD.gate - 1, 3.2, 'TERLINDUNG', '#d8a8ff', 0.4, true); fx.ring(FIELD.gate, '#c080ff', 1.6, 0.4, 1.6, 1.1); }
        break;
      case 'gateDown':
        for (let i = 0; i < 6; i++) fx.after(i * 0.16, () => { fx.explosion(FIELD.gate + (Math.random() - 0.5) * 2, Math.random() * 3.5, 1.2, '#b050ff'); this.sfx('fireball_hit'); });
        fx.debris(FIELD.gate, 2, '#241a34', 40, 11); fx.flash('#d8b0ff', 0.7); fx.quake(1.2); this.sfx('bossDie');
        if (!quiet) ui.banner('GERBANG HANCUR!', d.bosses.length ? 'Bos keluar dari reruntuhan!' : 'Habisi sisa pasukan Ordo.', d.bosses.length ? 'danger' : '');
        break;
      case 'hit': this.onHit(d); break;
      case 'die': this.onDie(d); break;
      case 'ult':
        fx.ult(d);
        this.sfx('ult_' + d.kind);
        if (!quiet) { ui.cutin(d.u, d.name); this.slow = 0.5; this.slowK = 0.22; }
        break;
      case 'ability': fx.ability(d.u, d.ab, d.targets || []); this.sfx('bossAbility_' + d.ab); break;
      case 'blink': {
        const u = d.u, col = u.side > 0 ? '#3a2a7a' : '#8a2a4a';
        fx.smoke(d.from, 0.9, col, 5, 0.35); fx.smoke(u.x, 0.9, col, 4, 0.35);
        fx.bolt(d.from, 1.1, u.x, 1.1, u.side > 0 ? '#8a7aff' : '#ff6a8a', 0.16, 0.05);
        if (d.t) { fx.slash(d.t.x, 1.1 * d.t.size, u.facing, 1.2 * Math.max(1, d.t.size * 0.8), '#b0a0ff', 2.2 + Math.random(), -1.6 + Math.random(), 0.22); this.sfx('shadow', 0.6); }
        break;
      }
      case 'land': fx.smoke(d.u.x, 0.1, '#b8b0a8', 4, 0.22, 0.4); break;
      case 'attack': if (d.u.st.atk === 'slash' || d.u.st.atk === 'claw') this.sfx('swing'); break;
      case 'melee': this.onMelee(d.u, d.t); break;
      case 'stomp': fx.ring(d.x, '#ffd8a0', 2.2 * d.u.size * 0.8, 0.4); fx.debris(d.x, 0.08, '#8a7a68', 10, 6); fx.smoke(d.x, 0.15, '#b8a890', 5, 0.4, 0.5); fx.quake(0.3); this.sfx('stomp'); break;
      case 'gun': {
        const u = d.u, mx = u.x + u.facing * 0.95 * u.size, my = 1.25 * u.size, ty = 1.0 * d.t.size + Math.random() * 0.4;
        const tx = d.t.x;
        fx.anim(0.09, (g, v, k) => { g.globalCompositeOperation = 'lighter'; glow(g, v, mx, my, 0.45, '#ffb840', 1 - k); g.strokeStyle = `rgba(255,232,160,${1 - k})`; g.lineWidth = 0.04 * v.S; g.beginPath(); g.moveTo(v.X(mx + (tx - mx) * k * 0.6), v.Y(my + (ty - my) * k * 0.6)); g.lineTo(v.X(tx), v.Y(ty)); g.stroke(); g.globalCompositeOperation = 'source-over'; });
        fx.p({ type: 'rock', x: u.x, y: my, vx: -u.facing * (1 + Math.random() * 2), vy: 2 + Math.random() * 2, g: 14, color: '#e8b84a', size: 0.06, life: 0.6, vr: 14 });
        this.sfx('muzzle');
        break;
      }
      case 'shot': this.sfx(d.shot.kind, 0.8); break;
      case 'shotEnd': if (d.hit) { fx.impact(d.shot); this.sfx(d.shot.kind + '_hit', 0.8); } break;
      case 'healed': fx.p({ type: 'plus', x: d.u.x, y: 2, vy: 0.9, color: '#8affb0', size: 0.1, life: 0.8 }); break;
      case 'pick': fx.sparks(FIELD.mine - 0.35, 0.55, '#8af0ff', 5, 4, -1); this.sfx('pick'); break;
      case 'deposit': fx.text(d.u.x, 2.2, '+' + d.amt, '#8af0ff', 0.36); this.sfx('deposit'); break;
      case 'zoneEnd': if (d.zone.kind === 'wall') { fx.debris(d.zone.x, 1.2, '#8a6a42', 22, 5); fx.smoke(d.zone.x, 0.6, '#b89a70', 10, 0.6); this.sfx('rock'); } break;
      case 'over': if (!quiet) { this.sfx(d.win ? 'win' : 'lose'); this.app.onOver(d.win); } break;
    }
  }

  onHit({ u, amt, type, tag, crit, dir }) {
    const fx = this.fx, y = (u.def ? BEAST_H[ENEMY_BEASTS[u.id]] || 2 : 2) * u.size * 0.55, color = HIT_COLOR[type] || '#ffe8b0';
    fx.sparks(u.x, y + (Math.random() - 0.5) * 0.4, color, crit ? 12 : 4, crit ? 9 : 5.5, dir);
    if (type === 'pedang' || type === 'fisik') fx.burst(u.x, y, u.side < 0 ? '#c02850' : '#ff8a8a', 3, 2.5, 0.1, { g: 8 });
    else fx.burst(u.x, y, color, 3, 2.5, 0.18);
    if (tag === 'thermal') { fx.explosion(u.x, y, 1.1, '#6ad8ff'); if (this.time - (this.thermalT || -9) > 0.8) { this.thermalT = this.time; fx.text(u.x, y + 1.6, 'THERMAL SHOCK!', '#bfefff', 0.55, true); } fx.flash('#bfe8ff', 0.25); this.sfx('thermal'); }
    else if (tag === 'absorb' && Math.random() < 0.35) { fx.text(u.x, y + 1, 'DISERAP', '#6ae8ff', 0.3); this.sfx('absorb'); }
    if (amt >= 1) fx.text(u.x, y + 0.8, String(Math.round(amt)), u.side > 0 ? '#ff8a8a' : crit ? '#ffd23a' : amt > 150 ? '#ffb84a' : '#ffffff', crit || amt > 150 ? 0.46 : 0.28, false, u.uid);
    this.sfx('hit', 0.8);
  }

  onMelee(u, t) {
    const fx = this.fx, f = u.facing, y = 1.15 * u.size, st = u.st.atk;
    const tx = Math.abs(t.x - u.x) > 1.6 * u.size ? u.x + f * 1.2 * u.size : t.x;
    if (st === 'slash') {
      const q = u.id === 'qabu';
      fx.slash(u.x + f * 0.15, y, f, (q ? 1.85 : 1.25) * u.size, q ? '#e8e8ff' : u.side > 0 ? '#9fe0ff' : '#ff6a7a', 2.3, -1.2, q ? 0.24 : 0.18, q ? 0.6 : 0.3);
      this.sfx('slash', q ? 1 : 0.6);
      if (q) fx.debris(tx, 0.08, '#5a545c', 3, 4);
    } else if (st === 'claw' || st === 'bite') {
      for (let i = 0; i < 3; i++) fx.slash(tx - f * 0.5, y + 0.3 - i * 0.24, f, 0.8 * u.size, u.side > 0 ? '#b0a0ff' : '#ff5a7a', 1.1, -0.7, 0.16, 0.12);
      this.sfx('slash', 0.35);
    } else if (st === 'punch') fx.burst(tx - f * 0.25, y, '#ffe8c0', 5, 3, 0.16);
  }

  onDie({ u, dir, power, eaten }) {
    const fx = this.fx, vs = this.views.get(u.uid) || this.newView(u);
    this.views.delete(u.uid);
    if (this.selected === u.uid) this.selected = null;
    const beast = this.beastOf(u);
    if (u.id === 'iblis' || beast === 'larva') { fx.burst(u.x, 1, '#ff6ac8', 18, 4, 0.3); fx.smoke(u.x, 0.6, '#5a1a6a', 8, 0.45); }
    else if (eaten) this.corpses.push({ kind: 'eaten', u, vs, x: u.x, y: u.y, t: 0, dur: 0.45, to: this.battle.allies.find(a => a.id === 'iblis')?.x ?? u.x });
    else if (beast) this.corpses.push({ kind: 'beast', u, vs, beast, x: u.x, y: u.y, vx: dir * Math.min(6, 1 + power * 0.6) / Math.sqrt(u.size), vy: Math.min(8, 2 + power * 0.7) / Math.sqrt(u.size), rot: 0, vr: -dir * (2 + power * 0.5), t: 0, dur: 1.7 });
    else {
      if (!vs.J) vs.J = A.solve(A.idle(this.gear(u).style, 0, u.uid, true));
      const p = Math.min(9, 1.5 + power);
      this.corpses.push({ kind: 'rag', u, vs, r: A.ragdoll(vs.J, u.x, u.facing, u.size, u.y, dir * p * 0.8, 1.5 + p * 0.55), t: 0, dur: 2.6 });
    }
    if (this.corpses.length > 22) this.corpses.shift();
    if (u.def?.boss) {
      fx.explosion(u.x, 1.4, 2.2, '#ff4a6a'); fx.burst(u.x, 1.4, '#ffd86a', 40, 10, 0.4); fx.flash('#ffffff', 0.7); fx.quake(1.2);
      fx.text(u.x, 3.6, 'BOS TUMBANG!', '#ffd86a', 0.8, true);
      if (!this.demoMode) { this.slow = 1.1; this.slowK = 0.28; }
      this.sfx('bossDie');
    } else if (beast) { this.sfx('wolfDie'); fx.smoke(u.x, 0.5, '#4a4a58', 4, 0.35); }
    else { this.sfx('die'); if (u.side < 0) fx.smoke(u.x, 0.9, '#2a2038', 3, 0.3); }
    if (u.side < 0 && !this.demoMode) fx.text(u.x + 0.3, 2.4, '+' + u.def.reward + ' 💎', '#8af0ff', 0.3);
  }

  // ------------------------------------------------------------ animasi
  gear(u) { return u.side > 0 ? HERO_GEAR[u.id] : { style: u.id === 'elit' ? 'sword' : u.id === 'pemburu' || u.id === 'kapten' ? 'gun' : 'fist' }; }
  beastOf(u) { return u.side < 0 ? ENEMY_BEASTS[u.id] : u.id === 'iblis' ? 'imp' : null; }
  look(u) {
    if (u.side < 0) return ENEMY_LOOKS[u.id] || ENEMY_LOOKS.agen;
    if (u.id === 'staf') return STAFF_LOOK;
    return { ...HEROES[u.id].look, ...HERO_GEAR[u.id].look, blackArm: u.id === 'renji' && this.battle.level.n >= 11 };
  }
  newView(u) {
    const vs = { phase: Math.random(), wind: 0, lastX: u.x, face: u.facing, t: Math.random() * 10, atkN: 0, lastAtk: -1, alt: false, castDur: 1, lastCast: 0, L: this.look(u), born: 0 };
    this.views.set(u.uid, vs);
    return vs;
  }
  animate(u, dt) {
    const vs = this.views.get(u.uid) || this.newView(u);
    const moved = u.x - vs.lastX; vs.lastX = u.x;
    const moving = u.moveV !== 0 && Math.abs(moved) > 0.0005 && Math.abs(moved) < 0.6;
    vs.born += dt;
    if (u.freeze > 0) return vs;
    vs.t += dt * (u.haste > 0 ? 1.4 : 1);
    vs.face += Math.max(-dt * 14, Math.min(dt * 14, u.facing - vs.face));
    vs.wind += (Math.min(1, moving ? Math.abs(u.moveV) / 3 : u.cast > 0 ? 1 : Math.abs(u.vx) / 4) - vs.wind) * Math.min(1, dt * 6);
    if (u.cast > vs.lastCast + 0.05) vs.castDur = u.cast;
    vs.lastCast = u.cast;
    if (u.atk >= 0 && (vs.lastAtk < 0 || u.atk < vs.lastAtk)) { vs.atkN++; vs.alt = !vs.alt; }
    vs.lastAtk = u.atk;
    const beast = this.beastOf(u);
    if (beast) {
      if (moving) vs.phase += Math.abs(moved) / (u.size * (beast === 'bear' ? 1.0 : beast === 'larva' ? 0.9 : 1.5));
      vs.moving = moving;
      return vs;
    }
    const style = this.gear(u).style, run = Math.abs(u.moveV) > 2.45;
    let key, p, dur = 0.15;
    if (u.y > 0.06) { key = 'air'; p = A.airborne(vs.t); }
    else if (u.stun > 0.05) { key = 'stun'; p = A.stun(vs.t, u.uid); }
    else if (u.cast > 0) { key = 'cast'; p = A.cast(A.clamp(1 - u.cast / vs.castDur), style); dur = 0.08; }
    else if (u.atk >= 0) { key = 'atk' + vs.atkN; p = A.attack(u.st.atk, Math.min(1, u.atk), style, vs.alt); dur = 0.09; }
    else if (u.id === 'staf' && u.mine.s === 'dig' && !moving && !u.inBase) { key = 'dig'; p = A.dig((u.mine.t % 0.8) / 0.8); }
    else if (moving) {
      vs.phase += Math.abs(moved) / (4 * A.stride(run) * u.size);
      key = run ? 'run' : 'walk';
      p = A.locomotion(style, vs.phase, run, u.id === 'staf' && u.mine.s === 'back');
      // jalan mundur: badan tetap menghadap musuh
      if (moved * u.facing < 0) p.lean = -0.08;
    } else if (this.battle.over && this.battle.win && u.side > 0) { key = 'win'; p = A.victory(vs.t, u.uid, style); }
    else {
      const enemies = u.side > 0 ? this.battle.foes : this.battle.allies;
      const combat = enemies.some(e => Math.abs(e.x - u.x) < 7);
      key = combat ? 'ready' : 'idle'; p = A.idle(style, vs.t, u.uid, combat); dur = 0.22;
    }
    let pose = A.blend(vs, key, p, dt, dur);
    if (u.hit > 0 && u.atk < 0) pose = A.mix(pose, A.hurt(), Math.min(1, u.hit / 0.22) * (u.def?.boss ? 0.2 : 0.6));
    vs.J = A.solve(pose);
    vs.expr = u.cast > 0 ? 'ult' : u.hit > 0.08 || u.stun > 0.05 ? 'hurt' : u.atk >= 0 ? 'atk' : null;
    return vs;
  }

  update(dt, real) {
    this.time += real;
    const b = this.battle;
    if (!b) return;
    if (this.demoMode) this.stepDemo(dt);
    for (const u of b.allies) this.animate(u, dt);
    for (const u of b.foes) this.animate(u, dt);
    for (const u of [...b.allies, ...b.foes]) {
      if (u.burn > 0 && Math.random() < dt * 14) this.fx.p({ x: u.x + (Math.random() - 0.5) * 0.4, y: 0.6 + Math.random() * u.size, vy: 1.6, color: Math.random() < 0.5 ? '#ff6a1a' : '#ffd86a', size: 0.17, life: 0.35 });
      if (u.haste > 0 && Math.random() < dt * 6) this.fx.p({ x: u.x - u.facing * 0.3, y: Math.random() * 1.4, vx: -u.facing * 2, color: '#ffd84a', size: 0.09, life: 0.35 });
      if (u.enraged && Math.random() < dt * 20) this.fx.p({ x: u.x + (Math.random() - 0.5) * u.size, y: Math.random() * 2 * u.size, vy: 2, color: '#ff2a2a', size: 0.22, life: 0.4 });
      if (u.cast > 0 && u.card && Math.random() < dt * 40) this.fx.p({ x: u.x + (Math.random() - 0.5) * 1.2, y: Math.random() * 0.4, vy: 2 + Math.random() * 3, color: hex(u.card.color), size: 0.13, life: 0.45 });
    }
    if (b.baseHp < b.baseMax * 0.4 && Math.random() < dt * 5) this.fx.smoke(0.2 + Math.random() * 1.6, 3.4, '#2a2830', 1, 0.5, 1.4);
    // ragdoll dan mayat
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      c.t += dt;
      if (c.kind === 'rag') A.stepRagdoll(c.r, dt);
      else if (c.kind === 'beast') {
        c.x += c.vx * dt; c.y += c.vy * dt; c.vy -= 18 * dt; c.rot += c.vr * dt;
        if (c.y <= 0) { c.y = 0; c.vy = -c.vy * 0.28; if (Math.abs(c.vy) < 1) c.vy = 0; c.vx *= 0.6; c.rot = Math.max(-2.6, Math.min(2.6, c.rot)); c.vr *= 0.25; }
      }
      if (c.t >= c.dur) this.corpses.splice(i, 1);
    }
    for (const s of b.shots) s.y += ((s.target.isGate || s.target.isBase ? 1.3 : 1.05 * s.target.size) - s.y) * Math.min(1, dt * 5);
    this.fx.update(dt);
    this.bg.update(real);
    this.barrier = Math.max(0, this.barrier - real * 3);
    this.gateShake = Math.max(0, (this.gateShake || 0) - real);
    if (this.gateDmg && this.time - (this.gateText || 0) > 0.35) { this.fx.text(FIELD.gate - 0.6, 3.6, String(Math.round(this.gateDmg)), '#e0b8ff', 0.34); this.gateDmg = 0; this.gateText = this.time; }
    if (this.slow > 0) this.slow -= real;
    this.camera(real);
  }
  get timeScale() { return this.slow > 0 ? this.slowK : 1; }

  camera(real) {
    const b = this.battle, v = this.v, W = this.viewW;
    let target = null;
    const ctl = b.control && b.ally(b.control);
    if (ctl) target = ctl.x - W * (ctl.facing > 0 ? 0.4 : 0.6);
    else if (this.demoMode) target = 13 - W * 0.5 + Math.sin(this.time * 0.15) * 2;
    else if (this.follow) {
      let a = -1, f = 99;
      for (const u of b.allies) if (u.id !== 'staf' && !u.inBase && u.x > a) a = u.x;
      for (const u of b.foes) if (u.x < f) f = u.x;
      // titik pandang: pejuang terdepan; kalau musuh sudah menembus, di antara keduanya
      let focus = a > 0 ? a : f < 99 ? f : FIELD.mine;
      if (a > 0 && f < a) focus = (a + f) / 2;
      target = focus - W * 0.46;
    }
    if (target !== null) v.camX += (target - v.camX) * Math.min(1, real * (ctl ? 5 : 1.8));
    else if (!this.dragging) { v.camX += this.camV * real; this.camV *= Math.exp(-4 * real); }
    this.clampCam();
    const s = this.app.settings.shake ? this.fx.shake : 0;
    v.shx = s ? (Math.random() - 0.5) * s * v.S * 0.34 : 0; v.shy = s ? (Math.random() - 0.5) * s * v.S * 0.34 : 0;
  }

  // ------------------------------------------------------------ bangunan
  drawBase(g) {
    const v = this.v, b = this.battle, S = v.S, hp = b.baseHp / b.baseMax;
    if (v.X(5) < -20) return;
    g.save(); g.translate(v.X(0), v.Y(0)); g.scale(S, -S); g.lineJoin = 'round';
    const box = (x, y, w, h, c, lw = 0.07) => { g.beginPath(); g.rect(x, y, w, h); if (lw) { g.lineWidth = lw; g.strokeStyle = OUT; g.stroke(); } g.fillStyle = c; g.fill(); };
    box(-2.4, 0, 2.7, 4.6, '#cdd8ec'); box(-2.4, 4.6, 2.7, 0.3, '#3a6ab8'); box(-1.8, 4.9, 1.3, 0.75, '#aab8d8'); box(-1.2, 5.65, 0.08, 1.1, '#5a6a8a', 0.03);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) box(-2.18 + j * 0.62, 2.1 + i * 0.82, 0.42, 0.52, (i * 4 + j) % 5 === 2 && hp < 0.6 ? '#2a2630' : '#7ac8f0', 0.04);
    box(0.3, 0, 2.0, 2.4, '#b8c4dc'); box(0.3, 2.4, 2.0, 0.24, '#3a6ab8');
    box(0.75, 0, 1.15, 1.65, '#232c44'); box(1.32, 0, 0.03, 1.65, '#6ae8ff', 0); box(0.7, 1.65, 1.25, 0.14, '#ffd23a', 0.04);
    // lambang UPAE: segi enam biru
    g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; g[i ? 'lineTo' : 'moveTo'](-1.05 + Math.cos(a) * 0.62, 1.15 + Math.sin(a) * 0.62); } g.closePath(); g.fillStyle = '#1c3a6a'; g.fill(); g.lineWidth = 0.09; g.strokeStyle = '#6ae8ff'; g.stroke();
    g.save(); g.translate(-1.05, 1.15); g.scale(1, -1); g.scale(0.01, 0.01); g.font = '700 38px Rajdhani, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('UPAE', 0, 3); g.restore();
    // bendera berkibar
    g.beginPath(); g.moveTo(-1.16, 6.72);
    for (let i = 0; i <= 8; i++) g.lineTo(-1.16 + i * 0.16, 6.72 + Math.sin(this.time * 6 - i * 0.7) * 0.07 * (i / 8));
    for (let i = 8; i >= 0; i--) g.lineTo(-1.16 + i * 0.16, 6.22 + Math.sin(this.time * 6 - i * 0.7) * 0.07 * (i / 8));
    g.closePath(); g.fillStyle = '#2ab8e8'; g.fill(); g.lineWidth = 0.05; g.strokeStyle = OUT; g.stroke();
    if (hp < 0.65) { g.strokeStyle = 'rgba(20,14,26,.75)'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(0.1, 4.3); g.lineTo(-0.4, 3.6); g.lineTo(-0.1, 3.0); g.lineTo(-0.7, 2.2); g.moveTo(2.1, 2.2); g.lineTo(1.9, 1.7); g.lineTo(2.2, 1.2); if (hp < 0.35) { g.moveTo(-2.2, 3.9); g.lineTo(-1.6, 3.1); g.lineTo(-1.9, 2.4); g.moveTo(-0.6, 4.6); g.lineTo(-1.1, 3.9); } g.stroke(); }
    g.restore();
    // kubah pelindung
    const pulse = 0.28 + Math.sin(this.time * 2.4) * 0.06 + this.barrier * 0.6;
    g.save(); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = `rgba(106,232,255,${Math.min(1, pulse) * (0.35 + hp * 0.65)})`; g.lineWidth = S * (0.07 + this.barrier * 0.08);
    g.beginPath(); g.ellipse(v.X(0), v.Y(0), S * 2.75, S * 4.1, 0, -Math.PI / 2, 0); g.stroke();
    if (this.barrier > 0.05) { g.fillStyle = `rgba(60,200,255,${this.barrier * 0.16})`; g.beginPath(); g.ellipse(v.X(0), v.Y(0), S * 2.75, S * 4.1, 0, Math.PI, TAU); g.fill(); }
    g.restore();
  }

  drawMine(g) {
    const v = this.v, S = v.S, x = FIELD.mine;
    if (v.X(x + 2) < 0 || v.X(x - 2) > v.w) return;
    g.save(); g.globalCompositeOperation = 'lighter'; glow(g, v, x, 0.5, 1.5, '#28a8d8', 0.4 + Math.sin(this.time * 2) * 0.08); g.restore();
    g.save(); g.translate(v.X(x), v.Y(0)); g.scale(S, -S); g.lineJoin = 'round';
    const shard = (dx, w, h, lean) => {
      g.beginPath(); g.moveTo(dx - w, 0); g.lineTo(dx - w * 0.8 + lean * h, h * 0.75); g.lineTo(dx + lean * h * 1.2, h); g.lineTo(dx + w * 0.8 + lean * h, h * 0.72); g.lineTo(dx + w, 0); g.closePath();
      g.lineWidth = 0.06; g.strokeStyle = OUT; g.stroke(); g.fillStyle = '#3ac8e8'; g.fill();
      g.beginPath(); g.moveTo(dx - w, 0); g.lineTo(dx - w * 0.8 + lean * h, h * 0.75); g.lineTo(dx + lean * h * 1.2, h); g.lineTo(dx, 0); g.closePath(); g.fillStyle = '#a8f4ff'; g.fill();
    };
    shard(0.55, 0.2, 0.8, 0.22); shard(-0.15, 0.24, 1.3, -0.05); shard(0.2, 0.18, 1.0, 0.1); shard(-0.45, 0.15, 0.65, -0.35);
    g.beginPath(); g.ellipse(0.05, 0, 0.85, 0.16, 0, 0, Math.PI); g.fillStyle = '#4a4450'; g.fill(); g.lineWidth = 0.05; g.strokeStyle = OUT; g.stroke();
    g.restore();
    const k = (this.time * 0.9) % 1;
    g.fillStyle = `rgba(255,255,255,${Math.sin(k * Math.PI)})`;
    const sx = v.X(x - 0.2 + Math.floor(this.time * 0.9) % 3 * 0.25), sy = v.Y(1.1);
    g.fillRect(sx - S * 0.12, sy - 1, S * 0.24, 2); g.fillRect(sx - 1, sy - S * 0.12, 2, S * 0.24);
  }

  drawGate(g) {
    const v = this.v, b = this.battle, S = v.S, gate = b.gate, x = FIELD.gate + 0.3;
    if (v.X(x - 3) > v.w) return;
    const sh = this.gateShake > 0 ? (Math.random() - 0.5) * 0.12 : 0;
    g.save(); g.translate(v.X(x + sh), v.Y(0)); g.scale(S, -S); g.lineJoin = 'round';
    const poly = (pts, c, lw = 0.08) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); if (lw) { g.lineWidth = lw; g.strokeStyle = OUT; g.stroke(); } g.fillStyle = c; g.fill(); };
    if (gate.alive) {
      g.beginPath(); g.ellipse(0, 1.9, 1.25, 2.1, 0, 0, TAU); g.fillStyle = '#180624'; g.fill();
      g.save(); g.clip();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) {
        const k = ((this.time * 0.35 + i / 7) % 1), r = 1 - k;
        g.strokeStyle = `rgba(${150 + i * 10},50,255,${k * 0.75})`; g.lineWidth = 0.16 * r + 0.04;
        g.beginPath(); g.ellipse(0, 1.9, 1.3 * r, 2.2 * r, Math.sin(this.time + i) * 0.15, this.time * 3 + i, this.time * 3 + i + 4.4); g.stroke();
      }
      g.fillStyle = 'rgba(210,140,255,.5)'; g.beginPath(); g.ellipse(0, 1.9, 0.3 + Math.sin(this.time * 4) * 0.05, 0.55, 0, 0, TAU); g.fill();
      g.restore();
    }
    const h = gate.alive ? 1 : 0.35;
    poly([-2.0, 0, -1.72, 3.7 * h, -1.3, 4.0 * h, -1.12, 3.4 * h, -1.2, 0], '#241a34');
    poly([1.2, 0, 1.12, 3.4 * h, 1.3, 4.0 * h, 1.75, 3.6 * h, 2.05, 0], '#241a34');
    for (const dx of [-1.55, 1.58]) for (let i = 0; i < 3; i++) if (h === 1) poly([dx - 0.1, 0.7 + i * 0.9, dx, 0.95 + i * 0.9, dx + 0.1, 0.7 + i * 0.9, dx, 0.45 + i * 0.9], `rgba(190,90,255,${0.55 + Math.sin(this.time * 3 + i + dx) * 0.4})`, 0);
    if (gate.alive) {
      poly([-1.75, 3.7, -0.9, 4.6, 0, 4.85, 0.9, 4.6, 1.75, 3.65, 1.1, 3.55, 0.6, 4.0, 0, 4.1, -0.6, 4.0, -1.15, 3.55], '#2e2244');
      // lambang Kurotsuki: bulan hitam bersabit merah
      g.beginPath(); g.arc(0, 4.65, 0.46, 0, TAU); g.fillStyle = '#0c0812'; g.fill(); g.lineWidth = 0.07; g.strokeStyle = '#c81838'; g.stroke();
      g.beginPath(); g.arc(0, 4.65, 0.3, 0.5, 4.2); g.arc(0.1, 4.72, 0.26, 3.8, 0.9, true); g.closePath(); g.fillStyle = '#ff2a4a'; g.fill();
    } else for (const [px, w] of [[-0.8, 0.5], [0.2, 0.8], [0.9, 0.4]]) poly([px - w, 0, px - w * 0.4, w * 0.8, px + w * 0.5, w * 0.6, px + w, 0], '#2a203c');
    g.restore();
    if (gate.alive && b.gateShield) {
      g.save(); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = `rgba(200,130,255,${0.22 + Math.sin(this.time * 3) * 0.08})`; g.lineWidth = S * 0.06;
      g.beginPath(); g.ellipse(v.X(x), v.Y(0), S * 2.5, S * 5.5, 0, Math.PI, TAU); g.stroke();
      g.restore();
    }
  }

  drawFlag(g) {
    const b = this.battle, v = this.v, S = v.S;
    if (this.demoMode || b.command !== 'defend') return;
    const x = v.X(FIELD.line + 1.6), y = v.Y(0) + S * 0.5;
    g.strokeStyle = OUT; g.lineWidth = S * 0.08; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - S * 1.3); g.stroke();
    g.fillStyle = 'rgba(80,210,255,.85)'; g.beginPath(); g.moveTo(x, y - S * 1.3);
    for (let i = 0; i <= 6; i++) g.lineTo(x - i * S * 0.11, y - S * 1.3 + Math.sin(this.time * 7 - i) * S * 0.04);
    g.lineTo(x - S * 0.5, y - S * 0.9); g.lineTo(x, y - S * 0.95); g.fill();
  }

  // ------------------------------------------------------------ pasukan
  unitY(u) { return this.v.Y(u.y) + u.z * this.v.S * 0.5; }
  height(u) { const beast = this.beastOf(u); return (beast ? BEAST_H[beast] : 2.15 * (this.look(u).scale || 1)) * u.size; }

  paintBody(g, u, vs, tint) {
    const beast = this.beastOf(u);
    if (beast) { BEASTS[beast](g, { t: vs.t, tint, phase: vs.phase, moving: vs.moving, atk: u.atk }); return; }
    const gear = this.gear(u), L = vs.L;
    if (!vs.J) return;
    drawHuman(g, vs.J, L, { t: vs.t, tint, wind: vs.wind, expr: vs.expr, weapon: u.side > 0 ? gear.weapon : ENEMY_WEAPON[u.id], offhand: gear.offhand, angry: u.side < 0 });
    // api di kepalan (Renji, Riku) dan rantai (Takeru)
    if (gear.fire && (u.atk >= 0 || u.cast > 0)) for (const h of [vs.J.haF]) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { g.fillStyle = hex(gear.fire) + (i === 2 ? 'ee' : '66'); g.beginPath(); g.arc(h[0] + Math.sin(vs.t * 40 + i) * 0.03, h[1] + i * 0.05, 0.19 - i * 0.05, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over'; }
    if (gear.chain) {
      let x = vs.J.haF[0], y = vs.J.haF[1];
      g.strokeStyle = '#c8d2e6'; g.lineWidth = 0.035;
      for (let i = 0; i < 6; i++) { x -= 0.05 + vs.wind * 0.05; y -= 0.11 - vs.wind * 0.04 + Math.sin(vs.t * 7 - i) * 0.02; g.beginPath(); g.ellipse(x, y, i % 2 ? 0.035 : 0.065, i % 2 ? 0.065 : 0.035, 0, 0, TAU); g.stroke(); }
    }
  }

  drawUnit(g, u) {
    const v = this.v, S = v.S, vs = this.views.get(u.uid);
    if (!vs || u.inBase) return;
    const x = v.X(u.x), gy = v.Y(0) + u.z * S * 0.5;
    if (x < -S * 5 || x > v.w + S * 5) return;
    const y = this.unitY(u), scale = (vs.L.scale && !this.beastOf(u) ? vs.L.scale : 1) * u.size * (u.side > 0 ? 1 : 0.98);
    // bayangan
    g.fillStyle = 'rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(x, gy, S * 0.46 * scale / (1 + u.y * 0.3), S * 0.11 * scale / (1 + u.y * 0.3), 0, 0, TAU); g.fill();
    if (u.def?.boss) { g.globalCompositeOperation = 'lighter'; glow(g, v, u.x, 0.9 * u.size, 1.7 * u.size, hex(vs.L.glow || u.def.glow || u.def.tint || 0x8a1a3a), 0.36 + Math.sin(this.time * 4) * 0.08); g.globalCompositeOperation = 'source-over'; }
    const ring = b => { g.strokeStyle = b; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, gy, S * 0.62 * scale, S * 0.18 * scale, 0, 0, TAU); g.stroke(); };
    if (this.battle.control === u.uid) ring('#6affd8'); else if (this.selected === u.uid) ring('#ffe04a');
    let face = vs.face;
    if (Math.abs(face) < 0.35) face = 0.35 * (u.facing || 1);
    const pop = vs.born < 0.25 && u.side < 0 ? vs.born / 0.25 : 1;
    g.save(); g.translate(x, y); g.scale(S * scale * face * (0.6 + pop * 0.4), -S * scale * pop);
    this.paintBody(g, u, vs, u.freeze > 0 ? 'ice' : u.hit > 0.15 ? 'hit' : null);
    g.restore();
    const h = this.height(u);
    if (u.freeze > 0) {
      g.fillStyle = 'rgba(160,225,255,.34)'; g.strokeStyle = 'rgba(220,250,255,.85)'; g.lineWidth = 1.5;
      const w = S * 0.55 * scale, H = h * S * 0.98;
      g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * 1.1, y - H * 0.6); g.lineTo(x - w * 0.4, y - H * 1.05); g.lineTo(x + w * 0.5, y - H * 0.95); g.lineTo(x + w * 1.1, y - H * 0.55); g.lineTo(x + w, y); g.closePath(); g.fill(); g.stroke();
    }
    if (u.shield > 0) { g.strokeStyle = 'rgba(140,220,255,.75)'; g.lineWidth = 2; g.fillStyle = 'rgba(120,200,255,.12)'; g.beginPath(); g.ellipse(x, y - h * S * 0.5, S * 0.75 * scale, h * S * 0.62, 0, 0, TAU); g.fill(); g.stroke(); }
    const top = y - h * S;
    if (u.stun > 0.05) for (let i = 0; i < 3; i++) { const a = this.time * 5 + i * 2.1; this.star(g, x + Math.cos(a) * S * 0.38, top - S * 0.02 + Math.sin(a) * S * 0.12, S * 0.11, '#ffe04a'); }
    if (u.mark > 0) { g.strokeStyle = '#ff4a4a'; g.lineWidth = 2; const r = S * 0.2, cy = top - S * 0.34; g.beginPath(); g.arc(x, cy, r, 0, TAU); g.moveTo(x - r * 1.6, cy); g.lineTo(x + r * 1.6, cy); g.moveTo(x, cy - r * 1.6); g.lineTo(x, cy + r * 1.6); g.stroke(); }
  }
  star(g, x, y, r, c) {
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fillStyle = c; g.fill();
  }

  drawCorpse(g, c) {
    const v = this.v, S = v.S, u = c.u;
    g.globalAlpha = Math.min(1, (c.dur - c.t) * 1.8);
    g.save();
    if (c.kind === 'rag') {
      const r = c.r, J = A.ragJoints(r), k = r.sc, P = {};
      for (const key in J) P[key] = Array.isArray(J[key]) ? [J[key][0] / k, J[key][1] / k] : J[key];
      g.translate(v.X(0), v.Y(0) + u.z * S * 0.5); g.scale(S * k, -S * k);
      const f = Math.atan2(P.haF[1] - P.elF[1], P.haF[0] - P.elF[0]);
      const gear = this.gear(u);
      drawHuman(g, P, c.vs.L, { t: c.vs.t + c.t, wind: Math.max(0, 1 - c.t), expr: 'dead', mirror: r.facing < 0, wa: f, tint: c.t < 0.1 ? 'hit' : c.t > 1.2 ? 'off' : null, weapon: u.side > 0 ? gear.weapon : ENEMY_WEAPON[u.id], offhand: gear.offhand });
    } else if (c.kind === 'beast') {
      g.translate(v.X(c.x), v.Y(c.y) + u.z * S * 0.5);
      g.translate(0, -S * 0.5 * u.size); g.rotate(-c.rot); g.translate(0, S * 0.5 * u.size);
      g.scale(S * u.size * u.facing, -S * u.size);
      BEASTS[c.beast](g, { t: c.vs.t, tint: c.t < 0.1 ? 'hit' : c.t > 0.9 ? 'off' : null, phase: c.vs.phase, moving: false, atk: -1 });
    } else {
      const k = c.t / c.dur, x = c.x + (c.to - c.x) * k * k;
      g.translate(v.X(x), v.Y(1 + Math.sin(k * Math.PI) * 0.6)); g.rotate(k * 8); g.scale(S * (1 - k) * u.size * u.facing, -S * (1 - k) * u.size); g.translate(0, -1);
      this.paintBody(g, u, c.vs, 'off');
    }
    g.restore();
    g.globalAlpha = 1;
  }

  drawBars(g) {
    const v = this.v, S = v.S, b = this.battle;
    const bar = (x, y, w, h, p, c) => { g.fillStyle = 'rgba(8,6,16,.75)'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2); g.fillStyle = c; g.fillRect(x - w / 2, y, w * Math.max(0, p), h); };
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const names = [];
    for (const u of [...b.allies, ...b.foes]) {
      if (u.inBase) continue;
      const x = v.X(u.x);
      if (x < -40 || x > v.w + 40) continue;
      const y = this.unitY(u) - this.height(u) * S - S * 0.14;
      if (u.hp < u.max && !u.def?.boss) bar(x, y, S * 0.8 * Math.min(1.5, u.size), Math.max(3, S * 0.075), u.hp / u.max, u.side > 0 ? '#4ae87a' : '#ff4a5a');
      if (u.side > 0 && u.card && !u.card.multi && !this.demoMode) {
        const px = Math.max(10, S * 0.25);
        g.font = `700 ${px}px Rajdhani, system-ui, sans-serif`; g.lineWidth = 3; g.strokeStyle = 'rgba(8,6,16,.8)';
        // nama yang bertumpuk digeser ke atas
        const w = g.measureText(u.card.short).width;
        let ny = y - 3;
        for (let i = 0; i < 6 && names.some(n => Math.abs(n.x - x) < (n.w + w) / 2 + 2 && Math.abs(n.y - ny) < px); i++) ny -= px;
        names.push({ x, y: ny, w });
        g.strokeText(u.card.short, x, ny); g.fillStyle = u.card.rarity === 'S' ? '#ffc23a' : u.card.rarity === 'A' ? '#d890ff' : '#8ad8ff'; g.fillText(u.card.short, x, ny);
      }
      if (b.control === u.uid) { const ay = y - S * 0.6 + Math.sin(this.time * 6) * 3; g.fillStyle = '#6affd8'; g.beginPath(); g.moveTo(x - S * 0.18, ay); g.lineTo(x + S * 0.18, ay); g.lineTo(x, ay + S * 0.22); g.fill(); }
    }
    if (!this.demoMode) {
      bar(v.X(1.0), v.Y(4.75 + 0), S * 2.2, Math.max(4, S * 0.13), b.baseHp / b.baseMax, b.baseHp > b.baseMax * 0.4 ? '#3ad8ff' : '#ff4a4a');
      if (b.gate.alive) bar(v.X(FIELD.gate + 0.3), v.Y(5.55), S * 2.2, Math.max(4, S * 0.13), b.gate.hp / b.gate.max, '#c060ff');
    }
  }

  draw(dt) {
    const g = this.g, v = this.v, b = this.battle;
    g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    if (!b) { g.fillStyle = '#080814'; g.fillRect(0, 0, v.w, v.h); return; }
    this.bg.drawBack(g, v);
    this.drawGate(g);
    this.drawBase(g);
    this.drawMine(g);
    this.drawFlag(g);
    for (const z of b.zones) this.fx.zoneBack(g, v, z);
    this.fx.drawBack(g, v);
    for (const c of this.corpses) this.drawCorpse(g, c);
    const list = [...b.allies, ...b.foes].sort((a, c) => a.z - c.z);
    for (const z of b.zones) if (z.isWall) list.push({ wall: z, z: 0.2 });
    list.sort((a, c) => a.z - c.z);
    for (const u of list) u.wall ? this.fx.zone(g, v, u.wall) : this.drawUnit(g, u);
    for (const s of b.shots) this.fx.shot(g, v, s);
    for (const z of b.zones) if (!z.isWall) this.fx.zone(g, v, z);
    this.fx.drawFront(g, v);
    this.drawBars(g);
    this.fx.drawTexts(g, v);
    this.bg.drawFront(g, v, dt);
    this.fx.drawFlash(g, v);
  }

  // pasukan di titik layar (untuk ketukan)
  unitAt(px, py) {
    const v = this.v, b = this.battle;
    let best = null, bd = 1e9;
    for (const u of b.allies) {
      if (u.inBase || u.id === 'staf') continue;
      const x = v.X(u.x), y = this.unitY(u), h = this.height(u) * v.S;
      if (Math.abs(px - x) > Math.max(24, v.S * 0.65) || py > y + 14 || py < y - h - 24) continue;
      const d = Math.abs(px - x) + Math.abs(py - (y - h / 2)) * 0.3;
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  }
}
