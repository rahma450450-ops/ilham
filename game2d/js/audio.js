// SFX: rekaman CC0 (Kenney + OpenGameArt). Satu "efek" = beberapa lapis suara.
const FILES = ('alarm amb_city amb_rain amb_wind boom boom_big card_place card_slide chain cheer cityhit clang coin cutin deploy drum drumroll ' +
  'error fire flip glass gravity gun heal hiss howl ice ice_hit kill lose magic metal mine ok pack puff punch punch_big rare ready roar roar2 rock ' +
  'select shadow slash sonic sub tap thunder upgrade whip whoosh win wind zap').split(' ');

// [file, volume, nada, tunda]
const FX = {
  fireball: [['puff', .35, 1.1]], fireball_hit: [['boom', .3, 1.35]],
  lance: [['ice_hit', .25, 1.5]], lance_hit: [['glass', .3, 1.2]],
  blade: [['whoosh', .45, 1.2]], rock: [['rock', .55, .85], ['mine', .3, .9]],
  chain: [['chain', .35, 1.3]], kunai: [['slash', .18, 1.6]], bluefire: [['puff', .2, 1.5]],
  mist: [['hiss', .3, .8]], shadow: [['shadow', .35, .8], ['slash', .3, 1]], sonic: [['sonic', .22, 1.2]],
  bullet: [['gun', .22, 1.15]], ball: [['punch', .35, 1.3]], demonfire: [['puff', .35, .7]],
  slash: [['slash', .6, .8], ['whip', .3, .9]], analyze: [['select', .15, 1.6]],
  hit: [['punch', .12, 1.4]], die: [['kill', .35, 1.1]], breach: [['cityhit', .8, .8], ['alarm', .5, 1]],
  thermal: [['glass', .7, .8], ['boom', .65, 1], ['sub', .5, 1.2]], absorb: [['magic', .25, 1.8]],
  wolfDie: [['kill', .4, .8], ['clang', .15, 1.4]], bossDie: [['boom_big', 1, .7], ['sub', 1, .7], ['roar2', .6, .7, .1]],

  ult_dragon: [['roar', .9, .85], ['fire', 1, .7], ['boom_big', .8, .8, .25], ['fire', .7, .55, .5]],
  ult_limit: [['cutin', .8, .6], ['fire', 1, .5], ['boom_big', 1, .55, 1.0], ['sub', 1, .6, 1.0], ['boom', .8, .6, 1.15], ['roar2', .6, 1.1, .2]],
  ult_glacial: [['ice', 1, .7, .3], ['glass', .8, .6, .35], ['ice', .7, 1.3, .55], ['wind', .6, 1.4], ['sub', .7, 1.3, .35]],
  ult_bigslash: [['cutin', .6, 1.4], ['whip', 1, .55, .5], ['slash', 1, .5, .52], ['boom_big', .8, 1.1, .56], ['sub', .9, 1, .56]],
  ult_tornado: [['wind', 1, .75], ['wind', .8, 1.2, .6], ['wind', .8, .9, 1.6], ['whoosh', .7, .6]],
  ult_wall: [['rock', 1, .55], ['mine', .9, .6, .08], ['sub', .9, .9], ['boom', .7, .65, .1]],
  ult_metal: [['chain', 1, .8], ['clang', .9, .7, .3], ['metal', 1, .6, .7], ['boom', .7, 1, .72], ['clang', .8, 1.1, .78]],
  ult_kunairain: [['slash', .6, 1.4], ['slash', .5, 1.7, .15], ['slash', .6, 1.2, .35], ['metal', .35, 1.8, .5], ['slash', .5, 1.5, .7], ['metal', .3, 2, .95]],
  ult_net: [['fire', .8, 1.4], ['zap', .4, .7, .1]], ult_poison: [['hiss', .9, .55], ['hiss', .7, .8, .35], ['magic', .4, .6]],
  ult_shadowstep: [['shadow', .9, .6], ['slash', .7, 1.1, .25], ['slash', .7, 1.3, .41], ['slash', .7, 1, .57], ['slash', .7, 1.4, .73], ['slash', .8, .9, .89], ['slash', .9, .7, 1.05]],
  ult_sonicwave: [['sonic', 1, .5], ['sonic', .8, .7, .18], ['sonic', .7, .9, .36], ['sub', .8, 1.5]],
  ult_devour: [['roar2', .6, 1.9], ['kill', .8, .6, .2], ['magic', .5, 1.4, .35]],
  ult_grenade: [['whoosh', .6, .9], ['boom_big', .9, 1.1, .6], ['sub', .7, 1.1, .6]],
  ult_flare: [['gun', .7, .8], ['magic', .6, 1.5, .25]], ult_cheer: [['cheer', .8, 1.05], ['upgrade', .6, 1]],
  ult_heal: [['heal', .9, 1], ['upgrade', .5, 1.3, .2]],

  bossAbility_roar: [['roar2', .8, .8]], bossAbility_gravity: [['gravity', 1, .8], ['sub', .7, 1]],
  bossAbility_thunder: [['thunder', .9, 1.1], ['zap', .8, .8]], bossAbility_stun: [['sonic', .8, .6]],
  bossAbility_burnout: [['fire', .7, 1.3]], bossAbility_dash: [['shadow', .7, 1]], bossAbility_heal: [['heal', .3, .6]],
  bossAbility_shield: [['deploy', .6, .6]], bossAbility_summon: [['shadow', .6, .6]], bossAbility_enrage: [['roar', 1, .6], ['roar2', .8, .7, .3]],

  pick: [['mine', .16, 1.6]], deposit: [['coin', .22, 1.4]], stomp: [['rock', .35, 1.15], ['sub', .35, 1.4]], swing: [['whoosh', .2, 1.5]], muzzle: [['gun', .18, 1.2]], gate: [['clang', .25, .7]], bolt: [['zap', .18, 1.5]], thunderbolt: [['thunder', .35, 1.4], ['zap', .4, 1]],

  tap: [['tap', .6, 1]], select: [['select', .6, 1]], error: [['error', .5, 1]], ok: [['ok', .6, 1]],
  place: [['card_place', .8, 1], ['deploy', .55, 1.1, .05]], upgrade: [['upgrade', .8, 1]], sell: [['coin', .8, 1]],
  ready: [['ready', .35, 1.2]], cutin: [['cutin', .7, 1.1]], wave: [['drum', .8, 1], ['drum', .7, .85, .18]],
  boss: [['drumroll', .9, 1], ['howl', .7, .7, .4], ['alarm', .6, .8, 1.2]],
  pack: [['pack', .9, 1]], flip: [['flip', .7, 1]], rare: [['rare', .8, 1], ['magic', .6, 1.2]], coin: [['coin', .7, 1]],
  win: [['win', .9, 1], ['cheer', .7, 1, .3]], lose: [['lose', .9, .8], ['sub', .6, .8]],
};

