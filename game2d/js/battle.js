// Aturan pertempuran (tanpa gambar): medan satu garis, pasukan UPAE kiri, Ordo kanan.
import { HEROES, ENEMIES, parseWave } from './data.js';
import { UNITS, MELEE } from './units.js';

export const FIELD = { door: 2.6, mine: 7, line: 12, gate: 46 };
export const POP_MAX = 12;
export const MINER_MAX = 4;
export const BASE_HP = 1000;
const ELEMENTAL = new Set(['api', 'es', 'angin', 'tanah', 'api_biru', 'kabut', 'gelap', 'sonik']);
const SHOT_SPEED = { fireball: 11, lance: 16, blade: 12, kunai: 18, bluefire: 10, mist: 8, ball: 12, demonfire: 10, analyze: 14, chain: 22, sonic: 13, bolt: 15, thunderbolt: 40 };
// pengali kekuatan musuh per level (disetel dengan simulasi bot)
export const LEVEL_POWER = [2.2, 2.7, 2.7, 2.8, 3.1, 3.4, 2.3, 2.7, 2.7, 1.8, 5, 5, 2.2, 2.8, 1.75, 1.08, 0.88, 0.88, 0.74, 0.52];

const radius = u => u.isGate ? 1.4 : u.isBase ? 0.3 : u.isWall ? 0.5 : 0.28 * u.size;
const gap = (a, b) => Math.abs(a.x - b.x) - radius(b) - (a.size - 1) * 0.3;

export class Battle {
  constructor(level, deck, stars = {}, emit = () => {}, rand = Math.random, diff = 1) {
    this.level = level; this.deck = deck.slice(); this.stars = stars; this.emit = emit; this.rand = rand;
    const n = level.n;
    this.k = LEVEL_POWER[n - 1] * diff;
    this.crystals = 200 + n * 14;
    this.baseMax = this.baseHp = BASE_HP;
    this.gate = { isGate: true, alive: true, x: FIELD.gate, y: 0, size: 1, side: -1, hp: 1500 + n * 260, max: 1500 + n * 260 };
    this.base = { isBase: true, alive: true, x: FIELD.door - 0.6, y: 0, size: 1, side: 1 };
    this.allies = []; this.foes = []; this.shots = []; this.zones = []; this.timers = [];
    this.cool = {}; this.command = 'defend';
    this.control = null; this.input = { dir: 0, attack: false };
    this.waves = level.waves.map(w => parseWave(w, 1));
    this.wave = 0; this.queue = []; this.waveClock = 0; this.nextIn = 18;
    this.uid = 1; this.kills = 0; this.time = 0; this.over = false; this.win = false;
    this.allies.push(this.make(1, 'staf', FIELD.door));
  }

  make(side, id, x) {
    const st = UNITS[id], card = side > 0 ? HEROES[id] : null, def = side < 0 ? ENEMIES[id] : null;
    const star = side > 0 ? 1 + 0.1 * ((this.stars[id] || 1) - 1) : 1;
    const hp = side > 0 ? st.hp * star : def.hp * this.k * (def.boss ? 1.5 : 1.7);
    return {
      uid: this.uid++, side, id, st, card, def, x, z: this.rand() * 1.2 - 0.6, y: 0, vx: 0, vy: 0,
      hp, max: hp, shield: 0, dmgMul: side > 0 ? star : Math.sqrt(this.k) * 1.25, facing: side, size: id === 'hayato50' ? 1.6 : def?.size || (def?.boss ? 1.35 : 1),
      cd: 0.3, atk: -1, atkDur: 0.5, hitDone: false, target: null,
      freeze: 0, stun: 0, slow: 0, slowF: 0, root: 0, burn: 0, burnDps: 0, mark: 0, haste: 0, hit: 0, cast: 0,
      moveV: 0, alive: true, ult: card ? card.cd * 0.4 : 0, inBase: false, mine: { s: 'go', t: 0 },
      abil: def?.every ? def.every * 0.7 : 0, abilN: 0, blink: def?.blink || 0, enraged: false,
    };
  }

  // ------------------------------------------------------------ perintah pemain
  cost(id) { return id === 'staf' ? UNITS.staf.cost : HEROES[id].cost; }
  count(id) { return this.allies.filter(u => u.id === id).length; }
  canDeploy(id) {
    if (this.over || this.crystals < this.cost(id) || this.cool[id] > 0) return false;
    if (id === 'staf') return this.count('staf') < MINER_MAX;
    return (HEROES[id].multi || !this.count(id)) && this.allies.length < POP_MAX;
  }
  deploy(id) {
    if (!this.canDeploy(id)) return false;
    this.crystals -= this.cost(id);
    this.cool[id] = id === 'staf' || HEROES[id].multi ? UNITS[id].cool : 2;
    const u = this.make(1, id, FIELD.door - 0.7);
    this.allies.push(u);
    this.emit('deploy', { u });
    return u;
  }
  setCommand(c) { this.command = c; this.emit('command', { c }); }
  setControl(uid) { this.control = uid; this.input.dir = 0; this.input.attack = false; }
  ally(uid) { return this.allies.find(u => u.uid === uid); }

