// Menghubungkan logika pertempuran dengan tampilan 3D, efek, dan suara.
import * as THREE from 'three';
import { heroModel, enemyModel, animate, setSkin } from './models.js';
import { RARITY } from './data.js';

const UNIT = 1.4; // skala karakter supaya jelas di layar HP
const blobGeo = new THREE.CircleGeometry(0.45, 20).rotateX(-Math.PI / 2);
const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false });
const barMat = c => new THREE.SpriteMaterial({ color: c, depthTest: false, transparent: true, toneMapped: false });
const barBg = barMat(0x140c14), barFg = barMat(0x58e860), barMid = barMat(0xffc832), barLow = barMat(0xff3a3a), barShield = barMat(0x60c8ff);
const angleLerp = (a, b, k) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * k; };

function labelSprite(text, color) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(10,10,20,.82)'; g.beginPath(); g.roundRect(14, 6, 100, 36, 18); g.fill();
  g.strokeStyle = color; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#fff'; g.font = 'bold 24px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 25);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(0.85, 0.32, 1); s.renderOrder = 20;
  return s;
}

export class BattleView {
  constructor(world, fx, audio, hooks) {
    this.world = world; this.fx = fx; this.audio = audio; this.hooks = hooks;
    this.group = new THREE.Group();
    world.scene.add(this.group);
    this.heroes = new Map(); this.enemies = new Map(); this.corpses = [];
    this.floats = [];
    this.layer = document.getElementById('floats');
    this.slowT = 0; this.slowF = 1; this.time = 0;
    this.battle = null;
  }
  attach(battle) { this.clear(); this.battle = battle; }
  clear() {
    this.group.clear(); this.heroes.clear(); this.enemies.clear(); this.corpses = [];
    this.fx.clear(); this.layer.textContent = ''; this.floats = []; this.slowT = 0;
    this.battle = null;
  }
  get timeScale() { return this.slowT > 0 ? this.slowF : 1; }
  slowmo(t, f) { this.slowT = t; this.slowF = f; }

  float(x, y, z, text, cls = '') {
    if (this.floats.length > 36) { if (!cls) return; this.floats.shift().el.remove(); }
    const el = document.createElement('div');
    el.className = 'float ' + cls; el.textContent = text;
    this.layer.appendChild(el);
    this.floats.push({ el, x: x + (Math.random() - 0.5) * 0.5, y, z, t: 0, dur: cls.includes('big') ? 1.3 : 0.75 });
  }

