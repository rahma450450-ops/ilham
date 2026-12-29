// Masukan: papan ketik, mouse (terkunci atau bebas), dan sentuh. Hasilnya objek I yang dibaca permainan.
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'dn', ArrowDown: 'dn', KeyA: 'lf', ArrowLeft: 'lf', KeyD: 'rt', ArrowRight: 'rt', ShiftLeft: 'run', ShiftRight: 'run' };
export class Input {
  // o: { on(aksi, nilai), live() → permainan sedang berjalan }
  constructor(el, o) {
    this.el = el; this.o = o; this.k = {}; this.touch = false; this.locked = false; this.free = false; this.cur = [0.5, 0.5]; this.cr = false; this.I = { mx: 0, mz: 0, dx: 0, dy: 0, dxT: 0, run: false, crouch: false, jump: false, jumpH: false, fire: false, fireE: false, aim: false, aimE: false, reload: false, use: false, useE: false, horn: false, shove: false, skip: false }; const I = this.I, live = () => o.live(), on = (...a) => o.on(...a);
    document.getElementById('ucap')?.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { e.preventDefault(); I.skip = true; } }); // ketuk teks percakapan = lewati
    addEventListener('keydown', e => {
      if (e.target.closest?.('input,select,textarea') && e.code !== 'Escape') return; const c = e.code; if (c === 'Tab' || (live() && /^(Space|Arrow|Slash|Quote|F1$|F3$)/.test(c))) e.preventDefault(); if (e.repeat) return; if (!live()) { on('kunci', c, e); return; } if (KEYS[c]) this.k[KEYS[c]] = 1;
      switch (c) { case 'Space': I.jump = I.jumpH = true; break; case 'KeyC': this.cr = I.crouch = !this.cr; break; case 'KeyE': I.use = I.useE = true; break; case 'KeyR': I.reload = true; break; case 'KeyV': I.shove = true; break; case 'KeyF': on('flash'); break; case 'KeyH': on('heal'); break; case 'KeyG': on('slot', 6); break; case 'KeyQ': on('last'); break; case 'KeyX': I.horn = true; break; case 'Enter': I.skip = true; break; case 'Tab': case 'KeyI': on('bag'); break; case 'KeyM': on('map'); break; case 'Escape': case 'KeyP': on('pause'); break; default: if (/^Digit[1-6]$/.test(c)) on('slot', +c[5]); }
    });
    addEventListener('keyup', e => { const c = e.code; if (KEYS[c]) this.k[KEYS[c]] = 0; if (c === 'Space') I.jumpH = false; if (c === 'KeyE') I.use = false; });
    addEventListener('blur', () => { this.clear(); if (live() && !this.touch) on('pause'); }); addEventListener('contextmenu', e => { if (!e.target.closest?.('a,input')) e.preventDefault(); });
    // mouse
    el.addEventListener('mousedown', e => { if (this.touch || !live()) return; if (!this.locked && !this.free) { this.grab(); return; } if (o.box?.(e.button)) return; if (e.button === 0) I.fire = I.fireE = true; if (e.button === 2) I.aim = I.aimE = true; if (e.button === 1) { e.preventDefault(); I.shove = true; } });
    addEventListener('mouseup', e => { if (e.button === 0) I.fire = false; if (e.button === 2) I.aim = false; });
    addEventListener('mousemove', e => { if (this.touch || !live()) return; this.cur = [e.clientX / innerWidth, e.clientY / innerHeight]; if (this.locked || this.free) { const cl = v => Math.max(-260, Math.min(260, v || 0)); I.dx += cl(e.movementX); I.dy += cl(e.movementY); } });
    addEventListener('wheel', e => { if (!live()) return; const d = Math.sign(e.deltaY); if (d) on('wheel', d); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (was && !this.locked && live() && !this.quiet) on('pause'); this.quiet = 0; });
    document.addEventListener('pointerlockerror', () => { this.free = true; on('bebas'); });
    this.touches(el);
  }
  // minta kunci kursor; bila ditolak, pakai gerakan mouse biasa + putar di tepi layar
  grab() { if (this.touch || this.locked) return; const el = this.el; el.focus?.({ preventScroll: true }); if (!el.requestPointerLock) { this.free = true; return; } try { const p = el.requestPointerLock({ unadjustedMovement: false }); p?.catch?.(e => { if (/abort|exit|recently/i.test(e?.name + e?.message)) return; this.free = true; this.o.on('bebas'); }); } catch (e) { this.free = true; this.o.on('bebas'); } }
  release() { if (this.locked) { this.quiet = 1; document.exitPointerLock?.(); } }
  clear() { this.k = {}; Object.assign(this.I, { mx: 0, mz: 0, dx: 0, dy: 0, run: false, jump: false, jumpH: false, fire: false, fireE: false, aim: false, aimE: false, reload: false, use: false, useE: false, horn: false, shove: false, skip: false }); if (this.J) this.J = null; this.pad?.style.setProperty('opacity', 0); }
  update(dt) {
    const I = this.I, k = this.k; if (this.touch) { const J = this.J; I.mx = J ? J.x : 0; I.mz = J ? J.y : 0; I.run = !!J && J.run; } else { I.mx = (k.rt ? 1 : 0) - (k.lf ? 1 : 0); I.mz = (k.up ? 1 : 0) - (k.dn ? 1 : 0); I.run = !!k.run; if (this.free && !this.locked) { const [x, y] = this.cur, e = (v, a) => v < a ? -((a - v) / a) : v > 1 - a ? (v - 1 + a) / a : 0; I.dx += e(x, 0.1) * 900 * dt; I.dy += e(y, 0.06) * 420 * dt; } } if (I.dx || I.dy) I.dxT = performance.now() / 1000; I.crouch = this.cr;
  }
  // ---- sentuh ----
  touches(el) {
    const I = this.I, on = (...a) => this.o.on(...a), pad = this.pad = document.getElementById('jari'), knob = pad.firstElementChild, look = new Map(), wake = () => { if (!this.touch) { this.touch = true; on('sentuh'); } }; addEventListener('pointerdown', e => { if (e.pointerType === 'touch') wake(); }, true);
    const mv = e => { const J = this.J; if (J && e.pointerId === J.id) { let x = (e.clientX - J.cx) / 50, y = (J.cy - e.clientY) / 50; const l = Math.hypot(x, y); J.run = l > 1.25 && y > 0.5; if (l > 1) { x /= l; y /= l; } J.x = Math.abs(x) < 0.12 ? 0 : x; J.y = Math.abs(y) < 0.12 ? 0 : y; knob.style.transform = `translate(${x * 38}px,${-y * 38}px)`; return; } const q = look.get(e.pointerId); if (q) { const s = 2.1 * Math.min(1.25, 900 / Math.max(500, innerWidth)); I.dx += (e.clientX - q[0]) * s; I.dy += (e.clientY - q[1]) * s; q[0] = e.clientX; q[1] = e.clientY; } };
    const end = e => { if (this.J && e.pointerId === this.J.id) { this.J = null; pad.style.opacity = 0; } look.delete(e.pointerId); };
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || !this.o.live()) return; try { el.setPointerCapture(e.pointerId); } catch (x) { } if (e.clientX < innerWidth * 0.42 && !this.J) { this.J = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x: 0, y: 0, run: false }; pad.style.left = e.clientX + 'px'; pad.style.top = e.clientY + 'px'; pad.style.opacity = 1; knob.style.transform = ''; } else look.set(e.pointerId, [e.clientX, e.clientY]); });
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    for (const b of document.querySelectorAll('#sentuh button')) {
      const a = b.dataset.a; b.addEventListener('pointerdown', e => { e.preventDefault(); if (!this.o.live()) return; try { b.setPointerCapture(e.pointerId); } catch (x) { } switch (a) { case 'fire': if (this.o.car()) { I.horn = true; break; } I.fire = I.fireE = true; look.set(e.pointerId, [e.clientX, e.clientY]); break; case 'aim': if (this.o.gun()) { I.aim = !I.aim; b.classList.toggle('on', I.aim); } else I.shove = true; break; case 'use': I.use = I.useE = true; break; case 'jump': I.jump = I.jumpH = true; break; case 'crouch': this.cr = !this.cr; b.classList.toggle('on', this.cr); break; case 'reload': I.reload = true; break; default: on(a === 'next' ? 'wheel' : a, 1); } });
      const up = e => { if (a === 'fire') { I.fire = false; look.delete(e.pointerId); } if (a === 'use') I.use = false; if (a === 'jump') I.jumpH = false; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    }
  }
}
