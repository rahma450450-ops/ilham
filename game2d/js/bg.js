// Latar berlapis (parallax) per tema dan dekor: langit, kota/hutan/pelabuhan, jalan, cuaca.
const TAU = Math.PI * 2;
const THEMES = {
  siang: { sky: ['#4a9cf0', '#a8dcff', '#e8f6ff'], far: '#8fb4d8', mid: '#5f7fa8', near: '#3a5274', ground: '#6a6a78', road: '#4c4c5a', line: '#e8e4c8', win: '#cfeaff', sun: '#fff6c0', lit: 0.25, shade: 'rgba(0,0,0,0)', amb: 'amb_city' },
  senja: { sky: ['#3a2a6a', '#e8607a', '#ffc27a'], far: '#a0607e', mid: '#6a3e66', near: '#402a4e', ground: '#5c4658', road: '#42323f', line: '#ffd8a0', win: '#ffd27a', sun: '#ffb060', lit: 0.45, shade: 'rgba(90,30,40,.12)', amb: 'amb_city' },
  malam: { sky: ['#050a1e', '#12224a', '#2a4272'], far: '#1c2c54', mid: '#142042', near: '#0d1530', ground: '#242a42', road: '#181c30', line: '#8aa0d0', win: '#ffe08a', moon: '#e8f0ff', stars: true, lit: 0.55, shade: 'rgba(10,20,60,.18)', amb: 'amb_wind' },
  merah: { sky: ['#14040c', '#5a0a1a', '#a82a2a'], far: '#4a1220', mid: '#320c18', near: '#1e0812', ground: '#33202a', road: '#22141c', line: '#c86a5a', win: '#ff6a4a', moon: '#ff4a3a', stars: true, lit: 0.3, shade: 'rgba(80,0,10,.18)', amb: 'amb_wind', embers: true },
  badai: { sky: ['#0c1418', '#243a40', '#4a6264'], far: '#223438', mid: '#17262a', near: '#0f1a1e', ground: '#2a3436', road: '#1c2426', line: '#9ac0b8', win: '#c8f0d0', lit: 0.25, shade: 'rgba(10,40,40,.18)', amb: 'amb_rain', rain: true, lightning: true },
};

