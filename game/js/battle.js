// Logika pertempuran murni (tanpa grafik), sehingga bisa disimulasikan di Node.
// Semua tampilan menerima kejadian lewat emit(nama, data).
import { HEROES, ENEMIES, MAPS, parseWave } from './data.js';

const ELEMENTAL = new Set(['api', 'es', 'angin', 'tanah', 'logam', 'api_biru', 'kabut', 'bayangan', 'sonik', 'gelap']);
export const CITY_MAX = 20;
export const MAX_LEVEL = 5;

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function buildPath(points) {
  const segs = [];
  let len = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, z0] = points[i], [x1, z1] = points[i + 1];
    const l = Math.hypot(x1 - x0, z1 - z0);
    segs.push({ x0, z0, dx: (x1 - x0) / l, dz: (z1 - z0) / l, s: len, l });
    len += l;
  }
  return {
    len, segs, points,
    at(d, out = {}) {
      d = Math.max(0, Math.min(len, d));
      let seg = segs[segs.length - 1];
      for (const s of segs) if (d <= s.s + s.l) { seg = s; break; }
      out.x = seg.x0 + seg.dx * (d - seg.s);
      out.z = seg.z0 + seg.dz * (d - seg.s);
      out.dx = seg.dx; out.dz = seg.dz;
      return out;
    },
    nearest(x, z) {
      let best = null;
      for (const s of segs) {
        const t = Math.max(0, Math.min(s.l, (x - s.x0) * s.dx + (z - s.z0) * s.dz));
        const px = s.x0 + s.dx * t, pz = s.z0 + s.dz * t;
        const q = Math.hypot(px - x, pz - z);
        if (!best || q < best.q) best = { q, d: s.s + t, x: px, z: pz, dx: s.dx, dz: s.dz };
      }
      return best;
    },
  };
}

export class Battle {
  constructor(level, deck, stars = {}, emit = () => {}, rand = Math.random, diff = 1) {
    this.level = level;
    this.map = MAPS[level.map];
    this.deck = deck;
    this.stars = stars;
    this.emit = emit;
    this.rand = rand;
    this.paths = this.map.paths.map(buildPath);
    this.pads = this.map.pads.map(([x, z], i) => ({ i, x, z, hero: null }));
    this.waves = level.waves.map(w => parseWave(w, this.paths.length));
    this.hpMul = (level.k || 1) * diff;
    this.energy = 190 + Math.min(level.n, 12) * 16;
    this.cityHp = CITY_MAX;
    this.wave = 0;            // jumlah gelombang yang sudah dimulai
    this.queue = [];
    this.enemies = [];
    this.heroes = [];
    this.shots = [];
    this.zones = [];
    this.timers = [];
    this.time = 0;
    this.nextIn = 20;         // hitung mundur gelombang pertama
    this.over = null;         // 'menang' | 'kalah'
    this.uid = 1;
    this.kills = 0;
  }

