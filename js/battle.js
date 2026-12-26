// Modul pertarungan: mesin duel 3 lawan 3 tanpa ketergantungan tampilan.
// Setiap ronde kedua pihak memilih satu aksi: atk, abl, def, swap.
import { rnd, rand, chance, clamp, pick } from './state.js';
import { defOf, statsOf, ELEMENTS } from './cards.js';

export const MAX_EN = 5, MAX_ROUND = 40;
const unit = key => { const d = defOf(key), s = statsOf(key); return { key, d, name: d.name, el: d.el, max: s.hp, hp: s.hp, atk: s.atk, def: s.def, spd: s.spd, mods: [], dot: null, stun: 0, shield: 0, reflect: null, used: 0, fresh: 1 }; };

export class Battle {
  constructor(teamA, teamB, { ai = 2, name = 'Lawan' } = {}) {
    this.s = [teamA, teamB].map(t => ({ u: t.map(unit), a: 0, en: 2, guard: false }));
    this.ai = ai; this.name = name; this.round = 0; this.win = null; this.need = false;
  }
  cur(i) { return this.s[i].u[this.s[i].a]; }
  alive(i) { return this.s[i].u.filter(x => x.hp > 0).length; }
  cost(u) { return Math.min(MAX_EN, u.d.ab.cost + (u.d.flaw === 'boros' && u.used ? 1 : 0)); }
  swapCost(u) { return u.d.flaw === 'lengket' ? 1 : 0; }
  stat(u, k, side) {
    let m = 1; for (const x of u.mods) if (x.s === k) m += x.p / 100;
    if (k === 'atk' && u.d.flaw === 'penakut' && u.hp < u.max * 0.4) m -= 0.2;
    if (k === 'atk' && u.d.flaw === 'kesepian' && this.alive(side) === 1) m -= 0.15;
    if (k === 'def' && u.d.flaw === 'sombong' && u.hp > u.max * 0.8) m -= 0.25;
    return Math.max(1, u[k] * clamp(m, 0.3, 2.5));
  }
  elemMul(att, dfn) { return dfn.d.weak === att.el ? 1.5 : dfn.el === att.el ? 0.75 : 1; }
  estimate(side, m, pierce = 0) {
    const a = this.cur(side), d = this.cur(1 - side);
    return this.stat(a, 'atk', side) * m * 1.3 * 100 / (100 + this.stat(d, 'def', 1 - side) * (1 - pierce / 100) * 1.3) * this.elemMul(a, d);
  }
  snap() { return this.s.map(x => ({ a: x.a, en: x.en, u: x.u.map(u => ({ hp: u.hp, max: u.max, sh: u.shield, dot: !!u.dot, stun: u.stun > 0, up: u.mods.some(m => m.p > 0), dn: u.mods.some(m => m.p < 0), rf: !!u.reflect })) })); }
  ev(t, o = {}) { this.out.push({ t, ...o, snap: this.snap() }); }

  legal(side) {
    const p = this.s[side], u = this.cur(side), a = [{ k: 'atk' }, { k: 'def' }];
    if (p.en >= this.cost(u)) a.push({ k: 'abl' });
    if (p.en >= this.swapCost(u)) p.u.forEach((x, i) => { if (i !== p.a && x.hp > 0) a.push({ k: 'swap', i }); });
    return a;
  }