  callWave() {
    if (this.over || this.queue.length || this.wave >= this.waves.length || !this.gate.alive) return false;
    this.crystals += 30;
    this.startWave();
    return true;
  }
  startWave() {
    const groups = this.waves[this.wave++];
    const q = [];
    for (const g of groups) {
      const boss = ENEMIES[g.type].boss;
      const count = boss ? g.count : Math.max(1, Math.round(g.count));
      for (let i = 0; i < count; i++) q.push({ type: g.type, t: g.delay * 1.4 + i * g.gap * 1.4 });
    }
    this.queue = q.sort((a, b) => a.t - b.t);
    this.waveClock = 0;
    this.emit('wave', { n: this.wave, total: this.waves.length, boss: groups.map(g => ENEMIES[g.type]).find(d => d.boss) });
  }
  spawn(id, x = this.gate.x - 0.8) {
    const u = this.make(-1, id, x + this.rand() * 0.4);
    this.foes.push(u);
    this.emit('spawn', { u });
    return u;
  }

  after(t, fn) { this.timers.push({ t, fn }); }

  // ------------------------------------------------------------ damage
  status(u, kind, dur, val) {
    if (!u.alive || u.isGate || u.isBase || u.isWall) return;
    const boss = u.def?.boss;
    if (u.id === 'qabu' && (kind === 'stun' || kind === 'root' || kind === 'freeze')) return;
    if (boss && (kind === 'stun' || kind === 'freeze' || kind === 'root')) dur *= 0.35;
    if (kind === 'burn') { u.burn = Math.max(u.burn, dur); u.burnDps = Math.max(val, u.burnDps * (u.burn > 0 ? 1 : 0)); }
    else if (kind === 'slow') { u.slow = Math.max(u.slow, dur); u.slowF = val; }
    else u[kind] = Math.max(u[kind], dur);
    if (kind === 'stun' || kind === 'freeze') u.atk = -1;
  }

  damage(t, amt, type = 'fisik', o = {}) {
    if (!t || !t.alive) return 0;
    if (t.isWall) { t.hp -= amt; if (t.hp <= 0) { t.alive = false; t.t = 0; } return amt; }
    if (t.isBase) {
      this.baseHp -= amt; this.emit('baseHit', { amt });
      if (this.baseHp <= 0) { this.baseHp = 0; this.end(false); }
      return amt;
    }
    if (t.isGate) {
      if (this.gateShield) { this.emit('gateBlock', {}); return 0; }
      t.hp -= amt; this.emit('gateHit', { amt, type });
      if (t.hp <= 0) this.gateDown();
      return amt;
    }
    if (t.inBase) return 0;
    let tag = null;
    if (t.side < 0) {
      const d = t.def;
      if (d.absorb && ELEMENTAL.has(type)) { amt *= 0.4; tag = 'absorb'; }
      if (d.armor && t.freeze <= 0 && type !== 'pedang') amt *= 1 - d.armor;
      if (t.freeze > 0 && type.startsWith('api') && !o.dot) { amt *= 3; t.freeze = 0; tag = 'thermal'; }
      if (t.mark > 0) amt *= 1.25;
    }
    if (t.shield > 0) { const a = Math.min(t.shield, amt); t.shield -= a; amt -= a; }
    t.hp -= amt;
    const dir = o.dir || -t.side, heavy = t.def?.boss || t.size > 1.4 || t.id === 'qabu' || t.id === 'genda';
    if (!o.dot) {
      t.hit = 0.22;
      if (o.knock && !t.def?.boss) t.vx += dir * o.knock * (heavy ? 0.25 : 1);
      if (o.launch && !heavy) { t.vy = o.launch; t.y = Math.max(t.y, 0.02); t.atk = -1; }
      this.emit('hit', { u: t, amt, type, tag, crit: o.crit, dir });
    }
    if (t.hp <= 0) this.kill(t, { dir, power: (o.launch || 0) + (o.knock || 0) + Math.min(6, amt / 40) });
    return amt;
  }

