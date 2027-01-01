// Titik masuk: menyatukan logika, tampilan, suara, menu, sentuhan, dan putaran game.
import { Audio } from './audio.js';
import { Game } from './game.js';
import { Battle, FIELD } from './battle.js';
import { LEVELS } from './data.js';
import { UI, loadSave } from './ui.js';

function boot(restored) {
  const root = document.getElementById('app'), canvas = document.getElementById('cv');
  const save = loadSave(restored?.save);
  const audio = new Audio();
  audio.muted = !save.sound;

  const app = { audio, settings: save, battle: null, paused: false, speed: 1, overT: 0, rotated: false };
  const game = app.game = new Game(canvas, app);
  game.fx.numbers = save.numbers;
  let ui;

  // ukuran layar; bisa diputar 90 derajat agar HP tegak jadi lebar
  app.layout = () => {
    const W = innerWidth, H = innerHeight;
    app.rotated = !!save.rotate && H > W;
    const w = app.rotated ? H : W, h = app.rotated ? W : H;
    root.style.width = w + 'px'; root.style.height = h + 'px';
    root.style.transform = app.rotated ? `translate(${W}px, 0) rotate(90deg)` : '';
    root.classList.toggle('wide', w > h);
    game.resize(w, h, devicePixelRatio);
  };
  app.mapPoint = e => app.rotated ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY };
  ui = app.ui = new UI(app, save);

  let demoLevel = 0;
  app.preview = n => {
    if (demoLevel === n && game.demoMode && game.battle) return;
    demoLevel = n;
    app.battle = null;
    game.demo(n);
  };
  app.menu = () => {
    ui.closePanel(); ui.hideControl();
    app.battle = null; app.paused = false; app.speed = 1; demoLevel = 0;
    app.preview(Math.min(LEVELS.length, save.unlocked));
    ui.title();
  };
  app.start = (n, deck, diff) => {
    const battle = new Battle(LEVELS[n - 1], deck, save.cards, (t, d) => game.event(t, d), Math.random, diff);
    demoLevel = 0;
    app.battle = battle; app.paused = false; app.overT = 0;
    audio.unlock();
    game.load(battle);
    ui.startHUD(battle, deck, diff);
  };
  app.onOver = () => { app.overT = 2.6; ui.hideControl(); ui.closePanel(); };

  // ------------------------------------------------------------ sentuhan
  let drag = null;
  canvas.addEventListener('pointerdown', e => {
    audio.unlock();
    if (drag) return;
    canvas.setPointerCapture(e.pointerId);
    const p = app.mapPoint(e);
    drag = { id: e.pointerId, x: p.x, y: p.y, moved: 0, t: performance.now() };
    game.dragging = true; game.camV = 0;
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = app.mapPoint(e), dx = p.x - drag.x, dy = p.y - drag.y, now = performance.now();
    drag.x = p.x; drag.y = p.y; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (!app.battle || app.battle.control || drag.moved <= 8) return;
    if (game.follow) { game.follow = false; ui.syncTools(); }
    game.v.camX -= dx / game.v.S;
    game.camV = -dx / game.v.S / Math.max(0.012, (now - drag.t) / 1000);
    drag.t = now;
    game.clampCam();
  });
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const tap = drag.moved <= 8 && e.type === 'pointerup';
    if (performance.now() - drag.t > 90) game.camV = 0;
    if (tap && app.battle && !app.paused && !app.battle.over) ui.tapUnit(game.unitAt(drag.x, drag.y));
    drag = null; game.dragging = false;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (!app.battle) return;
    game.follow = false; game.camV = 0; ui.syncTools();
    game.v.camX += (e.deltaY + e.deltaX) * 0.012; game.clampCam();
  }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerdown', () => { audio.unlock(); if (game.battle) audio.ambient(game.bg.theme.amb, app.battle ? 0.2 : 0.12); }, { once: true });

  // ------------------------------------------------------------ keyboard
  const held = new Set();
  const keyDir = () => {
    const b = app.battle;
    if (!b?.control) return;
    b.input.dir = (held.has('arrowright') || held.has('d') ? 1 : 0) - (held.has('arrowleft') || held.has('a') ? 1 : 0);
    b.input.attack = held.has(' ');
  };
  document.addEventListener('keydown', e => {
    const k = e.key.toLowerCase(), b = app.battle;
    if (k === 'escape') { if (b?.control) ui.hideControl(); else ui.pause(); return; }
    if (!b || app.paused) return;
    if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
    held.add(k);
    if (b.control) { if (k === 'q') ui.tryUlt(b.control); keyDir(); return; }
    if (k === '1') b.setCommand('retreat');
    else if (k === '2') b.setCommand('defend');
    else if (k === '3') b.setCommand('attack');
    else if (k === ' ') b.callWave();
    else if (k === 'arrowleft' || k === 'arrowright') { game.follow = false; ui.syncTools(); game.camV = k === 'arrowleft' ? -14 : 14; }
  });
  document.addEventListener('keyup', e => { held.delete(e.key.toLowerCase()); keyDir(); });
  addEventListener('resize', () => app.layout());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { held.clear(); ui.pause(); audio.ctx?.suspend(); } else audio.ctx?.resume(); });

  // ------------------------------------------------------------ putaran utama
  function step(real) {
    const b = game.battle;
    const live = !app.paused;
    const total = live ? real * game.timeScale * (game.demoMode ? 1 : app.speed) : 0;
    if (b && live) {
      const n = Math.max(1, Math.ceil(total / 0.034));
      for (let i = 0; i < n; i++) b.update(total / n);
      if (app.battle) {
        if (save.auto && !b.over) for (const u of b.allies) {
          if (b.ultReady(u) && (b.foes.length >= 4 || b.foes.some(f => f.def.boss || f.x < FIELD.line - 2) || (u.id === 'shiori' && b.baseHp < b.baseMax * 0.7))) { b.castUlt(u); break; }
        }
        if (b.over && app.overT > 0 && (app.overT -= real) <= 0) ui.result();
      }
    }
    game.update(total, live ? real : 0);
    ui.update(real);
  }
  let last = performance.now();
  function frame(now) {
    const real = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    step(real);
    game.draw(app.paused ? 0 : real);
    requestAnimationFrame(frame);
  }

  app.layout();
  app.menu();
  document.getElementById('loading').style.display = 'none';
  requestAnimationFrame(frame);
  window.claude?.hot?.snapshot?.(() => ({ save }));
  window.__game = { app, game, save, step }; // untuk pengujian
}

if (window.claude?.hot?.ready) window.claude.hot.ready(boot);
else boot(window.claude?.hot?.data);
