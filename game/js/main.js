// Titik masuk: menyatukan dunia 3D, logika, tampilan, suara, dan menu.
import { World } from './world.js';
import { FX } from './fx.js';
import { Audio } from './audio.js';
import { BattleView } from './view.js';
import { Battle } from './battle.js';
import { LEVELS } from './data.js';
import { UI, loadSave } from './ui.js';

function boot(restored) {
  const canvas = document.getElementById('gl');
  const save = loadSave(restored?.save);
  let world;
  try { world = new World(canvas, save.quality); }
  catch (e) { document.getElementById('loadErr').textContent = 'Perangkat ini tidak bisa menjalankan grafik 3D (WebGL).'; throw e; }
  const fx = new FX(world);
  const audio = new Audio();
  audio.muted = !save.sound;

  const app = { world, fx, audio, battle: null, paused: false, speed: 1, overT: 0 };
  let ui;
  const view = new BattleView(world, fx, audio, {
    banner: (a, b, c) => ui.banner(a, b, c),
    wave: () => ui.hint('', 0),
    cutin: (h, n) => ui.cutin(h, n),
    cinematic: () => save.cine && world.mode !== 'aksi',
    impact: () => ui.impact(),
    hurt: () => ui.hurt(),
    boss: e => ui.bossShow(e),
    over: () => { app.overT = 2.2; },
  });
  app.view = view;
  ui = app.ui = new UI(app, save);
  const baseFloat = view.float.bind(view);
  view.float = (x, y, z, text, cls) => { if (save.numbers || (cls && cls !== 'crit')) baseFloat(x, y, z, text, cls); };

  // latar menu: beberapa anggota berjaga di kota
  let scene = null; // level yang sedang terbangun untuk latar
  app.preview = n => {
    if (scene === n && !app.battle) return;
    scene = n;
    const lv = LEVELS[n - 1];
    view.clear();
    world.build(lv);
    world.mode = 'taktis';
    world.attract = true;
    const demo = new Battle(lv, [], {}, view.emit);
    view.attach(demo);
    demo.energy = 1e6;
    const quiet = audio.muted;
    audio.muted = true;
    ['renji', 'kaito', 'yuna', 'genda', 'qabu'].forEach((id, i) => demo.place(id, [4, 7, 9, 10, 5][i]));
    audio.muted = quiet;
    view.demo = demo;
    for (const v of view.heroes.values()) v.label.visible = false;
    fx.clear();
    view.layer.textContent = ''; view.floats = [];
    audio.ambient(world.theme.amb, 0.14);
  };
  app.menu = () => { app.battle = null; app.paused = false; app.speed = 1; scene = null; app.preview(Math.min(LEVELS.length, save.unlocked)); ui.closePanel(); ui.title(); };
  app.start = (n, deck, diff) => {
    const lv = LEVELS[n - 1];
    scene = null; view.demo = null;
    view.clear();
    world.attract = false;
    world.build(lv);
    const battle = new Battle(lv, deck, save.cards, view.emit, Math.random, diff);
    view.attach(battle);
    app.battle = battle; app.paused = false; app.overT = 0;
    ui.startHUD(battle, deck, diff);
    audio.unlock();
    audio.ambient(world.theme.amb, 0.2);
  };

  // ------------------------------------------------------------ sentuhan & kamera
  const pts = new Map();
  let moved = 0, pinch = null;
  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button });
    if (pts.size === 1) moved = 0;
    else { moved = 99; pinch = null; }
  });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (!app.battle) return;
    if (pts.size === 1) { if (moved > 10) p.button === 2 ? world.panBy(dx, dy) : world.rotate(dx, dy); }
    else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      if (pinch) { world.zoomBy(pinch.d / Math.max(1, d)); world.panBy(cx - pinch.cx, cy - pinch.cy); }
      pinch = { d, cx, cy };
    }
  });
  const up = e => {
    const tap = pts.size === 1 && moved <= 10 && e.type === 'pointerup';
    pts.delete(e.pointerId);
    pinch = null;
    if (tap && app.battle && !app.paused) ui.tapPad(world.padAt(e.clientX, e.clientY));
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); world.zoomBy(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerdown', () => { audio.unlock(); if (world.theme) audio.ambient(world.theme.amb, app.battle ? 0.2 : 0.14); }, { once: true });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') ui.pause();
    if (e.key === ' ' && app.battle && !app.paused) { e.preventDefault(); app.battle.callWave(); }
  });
  addEventListener('resize', () => world.resize());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { ui.pause(); audio.ctx?.suspend(); } else audio.ctx?.resume(); });

  // ------------------------------------------------------------ putaran utama
  let last = performance.now(), time = 0;
  function step(real) {
    const b = app.battle;
    const dt = app.paused ? 0 : real * view.timeScale;
    time += real;
    if (b && !app.paused) {
      const total = dt * app.speed;
      const n = Math.max(1, Math.ceil(total / 0.034));
      for (let i = 0; i < n; i++) b.update(total / n);
      if (save.auto && !b.over) for (const h of b.heroes) {
        if (b.ultReady(h) && (b.enemies.length >= 4 || b.enemies.some(e => e.def.boss || e.d > b.paths[e.path].len * 0.6))) { b.castUlt(h); break; }
      }
      if (b.over && app.overT > 0 && (app.overT -= real) <= 0) ui.result();
    }
    const sim = dt * (b ? app.speed : 1);
    view.battle = b || view.demo;
    view.update(sim, real);
    fx.update(sim);
    world.update(app.paused ? 0 : real, time);
    view.updateFloats(app.paused ? 0 : real);
    ui.update(real);
  }
  function frame(now) {
    const real = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(real);
    world.render();
    requestAnimationFrame(frame);
  }

  app.menu();
  document.getElementById('loading').style.display = 'none';
  requestAnimationFrame(frame);
  window.claude?.hot?.snapshot?.(() => ({ save }));
  window.__game = { app, save, step }; // untuk pengujian
}

if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);