  kill(u, o = {}) {
    if (!u.alive) return;
    u.alive = false;
    const list = u.side > 0 ? this.allies : this.foes;
    list.splice(list.indexOf(u), 1);
    if (u.side < 0) { this.kills++; this.crystals += u.def.reward; }
    else {
      if (u.id !== 'staf') this.cool[u.id] = u.st.cool;
      if (this.control === u.uid) this.setControl(null);
    }
    this.emit('die', { u, dir: o.dir || -u.side, power: o.power || 2, eaten: o.eaten });
  }

  gateDown() {
    const g = this.gate;
    g.alive = false; g.hp = 0;
    // sisa gelombang batal, kecuali bos yang belum keluar
    const bosses = [];
    for (const q of this.queue) if (ENEMIES[q.type].boss) bosses.push(q.type);
    for (const w of this.waves.slice(this.wave)) for (const grp of w) if (ENEMIES[grp.type].boss) bosses.push(grp.type);
    this.queue = []; this.wave = this.waves.length;
    this.emit('gateDown', { bosses });
    bosses.forEach((id, i) => this.after(1.2 + i * 1.5, () => this.spawn(id, g.x - 2)));
    this.pendingBoss = bosses.length;
    if (bosses.length) this.after(1.4 + bosses.length * 1.5, () => { this.pendingBoss = 0; });
  }

  // ------------------------------------------------------------ pencarian
  nearest(u, list, max, filter) {
    let best = null, bd = max;
    for (const t of list) {
      if (!t.alive || t.inBase || (filter && !filter(t))) continue;
      const d = gap(u, t);
      if (d <= bd) { best = t; bd = d; }
    }
    return best;
  }
  area(x, r, side) { return (side > 0 ? this.foes : this.allies).filter(t => t.alive && !t.inBase && Math.abs(t.x - x) <= r + radius(t)); }
  blast(x, r, amt, type, o = {}, fn) {
    for (const t of this.area(x, r, 1)) { this.damage(t, amt, type, { ...o, dir: t.x >= x ? 1 : -1 }); if (fn && t.alive) fn(t); }
    if (this.gate.alive && Math.abs(this.gate.x - x) <= r + 1) this.damage(this.gate, amt * 0.35, type);
  }
  lead() { return this.foes.reduce((a, f) => !a || f.x < a.x ? f : a, null); }
  cluster(r) {
    let best = this.foes[0] || null, n = 0;
    for (const f of this.foes) { const c = this.foes.filter(o => Math.abs(o.x - f.x) <= r).length; if (c > n) { n = c; best = f; } }
    return best;
  }
  // gerbang baru bisa dihancurkan setelah gelombang terakhir keluar
  get gateShield() { return this.wave < this.waves.length; }
  get limitBreak() { return this.baseHp <= this.baseMax * 0.35; }
  ultName(u) { return u.id === 'renji' && this.limitBreak ? 'LIMIT BREAKER: Fire Dragon Punch' : u.card.ult; }
  ultReady(u) {
    return !!u.card && u.alive && !this.over && u.ult <= 0 && u.stun <= 0 && u.freeze <= 0 && !u.inBase &&
      (this.foes.length > 0 || u.id === 'shiori');
  }