  play(actA, actB) {
    this.out = []; if (this.win != null || this.need) return this.out;
    this.round++; const acts = [actA, actB];
    for (const i of [0, 1]) { this.s[i].guard = false; const ok = this.legal(i).some(x => x.k === acts[i].k && (x.k !== 'swap' || x.i === acts[i].i)); if (!ok) acts[i] = { k: 'atk' }; }
    this.ev('round', { n: this.round });
    const pr = i => acts[i].k === 'swap' ? 1e6 : acts[i].k === 'def' ? 1e5 : this.cur(i).d.flaw === 'lamban' ? -1e4 + this.cur(i).spd : this.stat(this.cur(i), 'spd', i);
    const pa = pr(0), pb = pr(1), order = pa > pb || (pa === pb && rnd() < 0.5) ? [0, 1] : [1, 0];
    for (const i of order) {
      if (this.win != null) break;
      const u = this.cur(i); if (u.hp <= 0 || this.cur(1 - i).hp <= 0) continue;
      if (u.stun > 0 && acts[i].k !== 'swap') { this.ev('stunned', { side: i, text: `${u.name} pusing dan kehilangan giliran.` }); u.stun = 0; continue; }
      this.act(i, acts[i]); this.checkKo();
    }
    if (this.win == null) this.endRound();
    return this.out;
  }
  act(i, a) {
    const p = this.s[i], u = this.cur(i);
    if (a.k === 'swap') { p.en -= this.swapCost(u); u.stun = 0; p.a = a.i; this.cur(i).fresh = 1; this.ev('swap', { side: i, text: `${this.cur(i).name} masuk arena.` }); return; }
    if (a.k === 'def') { p.guard = true; p.en = Math.min(MAX_EN, p.en + 1); this.ev('guard', { side: i, text: `${u.name} bertahan dan menghimpun energi.` }); return; }
    if (a.k === 'atk') {
      this.ev('move', { side: i, n: 'Serang', text: `${u.name} menyerang.` });
      if (u.d.flaw === 'ceroboh' && chance(0.15)) { this.ev('miss', { side: 1 - i, text: 'Meleset!' }); return; }
      this.hit(i, 1); return;
    }
    p.en -= this.cost(u); u.used++;
    this.ev('move', { side: i, n: u.d.ab.n, abl: 1, text: `${u.name} memakai ${u.d.ab.n}!` });
    this.dealt = 0; for (const [k, ...v] of u.d.ab.fx) this.fx(i, k, v);
  }
  hit(i, m, { pierce = 0, crit = 10, splash = false } = {}) {
    const a = this.cur(i), j = 1 - i, d = this.cur(j); if (d.hp <= 0) return 0;
    let n = this.estimate(i, m, pierce) * rand(0.86, 1.14);
    const cr = chance(crit / 100), em = this.elemMul(a, d); if (cr) n *= 1.5;
    if (d.d.flaw === 'rapuh' && d.hp < d.max / 2) n *= 1.15;
    if (this.s[j].guard) n *= d.d.flaw === 'kaku' ? 0.75 : 0.5;
    n = Math.max(1, Math.round(n)); const raw = n;
    if (d.shield) { const b = Math.min(d.shield, n); d.shield -= b; n -= b; }
    d.hp = Math.max(0, d.hp - n); this.dealt += raw;
    this.ev('hit', { side: j, n: raw, crit: cr, weak: em > 1, resist: em < 1, blocked: raw - n, el: a.el });
    if (d.reflect && a.hp > 0 && !splash) { const r = Math.max(1, Math.round(raw * d.reflect.p / 100)); a.hp = Math.max(0, a.hp - r); this.ev('hit', { side: i, n: r, el: d.el, text: `${d.name} memantulkan ${r} kerusakan.` }); }
    return raw;
  }
  heal(i, u, n) { if (u.hp <= 0) return; const h = Math.min(u.max - u.hp, Math.round(n)); u.hp += h; if (h > 0) this.ev('heal', { side: i, n: h, idx: this.s[i].u.indexOf(u) }); }
  mod(u, s, p, t) { if (p > 0 && u.d.flaw === 'pelupa') t--; if (t > 0) u.mods.push({ s, p, t: t + 1 }); }
  fx(i, k, v) {
    const u = this.cur(i), j = 1 - i, d = this.cur(j), p = this.s[i];
    const F = {
      dmg: () => this.hit(i, v[0]),
      multi: () => { for (let n = 0; n < v[0] && u.hp > 0; n++) this.hit(i, v[1]); },
      crit: () => this.hit(i, v[0], { crit: v[1] }),
      pierce: () => this.hit(i, v[0], { pierce: v[1] }),
      exec: () => this.hit(i, v[0] * (d.hp < d.max * 0.4 ? 1.6 : 1)),
      revenge: () => this.hit(i, v[0] * (1 + 0.8 * (1 - u.hp / u.max))),
      drainhit: () => { const n = this.hit(i, v[0]); this.heal(i, u, n * v[1] / 100); },
      drain: () => this.heal(i, u, this.dealt * v[0] / 100),
      dot: () => { if (d.hp > 0) { d.dot = { t: Math.max(v[0], d.dot?.t || 0), el: u.el }; this.ev('dotset', { side: j, text: `${d.name} ${ELEMENTS[u.el].dot.toLowerCase()}.` }); } },
      stun: () => { if (d.hp > 0 && chance((v[0] + (d.d.flaw === 'mudahpanik' ? 25 : 0)) / 100)) { d.stun = 1; this.ev('stun', { side: j, text: `${d.name} pusing!` }); } },
      heal: () => this.heal(i, u, u.max * v[0] / 100),
      healall: () => p.u.forEach(x => this.heal(i, x, x.max * v[0] / 100)),
      shield: () => { u.shield = Math.max(u.shield, Math.round(u.max * v[0] / 100)); this.ev('shield', { side: i, text: `${u.name} memasang perisai.` }); },
      buff: () => { this.mod(u, ...v); this.ev('buff', { side: i, text: `${v[0].toUpperCase()} ${u.name} naik.` }); },
      debuff: () => { if (d.hp > 0) { this.mod(d, v[0], -v[1], v[2]); this.ev('debuff', { side: j, text: `${v[0].toUpperCase()} ${d.name} turun.` }); } },
      energy: () => { p.en = Math.min(MAX_EN, p.en + v[0]); this.ev('energy', { side: i }); },
      steal: () => { const n = Math.min(v[0], this.s[j].en); this.s[j].en -= n; p.en = Math.min(MAX_EN, p.en + n); this.ev('energy', { side: i, text: n ? `${u.name} mencuri energi.` : undefined }); },
      splash: () => this.s[j].u.forEach((x, n) => { if (n !== this.s[j].a && x.hp > 0) { const q = Math.max(1, Math.round(this.stat(u, 'atk', i) * v[0] * 130 / (100 + x.def * 1.3))); x.hp = Math.max(0, x.hp - q); this.ev('splash', { side: j, idx: n, n: q }); } }),
      recoil: () => { u.hp = Math.max(1, u.hp - Math.round(u.max * v[0] / 100)); this.ev('recoil', { side: i, text: `${u.name} ikut terluka.` }); },
      reflect: () => { u.reflect = { p: v[0], t: v[1] }; this.ev('buff', { side: i, text: `${u.name} siap memantulkan serangan.` }); },
      cleanse: () => { u.dot = null; u.mods = u.mods.filter(m => m.p > 0); this.ev('buff', { side: i, text: `${u.name} pulih dari pelemahan.` }); },
    };
    F[k]();
  }
  checkKo() {
    for (const i of [0, 1]) this.s[i].u.forEach((u, n) => { if (u.hp <= 0 && !u.ko) { u.ko = 1; u.dot = null; this.ev('ko', { side: i, idx: n, text: `${u.name} tumbang!` }); } });
    const a = this.alive(0), b = this.alive(1);
    if (!a || !b) { this.win = b ? 1 : 0; this.ev('end', { win: this.win }); }
  }
  endRound() {
    for (const i of [0, 1]) {
      const p = this.s[i], u = this.cur(i);
      if (u.hp > 0 && u.dot) { const n = Math.max(1, Math.round(u.max * 0.07)); u.hp = Math.max(0, u.hp - n); this.ev('dot', { side: i, n, el: u.dot.el }); if (--u.dot.t <= 0) u.dot = null; }
      for (const x of p.u) { x.mods = x.mods.filter(m => --m.t > 0); if (x.reflect && --x.reflect.t < 0) x.reflect = null; }
      if (!(u.fresh && u.d.flaw === 'ngantuk')) p.en = Math.min(MAX_EN, p.en + 1);
      u.fresh = 0;
    }
    this.checkKo();
    if (this.win == null && this.round >= MAX_ROUND) { const f = i => this.s[i].u.reduce((a, u) => a + u.hp / u.max, 0); this.win = f(0) >= f(1) ? 0 : 1; this.ev('end', { win: this.win, text: 'Waktu habis, dinilai dari sisa HP.' }); }
    if (this.win == null && this.cur(1).hp <= 0) { this.s[1].a = this.bestReplace(1); this.cur(1).fresh = 1; this.ev('swap', { side: 1, text: `${this.name} menurunkan ${this.cur(1).name}.` }); }
    if (this.win == null && this.cur(0).hp <= 0) this.need = true;
    this.ev('ready');
  }
  replace(idx) { // pemain memilih pengganti setelah kartunya tumbang
    if (!this.need || !(this.s[0].u[idx]?.hp > 0)) return [];
    this.out = []; this.s[0].a = idx; this.cur(0).fresh = 1; this.need = false; this.ev('swap', { side: 0, text: `${this.cur(0).name} masuk arena.` }); return this.out;
  }
  bestReplace(side) {
    const foe = this.cur(1 - side); let b = -1, bs = -1e9;
    this.s[side].u.forEach((u, i) => { if (u.hp <= 0) return; const v = u.hp / u.max * 20 + u.atk * this.elemMul(u, foe) - foe.atk * this.elemMul(foe, u) * 0.6; if (v > bs) { bs = v; b = i; } });
    return b;
  }
  // Kecerdasan lawan: makin tinggi ai (1-5), makin sering memilih langkah terbaik.
  choose(side = 1) {
    const L = this.legal(side), u = this.cur(side), foe = this.cur(1 - side), p = this.s[side];
    if (rnd() > 0.35 + this.ai * 0.13) return pick(L.filter(a => a.k !== 'swap' || rnd() < 0.2)) || { k: 'atk' };
    const hpR = u.hp / u.max, basic = this.estimate(side, 1), inc = this.estimate(1 - side, this.s[1 - side].en >= this.cost(foe) ? 1.5 : 1);
    let best = { k: 'atk' }, bs = basic + (basic >= foe.hp + foe.shield ? 60 : 0);
    for (const a of L) {
      let v = -1;
      if (a.k === 'abl') {
        v = 4; let dm = 0;
        for (const [k, x, y] of u.d.ab.fx) {
          if (['dmg', 'crit', 'pierce', 'exec', 'revenge', 'drainhit'].includes(k)) dm += this.estimate(side, x * (k === 'crit' ? 1 + y / 200 : 1), k === 'pierce' ? y : 0);
          if (k === 'drainhit') v += (1 - hpR) * dm * y / 100;
          if (k === 'multi') dm += this.estimate(side, x * y);
          if (k === 'heal' || k === 'healall') v += (1 - hpR) * x * u.max / 80;
          if (k === 'shield') v += u.shield ? 0 : x * u.max / 160;
          if (k === 'dot') v += foe.dot ? 0 : foe.max * 0.05 * x;
          if (k === 'stun') v += x * 0.3;
          if (k === 'buff' || k === 'debuff') v += y * 0.3;
          if (k === 'splash') v += x * 25; if (k === 'reflect') v += inc * x / 100; if (k === 'energy' || k === 'steal') v += 6;
        }
        v += dm; if (dm >= foe.hp + foe.shield) v += 60;
      } else if (a.k === 'def') v = inc * 0.45 + (p.en < this.cost(u) ? 6 : -8) + (inc > u.hp && inc * 0.5 < u.hp ? 12 : 0);
      else if (a.k === 'swap') { const n = p.u[a.i]; v = foe.d.weak === n.el && foe.d.weak !== u.el ? basic * 0.95 : -5; if (u.d.weak === foe.el && n.d.weak !== foe.el && hpR < 0.5) v += 12; v += (n.hp / n.max - 0.7) * 10; }
      if (v > bs) { bs = v; best = a; }
    }
    return best;
  }
}

// Duel otomatis (dipakai untuk laga lain di turnamen dan uji keseimbangan).
export function simulate(a, b, aiA = 3, aiB = 3) {
  const m = new Battle(a, b, { ai: aiB });
  while (m.win == null) {
    m.ai = aiA; const x = m.choose(0); m.ai = aiB; const y = m.choose(1);
    m.play(x, y); if (m.need) m.replace(m.bestReplace(0));
  }
  return m.win;
}
