// Efek: partikel, cincin kejut, tebasan, petir, angka damage, proyektil, zona jurus, dan jurus.
// Semua disimpan dalam satuan dunia; view.X / view.Y mengubahnya ke piksel.
const TAU = Math.PI * 2;
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

const sprites = new Map();
function sprite(color) {
  let c = sprites.get(color);
  if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  const [r, gg, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  grad.addColorStop(0, `rgba(${r},${gg},${b},1)`);
  grad.addColorStop(0.35, `rgba(${r},${gg},${b},.55)`);
  grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  sprites.set(color, c);
  return c;
}
export function glow(g, v, x, y, r, color, alpha = 1) {
  if (alpha <= 0) return;
  g.globalAlpha = Math.min(1, alpha);
  const R = r * v.S;
  g.drawImage(sprite(color), v.X(x) - R, v.Y(y) - R, R * 2, R * 2);
  g.globalAlpha = 1;
}
const add = g => { g.globalCompositeOperation = 'lighter'; };
const normal = g => { g.globalCompositeOperation = 'source-over'; };

function path(g, v, pts, fill, stroke, lw) {
  g.beginPath(); g.moveTo(v.X(pts[0]), v.Y(pts[1]));
  for (let i = 2; i < pts.length; i += 2) g.lineTo(v.X(pts[i]), v.Y(pts[i + 1]));
  if (fill) { g.closePath(); g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw * v.S; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
function ellipse(g, v, x, y, rx, ry, fill, stroke, lw, a0 = 0, a1 = TAU) {
  g.beginPath(); g.ellipse(v.X(x), v.Y(y), Math.max(0, rx * v.S), Math.max(0, ry * v.S), 0, a0, a1);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw * v.S; g.stroke(); }
}
export function jag(x0, y0, x1, y1, n = 7, a = 0.35) {
  const pts = [x0, y0];
  for (let i = 1; i < n; i++) { const k = i / n; pts.push(x0 + (x1 - x0) * k + rnd(-a, a), y0 + (y1 - y0) * k + rnd(-a, a)); }
  pts.push(x1, y1);
  return pts;
}

export class FX {
  constructor() { this.clear(); this.numbers = true; }
  clear() { this.parts = []; this.anims = []; this.texts = []; this.shake = 0; this.flashA = 0; this.flashC = '#ffffff'; this.time = 0; }

  // ------------------------------------------------------------ pembuat efek
  p(o) {
    if (this.parts.length > 520) this.parts.splice(0, 40);
    this.parts.push({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, life: 0.6, size: 0.15, color: '#ffffff', type: 'glow', rot: 0, vr: 0, grow: 0, t: 0, ...o });
  }
  burst(x, y, color, n = 10, speed = 3, size = 0.18, o = {}) {
    for (let i = 0; i < n; i++) { const a = rnd(TAU), s = speed * rnd(0.35, 1); this.p({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 3, color, size: size * rnd(0.6, 1.5), life: rnd(0.25, 0.6), ...o }); }
  }
  sparks(x, y, color, n = 8, speed = 6, dir = 0) {
    for (let i = 0; i < n; i++) { const a = dir ? (dir > 0 ? 0 : Math.PI) + rnd(-1.1, 1.1) : rnd(TAU), s = speed * rnd(0.4, 1); this.p({ type: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 9, drag: 2, color, size: rnd(0.03, 0.07), life: rnd(0.15, 0.42) }); }
  }
  smoke(x, y, color = '#6a6478', n = 5, size = 0.35, up = 0.8) {
    for (let i = 0; i < n; i++) this.p({ type: 'smoke', x: x + rnd(-0.3, 0.3), y: y + rnd(-0.15, 0.25), vx: rnd(-0.6, 0.6), vy: rnd(0.1, up), drag: 1.2, color, size: size * rnd(0.6, 1.4), grow: size * 1.2, life: rnd(0.5, 1.1) });
  }
  debris(x, y, color = '#3a3440', n = 8, speed = 5) {
    for (let i = 0; i < n; i++) this.p({ type: 'rock', x: x + rnd(-0.4, 0.4), y, vx: rnd(-speed, speed) * 0.6, vy: rnd(speed * 0.4, speed), g: 16, color, size: rnd(0.07, 0.2), life: rnd(0.5, 1.1), rot: rnd(TAU), vr: rnd(-9, 9) });
  }
  anim(dur, draw, back = false) { this.anims.push({ t: 0, dur, draw, back }); }
  ring(x, color, r = 2, dur = 0.45, y = 0.06, flat = 0.24, lw = 0.14) {
    this.anim(dur, (g, v, k) => { add(g); g.globalAlpha = 1 - k; ellipse(g, v, x, y, r * (1 - (1 - k) ** 3), r * (1 - (1 - k) ** 3) * flat, null, color, lw * (1 - k) + 0.02); g.globalAlpha = 1; normal(g); }, y < 0.3);
  }
  slash(x, y, dir, r, color, a0 = 1.9, a1 = -1.1, dur = 0.2, w = 0.34) {
    this.anim(dur, (g, v, k) => {
      const head = a0 + (a1 - a0) * clamp(k * 1.7), tail = a0 + (a1 - a0) * clamp(k * 1.7 - 0.75);
      const pts = [], n = 12;
      for (let i = 0; i <= n; i++) { const a = tail + (head - tail) * i / n; pts.push(x + dir * Math.cos(a) * r, y + Math.sin(a) * r); }
      for (let i = n; i >= 0; i--) { const a = tail + (head - tail) * i / n, rr = r - w * Math.sin(Math.PI * clamp(i / n * 0.9 + 0.1)) * (1 - k * 0.5); pts.push(x + dir * Math.cos(a) * rr, y + Math.sin(a) * rr); }
      add(g); g.globalAlpha = 1 - k * k; path(g, v, pts, color); path(g, v, pts.slice(0, (n + 1) * 2), null, '#ffffff', 0.045); g.globalAlpha = 1; normal(g);
    });
  }
  bolt(x0, y0, x1, y1, color = '#c8a8ff', dur = 0.25, w = 0.1) {
    let pts = jag(x0, y0, x1, y1), tick = 0;
    this.anim(dur, (g, v, k) => {
      if (++tick % 3 === 0) pts = jag(x0, y0, x1, y1);
      add(g); g.globalAlpha = 1 - k; path(g, v, pts, null, color, w * 2.4); path(g, v, pts, null, '#ffffff', w * 0.7); g.globalAlpha = 1; normal(g);
    });
  }
  text(x, y, str, color = '#ffffff', size = 0.34, big = false, key = null) {
    if (!this.numbers && !big) return;
    // angka beruntun pada sasaran yang sama digabung supaya tidak menumpuk
    if (key !== null) {
      const o = this.texts.find(t => t.key === key && t.t < 0.3);
      if (o) { o.sum += +str; o.str = String(Math.round(o.sum)); o.size = Math.max(o.size, size, o.sum > 150 ? 0.46 : 0); if (color !== '#ffffff') o.color = color; o.t = Math.min(o.t, 0.08); return; }
    }
    if (this.texts.length > 60) this.texts.shift();
    this.texts.push({ x: x + rnd(-0.2, 0.2), y, str, color, size, big, key, sum: +str || 0, t: 0, dur: big ? 1.2 : 0.75 });
  }
  flash(color = '#ffffff', a = 0.5) { if (a > this.flashA) { this.flashA = a; this.flashC = color; } }
  quake(s) { this.shake = Math.min(1.2, Math.max(this.shake, s)); }
  explosion(x, y, scale = 1, color = '#ff8a2a', ring = true) {
    this.burst(x, y, color, 16 * Math.min(2, scale), 5.5 * scale, 0.42 * scale, { life: 0.45 });
    this.burst(x, y, '#fff2b0', 8, 3 * scale, 0.3 * scale, { life: 0.22 });
    this.sparks(x, y, '#ffd86a', 14, 9 * scale);
    this.smoke(x, y, '#3a3038', 6, 0.4 * scale, 1.4);
    this.anim(0.18, (g, v, k) => { add(g); glow(g, v, x, y, 2.3 * scale * (0.6 + k), '#ffe8c0', 1 - k); normal(g); });
    if (ring) this.ring(x, color, 2.4 * scale, 0.4);
  }

  update(dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.flashA = Math.max(0, this.flashA - dt * 2.8);
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.t += dt;
      if (p.t >= p.life) { this.parts[i] = this.parts[this.parts.length - 1]; this.parts.pop(); continue; }
      p.vy -= p.g * dt;
      if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.size += p.grow * dt;
      if (p.type === 'rock' && p.y < 0.05) { p.y = 0.05; p.vy *= -0.35; p.vx *= 0.6; p.vr *= 0.5; }
    }
    for (let i = this.anims.length - 1; i >= 0; i--) if ((this.anims[i].t += dt) >= this.anims[i].dur) this.anims.splice(i, 1);
    for (let i = this.texts.length - 1; i >= 0; i--) { const t = this.texts[i]; t.t += dt; t.y += dt * (t.big ? 0.35 : 0.9) * (1 - t.t / t.dur); if (t.t >= t.dur) this.texts.splice(i, 1); }
  }

  drawBack(g, v) { for (const a of this.anims) if (a.back) a.draw(g, v, a.t / a.dur, a.t); }
  drawFront(g, v) {
    for (const a of this.anims) if (!a.back) a.draw(g, v, a.t / a.dur, a.t);
    for (const p of this.parts) {
      const k = p.t / p.life, x = v.X(p.x), y = v.Y(p.y);
      if (x < -80 || x > v.w + 80) continue;
      if (p.type === 'glow') { add(g); glow(g, v, p.x, p.y, p.size * (1 - k * 0.6), p.color, 1 - k * k); normal(g); }
      else if (p.type === 'smoke') { glow(g, v, p.x, p.y, p.size, p.color, 0.55 * (1 - k)); }
      else if (p.type === 'spark') { add(g); g.globalAlpha = 1 - k; g.strokeStyle = p.color; g.lineCap = 'round'; g.lineWidth = p.size * v.S; g.beginPath(); g.moveTo(x, y); g.lineTo(x - p.vx * 0.045 * v.S, y + p.vy * 0.045 * v.S); g.stroke(); g.globalAlpha = 1; normal(g); }
      else if (p.type === 'plus') { g.globalAlpha = 1 - k * k; const s = p.size * v.S; g.fillStyle = p.color; g.fillRect(x - s, y - s / 3, s * 2, s / 1.5); g.fillRect(x - s / 3, y - s, s / 1.5, s * 2); g.globalAlpha = 1; }
      else { g.save(); g.translate(x, y); g.rotate(p.rot); g.globalAlpha = 1 - k * k * k; const s = p.size * v.S; g.fillStyle = p.color; g.fillRect(-s / 2, -s / 2, s, s * 0.8); g.restore(); g.globalAlpha = 1; }
    }
  }
  drawTexts(g, v) {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const t of this.texts) {
      const k = t.t / t.dur, pop = t.t < 0.12 ? 0.6 + t.t / 0.12 * 0.65 : Math.max(1, 1.25 - (t.t - 0.12) * 2);
      const px = Math.max(11, t.size * v.S * pop);
      g.font = t.big ? `400 ${px}px Bangers, Impact, sans-serif` : `700 ${px}px Rajdhani, system-ui, sans-serif`;
      g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      g.lineWidth = px * 0.22; g.strokeStyle = '#0a0814';
      g.strokeText(t.str, v.X(t.x), v.Y(t.y));
      g.fillStyle = t.color; g.fillText(t.str, v.X(t.x), v.Y(t.y));
    }
    g.globalAlpha = 1;
  }
  drawFlash(g, v) {
    if (this.flashA <= 0) return;
    g.globalAlpha = Math.min(0.85, this.flashA); g.fillStyle = this.flashC; g.fillRect(0, 0, v.w, v.h); g.globalAlpha = 1;
  }

  // ------------------------------------------------------------ proyektil
  shot(g, v, s) {
    const x = s.x, y = s.y, d = s.dir, t = this.time, trail = Math.random() < 0.7;
    switch (s.kind) {
      case 'fireball': case 'bluefire': case 'demonfire': {
        const [c1, c2] = s.kind === 'fireball' ? ['#ff6a1a', '#ffd86a'] : s.kind === 'bluefire' ? ['#2a6cff', '#8ad8ff'] : ['#d02a9a', '#ff9ad8'];
        const r = s.kind === 'fireball' ? 0.5 : 0.34;
        add(g); glow(g, v, x, y, r * 1.5, c1, 0.9); glow(g, v, x, y, r * 0.75, c2, 1); glow(g, v, x, y, r * 0.35, '#ffffff', 1); normal(g);
        if (trail) this.p({ x: x - d * 0.2, y: y + rnd(-0.1, 0.1), vx: -d * rnd(0.5, 2), vy: rnd(-0.3, 0.8), color: c1, size: r * rnd(0.5, 0.9), life: 0.28 });
        break;
      }
      case 'lance':
        add(g); glow(g, v, x, y, 0.5, '#4ab8ff', 0.7); normal(g);
        path(g, v, [x + d * 0.6, y, x, y + 0.11, x - d * 0.45, y, x, y - 0.11], '#dff6ff', '#3a7ac0', 0.04);
        if (trail) this.p({ x: x - d * 0.4, y, vx: -d, vy: rnd(-0.5, 0.5), color: '#9fe8ff', size: 0.12, life: 0.3 });
        break;
      case 'blade': {
        add(g);
        for (let i = 0; i < 2; i++) { const a = t * 18 * d + i * Math.PI; path(g, v, [x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, x + Math.cos(a + 1.2) * 0.42, y + Math.sin(a + 1.2) * 0.42, x + Math.cos(a + 2.4) * 0.5, y + Math.sin(a + 2.4) * 0.5], null, '#7affc8', 0.13); }
        glow(g, v, x, y, 0.55, '#30d890', 0.55); normal(g);
        break;
      }
      case 'kunai': case 'ball': {
        if (s.kind === 'kunai') { path(g, v, [x + d * 0.22, y, x - d * 0.05, y + 0.07, x - d * 0.05, y - 0.07], '#c8d0e0', '#14101a', 0.04); path(g, v, [x - d * 0.05, y, x - d * 0.24, y], null, '#14101a', 0.07); path(g, v, [x - d * 0.3, y, x - d * 0.75, y], null, 'rgba(255,255,255,.4)', 0.03); }
        else { const yy = y + Math.abs(Math.sin(t * 9)) * 0.15; ellipse(g, v, x, yy, 0.18, 0.18, '#e0482e', '#14101a', 0.05); ellipse(g, v, x + 0.04, yy + 0.05, 0.05, 0.05, '#ffb0a0'); }
        break;
      }
      case 'mist':
        glow(g, v, x, y, 0.55, '#9a58c8', 0.8); glow(g, v, x + d * 0.2, y + 0.1, 0.3, '#d8a8ff', 0.7);
        if (trail) this.p({ type: 'smoke', x: x - d * 0.2, y, vx: -d * 0.4, vy: rnd(-0.2, 0.4), color: '#7a48a8', size: 0.3, grow: 0.5, life: 0.5 });
        break;
      case 'analyze':
        g.globalAlpha = 0.9; path(g, v, [x - 0.18, y - 0.18, x + 0.18, y - 0.18, x + 0.18, y + 0.18, x - 0.18, y + 0.18, x - 0.18, y - 0.18], null, '#8ae8ff', 0.045);
        path(g, v, [x - 0.28, y, x + 0.28, y], null, '#ffffff', 0.025); path(g, v, [x, y - 0.28, x, y + 0.28], null, '#ffffff', 0.025); g.globalAlpha = 1;
        break;
      case 'chain': {
        const x0 = s.sx + d * 0.4;
        const n = Math.max(2, Math.floor(Math.abs(x - x0) / 0.22));
        for (let i = 0; i <= n; i++) { const xx = x0 + (x - x0) * i / n, yy = y + Math.sin(i * 1.3 + t * 30) * 0.035; ellipse(g, v, xx, yy, i % 2 ? 0.13 : 0.08, i % 2 ? 0.06 : 0.1, null, '#c8d2e6', 0.04); }
        path(g, v, [x + d * 0.35, y, x - d * 0.05, y + 0.14, x - d * 0.05, y - 0.14], '#dfe6f5', '#14101a', 0.04);
        break;
      }
      case 'sonic':
        add(g);
        for (let i = 0; i < 3; i++) { g.globalAlpha = 1 - i * 0.28; ellipse(g, v, x - d * i * 0.28, y, 0.16, 0.5 - i * 0.09, null, '#ffe04a', 0.07, d > 0 ? -1.4 : Math.PI - 1.4, d > 0 ? 1.4 : Math.PI + 1.4); }
        g.globalAlpha = 1; normal(g);
        break;
      case 'bolt':
        add(g); glow(g, v, x, y, 0.4, '#28d8ff', 0.9); path(g, v, [x - d * 0.6, y, x + d * 0.15, y], null, '#dffaff', 0.08); normal(g);
        break;
      default:
        add(g); glow(g, v, x, y, 0.6, '#b890ff', 1); normal(g);
        path(g, v, jag(x - d * 0.9, y, x + d * 0.2, y, 5, 0.18), null, '#e0d0ff', 0.08);
    }
  }
  impact(s) {
    const x = s.tx, y = s.y;
    switch (s.kind) {
      case 'fireball': this.explosion(x, Math.min(y, 1.1), 0.55, '#ff7a1a', false); this.ring(x, '#ff9a3a', 1.3, 0.35); break;
      case 'bluefire': this.burst(x, y, '#3a8cff', 7, 3, 0.25); break;
      case 'demonfire': this.burst(x, y, '#e04aa8', 8, 3, 0.25); break;
      case 'lance': this.burst(x, y, '#9fe8ff', 6, 3, 0.18); this.sparks(x, y, '#ffffff', 8, 6); break;
      case 'mist': this.smoke(x, 0.8, '#8a50b8', 7, 0.55, 0.6); break;
      case 'analyze': this.ring(x, '#8ae8ff', 0.7, 0.3, y, 1, 0.07); break;
      case 'sonic': this.ring(x, '#ffe04a', 1.2, 0.3, y, 0.9, 0.1); break;
      case 'thunderbolt': this.bolt(x + rnd(-1, 1), 9, x, 0.2, '#b890ff', 0.3, 0.16); this.flash('#d8c8ff', 0.2); break;
      default: this.sparks(x, y, '#ffe8b0', 6, 6, -s.dir);
    }
  }

  // ------------------------------------------------------------ zona jurus
  zoneBack(g, v, z) {
    if (z.kind === 'net') {
      const k = clamp(z.t), r = z.r;
      add(g); g.globalAlpha = 0.75 * k;
      for (let i = 1; i <= 3; i++) ellipse(g, v, z.x, 0.05, r * i / 3, r * i / 3 * 0.2, null, '#3a8cff', 0.06);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + this.time * 0.6; path(g, v, [z.x, 0.05, z.x + Math.cos(a) * r, 0.05 + Math.sin(a) * r * 0.2], null, '#5ab0ff', 0.04); }
      glow(g, v, z.x, 0.1, r, '#1a50ff', 0.35 * k);
      g.globalAlpha = 1; normal(g);
    } else if (z.kind === 'poison') glow(g, v, z.x, 0.1, z.r * 1.15, '#8a2ac0', 0.5 * clamp(z.t));
    else if (z.kind === 'tornado') ellipse(g, v, z.x, 0.04, z.r, z.r * 0.18, 'rgba(40,220,150,.22)');
    else if (z.kind === 'kunairain') ellipse(g, v, z.x, 0.04, z.r, z.r * 0.16, null, 'rgba(255,90,106,.6)', 0.06);
  }
  zone(g, v, z) {
    const t = this.time;
    switch (z.kind) {
      case 'dragon': {
        const d = z.dir, fade = clamp(z.t * 3);
        const at = i => [z.x - d * i * 0.32, 1.45 + Math.sin(t * 11 - i * 0.55) * 0.55 * Math.min(1, i / 4)];
        add(g);
        for (let i = 24; i >= 1; i--) {
          const [x, y] = at(i), r = 0.72 * (1 - i / 28);
          glow(g, v, x, y, r * 1.7, '#ff3a0a', 0.55 * fade); glow(g, v, x, y, r, '#ff9a1a', 0.85 * fade); glow(g, v, x, y, r * 0.45, '#fff0a0', 0.9 * fade);
          if (i % 3 === 0) path(g, v, [x, y + r * 0.6, x - d * 0.35, y + r * 1.5, x - d * 0.12, y + r * 0.35], '#ff7a1a');
        }
        const [hx, hy] = at(0);
        glow(g, v, hx, hy, 2.2, '#ff5a0a', 0.9 * fade);
        normal(g); g.globalAlpha = fade;
        const P = pts => pts.map((q, i) => (i % 2 ? hy + q : hx + d * q));
        path(g, v, P([-0.5, 0.25, -0.1, 0.55, 0.4, 0.45, 1.05, 0.2, 1.0, 0.02, 0.35, 0.0, -0.3, -0.05]), '#ff7a14', '#7a1600', 0.07);
        path(g, v, P([-0.3, -0.12, 0.35, -0.16, 0.9, -0.38, 0.3, -0.52, -0.35, -0.38]), '#e0480a', '#7a1600', 0.07);
        path(g, v, P([-0.15, 0.45, -0.85, 0.95, -0.2, 0.62, 0.15, 0.5]), '#ffd86a', '#7a1600', 0.05);
        for (let i = 0; i < 4; i++) path(g, v, P([0.4 + i * 0.14, 0.02, 0.47 + i * 0.14, -0.16, 0.54 + i * 0.14, 0.02]), '#fff6d8');
        ellipse(g, v, hx + d * 0.3, hy + 0.25, 0.1, 0.07, '#fff8c0');
        g.globalAlpha = 1;
        for (let i = 0; i < 3; i++) this.p({ x: hx - d * rnd(0, 4), y: hy + rnd(-0.6, 0.6), vx: -d * rnd(0, 2), vy: rnd(-0.5, 2), color: i ? '#ff6a1a' : '#ffd86a', size: rnd(0.15, 0.45), life: rnd(0.2, 0.55) });
        break;
      }
      case 'tornado': {
        const fade = clamp(z.t * 2) * clamp((5 - z.t) * 3);
        for (let i = 0; i < 13; i++) {
          const k = i / 12, y = 0.15 + k * 3.8, rx = (0.35 + k * 1.5) * (1 + Math.sin(t * 7 + i) * 0.08), x = z.x + Math.sin(t * 5 + i * 0.6) * 0.18 * k;
          g.globalAlpha = 0.5 * fade;
          const a = t * (13 - k * 5) + i * 1.7;
          ellipse(g, v, x, y, rx, rx * 0.2, null, '#c8fff0', 0.07, a, a + 3.6);
          add(g); ellipse(g, v, x, y, rx * 0.8, rx * 0.18, null, '#2ad8a0', 0.14, a + 3, a + 5.4); normal(g);
        }
        g.globalAlpha = 1;
        add(g); glow(g, v, z.x, 1.8, 2.6, '#20b888', 0.3 * fade); normal(g);
        if (Math.random() < 0.6) this.p({ type: 'rock', x: z.x + rnd(-1.4, 1.4), y: 0.1, vx: rnd(-2, 2), vy: rnd(3, 7), g: 6, color: '#5a6a58', size: rnd(0.06, 0.14), life: 0.8, vr: 12 });
        break;
      }
      case 'wall': {
        const up = clamp((12 - z.t) / 0.28), hp = clamp(z.hp / z.max), h = 2.7 * up * (1 - (1 - up) * 0.2);
        const cols = [[-0.55, 0.72, 0.5], [0.05, 1, 0.62], [0.6, 0.6, 0.48]];
        for (const [dx, hk, w] of cols) {
          const H = h * hk, x = z.x + dx * 0.8;
          path(g, v, [x - w / 2, 0, x - w * 0.55, H * 0.6, x - w * 0.22, H, x + w * 0.2, H * 0.9, x + w * 0.55, H * 0.55, x + w / 2, 0], '#8a6a42', '#1c140c', 0.09);
          path(g, v, [x - w * 0.22, H, x + w * 0.2, H * 0.9, x + w * 0.05, H * 0.5, x - w * 0.3, H * 0.55], '#a8875a');
          if (hp < 0.66) path(g, v, [x, H * 0.85, x - w * 0.18, H * 0.55, x + w * 0.1, H * 0.42, x - w * 0.05, H * 0.15], null, '#2a1c10', 0.05);
        }
        break;
      }
      case 'net':
        for (let i = 0; i < 4; i++) if (Math.random() < 0.6 * clamp(z.t)) this.p({ x: z.x + rnd(-z.r, z.r), y: 0.1, vx: rnd(-0.2, 0.2), vy: rnd(0.8, 2.6), color: Math.random() < 0.4 ? '#8ad8ff' : '#2a6cff', size: rnd(0.14, 0.36), life: rnd(0.3, 0.7) });
        break;
      case 'poison':
        if (Math.random() < 0.55 * clamp(z.t)) this.p({ type: 'smoke', x: z.x + rnd(-z.r, z.r), y: rnd(0.1, 0.9), vx: rnd(-0.3, 0.3), vy: rnd(0.1, 0.5), color: Math.random() < 0.3 ? '#4aa848' : '#8a3ab8', size: rnd(0.35, 0.7), grow: 0.5, life: rnd(0.7, 1.4) });
        if (Math.random() < 0.25) this.p({ x: z.x + rnd(-z.r, z.r), y: 0.1, vy: rnd(0.6, 1.6), color: '#c8ff7a', size: 0.08, life: 0.9 });
        break;
      case 'kunairain':
        if (z.t > 0.2) for (let i = 0; i < 2; i++) {
          const x = z.x + rnd(-z.r, z.r);
          this.anim(0.26, (g, v, k) => { const y = 7 * (1 - k); path(g, v, [x - 0.16 * (1 - k), y + 1.1, x, y + 0.35], null, 'rgba(255,255,255,.35)', 0.04); path(g, v, [x - 0.08, y + 0.35, x + 0.01, y, x + 0.05, y + 0.38], '#c8d0e0', '#14101a', 0.03); });
          if (Math.random() < 0.4) this.sparks(x, 0.1, '#ffd8a0', 2, 4);
        }
        break;
    }
  }

  // ------------------------------------------------------------ jurus sekali jalan
  ult(R) {
    const u = R.u, x = R.x, f = u.facing;
    this.ring(u.x, '#' + u.card.color.toString(16).padStart(6, '0'), 2.2, 0.6);
    this.burst(u.x, 1, '#' + u.card.color.toString(16).padStart(6, '0'), 14, 4, 0.22);
    switch (R.kind) {
      case 'dragon': this.flash('#ff8a2a', 0.35); this.quake(0.7); this.explosion(u.x + f * 0.8, 1.2, 0.9); break;
      case 'limit':
        this.anim(1.0, (g, v, k) => {
          const y = 13 * (1 - k * k) + 0.9, xx = x - 3.5 * (1 - k);
          add(g);
          for (let i = 10; i >= 0; i--) glow(g, v, xx - i * 0.18, y + i * 0.62, 1.7 * (1 - i / 14), i > 3 ? '#ff2a0a' : '#ff9a1a', 0.85);
          glow(g, v, xx, y, 1.15, '#fff4c0', 1);
          normal(g);
          ellipse(g, v, x, 0.05, 2 + 4 * k, (2 + 4 * k) * 0.16, null, 'rgba(255,120,40,.8)', 0.1);
        });
        this.anim(1.5, (g, v, k, t) => {
          if (t < 1) return;
          const q = (t - 1) / 0.5;
          add(g);
          for (let i = -3; i <= 3; i++) { const h = (3.5 - Math.abs(i) * 0.6) * Math.min(1, q * 3); for (let j = 0; j < 5; j++) glow(g, v, x + i * 1.6, j / 4 * h, 1.4 * (1 - j / 7) * (1 - q * 0.5), j > 2 ? '#ff3a0a' : '#ffb02a', (1 - q) * 0.9); }
          glow(g, v, x, 1.5, 8 * (0.4 + q), '#ff7a1a', 1 - q);
          normal(g);
          if (!this._boomed) { this._boomed = true; this.flash('#fff0d0', 0.85); this.quake(1.2); for (const dx of [-4, -1.5, 0, 1.5, 4]) this.explosion(x + dx, 0.8, dx ? 1 : 1.9); this.debris(x, 0.2, '#3a2a28', 26, 11); }
        });
        this._boomed = false;
        break;
      case 'bigslash': {
        this.anim(1.15, (g, v, k, t) => {
          if (t < 0.5) { g.globalAlpha = clamp(t * 5) * 0.55; g.fillStyle = '#05040a'; g.fillRect(0, 0, v.w, v.h); g.globalAlpha = 1; add(g); glow(g, v, u.x + f * 0.5, 1.2, 1.6 * t * 2, '#ffffff', 0.8); normal(g); return; }
          const q = (t - 0.5) / 0.65;
          if (t < 0.6) { g.fillStyle = '#ffffff'; g.globalAlpha = 0.9; g.fillRect(0, 0, v.w, v.h); g.globalAlpha = 1; path(g, v, [u.x - f * 2, 0.2, u.x + f * 10, 3.6, u.x + f * 10, 3.2], '#000000'); return; }
          const cx = u.x + f * (1 + q * 9), pts = [], n = 16;
          for (let i = 0; i <= n; i++) { const a = 1.5 - 3 * i / n; pts.push(cx + f * Math.cos(a) * 1.9, 2 + Math.sin(a) * 2.6); }
          for (let i = n; i >= 0; i--) { const a = 1.5 - 3 * i / n; pts.push(cx + f * (Math.cos(a) * 1.9 - 1.3 * Math.cos(a) ** 1.4), 2 + Math.sin(a) * 2.6); }
          add(g); g.globalAlpha = 1 - q; path(g, v, pts, '#ffffff'); path(g, v, pts, null, '#b8c0ff', 0.2); g.globalAlpha = 1; glow(g, v, cx, 2, 3.5, '#8a90ff', (1 - q) * 0.6); normal(g);
          path(g, v, [u.x, 0.06, u.x + f * 10 * clamp(q * 2), 0.06], null, `rgba(255,255,255,${1 - q})`, 0.12);
          if (Math.random() < 0.8) { this.debris(cx, 0.1, '#4a4450', 2, 6); this.sparks(cx, rnd(0.2, 3), '#ffffff', 3, 8); }
        });
        this.after(0.55, () => this.quake(1.1));
        break;
      }
      case 'glacial': {
        const spikes = [];
        for (let i = 0; i < 20; i++) spikes.push({ dx: rnd(-R.r, R.r), h: rnd(0.7, 2.6), w: rnd(0.25, 0.6), lean: rnd(-0.4, 0.4), d: rnd(0.25) });
        spikes.sort((a, b) => b.h - a.h);
        const dur = R.dur + 0.6;
        this.anim(dur, (g, v, k, t) => {
          const fade = clamp((dur - t) * 2.5);
          glow(g, v, x, 0.2, R.r * 1.3, '#6ac8ff', 0.4 * fade);
          for (const s of spikes) {
            const up = clamp((t - 0.25 - s.d) * 6);
            if (!up) continue;
            const h = s.h * up * (1 + (up < 1 ? 0.25 : 0)), xx = x + s.dx;
            g.globalAlpha = 0.86 * fade;
            path(g, v, [xx - s.w / 2, 0, xx + s.lean * h * 0.4, h, xx + s.w / 2, 0], '#a8e4ff', '#2a6ab0', 0.05);
            path(g, v, [xx - s.w / 2, 0, xx + s.lean * h * 0.4, h, xx - s.w * 0.05, 0], '#e8faff');
            g.globalAlpha = 1;
          }
        });
        this.after(0.3, () => { this.flash('#bfe8ff', 0.6); this.quake(0.6); this.ring(x, '#bfefff', R.r * 1.4, 0.6); this.sparks(x, 0.6, '#ffffff', 30, 10); this.smoke(x, 0.2, '#cfefff', 14, 0.6, 0.5); });
        this.after(dur - 0.3, () => { for (const s of spikes) this.debris(x + s.dx, s.h * 0.5, '#bfe8ff', 2, 3); });
        break;
      }
      case 'wall': this.quake(0.9); this.debris(x, 0.1, '#8a6a42', 24, 9); this.smoke(x, 0.2, '#b89a70', 12, 0.6, 1); this.ring(x, '#ffc86a', 3, 0.5); break;
      case 'metal': {
        const shards = [];
        for (let i = 0; i < 26; i++) shards.push({ dx: rnd(-R.r, R.r), h: rnd(0.6, 2.2), d: rnd(0.12), lean: rnd(-0.5, 0.5) });
        this.anim(1.6, (g, v, k, t) => {
          if (t < 0.7) { add(g); for (const s of shards) glow(g, v, x + s.dx, 0.08, 0.25 * clamp(t * 2), '#c8d8ff', 0.8); normal(g); return; }
          const fade = clamp((1.6 - t) * 3);
          g.globalAlpha = fade;
          for (const s of shards) { const up = clamp((t - 0.7 - s.d) * 10); if (up) path(g, v, [x + s.dx - 0.13, 0, x + s.dx + s.lean * s.h * up * 0.5, s.h * up, x + s.dx + 0.13, 0], '#c8d2e6', '#2a3040', 0.05); }
          g.globalAlpha = 1;
        });
        this.after(0.7, () => { this.quake(0.8); this.sparks(x, 0.5, '#ffffff', 34, 12); this.flash('#ffffff', 0.3); });
        break;
      }
      case 'kunairain': this.smoke(u.x, 0.4, '#d8d8e0', 8, 0.5); break;
      case 'net': this.anim(0.4, (g, v, k) => { add(g); path(g, v, [u.x + f * 0.5, 1.2, u.x + (x - u.x) * k, 1.2 * (1 - k) + Math.sin(k * Math.PI) * 2], null, '#5ab0ff', 0.14); glow(g, v, u.x + (x - u.x) * k, 1.2 * (1 - k) + Math.sin(k * Math.PI) * 2, 0.8, '#2a6cff', 1); normal(g); }); break;
      case 'poison': this.smoke(x, 0.3, '#8a3ab8', 20, 0.8, 0.8); break;
      case 'shadowstep': this.flash('#2a1a5a', 0.4); this.smoke(u.x, 0.9, '#2a2048', 10, 0.5); break;
      case 'sonicwave':
        for (let i = 0; i < 4; i++) this.anim(0.5 + i * 0.16, (g, v, k, t) => { const q = clamp((t - i * 0.16) / 0.5); if (t < i * 0.16) return; add(g); g.globalAlpha = 1 - q; ellipse(g, v, u.x, 1.1, R.r * q, R.r * q * 0.62, null, '#ffe04a', 0.22 * (1 - q) + 0.04); g.globalAlpha = 1; normal(g); });
        this.quake(0.8); this.ring(u.x, '#ffe04a', R.r, 0.6);
        break;
      case 'devour':
        for (const m of R.victims) this.anim(0.9, (g, v, k) => {
          const open = k < 0.45 ? k / 0.45 : Math.max(0, 1 - (k - 0.45) * 6), s = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, w = 1.15 * s, y = 1.05;
          ellipse(g, v, m.x, y, w * 1.15, w * (0.25 + open * 1.1), '#1a0618', '#ff4ac8', 0.08);
          for (let i = 0; i < 6; i++) { const tx = m.x - w + 0.18 + i * (w * 2 - 0.36) / 5; path(g, v, [tx - 0.14, y + w * (0.2 + open * 0.9), tx, y + w * open * 0.25, tx + 0.14, y + w * (0.2 + open * 0.9)], '#fff0f8'); path(g, v, [tx - 0.14, y - w * (0.2 + open * 0.9), tx, y - w * open * 0.25, tx + 0.14, y - w * (0.2 + open * 0.9)], '#fff0f8'); }
          ellipse(g, v, m.x - 0.45 * s, y + w * (0.45 + open), 0.13 * s, 0.17 * s, '#ffd23a'); ellipse(g, v, m.x + 0.45 * s, y + w * (0.45 + open), 0.13 * s, 0.17 * s, '#ffd23a');
        });
        this.after(0.45, () => { this.quake(0.5); for (const m of R.victims) this.burst(m.x, 1, '#ff4ac8', 14, 4, 0.3); });
        break;
      case 'grenade': {
        const x0 = u.x + f * 0.4;
        this.anim(0.65, (g, v, k) => { const xx = x0 + (x - x0) * k, y = 1.3 * (1 - k) + Math.sin(k * Math.PI) * 2.6 + 0.15; ellipse(g, v, xx, y, 0.14, 0.17, '#4a6030', '#14101a', 0.05); add(g); glow(g, v, xx, y + 0.18, 0.25, '#ffb02a', 0.8 + Math.sin(k * 60) * 0.2); normal(g); });
        this.after(0.65, () => { this.explosion(x, 0.5, 1.4); this.debris(x, 0.1, '#3a3430', 16, 9); this.quake(0.8); this.flash('#ffd8a0', 0.3); });
        break;
      }
      case 'flare':
        this.anim(2.4, (g, v, k, t) => {
          const y = 1.8 + Math.min(1, t / 0.5) * 4.2 - Math.max(0, t - 0.5) * 0.4, fade = clamp((2.4 - t) * 2);
          add(g); glow(g, v, u.x + f, y, 1.2, '#ff2a2a', fade); glow(g, v, u.x + f, y, 0.4, '#ffe0d0', fade); glow(g, v, u.x + f * 3, 2, 10, '#c01818', 0.25 * fade); normal(g);
          if (Math.random() < 0.7) this.sparks(u.x + f, y, '#ff6a4a', 1, 3);
        });
        break;
      case 'cheer':
        for (let i = 0; i < 40; i++) this.p({ x: u.x + rnd(-R.r, R.r), y: rnd(0.1, 1), vy: rnd(1, 3), color: '#ffd84a', size: rnd(0.08, 0.18), life: rnd(0.5, 1.3), drag: 0.8 });
        this.ring(u.x, '#ffd84a', R.r, 0.7); this.text(u.x, 2.6, 'SEMANGAT!', '#ffe06a', 0.6, true);
        break;
      case 'heal':
        for (let i = 0; i < 34; i++) this.p({ type: 'plus', x: i < 12 ? 1.4 + rnd(-1.3, 1.3) : u.x + rnd(-6, 6), y: rnd(0.2, 2), vy: rnd(0.7, 2), color: '#8affb0', size: rnd(0.07, 0.15), life: rnd(0.7, 1.5) });
        this.anim(1.2, (g, v, k) => { add(g); glow(g, v, 1.4, 2, 4, '#30d878', (1 - k) * 0.7); normal(g); });
        this.flash('#8affc0', 0.25);
        break;
    }
  }
  after(t, fn) { let done = false; this.anim(t + 0.05, (g, v, k, now) => { if (!done && now >= t) { done = true; fn(); } }); }

  ability(u, ab, targets) {
    const x = u.x, h = 1.6 * u.size;
    const names = { roar: 'RAUNGAN!', gravity: 'GRAVITASI!', thunder: 'PETIR!', stun: 'GETARAN!', burnout: 'API BIRU!', shield: 'PERISAI', heal: '', summon: 'PANGGIL!', enrage: 'MENGAMUK!', dash: '' };
    if (names[ab]) this.text(x, h + 1, names[ab], '#ff9aa8', 0.55, true);
    switch (ab) {
      case 'roar': case 'stun': for (let i = 0; i < 3; i++) this.after(i * 0.12, () => this.ring(u.x, '#ffd8d8', 5, 0.5, 1.2, 0.6, 0.12)); this.quake(0.9); break;
      case 'enrage': this.flash('#ff2a2a', 0.4); this.quake(1); this.burst(x, h * 0.6, '#ff2a2a', 24, 6, 0.35); this.ring(x, '#ff3a3a', 4, 0.6); break;
      case 'gravity':
        for (const t of targets) this.anim(1.4, (g, v, k) => { add(g); g.globalAlpha = 1 - k; glow(g, v, t.x, 0.3, 1.1, '#7a2aff', 0.8 * (1 - k)); for (let i = 0; i < 3; i++) { const y = 2.4 - ((k * 3 + i / 3) % 1) * 2.4; ellipse(g, v, t.x, y, 0.65, 0.13, null, '#b070ff', 0.06); } g.globalAlpha = 1; normal(g); });
        this.quake(0.8); break;
      case 'thunder': for (const t of targets) { this.bolt(t.x + rnd(-1.5, 1.5), 10, t.x, 0.1, '#b890ff', 0.4, 0.18); this.explosion(t.x, 0.3, 0.6, '#b890ff'); } this.flash('#e0d0ff', 0.4); this.quake(0.8); break;
      case 'burnout': for (const t of targets) this.burst(t.x, 1, '#3a8cff', 14, 3, 0.35); this.ring(x, '#3a8cff', 4.5, 0.5); break;
      case 'shield': this.ring(x, '#8ad8ff', 1.6, 0.5, h * 0.55, 1.1, 0.12); break;
      case 'heal': this.ring(x, '#8affb0', 4, 0.6); for (let i = 0; i < 10; i++) this.p({ type: 'plus', x: x + rnd(-3, 3), y: rnd(0.4, 1.6), vy: rnd(0.6, 1.4), color: '#8affb0', size: 0.09, life: 1 }); break;
      case 'summon': this.smoke(x + 1.2, 0.6, '#4a1a6a', 14, 0.7); this.ring(x + 1.2, '#b040ff', 2.2, 0.6); break;
      case 'dash': break;
    }
  }
}