// jarak minimum antar pemutaran efek yang sama (detik), agar tidak bising
const GAP = { hit: .09, die: .07, wolfDie: .08, bullet: .09, kunai: .09, bluefire: .14, fireball: .08, fireball_hit: .08, lance: .08, lance_hit: .08, bossAbility_heal: 2, pick: .18, deposit: .2, stomp: .2, swing: .1, muzzle: .09, gate: .25, bolt: .15, thunderbolt: .3, breach: .7, slash: .12, place: .15 };

export class Audio {
  constructor() { this.buf = {}; this.last = {}; this.muted = false; this.ctx = null; this.amb = null; this.ambName = null; this.loading = null; }
  // dipanggil dari ketukan pertama (aturan autoplay di HP)
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .2;
      this.master.connect(comp); comp.connect(this.ctx.destination);
      this.loading = this.load();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  async load() {
    await Promise.all(FILES.map(async n => {
      try {
        const r = await fetch(`sfx/${n}.mp3`);
        if (!r.ok) return;
        this.buf[n] = await this.ctx.decodeAudioData(await r.arrayBuffer());
      } catch (e) { /* satu suara gagal dimuat tidak menghentikan game */ }
    }));
    if (this.ambName) { const a = this.ambName; this.ambName = null; this.ambient(a); }
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 1; }
  play(name, vol = 1) {
    if (!this.ctx || this.muted || !FX[name]) return;
    const now = this.ctx.currentTime;
    if (GAP[name] && now - (this.last[name] || -9) < GAP[name]) return;
    this.last[name] = now;
    for (const [file, v, rate = 1, delay = 0] of FX[name]) {
      const b = this.buf[file];
      if (!b) continue;
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
      s.buffer = b;
      s.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
      g.gain.value = v * vol;
      s.connect(g); g.connect(this.master);
      s.start(now + delay);
    }
  }
  ambient(name, vol = 0.22) {
    if (name === this.ambName) return;
    this.ambName = name;
    if (this.amb) { try { this.amb.stop(); } catch (e) { /* sudah berhenti */ } this.amb = null; }
    if (!name || !this.ctx || !this.buf[name]) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this.buf[name]; s.loop = true;
    s.loopStart = 0.3; s.loopEnd = s.buffer.duration - 0.5;
    g.gain.value = vol;
    s.connect(g); g.connect(this.master); s.start();
    this.amb = s;
  }
}
