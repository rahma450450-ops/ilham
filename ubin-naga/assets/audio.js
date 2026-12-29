// Musik dan SFX asli, semuanya disintesis saat aplikasi berjalan (tanpa file audio).
(function () {
  let ctx, master, sfxBus, musicBus;
  const buf = {};
  let musicSrc = null, track = 'base', sfxOn = true, musicOn = true;
  const SR = 32000;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  let seed = 7;
  const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };

  // Tambahkan nada ke buffer; `wrap` membuat ekor nada menyambung ke awal loop.
  function add(out, t0, dur, fn, wrap) {
    const a = Math.floor(t0 * SR), n = Math.floor(dur * SR);
    for (let i = 0; i < n; i++) {
      let j = a + i;
      if (j >= out.length) { if (!wrap) break; j %= out.length; }
      out[j] += fn(i / SR, i);
    }
  }

  // Petikan mirip guzheng (Karplus-Strong)
  function pluck(out, t, midi, vol, dur, wrap) {
    const p = Math.round(SR / hz(midi)), ring = new Float32Array(p);
    for (let i = 0; i < p; i++) ring[i] = noise();
    for (let i = 1; i < p; i++) ring[i] = (ring[i] + ring[i - 1]) / 2;
    let k = 0;
    add(out, t, dur, (x) => {
      const y = ring[k];
      ring[k] = (y + ring[(k + 1) % p]) * 0.4985;
      k = (k + 1) % p;
      return y * vol * Math.min(1, (dur - x) * 20);
    }, wrap);
  }

  // Lonceng / gong: beberapa parsial tak harmonis
  function bell(out, t, f, vol, dur, wrap, parts = [1, 2.01, 2.76, 4.1]) {
    add(out, t, dur, (x) => {
      let v = 0;
      for (let i = 0; i < parts.length; i++)
        v += Math.sin(2 * Math.PI * f * parts[i] * x) * Math.exp(-x * (3 + i * 3) / dur) / (i + 1);
      return v * vol * Math.min(1, x * 500);
    }, wrap);
  }

  function flute(out, t, midi, vol, dur, wrap) {
    const f = hz(midi);
    let ph = 0;
    add(out, t, dur, (x) => {
      ph += 2 * Math.PI * f * (1 + 0.006 * Math.sin(2 * Math.PI * 5.2 * x) * Math.min(1, x * 3)) / SR;
      const env = Math.min(1, x * 14) * Math.min(1, (dur - x) * 8);
      return (Math.sin(ph) + 0.22 * Math.sin(2 * ph) + 0.08 * Math.sin(3 * ph) + 0.03 * noise()) * vol * env;
    }, wrap);
  }

  const drum = (out, t, vol, wrap) => add(out, t, 0.28, (x) =>
    Math.sin(2 * Math.PI * (55 + 60 * Math.exp(-x * 30)) * x) * Math.exp(-x * 13) * vol, wrap);
  const block = (out, t, f, vol, wrap) => add(out, t, 0.09, (x) =>
    (Math.sin(2 * Math.PI * f * x) + 0.4 * noise() * Math.exp(-x * 200)) * Math.exp(-x * 60) * vol, wrap);
  const shaker = (out, t, vol, wrap) => {
    let last = 0;
    add(out, t, 0.06, (x) => { const n = noise(), h = n - last; last = n; return h * Math.exp(-x * 70) * vol; }, wrap);
  };
  // Ubin mahjong beradu
  const clack = (out, t, vol) => {
    block(out, t, 2100, vol); block(out, t + 0.008, 1350, vol * 0.8);
    add(out, t, 0.02, (x) => noise() * Math.exp(-x * 300) * vol);
  };

  function make(sec, fn) {
    const out = new Float32Array(Math.ceil(sec * SR));
    fn(out);
    let peak = 0;
    for (const v of out) peak = Math.max(peak, Math.abs(v));
    if (peak > 0.95) for (let i = 0; i < out.length; i++) out[i] *= 0.95 / peak;
    return out;
  }

  // Loop 8 birama, tangga nada pentatonik (D mayor pentatonik)
  function composeMusic(free) {
    const beat = 60 / (free ? 132 : 96), bar = beat * 4;
    return make(bar * 8, (o) => {
      const roots = [50, 47, 43, 45, 50, 47, 43, 45];
      const arp = [0, 7, 12, 16, 19, 16, 12, 7];
      const arpMinor = [0, 7, 12, 15, 19, 15, 12, 7];
      const mel = [
        [74, 1.5], [76, .5], [78, 1], [81, 1], [83, 2], [81, 1], [78, 1],
        [79, 1.5], [78, .5], [76, 1], [74, 1], [76, 3], [0, 1],
        [78, 1], [81, 1], [86, 1.5], [83, .5], [81, 2], [78, 1], [76, 1],
        [74, 1], [76, 1], [78, 1], [76, 1], [74, 3], [0, 1],
      ];
      roots.forEach((r, b) => {
        const chord = r === 47 ? arpMinor : arp;
        for (let i = 0; i < 8; i++) pluck(o, b * bar + i * beat / 2, r + chord[i], i % 4 ? .13 : .19, 1.1, true);
        flute(o, b * bar, r - 12, .09, bar, true);
        for (let i = 0; i < 4; i++) {
          const t = b * bar + i * beat;
          if (free || i === 0 || i === 2) drum(o, t, free ? .34 : .2, true);
          if (i % 2) block(o, t, 900, free ? .2 : .11, true);
          shaker(o, t + beat / 2, free ? .09 : .045, true);
          if (free) { shaker(o, t + beat * .25, .05, true); shaker(o, t + beat * .75, .05, true); }
        }
        if (b % 4 === 0) bell(o, b * bar, hz(50), .12, 3, true, [1, 1.48, 2.09, 2.9]);
      });
      let t = 0;
      for (const [m, len] of mel) {
        if (m) {
          if (free) { pluck(o, t, m, .34, .9, true); pluck(o, t + beat / 4, m, .18, .6, true); }
          flute(o, t, m, free ? .08 : .13, len * beat * .96, true);
        }
        t += len * beat;
      }
    });
  }

  const PENTA = [74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98];
  const SFX = {
    tap: () => make(.12, (o) => clack(o, 0, .35)),
    spin: () => make(.55, (o) => {
      for (let i = 0; i < 8; i++) block(o, i * .045, 600 + i * 110, .22);
      let lp = 0;
      add(o, 0, .5, (x) => { lp += (noise() - lp) * (0.03 + x * .5); return lp * .35 * Math.sin(Math.PI * x / .5); });
    }),
    stop: () => make(.15, (o) => { clack(o, 0, .5); drum(o, 0, .25); }),
    gold: () => make(.9, (o) => [86, 90, 93, 98].forEach((m, i) => bell(o, i * .06, hz(m), .25, .6))),
    shatter: () => make(.5, (o) => {
      for (let i = 0; i < 14; i++) block(o, i * .014 + Math.abs(noise()) * .02, 1600 + Math.abs(noise()) * 2600, .2);
      let last = 0;
      add(o, 0, .3, (x) => { const n = noise(), h = n - last; last = n; return h * Math.exp(-x * 14) * .2; });
    }),
    mult: () => make(.7, (o) => { bell(o, 0, hz(81), .3, .5); bell(o, .08, hz(88), .3, .6); drum(o, 0, .3); }),
    coin: () => make(.09, (o) => bell(o, 0, 2637, .22, .09, false, [1, 1.5])),
    scatter: () => make(1.6, (o) => { bell(o, 0, hz(62), .5, 1.5, false, [1, 1.48, 2.09, 2.9, 4.2]); bell(o, .1, hz(86), .2, 1); }),
    freestart: () => make(3, (o) => {
      bell(o, 0, hz(38), .6, 3, false, [1, 1.48, 2.09, 2.9, 4.2, 5.4]);
      PENTA.forEach((m, i) => pluck(o, .3 + i * .07, m, .35, 1.2));
      [.3, .55, .8, .95, 1.1, 1.2, 1.3].forEach((t) => drum(o, t, .5));
      [74, 81, 86].forEach((m) => flute(o, 1.4, m, .14, 1.4));
    }),
    bigwin: () => make(3.6, (o) => {
      bell(o, 0, hz(50), .5, 3, false, [1, 1.48, 2.09, 2.9, 4.2]);
      const tune = [74, 78, 81, 86, 83, 86, 90, 93, 90, 93, 95, 98];
      tune.forEach((m, i) => { pluck(o, i * .16, m, .4, 1); bell(o, i * .16, hz(m + 12), .09, .4); drum(o, i * .16, .28); });
      [74, 78, 81, 86].forEach((m) => flute(o, 2, m, .12, 1.5));
      for (let i = 0; i < 30; i++) bell(o, .2 + i * .1, 2200 + Math.abs(noise()) * 1800, .07, .12, false, [1, 1.5]);
    }),
  };
  // Nada menang naik setiap kali ubin jatuh beruntun
  for (let k = 0; k < 6; k++) {
    SFX['win' + k] = () => make(1.2, (o) => [0, 2, 4].forEach((s, i) => {
      pluck(o, i * .085, PENTA[k + s], .45, .9);
      bell(o, i * .085, hz(PENTA[k + s]), .14, .7);
    }));
  }

  function toBuffer(data) {
    const b = ctx.createBuffer(1, data.length, SR);
    b.getChannelData(0).set(data);
    return b;
  }
  const get = (name) => buf[name] || (buf[name] = toBuffer(
    name === 'base' ? composeMusic(false) : name === 'free' ? composeMusic(true) : SFX[name]()));

  function startMusic() {
    if (!ctx) return;
    if (musicSrc) { musicSrc.stop(); musicSrc = null; }
    if (!musicOn) return;
    musicSrc = ctx.createBufferSource();
    musicSrc.buffer = get(track);
    musicSrc.loop = true;
    musicSrc.connect(musicBus);
    musicSrc.start();
  }

  window.Sound = {
    init() {
      if (ctx) { ctx.resume(); return; }
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createDynamicsCompressor();
      master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = .9; sfxBus.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value = .55; musicBus.connect(master);
      startMusic();
      setTimeout(() => Object.keys(SFX).forEach(get), 50);
    },
    play(name) {
      if (!ctx || !sfxOn) return;
      const s = ctx.createBufferSource();
      s.buffer = get(name);
      s.connect(sfxBus);
      s.start();
    },
    music(name) { if (name !== track) { track = name; startMusic(); } },
    setMusic(on) { musicOn = on; startMusic(); },
    setSfx(on) { sfxOn = on; },
    duck(sec) {
      if (!ctx) return;
      const g = musicBus.gain, t = ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(.12, t, .05);
      g.setTargetAtTime(.55, t + sec, .4);
    },
    suspend() { if (ctx) ctx.suspend(); },
    resume() { if (ctx) ctx.resume(); },
    _render: (name) => (name === 'base' || name === 'free') ? composeMusic(name === 'free') : SFX[name](),
    _names: () => ['base', 'free', ...Object.keys(SFX)],
  };
})();