  // ------------------------------------------------------------ kejadian dari battle
  emit = (name, d) => {
    const fx = this.fx, au = this.audio, w = this.world;
    switch (name) {
      case 'place': this.addHero(d); break;
      case 'upgrade': {
        const v = this.heroes.get(d.uid);
        this.setLabel(v, d);
        fx.pillar(d.x, d.z, d.card.color, 0.7, 4, 0.8); fx.ring(d.x, d.z, d.card.color, 0.3, 2, 0.6);
        au.play('upgrade'); this.float(d.x, 3, d.z, 'LEVEL ' + d.lvl + '!', 'big gold');
        break;
      }
      case 'sell': { const v = this.heroes.get(d.uid); this.group.remove(v.m); this.heroes.delete(d.uid); this.world.pads[d.pad].used = false; au.play('sell'); fx.burst(d.x, 1, d.z, { n: 30, color: 0xffe080, speed: 3 }); break; }
      case 'spawn': this.addEnemy(d); break;
      case 'attack': {
        const v = this.heroes.get(d.h.uid);
        if (v) { v.attack = 1; v.atkDur = Math.min(0.34, d.h.card.rate * 0.75); fx.muzzle(d.h.x + Math.sin(d.h.face) * 0.45, d.h.z + Math.cos(d.h.face) * 0.45, d.h.card.color); }
        break;
      }
      case 'shot': fx.projectile(d); au.play(d.kind === 'demonfire' ? 'fireball' : d.kind); break;
      case 'shotEnd': fx.projectileEnd(d.p, d.hit); if (d.hit && (d.p.kind === 'fireball' || d.p.kind === 'lance')) au.play(d.p.kind + '_hit'); break;
      case 'strike': fx.strike(d.h, d.kind, d.x, d.z); au.play(d.kind); break;
      case 'hit': {
        const e = d.e, h = 1.8 * (e.def.size || 1) + 0.4;
        if (d.tag === 'thermal') { this.float(e.x, h + 0.5, e.z, 'THERMAL SHOCK!', 'big thermal'); fx.explosion(e.x, e.z, 1.3, 0x8ad8ff, 0.8); fx.burst(e.x, 0.9, e.z, { n: 40, color: 0xffffff, color2: 0x4ab0ff, speed: 7, size: 0.2, grav: 9 }); au.play('thermal'); w.shake(0.3); }
        else if (d.tag === 'absorb') { if (Math.random() < 0.15) { this.float(e.x, h, e.z, 'DISERAP', 'absorb'); au.play('absorb'); } fx.ring(e.x, e.z, 0x40e0ff, 0.9, 0.2, 0.3, 0.15, 0.9); }
        else if (d.crit) this.float(e.x, h, e.z, Math.round(d.amt) + '!', 'crit');
        else if (d.amt >= 1) this.float(e.x, h, e.z, String(Math.round(d.amt)), d.amt > 150 ? 'big' : '');
        if (d.amt > 20) au.play('hit');
        break;
      }
      case 'die': {
        fx.death(d.e, d.eaten);
        au.play(d.e.def.boss ? 'bossDie' : d.e.def.model === 'wolf' ? 'wolfDie' : 'die');
        const v = this.enemies.get(d.e.uid);
        if (v) {
          this.enemies.delete(d.e.uid);
          this.dropBars(v);
          setSkin(v.m, 'flash');
          this.corpses.push({ m: v.m, t: 0, boss: d.e.def.boss, eaten: d.eaten, s: v.m.scale.x });
        }
        if (d.e.def.boss) { this.slowmo(1.1, 0.25); this.hooks.banner(d.e.def.name, 'TUMBANG!'); if (this.hooks.cinematic()) w.cinematic(d.e.x, d.e.z, 0.8, 11); }
        break;
      }
      case 'breach': {
        fx.breach(d.e.x, d.e.z); w.hitHQ(); au.play('breach');
        w.setHQ(Math.max(0, this.battle.cityHp) / 20);
        this.float(w.map.hq[0], 5, w.map.hq[1], '-' + d.e.def.dmg + ' HP KOTA', 'big danger');
        const v = this.enemies.get(d.e.uid);
        if (v) { this.group.remove(v.m); this.dropBars(v); this.enemies.delete(d.e.uid); }
        this.hooks.hurt();
        break;
      }
      case 'wave':
        this.hooks.wave?.();
        if (d.boss) { this.hooks.banner('⚠ BOSS ⚠', d.boss.name, 'danger'); au.play('boss'); }
        else { this.hooks.banner(`GELOMBANG ${d.n} / ${d.total}`, d.n === d.total ? 'Gelombang terakhir!' : 'Ordo datang!'); au.play('wave'); }
        break;
      case 'ult': this.ult(d); break;
      case 'shadowhit': fx.shadowHit(d.x, d.z); break;
      case 'zoneEnd': fx.unbind(d.uid); break;
      case 'bossAbility': {
        const names = { roar: 'RAUNGAN!', gravity: 'GRAVITY PRESS!', thunder: 'ELECTROMAGNETIC DOMAIN!', stun: 'SONIC STUN!', burnout: 'API BIRU!', enrage: 'MENGAMUK!', shield: 'PERISAI!', summon: 'PANGGILAN ORDO!' };
        fx.bossAbility(d.e, d.ab, d.heroes);
        au.play('bossAbility_' + d.ab);
        if (names[d.ab]) this.float(d.e.x, 2.4 * (d.e.def.size || 1) + 1, d.e.z, names[d.ab], 'big danger');
        const v = this.enemies.get(d.e.uid);
        if (v) v.attack = 1;
        break;
      }
      case 'blink': fx.blink(d.from, d.e); au.play('shadow'); break;
      case 'over': this.hooks.over(d); break;
    }
  };