  // ------------------------------------------------------------ pemain
  card(id) { return HEROES[id]; }
  canPlace(id) {
    const c = HEROES[id];
    if (!c.multi && this.heroes.some(h => h.id === id)) return false;
    return this.energy >= c.cost;
  }
  place(id, padIndex) {
    const pad = this.pads[padIndex];
    if (!pad || pad.hero || !this.canPlace(id) || this.over) return null;
    const c = HEROES[id];
    this.energy -= c.cost;
    const h = { uid: this.uid++, id, card: c, pad: padIndex, x: pad.x, z: pad.z, lvl: 1, cd: 0.4, ult: c.cd * 0.45, disabled: 0, haste: 0, invested: c.cost, face: 0 };
    pad.hero = h;
    this.heroes.push(h);
    this.emit('place', h);
    return h;
  }
  upgradeCost(h) { return Math.round(h.card.cost * (0.5 + 0.3 * h.lvl)); }
  upgrade(h) {
    const cost = this.upgradeCost(h);
    if (h.lvl >= MAX_LEVEL || this.energy < cost || this.over) return false;
    this.energy -= cost;
    h.invested += cost;
    h.lvl++;
    this.emit('upgrade', h);
    return true;
  }
  sell(h) {
    this.energy += Math.round(h.invested * 0.6);
    this.pads[h.pad].hero = null;
    this.heroes.splice(this.heroes.indexOf(h), 1);
    this.emit('sell', h);
  }
  stat(h) {
    const star = this.stars[h.id] || 1;
    const c = h.card;
    return {
      dmg: c.dmg * (1 + 0.5 * (h.lvl - 1)) * (1 + 0.1 * (star - 1)),
      range: c.range + 0.22 * (h.lvl - 1),
      rate: c.rate * (1 - 0.05 * (h.lvl - 1)) / (h.haste > 0 ? 1.6 : 1),
      power: (1 + 0.28 * (h.lvl - 1)) * (1 + 0.1 * (star - 1)) * (1 + 0.035 * (this.level.n - 1)),
      cd: c.cd * (1 - 0.05 * (h.lvl - 1)),
    };
  }
  get limitBreak() { return this.cityHp <= CITY_MAX * 0.35; }
  ultName(h) { return h.id === 'renji' && this.limitBreak ? 'LIMIT BREAKER: Fire Dragon Punch' : h.card.ult; }
  ultReady(h) { return h.ult <= 0 && h.disabled <= 0 && this.enemies.length > 0 && !this.over; }

  callWave() {
    if (this.over || this.wave >= this.waves.length || this.queue.length) return false;
    if (this.wave > 0 && this.nextIn > 0) this.energy += Math.round(this.nextIn * 3);
    const groups = this.waves[this.wave];
    for (const g of groups) for (let i = 0; i < g.count; i++) this.queue.push({ t: g.delay + i * g.gap, type: g.type, path: g.path });
    this.queue.sort((a, b) => a.t - b.t);
    this.waveClock = 0;
    this.wave++;
    this.nextIn = 0;
    this.emit('wave', { n: this.wave, total: this.waves.length, boss: groups.map(g => ENEMIES[g.type]).find(e => e.boss) });
    return true;
  }

  spawn(type, path, d = 0) {
    const def = ENEMIES[type];
    const hp = def.hp * this.hpMul * (def.boss ? 1 : 1);
    const e = {
      uid: this.uid++, type, def, hp, max: hp, shield: 0, path, d, x: 0, z: 0, dx: 1, dz: 0, alive: true,
      slow: 0, slowF: 0, stun: 0, freeze: 0, root: 0, burn: 0, burnDps: 0, mark: 0,
      abil: (def.every || 0) * 0.8, abilN: 0, blink: def.blink || 0, shielded: false, enraged: false, flash: 0,
    };
    this.paths[path].at(d, e);
    this.enemies.push(e);
    this.emit('spawn', e);
    return e;
  }

  // ------------------------------------------------------------ damage
  damage(e, amt, type, opts = {}) {
    if (!e.alive) return 0;
    const def = e.def;
    let tag = null;
    if (def.absorb && ELEMENTAL.has(type)) { amt *= 0.35; tag = 'absorb'; }
    if (def.armor && e.freeze <= 0 && type !== 'pedang') amt *= 1 - def.armor;
    if (e.freeze > 0 && (type === 'api' || type === 'api_biru') && !opts.dot) { amt *= 3; e.freeze = 0; tag = 'thermal'; }
    if (e.mark > 0) amt *= 1.25;
    if (e.shield > 0) { const a = Math.min(e.shield, amt); e.shield -= a; amt -= a; }
    e.hp -= amt;
    if (!opts.dot) e.flash = 0.12; // serangan beruntun (bakar/zona) tidak berkedip
    if (!opts.dot) this.emit('hit', { e, amt, type, tag, crit: opts.crit });
    if (e.hp <= 0) this.kill(e);
    return amt;
  }
  kill(e, eaten = false) {
    if (!e.alive) return;
    e.alive = false;
    this.energy += e.def.reward;
    this.kills++;
    this.enemies.splice(this.enemies.indexOf(e), 1);
    this.emit('die', { e, eaten });
  }
  status(e, kind, t, v) {
    const res = e.def.boss ? 0.35 : 1;
    if (kind === 'slow') { if (t > e.slow || v > e.slowF) { e.slow = Math.max(e.slow, t); e.slowF = Math.max(e.slowF, e.def.boss ? v * 0.6 : v); } }
    else if (kind === 'burn') { e.burn = Math.max(e.burn, t); e.burnDps = Math.max(e.burnDps, v); }
    else if (kind === 'mark') e.mark = Math.max(e.mark, t);
    else e[kind] = Math.max(e[kind], t * res);
  }
  knock(e, d) {
    if (e.def.boss || (e.def.size || 1) > 1.4) d *= 0.15;
    e.d = Math.max(0, e.d - d);
    this.paths[e.path].at(e.d, e);
  }