  // ------------------------------------------------------------ jurus
  castUlt(u) {
    if (!this.ultReady(u)) return false;
    const P = u.dmgMul, R = { u, name: this.ultName(u), x: u.x };
    const lead = this.lead();
    if (lead && u.id !== 'shiori') u.facing = lead.x >= u.x ? 1 : -1;
    u.atk = -1; u.cast = 1.0; u.ult = u.card.cd * 0.8;
    const zone = z => { z.uid = this.uid++; z.dir = z.dir || u.facing; z.tick = 0; this.zones.push(z); R.zone = z; return z; };
    switch (u.id) {
      case 'renji':
        if (this.limitBreak) {
          const c = this.cluster(4); R.kind = 'limit'; R.x = c ? c.x : u.x + 5; R.r = 7;
          this.after(1.0, () => this.blast(R.x, R.r, 1100 * P, 'api', { launch: 9 }, t => this.status(t, 'burn', 4, 40 * P)));
          u.ult = u.card.cd * 1.2;
        } else { R.kind = 'dragon'; zone({ kind: 'dragon', x: u.x + u.facing, v: 11, t: 2.4, hit: new Set(), dmg: 320 * P }); }
        break;
      case 'qabu':
        R.kind = 'bigslash'; R.r = 8; R.x = u.x + u.facing * 4;
        this.after(0.55, () => this.blast(R.x, R.r, 520 * P, 'pedang', { launch: 6, knock: 4 }, t => this.status(t, 'stun', 0.8)));
        break;
      case 'kaito': {
        const c = this.cluster(3.5); R.kind = 'glacial'; R.x = c.x; R.r = 3.8; R.dur = 4.5;
        this.after(0.35, () => this.blast(R.x, R.r, 120 * P, 'es', {}, t => this.status(t, 'freeze', R.dur)));
        break;
      }
      case 'yuna': R.kind = 'tornado'; zone({ kind: 'tornado', x: Math.min(lead.x - 0.5, u.x + 5), v: 2.6, r: 2.0, dps: 90 * P, t: 5, dir: 1 }); break;
      case 'genda': {
        R.kind = 'wall';
        const x = Math.max(u.x + 1.2, Math.min(u.x + 6, lead.x - 1.6));
        const z = zone({ kind: 'wall', isWall: true, alive: true, x, size: 1, hp: 1600 * P, max: 1600 * P, t: 12 });
        R.x = z.x;
        this.blast(x, 2, 130 * P, 'tanah', { launch: 5 }, t => this.status(t, 'stun', 1));
        break;
      }
      case 'takeru': R.kind = 'metal'; R.r = 4.5; R.x = u.x + u.facing * 2.5;
        this.after(0.7, () => this.blast(R.x, R.r, 240 * P, 'logam', { knock: 3 }, t => this.status(t, 'stun', 2.2)));
        break;
      case 'rukno': { const c = this.cluster(2.5); R.kind = 'kunairain'; R.x = c.x; zone({ kind: 'kunairain', x: c.x, r: 2.6, dps: 170 * P, type: 'fisik', t: 2.4 }); break; }
      case 'riku': { const c = this.cluster(3); R.kind = 'net'; R.x = c.x; zone({ kind: 'net', x: c.x, r: 3, dps: 75 * P, type: 'api_biru', t: 6, slow: 0.55 }); break; }
      case 'sora': { const c = this.cluster(3.2); R.kind = 'poison'; R.x = c.x; zone({ kind: 'poison', x: c.x, r: 3.2, dps: 80 * P, type: 'kabut', t: 7, slow: 0.3 }); break; }
      case 'kuro':
        R.kind = 'shadowstep'; u.cast = 1.1;
        for (let i = 0; i < 6; i++) this.after(0.12 + i * 0.14, () => {
          const t = this.foes.filter(f => Math.abs(f.x - u.x) < 11).sort((a, b) => b.hp - a.hp)[i % 3] || this.lead();
          if (!t || !u.alive) return;
          const from = u.x;
          u.x = t.x - (i % 2 ? -0.9 : 0.9); u.facing = t.x >= u.x ? 1 : -1;
          this.emit('blink', { u, from, t });
          this.damage(t, 150 * P, 'bayangan', { knock: 1 });
        });
        break;
      case 'jiro': R.kind = 'sonicwave'; R.r = 6;
        this.after(0.25, () => this.blast(u.x, R.r, 130 * P, 'sonik', { knock: 6, launch: 3 }, t => this.status(t, 'stun', 3)));
        break;
      case 'iblis': {
        R.kind = 'devour'; R.victims = [];
        const small = this.foes.filter(f => !f.def.boss && f.max <= 420 * this.k && Math.abs(f.x - u.x) < 7).slice(0, 3);
        for (const f of small) { R.victims.push({ x: f.x }); this.crystals += f.def.reward; this.kill(f, { eaten: true }); }
        if (!small.length) { const t = this.lead(); R.victims.push({ x: t.x }); this.damage(t, 340 * P, 'gelap'); }
        break;
      }
      case 'prajurit': { const c = this.cluster(2.4); R.kind = 'grenade'; R.x = c.x; R.r = 2.4;
        this.after(0.65, () => this.blast(R.x, R.r, 170 * P, 'fisik', { launch: 7, knock: 3 }, t => this.status(t, 'stun', 0.6)));
        break; }
      case 'sato': R.kind = 'flare'; R.r = 9;
        this.after(0.3, () => this.blast(u.x, R.r, 45 * P, 'fisik', {}, t => { this.status(t, 'mark', 7); this.status(t, 'stun', 1.5); }));
        break;
      case 'haruto': R.kind = 'cheer'; R.r = 8;
        for (const a of this.allies) if (Math.abs(a.x - u.x) <= R.r) this.status(a, 'haste', 7);
        break;
      case 'shiori': R.kind = 'heal';
        this.baseHp = Math.min(this.baseMax, this.baseHp + 180);
        for (const a of this.allies) { a.hp = Math.min(a.max, a.hp + a.max * 0.4); a.stun = 0; a.freeze = 0; a.burn = 0; }
        break;
    }
    this.emit('ult', R);
    return true;
  }