  ult(R) {
    const h = R.h, fx = this.fx, w = this.world;
    const v = this.heroes.get(h.uid);
    if (v) v.cast = 1.2;
    this.audio.play('cutin');
    this.audio.play('ult_' + R.kind);
    this.hooks.cutin(h, R.name);
    fx.ring(h.x, h.z, h.card.color, 0.2, 2.4, 0.6);
    fx.pillar(h.x, h.z, h.card.color, 0.65, 4.5, 0.9);
    const big = h.card.rarity === 'S' || h.card.rarity === 'A';
    this.slowmo(big ? 0.55 : 0.3, 0.3);
    let focus = [R.x, R.z], follow = null, dur = 1.5, dist = 13;
    switch (R.kind) {
      case 'dragon': fx.dragon(R.zone); follow = R.zone; dur = Math.min(2.4, R.zone.t); dist = 12; break;
      case 'limit': fx.limitBreak(R.x, R.z, R.r, h.x, h.z); dur = 2.4; dist = 17; this.slowmo(0.9, 0.35); break;
      case 'glacial': fx.glacial(R.x, R.z, R.r, R.dur); break;
      case 'bigslash': fx.bigSlash(h.x, h.z, R.r); dist = 16; this.later(0.5, () => this.hooks.impact()); break;
      case 'tornado': fx.tornado(R.zone); follow = R.zone; dur = 1.8; break;
      case 'wall': fx.wall(R.zone); break;
      case 'metal': fx.metal(h.x, h.z, R.r); break;
      case 'kunairain': case 'net': case 'poison': fx.field(R.zone); break;
      case 'shadowstep': focus = [h.x, h.z]; dur = 1.3; dist = 16; break;
      case 'sonicwave': fx.sonicWave(h.x, h.z, R.r); break;
      case 'devour': fx.devour(R.victims || [], h.x, h.z); break;
      case 'grenade': fx.grenade(R.x, R.z, R.r, h.x, h.z); break;
      case 'flare': fx.flare(h.x, h.z, R.r); break;
      case 'cheer': fx.cheer(h.x, h.z, R.r, this.battle.heroes.filter(o => o.haste > 0)); break;
      case 'heal': fx.heal(w.map.hq[0], w.map.hq[1], this.battle.heroes); focus = w.map.hq; w.setHQ(this.battle.cityHp / 20); this.float(w.map.hq[0], 5, w.map.hq[1], '+3 HP KOTA', 'big heal'); break;
    }
    if (big && this.hooks.cinematic()) w.cinematic(focus[0], focus[1], dur, dist, follow);
  }
  later(t, fn) { this.fx.later(t, fn); }