  // ------------------------------------------------------------ bantuan target
  inRange(p, r) { return this.enemies.filter(e => dist(e, p) <= r + (e.def.size ? (e.def.size - 1) * 0.4 : 0)); }
  progress(e) { return e.d - this.paths[e.path].len; }
  first(list) { let b = null; for (const e of list) if (!b || this.progress(e) > this.progress(b)) b = e; return b; }
  strongest(list) { let b = null; for (const e of list) if (!b || e.hp > b.hp) b = e; return b; }
  cluster(list, r) {
    let best = null, n = -1;
    for (const e of list) {
      let c = 0;
      for (const o of this.enemies) if (dist(e, o) <= r) c += o.def.boss ? 4 : 1;
      if (c > n) { n = c; best = e; }
    }
    return best;
  }
  area(p, r, amt, type, fn, opts) {
    for (const e of this.inRange(p, r).slice()) { this.damage(e, amt, type, opts); if (fn && e.alive) fn(e); }
  }
  after(t, fn) { this.timers.push({ t, fn }); }

  // ------------------------------------------------------------ serangan dasar
  attack(h, target, s) {
    const c = h.card, type = c.element;
    h.face = Math.atan2(target.x - h.x, target.z - h.z);
    this.emit('attack', { h, target });
    const shot = (kind, speed, extra) => {
      const p = { uid: this.uid++, kind, x: h.x, z: h.z, sx: h.x, sz: h.z, speed, target, tx: target.x, tz: target.z, dmg: s.dmg, type, h, ...extra };
      this.shots.push(p);
      this.emit('shot', p);
    };
    const instant = () => this.emit('strike', { h, kind: c.atk, x: target.x, z: target.z, target });
    switch (c.atk) {
      case 'fireball': shot('fireball', 13, { splash: 1.3 }); break;
      case 'lance': shot('lance', 17, { slow: [1.8, 0.35] }); break;
      case 'kunai': shot('kunai', 20, {}); if (this.rand() < 0.2) { const p = this.shots[this.shots.length - 1]; p.dmg *= 2.5; p.crit = true; } break;
      case 'bluefire': shot('bluefire', 15, { burn: [2, s.dmg * 0.8] }); break;
      case 'ball': shot('ball', 10, { knock: 0.45 }); break;
      case 'demonfire': shot('demonfire', 11, { splash: 0.9 }); break;
      case 'blade': {
        const a = Math.atan2(target.x - h.x, target.z - h.z);
        const p = { uid: this.uid++, kind: 'blade', x: h.x, z: h.z, vx: Math.sin(a) * 14, vz: Math.cos(a) * 14, left: s.range + 1.2, hit: new Set(), dmg: s.dmg, type, h };
        this.shots.push(p); this.emit('shot', p); break;
      }
      case 'bullet': instant(); this.damage(target, s.dmg, type); if (c.mark && target.alive) this.status(target, 'mark', 3); break;
      case 'analyze': instant(); this.status(target, 'slow', 1.5, 0.3); this.damage(target, s.dmg, type); break;
      case 'shadow': instant(); this.damage(target, s.dmg, type); break;
      case 'slash': instant(); this.area(target, 1.6, s.dmg, type); break;
      case 'chain': instant(); this.status(target, 'root', 0.7); this.damage(target, s.dmg, type); break;
      case 'mist': instant(); this.area(target, 1.6, s.dmg, type, e => this.status(e, 'slow', 2, 0.4)); break;
      case 'sonic': instant(); this.area(target, 1.6, s.dmg, type, e => this.status(e, 'stun', 0.25)); break;
      case 'rock': {
        const pt = { x: target.x, z: target.z };
        instant();
        this.after(0.22, () => this.area(pt, 1.2, s.dmg, type, e => this.status(e, 'stun', 0.35)));
        break;
      }
    }
  }