  // ------------------------------------------------------------ putaran
  update(dt) {
    if (this.over) { this.stepShots(dt); return; }
    this.time += dt;
    this.crystals += dt * (1.2 + this.level.n * 0.05 + (this.count('iblis') ? 2 : 0));
    for (const k in this.cool) if (this.cool[k] > 0) this.cool[k] -= dt;
    for (let i = this.timers.length - 1; i >= 0; i--) if ((this.timers[i].t -= dt) <= 0) this.timers.splice(i, 1)[0].fn();
    if (this.over) return;

    if (this.queue.length) {
      this.waveClock += dt;
      while (this.queue.length && this.queue[0].t <= this.waveClock) this.spawn(this.queue.shift().type);
      if (!this.queue.length) this.nextIn = 26;
    } else if (this.wave < this.waves.length && this.gate.alive) {
      this.nextIn -= dt;
      if (this.wave && !this.foes.length) this.nextIn = Math.min(this.nextIn, 7);
      if (this.nextIn <= 0) this.startWave();
    }

    for (const u of this.allies.slice()) if (u.alive && this.stepBody(u, dt)) (u.id === 'staf' ? this.stepMiner(u, dt) : this.stepAlly(u, dt));
    for (const u of this.foes.slice()) if (u.alive && !this.over && this.stepBody(u, dt)) this.stepFoe(u, dt);
    this.stepShots(dt);
    this.stepZones(dt);
    this.spread(this.allies, dt); this.spread(this.foes, dt);

    if (!this.over && !this.queue.length && !this.pendingBoss && this.wave >= this.waves.length && !this.foes.length && this.time > 4) this.end(true);
  }

  // status, lontaran, dan dorongan; hasil false = tidak bisa bertindak
  stepBody(u, dt) {
    u.moveV = 0;
    for (const k of ['freeze', 'stun', 'slow', 'root', 'mark', 'haste', 'hit', 'cast']) if (u[k] > 0) u[k] -= dt;
    u.cd -= dt * (u.haste > 0 ? 1.7 : 1);
    if (u.card) u.ult -= dt;
    if (u.burn > 0) { u.burn -= dt; this.damage(u, u.burnDps * dt, 'api', { dot: true }); if (!u.alive) return false; }
    if (Math.abs(u.vx) > 0.05) { u.x = Math.max(FIELD.door - 0.8, Math.min(FIELD.gate, u.x + u.vx * dt)); u.vx *= Math.exp(-6 * dt); } else u.vx = 0;
    if (u.y > 0 || u.vy > 0) {
      u.y += u.vy * dt; u.vy -= 18 * dt;
      if (u.y <= 0) { u.y = 0; u.vy = 0; u.stun = Math.max(u.stun, 0.35); this.emit('land', { u }); }
      return false;
    }
    if (u.freeze > 0 || u.stun > 0) return false;
    if (u.atk >= 0) {
      u.atk += (dt / u.atkDur) * (u.haste > 0 ? 1.5 : 1);
      if (!u.hitDone && u.atk >= 0.43) { u.hitDone = true; this.resolve(u); }
      if (u.atk >= 1) u.atk = -1;
    }
    return true;
  }

  walk(u, x, dt, mul = 1) {
    if (u.atk >= 0 || u.root > 0 || u.cast > 0) return false;
    const d = x - u.x;
    if (Math.abs(d) < 0.08) return true;
    const spd = (u.side > 0 ? u.st.spd : u.def.speed) * (u.slow > 0 ? 1 - u.slowF : 1) * (u.enraged ? 1.5 : 1) * (u.haste > 0 ? 1.3 : 1) * mul;
    const step = Math.min(Math.abs(d), spd * dt);
    u.facing = d > 0 ? 1 : -1;
    u.x += Math.sign(d) * step;
    u.moveV = Math.sign(d) * spd;
    return false;
  }

  startAttack(u, t) {
    u.atk = 0; u.hitDone = false; u.target = t;
    u.atkDur = Math.max(0.24, Math.min(u.st.rate * 0.85, 0.62));
    u.cd = u.st.rate;
    if (Math.abs(t.x - u.x) > 0.05) u.facing = t.x >= u.x ? 1 : -1;
    this.emit('attack', { u, t });
  }