  addHero(h) {
    const m = heroModel(h.card, h.id === 'renji' && this.battle.level.n >= 11);
    m.position.set(h.x, 0.17, h.z);
    m.scale.setScalar(UNIT);
    const path = this.battle.paths[0].nearest(h.x, h.z);
    let best = path;
    for (const p of this.battle.paths) { const q = p.nearest(h.x, h.z); if (q.q < best.q) best = q; }
    h.face = Math.atan2(best.x - h.x, best.z - h.z);
    m.rotation.y = h.face;
    const blob = new THREE.Mesh(blobGeo, blobMat); blob.position.y = 0.02; m.add(blob);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(h.card.color).multiplyScalar(2), transparent: true, depthWrite: false, toneMapped: false }));
    ring.position.y = 0.04; ring.visible = false; m.add(ring);
    this.group.add(m);
    const v = { m, ring, attack: 0, atkDur: 0.3, cast: 0, drop: 0.35 };
    this.heroes.set(h.uid, v);
    this.setLabel(v, h);
    this.world.pads[h.pad].used = true;
    this.fx.pillar(h.x, h.z, h.card.color, 0.6, 5, 0.7);
    this.fx.ring(h.x, h.z, h.card.color, 0.2, 2, 0.5);
    this.fx.burst(h.x, 0.4, h.z, { n: 30, color: h.card.color, speed: 3, size: 0.2, life: 0.7 });
    this.audio.play('place');
    this.float(h.x, 3, h.z, h.card.short + '!', 'big name');
  }
  setLabel(v, h) {
    if (v.label) { v.m.remove(v.label); v.label.material.map.dispose(); v.label.material.dispose(); }
    v.label = labelSprite(`${h.card.rarity}  Lv${h.lvl}`, RARITY[h.card.rarity].color);
    v.label.position.y = v.m.userData.height + 0.3;
    v.label.scale.multiplyScalar(1 / UNIT);
    v.m.add(v.label);
  }

  addEnemy(e) {
    const def = e.def;
    const m = enemyModel(def);
    const size = (def.size || 1) * (def.boss && !def.size ? 1.15 : 1) * (def.boss ? 1.2 : 1.3);
    m.scale.setScalar(0.05);
    m.position.set(e.x, 0.05, e.z);
    const blob = new THREE.Mesh(blobGeo, blobMat); blob.name = 'blob'; blob.position.y = 0.02; m.add(blob);
    this.group.add(m);
    const bw = def.boss ? 2.2 : size > 1.8 ? 1.5 : 0.85;
    const bg = new THREE.Sprite(barBg), fg = new THREE.Sprite(barFg), sh = new THREE.Sprite(barShield);
    for (const s of [bg, fg, sh]) { s.renderOrder = s === bg ? 18 : 19; this.group.add(s); }
    bg.scale.set(bw + 0.06, 0.13, 1); sh.visible = false;
    const v = { m, e, bg, fg, sh, bw, size, born: 0, off: def.boss ? 0 : (((e.uid * 37) % 7) - 3) * 0.13, attack: 0, h: (m.userData.height || 1.5) * size + 0.25, t: Math.random() * 9 };
    m.rotation.y = Math.atan2(e.dx, e.dz);
    this.enemies.set(e.uid, v);
    this.fx.spawnAt(e);
    if (def.boss) this.hooks.boss(e);
  }
  dropBars(v) { for (const s of [v.bg, v.fg, v.sh]) this.group.remove(s); }

  // ------------------------------------------------------------ tiap frame
  update(dt, realDt) {
    this.time += dt;
    if (this.slowT > 0) this.slowT -= realDt;
    const b = this.battle, fx = this.fx, t = this.time;
    if (b) {
      for (const h of b.heroes) {
        const v = this.heroes.get(h.uid);
        if (!v) continue;
        v.attack = Math.max(0, v.attack - dt / v.atkDur);
        v.cast = Math.max(0, v.cast - dt);
        v.drop = Math.max(0, v.drop - dt);
        const off = h.disabled > 0;
        setSkin(v.m, off ? 'off' : null);
        v.m.position.y = 0.17 + v.drop * v.drop * 22;
        v.m.rotation.y = angleLerp(v.m.rotation.y, h.face, 1 - Math.exp(-dt * 14));
        const style = h.card.atk === 'slash' || h.card.atk === 'shadow' ? 'slash' : h.card.atk === 'bullet' ? 'gun' : ['ball', 'kunai', 'blade'].includes(h.card.atk) ? 'throw' : 'punch';
        const c = v.cast > 0 ? Math.min(1, Math.sin((v.cast / 1.2) * Math.PI) * 2.2) : 0;
        animate(v.m, off ? 0 : t + h.uid, { move: 0, attack: off ? 0 : v.attack, cast: c, style });
        v.ring.visible = b.ultReady(h) || c > 0;
        if (v.ring.visible) { v.ring.scale.setScalar(1 + Math.sin(t * 6) * 0.08); fx.aura(h.x, h.z, h.card.color, 1.6); }
        else if (h.card.rarity === 'S' && Math.random() < 0.25) fx.aura(h.x, h.z, h.card.color, 0.8);
        if (h.haste > 0) fx.aura(h.x, h.z, 0xffb040, 2.4);
        if (off && Math.random() < 0.2) fx.one(h.x + (Math.random() - 0.5) * 0.6, 1.9, h.z + (Math.random() - 0.5) * 0.6, { color: 0xffe070, size: 0.18, life: 0.4 });
      }
      for (const v of this.enemies.values()) {
        const e = v.e;
        v.born = Math.min(1, v.born + dt * 3);
        v.attack = Math.max(0, v.attack - dt * 2);
        const x = e.x - e.dz * v.off, z = e.z + e.dx * v.off;
        const frozen = e.freeze > 0, still = frozen || e.stun > 0 || e.root > 0;
        v.m.scale.setScalar(v.size * v.born);
        v.m.position.set(x, 0.05, z);
        v.m.rotation.y = angleLerp(v.m.rotation.y, Math.atan2(e.dx, e.dz), 1 - Math.exp(-dt * 10));
        setSkin(v.m, e.flash > 0.08 ? 'flash' : frozen ? 'ice' : null);
        if (!still) v.t += dt * (1 - (e.slow > 0 ? e.slowF : 0));
        if (e.blocked) v.attack = Math.max(v.attack, 0.5 + 0.5 * Math.sin(t * 9 + e.uid));
        animate(v.m, v.t, { move: still || e.blocked ? 0 : e.def.speed * 0.9, attack: v.attack, cast: 0, style: 'slash' });
        // bar HP
        const y = v.h, f = Math.max(0.001, e.hp / e.max);
        v.bg.position.set(x, y, z); v.fg.position.set(x, y, z);
        v.fg.material = f > 0.6 ? barFg : f > 0.3 ? barMid : barLow;
        v.fg.scale.set(v.bw * f, 0.085, 1); v.fg.center.set(0.5 / f, 0.5);
        v.sh.visible = e.shield > 1;
        if (v.sh.visible) { const s = Math.min(1, e.shield / (e.max * 0.1)); v.sh.position.set(x, y + 0.12, z); v.sh.scale.set(v.bw * s, 0.06, 1); v.sh.center.set(0.5 / s, 0.5); if (Math.random() < 0.2) fx.aura(x, z, 0x60c8ff, 1.5); }
        v.bg.visible = v.fg.visible = f < 0.999 || !!e.def.boss;
        // status
        const sz = v.size;
        if (e.burn > 0 && Math.random() < 0.5) fx.one(x + (Math.random() - 0.5) * 0.4 * sz, 0.3 + Math.random() * sz, z + (Math.random() - 0.5) * 0.4 * sz, { color: 0xffc040, color2: 0xff2000, size: 0.3, life: 0.45, vy: 1.4 });
        if (e.slow > 0 && !frozen && Math.random() < 0.12) fx.one(x, 0.25, z, { color: 0xbfe8ff, size: 0.18, life: 0.6, vy: 0.3 });
        if (e.stun > 0 && Math.random() < 0.3) { const a = t * 7 + e.uid; fx.one(x + Math.cos(a) * 0.35 * sz, v.h - 0.15, z + Math.sin(a) * 0.35 * sz, { color: 0xffe860, size: 0.15, life: 0.3 }); }
        if (e.mark > 0 && Math.random() < 0.1) fx.one(x, v.h + 0.3, z, { color: 0xff4040, size: 0.22, life: 0.35 });
        if (e.def.boss && Math.random() < 0.6) fx.aura(x + (Math.random() - 0.5) * sz * 0.5, z + (Math.random() - 0.5) * sz * 0.5, e.def.glow || e.def.tint && e.def.model === 'exec' && e.def.tint || (e.def.model === 'ryoji' ? 0xb890ff : e.def.model === 'aoi' ? 0x30c0d8 : 0x9a40ff), 2);
        if (e.def.model === 'ryoji' && Math.random() < dt * 5) fx.lightning(x, 1.6, z, x + (Math.random() - 0.5) * 2.4, 0.15, z + (Math.random() - 0.5) * 2.4, 0xc8b0ff, 0.022, 0.14, 0.25);
      }
    }
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      c.t += dt;
      const dur = c.boss ? 1.4 : 0.42, k = c.t / dur;
      if (c.t > 0.08) setSkin(c.m, null);
      if (c.boss) { c.m.position.x += (Math.random() - 0.5) * 0.08; c.m.rotation.x = -k * 0.7; if (Math.random() < 0.3) fx.explosion(c.m.position.x + Math.random() - 0.5, c.m.position.z + Math.random() - 0.5, 0.7, 0xffb040, 0.5 + Math.random() * 2); }
      else if (c.eaten) { c.m.scale.setScalar(c.s * Math.max(0.01, 1 - k)); c.m.rotation.y += dt * 20; }
      else { c.m.rotation.x = -Math.min(1, k * 1.6) * 1.4; c.m.position.y = 0.05 + Math.sin(k * Math.PI) * 0.4; if (k > 0.6) c.m.scale.setScalar(c.s * Math.max(0.01, (1 - k) / 0.4)); }
      if (k >= 1) { this.group.remove(c.m); this.corpses.splice(i, 1); }
    }
  }
  updateFloats(dt) {
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.t += dt;
      if (f.t >= f.dur) { f.el.remove(); this.floats.splice(i, 1); continue; }
      const k = f.t / f.dur, p = this.world.project(f.x, f.y + k * 0.8, f.z);
      f.el.style.transform = `translate(-50%,-50%) translate(${p.x}px,${p.y}px) scale(${k < 0.18 ? 0.6 + k * 3.3 : 1.2 - Math.min(0.2, (k - 0.18) * 0.6)})`;
      f.el.style.opacity = p.visible ? Math.min(1, (1 - k) * 2.5) : 0;
    }
  }
}