  // ------------------------------------------------------------ jurus
  castUlt(h) {
    if (!this.ultReady(h)) return false;
    const s = this.stat(h), P = s.power;
    const R = { h, name: this.ultName(h), x: h.x, z: h.z };
    const nearList = r => { const l = this.inRange(h, r); return l.length ? l : this.enemies; };
    const lead = this.first(this.enemies);
    switch (h.id) {
      case 'renji':
        if (this.limitBreak) {
          const c = this.cluster(this.enemies, 4);
          R.kind = 'limit'; R.x = c.x; R.z = c.z; R.r = 7;
          this.after(1.0, () => this.area(c.alive ? c : R, R.r, 1100 * P, 'api', e => this.status(e, 'burn', 4, 40 * P)));
          h.ult = s.cd * 1.4;
        } else {
          const c = this.cluster(this.enemies, 4) || lead;
          const path = this.paths[c.path];
          R.kind = 'dragon';
          const z = { kind: 'dragon', path: c.path, d: path.len, speed: 15, r: 1.8, dmg: 300 * P, hit: new Set(), t: path.len / 15 + 0.3, burn: 28 * P, uid: this.uid++, h };
          path.at(z.d, z); this.zones.push(z); R.zone = z;
        }
        break;
      case 'qabu':
        R.kind = 'bigslash'; R.r = 9.5;
        this.after(0.55, () => this.area(h, R.r, 520 * P, 'pedang', e => this.status(e, 'stun', 0.8)));
        break;
      case 'kaito': {
        const c = this.cluster(this.enemies, 3.8);
        R.kind = 'glacial'; R.x = c.x; R.z = c.z; R.r = 4.2; R.dur = 4.5;
        this.after(0.35, () => this.area(R, R.r, 110 * P, 'es', e => this.status(e, 'freeze', R.dur)));
        break;
      }
      case 'yuna': {
        const path = this.paths[lead.path];
        const z = { kind: 'tornado', path: lead.path, d: Math.min(path.len, lead.d + 1), speed: 2.6, r: 2.2, dps: 85 * P, t: 5.5, uid: this.uid++ };
        path.at(z.d, z); this.zones.push(z); R.kind = 'tornado'; R.zone = z;
        break;
      }
      case 'genda': {
        const path = this.paths[lead.path];
        const ahead = path.at(Math.min(path.len - 0.5, lead.d + 2));
        const p = Math.hypot(ahead.x - h.x, ahead.z - h.z) < 9 ? ahead : path.nearest(h.x, h.z);
        const z = { kind: 'wall', x: p.x, z: p.z, dx: p.dx, dz: p.dz, hp: 1400 * P, max: 1400 * P, t: 10, uid: this.uid++ };
        this.zones.push(z); R.kind = 'wall'; R.zone = z; R.x = p.x; R.z = p.z;
        this.area(z, 2.4, 120 * P, 'tanah', e => this.status(e, 'stun', 1));
        break;
      }
      case 'takeru': R.kind = 'metal'; R.r = 5.6;
        this.after(0.7, () => this.area(h, R.r, 230 * P, 'logam', e => this.status(e, 'stun', 2.2)));
        break;
      case 'rukno': {
        const c = this.cluster(nearList(8), 2.5);
        const z = { kind: 'kunairain', x: c.x, z: c.z, r: 2.8, dps: 150 * P, type: 'fisik', t: 2.4, uid: this.uid++ };
        this.zones.push(z); R.kind = 'kunairain'; R.zone = z; R.x = c.x; R.z = c.z;
        break;
      }
      case 'riku':
      case 'sora': {
        const c = this.cluster(nearList(9), 2.8);
        const net = h.id === 'riku';
        const z = { kind: net ? 'net' : 'poison', x: c.x, z: c.z, r: net ? 2.8 : 3.2, dps: (net ? 48 : 38) * P, type: net ? 'api_biru' : 'kabut', slow: net ? 0.55 : 0.35, t: 7, uid: this.uid++ };
        this.zones.push(z); R.kind = z.kind; R.zone = z; R.x = c.x; R.z = c.z;
        break;
      }
      case 'kuro':
        R.kind = 'shadowstep';
        for (let i = 0; i < 6; i++) this.after(0.25 + i * 0.16, () => {
          const t = i % 2 ? this.strongest(this.enemies) : this.enemies[Math.floor(this.rand() * this.enemies.length)];
          if (!t) return;
          this.emit('shadowhit', { x: t.x, z: t.z, i });
          this.area(t, 1.1, 135 * P, 'bayangan');
        });
        break;
      case 'jiro': R.kind = 'sonicwave'; R.r = 6.5;
        this.after(0.25, () => this.area(h, R.r, 120 * P, 'sonik', e => this.status(e, 'stun', 3)));
        break;
      case 'iblis': {
        R.kind = 'devour';
        const small = nearList(7).filter(e => !e.def.boss && (e.def.size || 1) < 1.4).sort((a, b) => a.hp - b.hp).slice(0, 3);
        R.victims = small.map(e => ({ x: e.x, z: e.z }));
        for (const e of small) { this.energy += 18; this.kill(e, true); }
        if (!small.length) { const t = this.first(nearList(7)); if (t) { R.victims = [{ x: t.x, z: t.z }]; this.damage(t, 320 * P, 'gelap'); } }
        break;
      }
      case 'prajurit': {
        const c = this.cluster(nearList(7), 2.2);
        R.kind = 'grenade'; R.x = c.x; R.z = c.z; R.r = 2.4;
        this.after(0.6, () => this.area(R, R.r, 150 * P, 'fisik', e => this.status(e, 'stun', 0.6)));
        break;
      }
      case 'sato': R.kind = 'flare'; R.r = 7.5;
        this.after(0.3, () => this.area(h, R.r, 40 * P, 'fisik', e => { this.status(e, 'mark', 7); this.status(e, 'stun', 1.4); }));
        break;
      case 'haruto': R.kind = 'cheer'; R.r = 6;
        for (const o of this.heroes) if (dist(o, h) <= R.r) o.haste = 9;
        break;
      case 'shiori': R.kind = 'heal';
        this.cityHp = Math.min(CITY_MAX, this.cityHp + 3);
        for (const o of this.heroes) o.disabled = 0;
        break;
    }
    if (R.kind !== 'limit') h.ult = s.cd;
    h.face = Math.atan2((R.x ?? h.x) - h.x, (R.z ?? h.z) - h.z) || h.face;
    this.emit('ult', R);
    return true;
  }