  resolve(u) {
    const st = u.st, reach = st.range + 0.7;
    let t = u.target;
    if (!t || !t.alive || t.inBase) t = this.nearest(u, u.side > 0 ? this.foes : this.allies, reach);
    if (!t) return;
    let dmg = st.dmg * u.dmgMul * (u.enraged ? 1.3 : 1);
    const crit = st.crit && this.rand() < st.crit;
    if (crit) dmg *= 2.5;
    const type = st.type || 'fisik';
    if (MELEE.has(st.atk)) {
      if (gap(u, t) > reach) return;
      const o = { knock: st.atk === 'stomp' ? 3 : st.atk === 'slash' ? 2.2 : 1.1, launch: st.atk === 'stomp' ? 3.5 : 0, crit };
      if (st.splash && !t.isGate && !t.isBase && !t.isWall) {
        for (const e of this.area(t.x, st.splash * 0.6, u.side).filter(e => (e.x - u.x) * u.facing > -0.5)) this.damage(e, dmg, type, { ...o, dir: u.facing });
        if (st.atk === 'stomp') this.emit('stomp', { x: t.x, u });
      } else this.damage(t, dmg, type, { ...o, dir: u.facing });
      this.emit('melee', { u, t });
      return;
    }
    if (st.atk === 'gun') {
      this.emit('gun', { u, t });
      this.damage(t, dmg, type, { dir: u.facing, knock: 0.5, crit });
      if (st.mark) this.status(t, 'mark', 3);
      return;
    }
    if (st.heal) {
      const hurt = this.allies.filter(a => a.alive && a.hp < a.max && Math.abs(a.x - u.x) < 6).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      if (hurt) { hurt.hp = Math.min(hurt.max, hurt.hp + st.heal * u.dmgMul); this.emit('healed', { u: hurt }); }
    }
    this.shots.push({
      uid: this.uid++, kind: st.atk, side: u.side, x: u.x + u.facing * 0.5 * u.size, y: 1.25 * u.size + (st.fly || 0), dir: u.facing,
      sx: u.x, target: t, tx: t.x, dmg, type, splash: st.splash, pierce: st.pierce, crit, knock: st.knock, hit: new Set(), speed: SHOT_SPEED[st.atk] || 12,
    });
    this.emit('shot', { shot: this.shots[this.shots.length - 1], u });
  }

