/* Semua suara disintesis langsung, tanpa berkas audio. */
(function () {
  'use strict';
  var ac, out, noiseBuf, on = true, timer, nextT = 0, beat = 0, mood = 0, fast = false;
  try { on = localStorage.getItem('snd') !== '0'; } catch (e) { }
  var PENTA = [0, 2, 4, 7, 9];
  function hz(deg) { var o = Math.floor(deg / 5); return 293.66 * Math.pow(2, (PENTA[deg - o * 5] + 12 * o) / 12); }
  function init() {
    if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return; }
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.8 : 0;
    var comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextT = ac.currentTime + 0.2; timer = setInterval(music, 120);
  }
  function tone(f, t, len, vol, type, f2) {
    var o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  function noise(t, len, vol, freq, q, freq2) {
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true;
    f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + len); f.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.8); s.stop(t + len + 0.02);
  }
  function pluck(f, t, vol) { tone(f, t, 0.9, vol, 'triangle'); tone(f * 2.003, t, 0.45, vol * 0.35, 'sine'); tone(f * 3.01, t, 0.18, vol * 0.2, 'sine'); }
  // Musik makin lambat, rendah, dan sepi setiap ada yang hilang.
  function music() {
    if (!ac || document.hidden || ac.state !== 'running') return;
    var step = fast ? 0.17 : 0.24 + mood * 0.035, low = Math.pow(2, -mood * 1.3 / 12);
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.35) {
      var b = beat % 32, phrase = [5, -1, 7, 8, -1, 7, 5, -1, 4, 5, -1, 2, 4, -1, -1, -1, 5, -1, 8, 9, -1, 10, 9, 8, 7, -1, 5, 4, 5, -1, -1, -1];
      if (mood < 6) {
        var n = phrase[b]; if (n >= 0 && Math.random() > mood * 0.11) pluck(hz(n - (mood > 3 ? 5 : 0)) * low, nextT, 0.075);
        if (b % 8 === 0) pluck(hz(b % 16 ? -5 : -3) * low, nextT, 0.1);
        if (fast && b % 4 === 0) tone(110, nextT, 0.16, 0.25, 'sine', 50);
        if (fast && b % 4 === 2) noise(nextT, 0.05, 0.05, 6000, 2);
      }
      if (mood >= 3 && b % 16 === 0) tone(55 * low, nextT, 3.4, 0.09, 'sawtooth', 52 * low);
      nextT += step; beat++;
    }
  }
  function sfx(fn) { return function (a) { if (ac && on && ac.state === 'running') fn(ac.currentTime + 0.005, a || 0); }; }
  window.Snd = {
    init: init,
    get on() { return on; },
    toggle: function () { on = !on; try { localStorage.setItem('snd', on ? '1' : '0'); } catch (e) { } if (ac) out.gain.setTargetAtTime(on ? 0.8 : 0, ac.currentTime, 0.02); },
    mood: function (m, f) { mood = m; fast = f; },
    clack: sfx(function (t, p) { noise(t, 0.05, 0.5, 2300 + p * 160, 3); tone(900 + p * 60, t, 0.05, 0.14, 'square', 500); tone(170, t, 0.08, 0.3, 'sine', 90); }),
    whirl: sfx(function (t) { noise(t, 0.5, 0.16, 700, 0.8, 2400); }),
    btn: sfx(function (t) { noise(t, 0.03, 0.3, 3400, 4); tone(620, t, 0.06, 0.12, 'triangle', 480); }),
    win: sfx(function (t, m) { for (var i = 0; i < 4; i++) pluck(hz(5 + m * 2 + i), t + i * 0.055, 0.2); }),
    shatter: sfx(function (t, m) { noise(t, 0.22, 0.3, 4200, 0.8, 1500); for (var i = 0; i < 5; i++) tone(1500 + Math.random() * 2600, t + i * 0.022, 0.1, 0.05, 'triangle'); }),
    gold: sfx(function (t) { for (var i = 0; i < 6; i++) tone(hz(12 + i), t + i * 0.04, 0.3, 0.07, 'sine'); }),
    hu: sfx(function (t, n) { tone(hz(5 + n * 2), t, 1, 0.28, 'triangle'); tone(hz(10 + n * 2), t + 0.05, 1, 0.16, 'sine'); tone(80, t, 0.4, 0.5, 'sine', 45); }),
    tease: sfx(function (t) { for (var i = 0; i < 14; i++) tone(200 + i * 34, t + i * 0.09, 0.09, 0.11, 'triangle'); }),
    big: sfx(function (t) {
      for (var k = 0; k < 3; k++) for (var i = 0; i < 8; i++) pluck(hz(5 + k * 2 + i), t + k * 0.55 + i * 0.06, 0.16);
      for (i = 0; i < 9; i++) tone(120, t + i * 0.2, 0.18, 0.4, 'sine', 48);
      noise(t, 1.8, 0.12, 7000, 0.5);
    }),
    count: sfx(function (t) { tone(1500, t, 0.035, 0.05, 'square'); }),
    lost: sfx(function (t) { [0, 1, 2, 3].forEach(function (i) { tone(330 * Math.pow(0.84, i), t + i * 0.24, 0.5, 0.2, 'triangle', 300 * Math.pow(0.84, i)); }); noise(t + 0.9, 0.5, 0.4, 900, 0.7, 180); tone(70, t + 0.9, 0.9, 0.6, 'sine', 32); }),
    heart: sfx(function (t) { tone(62, t, 0.16, 0.7, 'sine', 40); tone(56, t + 0.22, 0.18, 0.5, 'sine', 36); }),
    thunder: sfx(function (t) { noise(t, 2.4, 0.5, 160, 0.6, 50); }),
    dawn: sfx(function (t) { [0, 2, 4, 5, 7, 9, 10].forEach(function (n, i) { pluck(hz(n), t + i * 0.16, 0.2); }); })
  };
  document.addEventListener('visibilitychange', function () { if (ac) { if (document.hidden) ac.suspend(); else ac.resume(); } });
})();