  // ------------------------------------------------------------ kemampuan boss
  bossAbility(e) {
    const list = e.def.abil;
    const ab = list[e.abilN++ % list.length];
    const free = this.heroes.filter(h => h.id !== 'qabu' && h.disabled <= 0);
    const disable = (hs, t, kind) => { for (const h of hs) h.disabled = t; this.emit('bossAbility', { e, ab: kind, heroes: hs }); };
    switch (ab) {
      case 'roar': disable(free.filter(h => dist(h, e) < 5.5), 2.4, ab); break;
      case 'gravity': disable(free.sort((a, b) => dist(a, e) - dist(b, e)).slice(0, 2), 3, ab); break;
      case 'thunder': disable(free.sort(() => this.rand() - 0.5).slice(0, 2), 2.6, ab); break;
      case 'stun': disable(free.filter(h => dist(h, e) < 7), 1.8, ab); break;
      case 'burnout': disable(free.sort((a, b) => dist(a, e) - dist(b, e)).slice(0, 1), 3, ab); break;
      case 'dash': e.d = Math.min(this.paths[e.path].len - 0.3, e.d + 2.6); this.paths[e.path].at(e.d, e); this.emit('bossAbility', { e, ab }); break;
      case 'heal': e.hp = Math.min(e.max, e.hp + e.max * 0.035); this.emit('bossAbility', { e, ab }); break;
      case 'shield': e.shield = e.max * 0.1; this.emit('bossAbility', { e, ab }); break;
      case 'summon': for (let i = 0; i < 3; i++) this.spawn(e.def.minion || 'agen', e.path, Math.max(0, e.d - 0.8 - i * 0.7)); this.emit('bossAbility', { e, ab }); break;
      case 'enrage': if (e.hp < e.max * 0.45 && !e.enraged) { e.enraged = true; this.emit('bossAbility', { e, ab }); } break;
    }
  }