  stepShots(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      if (s.target.alive && !s.target.inBase) s.tx = s.target.x;
      const step = s.speed * dt;
      s.x += s.dir * step;
      const victims = s.side > 0 ? this.foes : this.allies;
      if (s.pierce) {
        for (const e of victims.slice()) if (!s.hit.has(e.uid) && Math.abs(e.x - s.x) < 0.5 + radius(e)) { s.hit.add(e.uid); this.damage(e, s.dmg, s.type, { dir: s.dir, knock: 1 }); }
        if (s.target.isGate && Math.abs(s.x - s.target.x) < 1) { this.damage(s.target, s.dmg, s.type); this.shots.splice(i, 1); this.emit('shotEnd', { shot: s, hit: true }); continue; }
        if (Math.abs(s.x - s.sx) > 7) { this.shots.splice(i, 1); this.emit('shotEnd', { shot: s }); }
        continue;
      }
      if ((s.tx - s.x) * s.dir <= 0.25 + radius(s.target)) {
        this.shots.splice(i, 1);
        const t = s.target, o = { dir: s.dir, knock: s.knock ?? (s.kind === 'fireball' ? 2.5 : 0.6), crit: s.crit };
        if (s.splash && !t.isGate && !t.isBase && !t.isWall) {
          for (const e of victims.filter(e => e.alive && !e.inBase && Math.abs(e.x - s.tx) <= s.splash)) this.damage(e, s.dmg, s.type, o);
        } else this.damage(t, s.dmg, s.type, o);
        if (t.alive && !t.isGate) {
          if (s.kind === 'lance') this.status(t, 'slow', 1.5, 0.45);
          else if (s.kind === 'analyze') this.status(t, 'slow', 1.5, 0.3);
          else if (s.kind === 'chain') this.status(t, 'root', 0.7);
          else if (s.kind === 'mist') for (const e of victims) { if (Math.abs(e.x - s.tx) <= s.splash) this.status(e, 'slow', 2, 0.35); }
          else if (s.kind === 'sonic') this.status(t, 'stun', 0.2);
          else if (s.kind === 'fireball' || s.kind === 'bluefire') this.status(t, 'burn', 2, s.kind === 'fireball' ? 9 : 6);
        }
        this.emit('shotEnd', { shot: s, hit: true });
      }
    }
  }

  stepZones(dt) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.t -= dt;
      if (z.kind === 'dragon') {
        z.x += z.dir * z.v * dt;
        for (const e of this.foes.slice()) if (!z.hit.has(e.uid) && Math.abs(e.x - z.x) < 1.2) { z.hit.add(e.uid); this.damage(e, z.dmg, 'api', { launch: 7, dir: z.dir }); this.status(e, 'burn', 3, z.dmg * 0.08); }
        if (this.gate.alive && z.x >= this.gate.x - 1) { this.damage(this.gate, z.dmg * 0.6, 'api'); z.t = 0; }
      } else if (z.kind === 'tornado') {
        z.x = Math.min(this.gate.x - 1, z.x + z.v * dt);
        for (const e of this.area(z.x, z.r, 1)) {
          this.damage(e, z.dps * dt, 'angin', { dot: true });
          if (e.alive && !e.def.boss && e.size < 1.6) { e.x += (z.x - e.x) * 2.5 * dt; e.y = Math.max(e.y, 0.1); e.vy = Math.min(6, e.vy + 30 * dt); e.atk = -1; }
        }
      } else if (z.dps) {
        z.tick -= dt;
        for (const e of this.area(z.x, z.r, 1)) { this.damage(e, z.dps * dt, z.type, { dot: true }); if (e.alive && z.slow) this.status(e, 'slow', 0.3, z.slow); }
      } else if (z.isWall && z.hp <= 0) z.t = 0;
      if (z.t <= 0) { z.alive = false; this.zones.splice(i, 1); this.emit('zoneEnd', { zone: z }); }
    }
  }

  spread(list, dt) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (Math.abs(a.x - b.x) < 0.5 && Math.abs(a.z - b.z) < 0.4) {
        const s = (a.z >= b.z ? 1 : -1) * dt * 0.7;
        a.z = Math.max(-0.65, Math.min(0.65, a.z + s)); b.z = Math.max(-0.65, Math.min(0.65, b.z - s));
        const sx = (a.x >= b.x ? 1 : -1) * dt * 0.35;
        a.x += sx; b.x -= sx;
      }
    }
  }

  goHome(u, dt) {
    const x = FIELD.door - 0.7 + (u.uid % 4) * 0.1;
    if (u.inBase) u.hp = Math.min(u.max, u.hp + u.max * 0.07 * dt);
    else if (this.walk(u, x, dt, 1.25) || u.x <= x + 0.1) { u.inBase = true; u.facing = 1; u.atk = -1; }
  }

  stepMiner(u, dt) {
    const danger = this.foes.some(f => Math.abs(f.x - u.x) < 3.5 || f.x < FIELD.mine + 1);
    if (this.command === 'retreat' || danger) { u.mine.s = u.mine.s === 'back' || u.mine.s === 'dig' ? u.mine.s : 'go'; this.goHome(u, dt); return; }
    u.inBase = false;
    const m = u.mine, spot = FIELD.mine - 0.9 + (u.uid % 4) * 0.45;
    if (m.s === 'go') { if (this.walk(u, spot, dt)) { m.s = 'dig'; m.t = 0; u.facing = 1; } }
    else if (m.s === 'dig') {
      if (Math.abs(u.x - spot) > 0.2) { m.s = 'go'; return; }
      const before = Math.floor(m.t / 0.8);
      m.t += dt * (u.haste > 0 ? 1.6 : 1); u.facing = 1;
      if (Math.floor(m.t / 0.8) > before) this.emit('pick', { u });
      if (m.t >= 2.4) m.s = 'back';
    } else if (this.walk(u, FIELD.door, dt, 0.85)) { this.crystals += 11; this.emit('deposit', { u, amt: 11 }); m.s = 'go'; }
  }

  stepAlly(u, dt) {
    if (u.cast > 0) return;
    const st = u.st, ranged = !MELEE.has(st.atk);
    if (this.control === u.uid) {
      u.inBase = false;
      const dir = this.input.dir;
      if (dir && u.atk < 0) this.walk(u, Math.max(FIELD.door - 0.5, Math.min(FIELD.gate - 1, u.x + dir)), dt, 1.15);
      if (this.input.attack && u.atk < 0 && u.cd <= 0) {
        const t = this.nearest(u, this.foes, st.range + 0.3, f => (f.x - u.x) * u.facing > -0.6) ||
          (this.gate.alive && u.facing > 0 && gap(u, this.gate) <= st.range ? this.gate : null) || { x: u.x + u.facing * st.range, y: 0, size: 1, alive: false };
        this.startAttack(u, t);
      }
      return;
    }
    if (this.command === 'retreat') { this.goHome(u, dt); return; }
    u.inBase = false;
    if (u.atk >= 0) return;

    const attack = this.command === 'attack';
    let t = this.nearest(u, this.foes, st.range);
    if (u.id === 'kuro' && !t) t = this.nearest(u, this.foes, attack ? 10 : 6);
    if (t && gap(u, t) <= st.range) {
      u.facing = t.x >= u.x ? 1 : -1;
      if (u.cd <= 0) this.startAttack(u, t);
      else if (ranged && st.range > 3 && gap(u, t) < 1.8 && u.x > FIELD.door + 1) { this.walk(u, u.x - u.facing, dt, 0.6); u.facing = t.x >= u.x ? 1 : -1; }
      return;
    }
    const far = this.nearest(u, this.foes, attack ? 14 : 30);
    const stand = ranged ? Math.max(0.5, st.range - 0.4) : st.range * 0.6;
    if (attack) {
      if (far) this.walk(u, far.x - Math.sign(far.x - u.x) * (stand + radius(far)), dt);
      else if (this.gate.alive) {
        if (gap(u, this.gate) <= st.range) { if (u.cd <= 0) this.startAttack(u, this.gate); }
        else this.walk(u, this.gate.x - stand - 1.4, dt);
      } else this.walk(u, FIELD.line + 14, dt);
      return;
    }
    const home = FIELD.line + (ranged ? -2.2 : 0.8) + ((u.uid * 7) % 5) * 0.3 - (st.heal ? 1.2 : 0);
    if (far && far.x < FIELD.line + 5.5) this.walk(u, far.x - Math.sign(far.x - u.x) * (stand + radius(far)), dt);
    else if (this.walk(u, home, dt)) u.facing = 1;
  }

  stepFoe(u, dt) {
    const d = u.def, st = u.st;
    if (d.abil && (u.abil -= dt) <= 0 && u.x < FIELD.gate - 2) { u.abil = d.every; this.ability(u, d.abil[u.abilN++ % d.abil.length]); }
    if (d.boss && d.abil?.includes('enrage') && !u.enraged && u.hp < u.max * 0.45) { u.enraged = true; this.emit('ability', { u, ab: 'enrage' }); }
    if (u.blink && (u.blink -= dt) <= 0 && u.x > FIELD.line) { u.blink = d.blink; const from = u.x; u.x -= 2.6; this.emit('blink', { u, from }); }
    if (u.atk >= 0) return;
    const wall = this.zones.find(z => z.isWall && z.alive && z.x < u.x + 0.2);
    let t = this.nearest(u, this.allies, st.range, a => !wall || a.x >= wall.x - 0.3);
    if (!t && wall && gap(u, wall) <= st.range + 0.2) t = wall;
    if (!t && u.x - this.base.x <= st.range + 0.9) t = this.base;
    if (t) { u.facing = t.x > u.x ? 1 : -1; if (u.cd <= 0) this.startAttack(u, t); return; }
    this.walk(u, wall ? wall.x + 0.8 : this.base.x, dt);
  }

  ability(u, ab) {
    const near = r => this.allies.filter(a => !a.inBase && Math.abs(a.x - u.x) <= r);
    let targets = [];
    switch (ab) {
      case 'roar': targets = near(5); targets.forEach(a => { this.status(a, 'stun', 1.8); a.vx -= 4; }); break;
      case 'gravity': {
        const a = near(9)[Math.floor(this.rand() * near(9).length)];
        if (a) targets = this.allies.filter(o => !o.inBase && Math.abs(o.x - a.x) <= 2.5);
        targets.forEach(o => { if (o.id === 'qabu') return; this.status(o, 'stun', 2.2); this.damage(o, 45 * u.dmgMul, 'gravitasi', { dot: true }); });
        break;
      }
      case 'thunder': targets = near(12).sort(() => this.rand() - 0.5).slice(0, 3); targets.forEach(a => { this.damage(a, 90 * u.dmgMul, 'petir', { launch: 3 }); this.status(a, 'stun', 1.2); }); break;
      case 'stun': targets = near(5); targets.forEach(a => this.status(a, 'stun', 2)); break;
      case 'burnout': targets = near(4.5); targets.forEach(a => this.status(a, 'burn', 4, 16 * u.dmgMul)); break;
      case 'dash': if (u.x > FIELD.line) { const from = u.x; u.x -= 3.5; this.emit('blink', { u, from }); } break;
      case 'shield': u.shield = u.max * 0.12; break;
      case 'heal': for (const f of this.foes) if (Math.abs(f.x - u.x) < 5) f.hp = Math.min(f.max, f.hp + f.max * 0.08); break;
      case 'summon': for (let i = 0; i < 3; i++) this.spawn(u.def.minion || 'agen', u.x + 0.6 + i * 0.6); break;
      case 'enrage': return;
    }
    u.cast = 0.6;
    this.emit('ability', { u, ab, targets });
  }

  end(win) {
    if (this.over) return;
    this.over = true; this.win = win;
    this.emit('over', { win });
  }
  result() {
    const p = this.baseHp / this.baseMax;
    return { win: this.win, stars: this.win ? (p >= 0.8 ? 3 : p >= 0.4 ? 2 : 1) : 0, hp: Math.ceil(p * 100), kills: this.kills };
  }
}
