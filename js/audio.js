// Every sound comes from the "earshot" library by Leon Lin (MIT) — see assets/sfx/LICENSE-EARSHOT.md
const MAP = {
  bump: ['ball-bounce', 1.1, .92], set: ['ball-bounce', .6, 1.35], hit: ['hit-slap', 1.2, .85], hitBass: ['impact-slam', .8, 1], kill: ['impact-punch', .9, 1.05], floor: ['ball-kick', 1, .8], floor2: ['ball-bounce', .5, .8], net: ['cloth-rustle', .9, 1.4], block: ['hit-punch', 1.1, 1], whoosh: ['whoosh-fast', .7, 1], whooshBig: ['whoosh-heavy', .8, 1], sky: ['whoosh_big-jet', 1, .9], skyFall: ['whoosh_big-swell', .9, .8], jump: ['cloth-rustle', .35, 1.2], land: ['land-concrete', .5, 1], step: ['step-concrete', .16, 1.1], slide: ['slide-sweep', .7, 1], fall: ['person-fall', .7, 1.1], swish: ['swish-fast', .6, 1],
  whistle: ['whistle-referee', .75, 1], clap: ['clap-group', .5, 1], gasp: ['gasp-breath', .8, 1], laugh: ['laugh-person', .55, 1.1], scream: ['scream-person', .45, 1.15],
  heart: ['heart-beat', .8, 1], tension: ['riser-tension', .5, 1], riser: ['riser-build', .55, 1], rush: ['riser-rush', .5, 1], boom: ['boom-deep', 1, 1], cut: ['cut_hit-punch', .9, 1], braam: ['braam-hit', .6, 1], thunder: ['thunder-crack', .7, 1.1], bolt: ['thunder-crack', 1, 1], rumble: ['thunder-roll', .9, 1], clapT: ['thunder-clap', 1.1, 1], sting: ['sting-reveal', .6, 1], glint: ['shine-glint', .55, 1], gong: ['gong-hit', .7, 1], cymbal: ['cymbal-orchestral', .4, 1], roll: ['drum-roll', .55, 1],
  win: ['win-fanfare', .8, 1], lose: ['lose-descend', .7, 1], level: ['level_up-fanfare', .8, 1], click: ['click-soft', .7, 1], pop: ['ui_pop-soft', .6, 1], select: ['menu-select', .5, 1], move: ['menu-move', .4, 1], back: ['menu-back', .4, 1], blip: ['text-chip', .22, 1], beep: ['countdown-beep', .5, 1], go: ['countdown-go', .6, 1], perfect: ['sparkle-magic', .4, 1.2],
  crow: ['crow-caw', .8, .9], slap: ['slapstick-crack', .9, 1], squeak: ['toy-squeak', .8, 1], rim: ['rim-shot', .7, 1], boing: ['jump-spring', .7, 1], roar: ['lion-roar', 1.1, .72], fireW: ['fire-whoosh', .9, .9], anvil: ['anvil-strike', 1.2, .5], boomX: ['explosion-huge', 1.1, .85], quake: ['rumble-quake', 1.1, 1], power: ['power_up-rise', .5, 1], blast: ['impact-blast', 1.2, .8], gust: ['pro_whoosh_big-windy', 1, 1], scratch: ['record-scratch', .7, 1], tape: ['stop-tape', .6, 1]
};
const VARY = new Set(['bump', 'set', 'hit', 'step', 'floor', 'floor2', 'block', 'whoosh', 'swish', 'blip', 'land', 'jump', 'laugh', 'scream', 'gasp']);
class Sfx {
  constructor() { this.buf = {}; this.on = true; this.vol = .9; this.mus = .5; this.loops = {}; this.last = {}; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = this.ctx = new A(); this.master = c.createGain(); this.master.gain.value = this.vol; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; this.master.connect(comp); comp.connect(c.destination); this.music = c.createGain(); this.music.gain.value = this.mus; this.music.connect(this.master);
    if (c.state === 'suspended') c.resume(); for (const k in MAP) this.load(MAP[k][0]); if (this.want) for (const [k, a] of Object.entries(this.want)) this.loop(k, ...a);
  }
  load(f) { return this.buf[f] ||= fetch(`assets/sfx/${f}.mp3`).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).then(b => (this.buf[f] = b)).catch(() => null); }
  play(n, { v = 1, rate = 1, pan = 0, delay = 0 } = {}) {
    if (!this.ctx || !this.on) return; const m = MAP[n]; if (!m) return; const b = this.buf[m[0]]; if (!(b instanceof AudioBuffer)) return; const now = this.ctx.currentTime; if (this.last[n] > now - .03) return; this.last[n] = now;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = m[2] * rate * (VARY.has(n) ? .93 + Math.random() * .14 : 1); g.gain.value = m[1] * v * 1.6; s.connect(g); if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(this.master); } else g.connect(this.master); s.start(now + delay); return { stop: (t = .15) => { try { g.gain.setTargetAtTime(0, this.ctx.currentTime, t / 3); s.stop(this.ctx.currentTime + t); } catch { } } };
  }
  async loop(key, file, v = .4) {
    (this.want ||= {})[key] = [file, v]; if (!this.ctx) return; const cur = this.loops[key]; if (cur && cur.file === file) { cur.g.gain.setTargetAtTime(v, this.ctx.currentTime, .4); return; } this.stopLoop(key, true); if (!file) return; const L = this.loops[key] = { file, g: this.ctx.createGain() }; const b = await this.load(file); if (!b || this.loops[key] !== L) return;
    const s = L.s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; L.g.gain.value = 0; L.g.gain.setTargetAtTime(v, this.ctx.currentTime, .5); s.connect(L.g); L.g.connect(key === 'music' ? this.music : this.master); s.start();
  }
  stopLoop(key, keep) { if (!keep && this.want) delete this.want[key]; const L = this.loops[key]; if (L) { delete this.loops[key]; if (L.s) { L.g.gain.setTargetAtTime(0, this.ctx.currentTime, .25); L.s.stop(this.ctx.currentTime + 1); } } }
  setVol(v) { this.vol = v; if (this.master) this.master.gain.value = v; } setMus(v) { this.mus = v; if (this.music) this.music.gain.value = v; }
}
export const sfx = new Sfx();