  // ------------------------------------------------------------ update
  update(dt) {
    if (this.over) return;
    this.time += dt;

    // gelombang
    if (this.queue.length) {
      this.waveClock += dt;
      while (this.queue.length && this.queue[0].t <= this.waveClock) { const q = this.queue.shift(); this.spawn(q.type, q.path); }
      if (!this.queue.length && this.wave < this.waves.length) this.nextIn = 14;
    } else if (this.wave < this.waves.length) {
      this.nextIn -= dt;
      if (!this.enemies.length && this.nextIn > 6 && this.wave > 0) this.nextIn = 6;
      if (this.nextIn <= 0) this.callWave();
    }

    // energi pasif
    let regen = 4 + this.level.n * 0.22;
    for (const h of this.heroes) if (h.id === 'iblis') regen += 3 + (h.lvl - 1);
    this.energy += regen * dt;

    // penundaan
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const t = this.timers[i];
      if ((t.t -= dt) <= 0) { this.timers.splice(i, 1); t.fn(); }
    }

    this.updateZones(dt);

    // musuh
    const walls = this.zones.filter(z => z.kind === 'wall');
    for (const e of this.enemies.slice()) {
      if (!e.alive) continue;
      const def = e.def;
      e.flash = Math.max(0, e.flash - dt);
      if (e.mark > 0) e.mark -= dt;
      if (e.burn > 0) { e.burn -= dt; this.damage(e, e.burnDps * dt, 'api', { dot: true }); if (!e.alive) continue; }
      if (e.slow > 0) { e.slow -= dt; if (e.slow <= 0) e.slowF = 0; }
      if (e.freeze > 0) { e.freeze -= dt; continue; }
      if (e.stun > 0) { e.stun -= dt; continue; }
      if (def.abil && (e.abil -= dt) <= 0) { e.abil = def.every; this.bossAbility(e); }
      if (e.root > 0) { e.root -= dt; continue; }
      let speed = def.speed * (1 - (e.slow > 0 ? e.slowF : 0)) * (e.enraged ? 1.4 : 1);
      // tembok Genda
      let blocked = null;
      for (const w of walls) {
        const wx = w.x - e.x, wz = w.z - e.z;
        if (Math.hypot(wx, wz) < 0.9 + (def.size || 1) * 0.3 && wx * e.dx + wz * e.dz > -0.1) { blocked = w; break; }
      }
      e.blocked = !!blocked;
      if (blocked) { blocked.hp -= (def.dmg * 14 + 10) * (def.boss ? 2 : 1) * dt; continue; }
      e.d += speed * dt;
      if (def.blink && (e.blink -= dt) <= 0) {
        e.blink = def.blink;
        const from = { x: e.x, z: e.z };
        e.d = Math.min(this.paths[e.path].len - 0.3, e.d + 2.4);
        this.paths[e.path].at(e.d, e);
        this.emit('blink', { e, from });
      }
      this.paths[e.path].at(e.d, e);
      if (e.d >= this.paths[e.path].len) {
        e.alive = false;
        this.enemies.splice(this.enemies.indexOf(e), 1);
        this.cityHp -= def.dmg;
        this.emit('breach', { e });
      }
    }