function seeded(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

export class Background {
  constructor() { this.layers = []; this.theme = THEMES.siang; this.key = ''; this.t = 0; this.flash = 0; this.nextBolt = 4; this.drops = []; this.embers = []; this.onThunder = null; }

  set(level) { this.level = level; this.theme = THEMES[level.theme] || THEMES.siang; this.key = ''; }

  // dibangun ulang bila ukuran layar berubah
  build(v) {
    const key = [v.w, v.h, v.S.toFixed(2), this.level.n].join(':');
    if (key === this.key) return;
    this.key = key;
    const T = this.theme, S = v.S, dpr = Math.min(1.5, v.dpr), decor = this.level.decor;
    const span = (57 - v.w / S) * S;
    this.layers = [];
    const layer = (factor, height, draw, drop = 0) => {
      const w = v.w + Math.max(0, span) * factor + 40, c = canvas(w * dpr, (height * S + drop) * dpr), g = c.getContext('2d');
      g.scale(dpr, dpr); g.translate(0, height * S);
      const rand = seeded(17 + this.level.n * 31 + Math.round(factor * 100));
      draw(g, w, S, rand);
      this.layers.push({ c, factor, w, h: height * S + drop, top: height * S });
    };
    const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const tri = (g, pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
    const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const windows = (g, x, y, w, h, S, rand, lit) => {
      const s = S * 0.16, gx = S * 0.34, gy = S * 0.42;
      for (let yy = y + gy * 0.6; yy < y + h - gy; yy += gy) for (let xx = x + gx * 0.5; xx < x + w - s; xx += gx) {
        const on = rand() < lit;
        rect(g, xx, yy, s, s * 1.25, on ? T.win : 'rgba(0,0,0,.28)');
      }
    };
    const tree = (g, x, h, c, rand) => {
      rect(g, x - h * 0.04, -h * 0.35, h * 0.08, h * 0.35, c);
      if (rand() < 0.6) for (let i = 0; i < 3; i++) tri(g, [x - h * (0.3 - i * 0.06), -h * (0.25 + i * 0.22), x, -h * (0.62 + i * 0.2), x + h * (0.3 - i * 0.06), -h * (0.25 + i * 0.22)], c);
      else { circ(g, x, -h * 0.62, h * 0.24, c); circ(g, x - h * 0.17, -h * 0.5, h * 0.18, c); circ(g, x + h * 0.17, -h * 0.5, h * 0.18, c); }
    };

    // lapisan jauh
    layer(0.12, 7.5, (g, w, S, rand) => {
      if (decor === 'hutan') {
        for (let x = -S * 3; x < w + S * 3; x += S * (2.5 + rand() * 2)) { const h = S * (2.2 + rand() * 3); tri(g, [x - h * 1.3, 2, x, -h, x + h * 1.3, 2], T.far); }
      } else {
        for (let x = 0; x < w; x += S * (0.7 + rand() * 0.9)) { const h = S * (1.6 + rand() * 3.2), bw = S * (0.6 + rand() * 1.1); rect(g, x, -h, bw, h + 2, T.far); if (rand() < 0.25) rect(g, x + bw / 2, -h - S * 0.8, S * 0.06, S * 0.8, T.far); }
        // menara merah-putih ikon kota
        const x = w * 0.62, h = S * 6.4;
        g.strokeStyle = T.far; g.lineWidth = S * 0.1;
        g.beginPath(); g.moveTo(x - S * 0.9, 0); g.lineTo(x, -h); g.lineTo(x + S * 0.9, 0);
        for (let i = 1; i < 7; i++) { const k = i / 7, hw = S * 0.9 * (1 - k); g.moveTo(x - hw, -h * k); g.lineTo(x + hw, -h * k); }
        g.stroke(); rect(g, x - S * 0.4, -h * 0.55, S * 0.8, S * 0.25, T.far);
      }
      if (decor === 'pelabuhan') for (let x = S * 2; x < w; x += S * 7) { g.strokeStyle = T.far; g.lineWidth = S * 0.18; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + S * 0.5, -S * 3.6); g.lineTo(x + S, 0); g.moveTo(x - S * 0.6, -S * 3.6); g.lineTo(x + S * 3, -S * 3.6); g.moveTo(x + S * 2.4, -S * 3.6); g.lineTo(x + S * 2.4, -S * 2.2); g.stroke(); }
    });

    // lapisan tengah
    layer(0.38, 6.2, (g, w, S, rand) => {
      if (decor === 'hutan') { for (let x = 0; x < w + S; x += S * (0.6 + rand() * 0.7)) tree(g, x, S * (2.2 + rand() * 2.4), T.mid, rand); rect(g, 0, -S * 0.5, w, S * 0.5 + 2, T.mid); return; }
      if (decor === 'pelabuhan') {
        for (let x = 0; x < w; x += S * 2.6) { const n = 1 + Math.floor(rand() * 3); for (let i = 0; i < n; i++) { const c = ['#8a4038', '#3a6a8a', '#6a7a3a', '#8a6a30'][Math.floor(rand() * 4)]; rect(g, x, -S * (i + 1) * 0.95, S * 2.4, S * 0.9, c); g.globalAlpha = 0.55; rect(g, x, -S * (i + 1) * 0.95, S * 2.4, S * 0.9, T.mid); g.globalAlpha = 1; for (let j = 1; j < 10; j++) rect(g, x + j * S * 0.24, -S * (i + 1) * 0.95 + S * 0.08, S * 0.04, S * 0.74, 'rgba(0,0,0,.25)'); } }
        return;
      }
      for (let x = -S; x < w; ) {
        const bw = S * (1.5 + rand() * 2), h = S * (2 + rand() * 3.4);
        rect(g, x, -h, bw, h + 2, T.mid);
        rect(g, x, -h, bw, S * 0.12, 'rgba(255,255,255,.14)');
        windows(g, x, -h, bw, h, S, rand, T.lit);
        if (rand() < 0.4) rect(g, x + bw * 0.2, -h - S * 0.35, S * 0.5, S * 0.35, T.mid);
        if (rand() < 0.3) { const sw = S * 0.45; rect(g, x + bw - sw - S * 0.1, -h * 0.8, sw, S * 1.5, ['#e0486a', '#3ab8d8', '#e8a83a', '#7a5ad8'][Math.floor(rand() * 4)]); for (let i = 0; i < 3; i++) rect(g, x + bw - sw - S * 0.1 + sw * 0.25, -h * 0.8 + S * (0.18 + i * 0.44), sw * 0.5, S * 0.26, 'rgba(255,255,255,.75)'); }
        x += bw + S * rand() * 0.25;
      }
    });

    // lapisan dekat: perabot jalan
    layer(0.72, 4.4, (g, w, S, rand) => {
      const c = T.near;
      if (decor === 'hutan') { for (let x = rand() * S; x < w; x += S * (1.8 + rand() * 2.8)) tree(g, x, S * (1.6 + rand() * 2.2), c, rand); }
      else {
        rect(g, 0, -S * 0.75, w, S * 0.07, c);
        for (let x = 0; x < w; x += S * 0.42) rect(g, x, -S * 0.75, S * 0.05, S * 0.75, c);
        for (let x = S * 2; x < w; x += S * (4.5 + rand() * 3)) {
          const r = rand();
          if (r < 0.4) { rect(g, x, -S * 3.6, S * 0.12, S * 3.6, c); rect(g, x - S * 0.45, -S * 3.4, S * 1, S * 0.08, c); rect(g, x - S * 0.45, -S * 3.15, S * 1, S * 0.06, c); g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); g.moveTo(x, -S * 3.4); g.quadraticCurveTo(x + S * 2.5, -S * 2.7, x + S * 5, -S * 3.4); g.stroke(); }
          else if (r < 0.65) { rect(g, x, -S * 2.6, S * 0.1, S * 2.6, c); rect(g, x, -S * 2.6, S * 0.6, S * 0.09, c); circ(g, x + S * 0.6, -S * 2.48, S * 0.14, T.lit > 0.4 ? '#ffe8a0' : c); if (T.lit > 0.4) { const gr = g.createRadialGradient(x + S * 0.6, -S * 2.4, 0, x + S * 0.6, -S * 2.4, S * 1.2); gr.addColorStop(0, 'rgba(255,225,140,.35)'); gr.addColorStop(1, 'rgba(255,225,140,0)'); g.fillStyle = gr; g.fillRect(x - S, -S * 3.7, S * 3.2, S * 2.6); } }
          else if (r < 0.82) { rect(g, x, -S * 1.5, S * 0.85, S * 1.5, c); rect(g, x + S * 0.1, -S * 1.38, S * 0.65, S * 0.55, T.win); g.globalAlpha = 0.5; rect(g, x + S * 0.1, -S * 1.38, S * 0.65, S * 0.55, c); g.globalAlpha = 1; for (let i = 0; i < 4; i++) rect(g, x + S * (0.16 + i * 0.15), -S * 1.2, S * 0.08, S * 0.2, ['#e85a5a', '#5ad8a0', '#e8d05a', '#5aa0e8'][i]); }
          else tree(g, x, S * (2 + rand()), c, rand);
        }
      }
    });

    // jalan
    layer(1, 0.75, (g, w, S, rand) => {
      const below = (v.h - v.gy) + S * 2;
      rect(g, 0, -S * 0.68, w, S * 0.68 + below, T.ground);
      rect(g, 0, -S * 0.68, w, S * 0.1, 'rgba(255,255,255,.22)');
      for (let x = 0; x < w; x += S * 1.1) rect(g, x, -S * 0.6, S * 0.03, S * 0.1, 'rgba(0,0,0,.25)');
      rect(g, 0, -S * 0.5, w, S * 1.15, T.road);
      rect(g, 0, -S * 0.52, w, S * 0.05, 'rgba(0,0,0,.35)');
      g.globalAlpha = 0.55;
      for (let x = S * 0.5; x < w; x += S * 2.2) rect(g, x, S * 0.74, S * 1.1, S * 0.07, T.line);
      g.globalAlpha = 1;
      rect(g, 0, S * 0.65, w, S * 0.08, 'rgba(0,0,0,.35)');
      for (let i = 0; i < w / 6; i++) { const y = -S * 0.45 + rand() * (below + S * 0.45); rect(g, rand() * w, y, 1 + rand() * 2.5, 1 + rand(), rand() < 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.22)'); }
      for (let i = 0; i < w / (S * 5); i++) { let x = rand() * w, y = -S * 0.4 + rand() * S; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (rand() - 0.4) * S * 0.6; y += (rand() - 0.5) * S * 0.25; g.lineTo(x, y); } g.stroke(); }
      const grad = g.createLinearGradient(0, S * 0.8, 0, below);
      grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,.6)');
      g.fillStyle = grad; g.fillRect(0, S * 0.8, w, below);
    }, (v.h - v.gy) + S * 2);

    const sky = canvas(1, v.h), g = sky.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, v.gy);
    T.sky.forEach((c, i) => grad.addColorStop(i / (T.sky.length - 1), c));
    g.fillStyle = grad; g.fillRect(0, 0, 1, v.h);
    this.sky = sky;
    const r = seeded(99);
    this.stars = Array.from({ length: 70 }, () => [r(), r() * 0.65, r() * 1.4 + 0.4, r() * TAU]);
    this.drops = Array.from({ length: T.rain ? 130 : 0 }, () => [Math.random() * v.w, Math.random() * v.h, 0.7 + Math.random() * 0.6]);
    this.embers = Array.from({ length: T.embers ? 45 : 0 }, () => [Math.random() * v.w, Math.random() * v.h, 0.5 + Math.random()]);
  }

  update(dt) {
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt * 3);
    if (this.theme.lightning && (this.nextBolt -= dt) <= 0) { this.nextBolt = 5 + Math.random() * 9; this.flash = 1; this.boltX = Math.random(); this.onThunder?.(); }
  }

  drawBack(g, v) {
    this.build(v);
    const T = this.theme;
    g.drawImage(this.sky, 0, 0, v.w, v.h);
    if (T.stars) { g.fillStyle = '#ffffff'; for (const [x, y, s, p] of this.stars) { g.globalAlpha = 0.45 + Math.sin(this.t * 2 + p) * 0.35; g.fillRect(x * v.w, y * v.gy, s, s); } g.globalAlpha = 1; }
    const disc = T.sun || T.moon;
    if (disc) {
      const x = v.w * 0.76 - v.camX * v.S * 0.02, y = v.gy - v.S * (T.sun && this.level.theme === 'senja' ? 3.6 : 5.6), r = v.S * (T.sun ? 0.8 : 0.9);
      const gr = g.createRadialGradient(x, y, r * 0.5, x, y, r * 4); gr.addColorStop(0, disc + 'aa'); gr.addColorStop(1, disc + '00');
      g.fillStyle = gr; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
      g.fillStyle = disc; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      if (T.moon) { g.fillStyle = 'rgba(0,0,0,.12)'; for (const [dx, dy, s] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.16], [0.3, -0.35, 0.1]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, s * r, 0, TAU); g.fill(); } }
    }
    if (this.level.theme === 'siang' || this.level.theme === 'senja') {
      g.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 5; i++) { const x = ((i * 0.23 + this.t * 0.006 * (1 + i % 2)) % 1.3) * (v.w + 200) - 150, y = v.gy - v.S * (4.8 + (i % 3) * 0.9), s = v.S * (0.35 + (i % 3) * 0.12); g.beginPath(); g.ellipse(x, y, s * 2.4, s * 0.55, 0, 0, TAU); g.ellipse(x - s * 0.7, y - s * 0.35, s, s * 0.65, 0, 0, TAU); g.ellipse(x + s * 0.6, y - s * 0.5, s * 1.1, s * 0.8, 0, 0, TAU); g.fill(); }
    }
    if (this.flash > 0.4) {
      const x = (this.boltX || 0.5) * v.w;
      g.strokeStyle = '#e8fff8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, 0);
      let xx = x; for (let y = 0; y < v.gy - v.S * 3; y += v.S * 0.8) { xx += Math.sin(y * 12.9 + x) * v.S * 0.5; g.lineTo(xx, y); } g.stroke();
    }
    for (const L of this.layers) {
      const x = -20 - (v.camX + 1) * v.S * L.factor;
      g.drawImage(L.c, x + v.shx * L.factor, v.gy - L.top + v.shy * L.factor, L.w, L.h);
    }
    if (this.flash > 0) { g.globalAlpha = this.flash * 0.25; g.fillStyle = '#dffff4'; g.fillRect(0, 0, v.w, v.gy); g.globalAlpha = 1; }
  }

  // dipanggil setelah pasukan digambar
  drawFront(g, v, dt) {
    const T = this.theme;
    if (T.shade) { g.fillStyle = T.shade; g.fillRect(0, 0, v.w, v.h); }
    if (T.rain) {
      g.strokeStyle = 'rgba(190,220,230,.4)'; g.lineWidth = 1.1; g.beginPath();
      for (const d of this.drops) {
        d[1] += dt * 900 * d[2]; d[0] -= dt * 220 * d[2];
        if (d[1] > v.h) { d[1] = -20; d[0] = Math.random() * (v.w + 200); }
        g.moveTo(d[0], d[1]); g.lineTo(d[0] - 4 * d[2], d[1] + 16 * d[2]);
      }
      g.stroke();
    }
    if (T.embers) {
      for (const e of this.embers) {
        e[1] -= dt * 28 * e[2]; e[0] += Math.sin(this.t * 1.5 + e[2] * 9) * dt * 14;
        if (e[1] < -10) { e[1] = v.h + 10; e[0] = Math.random() * v.w; }
        g.globalAlpha = 0.35 + Math.sin(this.t * 6 + e[2] * 20) * 0.3;
        g.fillStyle = '#ff8a4a'; g.fillRect(e[0], e[1], 2.4 * e[2], 2.4 * e[2]);
      }
      g.globalAlpha = 1;
    }
  }
}
