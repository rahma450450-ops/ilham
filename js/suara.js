'use strict';
// Suara: rekaman asli dari Freesound (CC0), lihat SUMBER.md. Mesin = dua rekaman silang menurut putaran.
const suara = {
  B: {}, L: {}, nyala: true, siap: false,
  daftar: ['mesin_idle', 'mesin_kerja', 'starter', 'tuas', 'kopling', 'gigi', 'gigi_kasar', 'engkol', 'batu', 'palu', 'cangkul', 'lumpur', 'langkah', 'langkah_lumpur', 'ayam_jago', 'ayam', 'cebur', 'rantang', 'suasana_desa', 'suasana_sawah'],
  async mentah(cb) { this.raw = {}; await Promise.all(this.daftar.map(async n => { this.raw[n] = await aset(`sfx/${n}.mp3`); cb && cb(); })); },
  // Dipanggil dari sentuhan pertama (aturan peramban).
  async mulai() {
    if (this.c) { this.c.resume(); return; }
    try {
      const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); c.resume(); this.out = c.createGain(); this.out.gain.value = this.nyala ? .9 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; this.out.connect(k).connect(c.destination);
      await Promise.all(this.daftar.map(async n => { try { this.B[n] = await c.decodeAudioData(this.raw[n].slice(0)); } catch (e) { console.warn('suara', n, e.message); } }));
      this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 5000; this.lp.connect(this.out);
      for (const n of ['mesin_idle', 'mesin_kerja', 'lumpur', 'langkah_lumpur', 'suasana_desa', 'suasana_sawah']) { if (!this.B[n]) continue; const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.B[n]; s.loop = true; g.gain.value = 0; s.connect(g).connect(/mesin/.test(n) ? this.lp : this.out); s.start(); this.L[n] = { s, g }; }
      this.siap = true;
    } catch (e) { console.warn('audio', e.message); }
  },
  vol(n, v, r) { const l = this.L[n]; if (!l) return; const t = this.c.currentTime; l.g.gain.setTargetAtTime(v, t, .06); if (r) l.s.playbackRate.setTargetAtTime(r, t, .04); },
  main(n, v = 1, r = 1) { if (!this.siap || !this.B[n]) return; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = this.B[n]; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(this.out); s.start(); },
  // langkah kaki: ambil satu dari empat rekaman
  tapak(v = .3) { if (!this.siap || !this.B.langkah) return; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = this.B.langkah; g.gain.value = v; s.connect(g).connect(this.out); const d = this.B.langkah.duration / 4; s.start(0, d * (Math.random() * 4 | 0), d * .9); },
  mesin(rpm, beban, dekat) {
    const a = smooth(1050, 1650, rpm), h = rpm > 250 ? smooth(250, 600, rpm) * dekat : 0;
    this.vol('mesin_idle', h * (1 - a) * .5, clamp(rpm / 900, .45, 1.7)); this.vol('mesin_kerja', h * a * (.6 + beban * .35), clamp(rpm / 1800, .5, 1.4));
    if (this.lp) this.lp.frequency.setTargetAtTime(1800 + rpm * 1.3 + beban * 1500, this.c.currentTime, .1);
  },
  // petikan kecapi pendek (Karplus-Strong) untuk penanda tugas selesai
  kecapi(nada = [0, 3, 5, 7, 10], dasar = 196, jeda = .13) {
    if (!this.siap) return; const c = this.c, sr = c.sampleRate;
    nada.forEach((n, i) => { const f = dasar * 2 ** (n / 12), N = Math.round(sr / f), len = sr * 1.3 | 0, b = c.createBuffer(1, len, sr), d = b.getChannelData(0); for (let k = 0; k < N; k++) d[k] = Math.random() * 2 - 1; for (let k = N; k < len; k++) d[k] = (d[k - N] + d[k - N + 1 < k ? k - N + 1 : k - N]) * .4975; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = .22; s.connect(g).connect(this.out); s.start(c.currentTime + i * jeda); });
  },
  bisu(b) { this.nyala = !b; if (this.out) this.out.gain.value = b ? 0 : .9; }
};