    // anggota
    for (const h of this.heroes) {
      if (h.haste > 0) h.haste -= dt;
      if (h.ult > 0) h.ult -= dt;
      if (h.disabled > 0) { h.disabled -= dt; continue; }
      if ((h.cd -= dt) > 0) continue;
      const s = this.stat(h);
      const list = this.inRange(h, s.range);
      if (!list.length) { h.cd = 0.08; continue; }
      const t = h.card.atk === 'shadow' ? this.strongest(list) : this.first(list);
      h.cd = s.rate;
      this.attack(h, t, s);
    }

    this.updateShots(dt);

    if (this.cityHp <= 0) { this.cityHp = 0; this.over = 'kalah'; this.emit('over', this.over); }
    else if (this.wave >= this.waves.length && !this.queue.length && !this.enemies.length) {
      this.over = 'menang'; this.emit('over', this.over);
    }
  }

  updateShots(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const p = this.shots[i];
      if (p.kind === 'blade') {
        const step = Math.hypot(p.vx, p.vz) * dt;
        p.x += p.vx * dt; p.z += p.vz * dt; p.left -= step;
        for (const e of this.enemies.slice()) if (!p.hit.has(e.uid) && dist(e, p) < 0.8 + ((e.def.size || 1) - 1) * 0.4) { p.hit.add(e.uid); this.damage(e, p.dmg, p.type); }
        if (p.left <= 0) { this.shots.splice(i, 1); this.emit('shotEnd', { p, hit: false }); }
        continue;
      }
      if (p.target.alive) { p.tx = p.target.x; p.tz = p.target.z; }
      const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), step = p.speed * dt;
      if (d > step) { p.x += (dx / d) * step; p.z += (dz / d) * step; continue; }
      p.x = p.tx; p.z = p.tz;
      this.shots.splice(i, 1);
      this.emit('shotEnd', { p, hit: true });
      const apply = e => {
        this.damage(e, p.dmg, p.type, { crit: p.crit });
        if (!e.alive) return;
        if (p.slow) this.status(e, 'slow', p.slow[0], p.slow[1]);
        if (p.burn) this.status(e, 'burn', p.burn[0], p.burn[1]);
        if (p.knock) this.knock(e, p.knock);
      };
      if (p.splash) for (const e of this.inRange(p, p.splash).slice()) apply(e);
      else if (p.target.alive) apply(p.target);
    }
  }

  updateZones(dt) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.t -= dt;
      if (z.kind === 'dragon') {
        const path = this.paths[z.path];
        z.d -= z.speed * dt;
        path.at(z.d, z);
        for (const e of this.inRange(z, z.r).slice()) if (!z.hit.has(e.uid)) {
          z.hit.add(e.uid);
          this.damage(e, z.dmg, 'api');
          if (e.alive) this.status(e, 'burn', 4, z.burn);
        }
        if (z.d <= 0) z.t = Math.min(z.t, 0);
      } else if (z.kind === 'tornado') {
        z.d = Math.max(0, z.d - z.speed * dt);
        this.paths[z.path].at(z.d, z);
        for (const e of this.inRange(z, z.r).slice()) { this.knock(e, 2.2 * dt); this.damage(e, z.dps * dt, 'angin', { dot: true }); }
      } else if (z.dps) {
        for (const e of this.inRange(z, z.r).slice()) {
          if (z.slow) this.status(e, 'slow', 0.3, z.slow);
          this.damage(e, z.dps * dt, z.type, { dot: true });
        }
      } else if (z.kind === 'wall' && z.hp <= 0) z.t = 0;
      if (z.t <= 0) { this.zones.splice(i, 1); this.emit('zoneEnd', z); }
    }
  }

  result() {
    const stars = this.over !== 'menang' ? 0 : this.cityHp >= 16 ? 3 : this.cityHp >= 8 ? 2 : 1;
    return { win: this.over === 'menang', stars, hp: this.cityHp, kills: this.kills };
  }
}
