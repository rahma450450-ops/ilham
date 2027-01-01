// Menu, kartu, paket kartu, dan HUD pertempuran 2D.
import { HEROES, HERO_IDS, RARITY, ELEMENTS, ENEMIES, LEVELS, parseWave } from './data.js';
import { portraitURL, speakerURL } from './portraits.js';
import { FIELD, POP_MAX, MINER_MAX } from './battle.js';
import { UNITS } from './units.js';

const $ = s => document.querySelector(s);
const KEY = 'upae-vs-ordo-v1';
export const PACK_COST = 150;
const ORDER = { S: 0, A: 1, B: 2, C: 3 };
const DIFF = { santai: 0.72, normal: 1, sulit: 1.4 };
const hex = n => '#' + n.toString(16).padStart(6, '0');
const text = (el, s) => { if (el.textContent !== s) el.textContent = s; };

export function newSave() {
  return { unlocked: 1, stars: {}, cards: { renji: 1, prajurit: 1, sato: 1, haruto: 1 }, coins: PACK_COST, deck: [], sound: true, shake: true, cine: true, numbers: true, diff: 'normal', auto: false, rotate: false };
}
export function loadSave(extra) {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* penyimpanan tidak tersedia */ }
  return { ...newSave(), ...(s || {}), ...(extra || {}) };
}

export class UI {
  constructor(app, save) {
    this.app = app;
    this.save = save;
    this.season = save.unlocked > 10 ? 2 : 1;
    this.screenName = '';
    this.panel = null;
    this.hintT = 0;
    this.hud = 0;
    $('#btnPause').onclick = () => this.pause();
    $('#btnSpeed').onclick = () => { app.speed = app.speed === 1 ? 2 : app.speed === 2 ? 3 : 1; $('#btnSpeed').textContent = app.speed + '×'; this.sfx('tap'); };
    $('#btnAuto').onclick = () => { save.auto = !save.auto; this.persist(); this.syncTools(); this.sfx('tap'); this.hint(save.auto ? 'Jurus dipakai otomatis.' : 'Jurus dipakai manual.', 1.6); };
    $('#btnFollow').onclick = () => { app.game.follow = !app.game.follow; app.game.camV = 0; this.syncTools(); this.sfx('tap'); };
    $('#btnRotate').onclick = () => { save.rotate = !save.rotate; this.persist(); this.sfx('tap'); app.layout(); };
    $('#btnWave').onclick = () => { if (app.battle?.callWave()) this.sfx('ok'); };
    document.querySelectorAll('#cmds button').forEach(b => { b.onclick = () => { app.battle?.setCommand(b.dataset.cmd); this.refresh(); }; });
    this.bindControls();
    this.bindMini();
    this.syncTools();
  }
  persist() { try { localStorage.setItem(KEY, JSON.stringify(this.save)); } catch (e) { /* abaikan */ } }
  sfx(n) { this.app.audio.unlock(); this.app.audio.play(n); }
  syncTools() {
    $('#btnAuto').classList.toggle('on', this.save.auto);
    $('#btnFollow').classList.toggle('on', this.app.game.follow);
    $('#btnRotate').classList.toggle('on', this.save.rotate);
  }

  // ------------------------------------------------------------ bagian umum
  screen(name, html, dim = true) {
    this.screenName = name;
    const el = $('#screen');
    el.className = dim ? 'dim' : '';
    el.innerHTML = html ? `<div class="wrap">${html}</div>` : '';
    el.scrollTop = 0;
    return el;
  }
  on(sel, fn) { document.querySelectorAll('#screen ' + sel).forEach(e => { e.onclick = () => fn(e); }); }
  cardHTML(id, { cost = true, stars = this.save.cards[id], cls = '', tag = 'button' } = {}) {
    const c = HEROES[id], r = RARITY[c.rarity];
    return `<${tag} class="card ${c.rarity} ${cls}" style="--r:${r.color}" data-id="${id}"><img src="${portraitURL(id)}" alt="${c.name}" draggable="false">
      <span class="rar">${c.rarity}</span>${cost ? `<span class="cost">💎${c.cost}</span>` : ''}<i class="cd"></i><b class="qty"></b>
      <span class="nm">${c.short}${stars ? `<span class="stars">${'★'.repeat(stars)}</span>` : ''}</span></${tag}>`;
  }
  describe(id) {
    const c = HEROES[id], owned = this.save.cards[id];
    const how = c.unlock ? `Selesaikan Level ${c.unlock}` : 'Dari awal';
    return `<b style="color:${RARITY[c.rarity].color}">[${c.rarity}] ${c.name}</b> · ${c.title} · ${ELEMENTS[c.element]}<br>
      <b>${c.atkName}</b> — HP ${UNITS[id].hp} · Damage ${UNITS[id].dmg}<br><b>Jurus ${c.ult}</b> — ${c.ultDesc}<br><i>"${c.quote}"</i>${owned ? '' : `<br><span class="coin">Terkunci: ${how}, atau dari Paket Kartu.</span>`}`;
  }
  banner(title, sub, cls = '') {
    const el = $('#banner');
    el.querySelector('b').textContent = title;
    el.querySelector('span').textContent = sub;
    el.className = cls; void el.offsetWidth; el.classList.add('show');
  }
  hint(t, dur = 2.5) { $('#hint').textContent = t; this.hintT = dur; }
  cutin(u, name) {
    if (!this.save.cine) return;
    const el = $('#cutin');
    el.style.setProperty('--c', hex(u.card.color));
    el.querySelector('img').src = portraitURL(u.id);
    el.querySelector('small').textContent = u.card.name;
    el.querySelector('b').textContent = name;
    el.className = ''; void el.offsetWidth; el.classList.add('show');
  }
  hurt() { const f = $('#flash'); f.classList.remove('hurt'); void f.offsetWidth; f.classList.add('hurt'); }

  // ------------------------------------------------------------ layar
  title() {
    $('#hud').hidden = true;
    this.screen('title', `
      <div class="title"><h1>UPAE<span>VS ORDO KUROTSUKI</span></h1><p>Perang pasukan 2D · Musim 1 &amp; 2 · 20 Level</p></div>
      <div class="menu">
        <button class="big-btn" data-a="play">▶ MAIN</button>
        <button data-a="cards">🃏 Koleksi Kartu</button>
        <button data-a="pack">🎁 Paket Kartu <span class="coin">● ${this.save.coins}</span></button>
        <button data-a="help">❓ Cara Main</button>
        <button data-a="settings">⚙ Pengaturan</button>
      </div>`, false);
    this.on('[data-a]', e => { this.sfx('tap'); ({ play: () => this.levels(), cards: () => this.collection(), pack: () => this.pack(), help: () => this.help(), settings: () => this.settings(() => this.title()) })[e.dataset.a](); });
  }
  head(title, right = '') { return `<div class="head"><button class="icon" data-back aria-label="Kembali">←</button><h2>${title}</h2><span class="coin">${right || '● ' + this.save.coins}</span></div>`; }
  levels() {
    const list = LEVELS.filter(l => l.season === this.season).map(l => {
      const open = l.n <= this.save.unlocked, s = this.save.stars[l.n] || 0;
      return `<button class="lv" data-n="${l.n}" ${open ? '' : 'disabled'}><b>LV ${l.n}</b><span>${open ? l.title : '🔒 Terkunci'}</span><i>${'★'.repeat(s)}${'☆'.repeat(3 - s)}</i></button>`;
    }).join('');
    this.screen('levels', `${this.head('PILIH LEVEL')}
      <div class="tabs"><button data-s="1" class="${this.season === 1 ? 'on' : ''}">Musim 1 (Lv 1-10)</button><button data-s="2" class="${this.season === 2 ? 'on' : ''}">Musim 2 (Lv 11-20)</button></div>
      <div class="levels">${list}</div>`);
    this.on('[data-back]', () => { this.sfx('tap'); this.title(); });
    this.on('[data-s]', e => { this.sfx('tap'); this.season = +e.dataset.s; this.levels(); });
    this.on('[data-n]', e => { this.sfx('select'); this.briefing(+e.dataset.n); });
  }
  ownSorted() { return HERO_IDS.filter(id => this.save.cards[id]).sort((a, b) => ORDER[HEROES[a].rarity] - ORDER[HEROES[b].rarity]); }
  deckFor() {
    const own = this.ownSorted();
    const deck = this.save.deck.filter(id => this.save.cards[id]).slice(0, 6);
    for (const id of own) if (deck.length < 6 && !deck.includes(id)) deck.push(id);
    return deck;
  }
  briefing(n) {
    const lv = LEVELS[n - 1];
    this.app.preview(n);
    const foes = new Set();
    lv.waves.forEach(w => parseWave(w, 1).forEach(g => foes.add(g.type)));
    const deck = this.deckFor(), own = this.ownSorted();
    const draw = focus => {
      const el = $('#screen'), top = el.scrollTop;
      this.screen('briefing', `${this.head('LV ' + n, 'Musim ' + lv.season)}
        <div class="box"><h2>${lv.title}</h2>${lv.brief.map(([who, line]) => `<div class="talk"><img src="${speakerURL(who)}" alt=""><div><b>${who}</b>${line}</div></div>`).join('')}</div>
        <div class="chips">${[...foes].map(t => `<span class="${ENEMIES[t].boss ? 'boss' : ''}">${ENEMIES[t].name}</span>`).join('')}</div>
        <div class="box"><b>DEK KAMU (${deck.length}/6) — ketuk kartu untuk pasang/lepas</b>
          <div class="grid" style="margin-top:8px">${own.map(id => this.cardHTML(id, { cls: deck.includes(id) ? 'sel' : 'used' })).join('')}</div>
          <div class="detail" style="margin-top:8px">${focus ? this.describe(focus) : ''}</div></div>
        <div class="actions sticky"><button data-back2>Kembali</button><button class="big-btn" data-go ${deck.length ? '' : 'disabled'}>⚔ MULAI PERANG</button></div>`);
      el.scrollTop = top;
      this.on('[data-back], [data-back2]', () => { this.sfx('tap'); this.levels(); });
      this.on('.card', e => {
        const id = e.dataset.id, i = deck.indexOf(id);
        if (i >= 0) { deck.splice(i, 1); this.sfx('flip'); }
        else if (deck.length < 6) { deck.push(id); this.sfx('select'); }
        else { this.sfx('error'); }
        this.save.deck = deck.slice(); this.persist(); draw(id);
      });
      this.on('[data-go]', () => { this.save.deck = deck.slice(); this.persist(); this.sfx('ok'); this.app.start(n, deck, DIFF[this.save.diff]); });
    };
    draw();
  }
  collection(focus) {
    const ids = HERO_IDS.slice().sort((a, b) => ORDER[HEROES[a].rarity] - ORDER[HEROES[b].rarity]);
    const have = ids.filter(id => this.save.cards[id]).length;
    const el = $('#screen'), top = this.screenName === 'cards' ? el.scrollTop : 0;
    this.screen('cards', `${this.head('KOLEKSI', have + '/' + ids.length + ' kartu')}
      <div class="box detail">${focus ? this.describe(focus) : 'Ketuk kartu untuk melihat kekuatannya. Kartu kembar dari Paket Kartu menambah bintang (HP dan damage +10% per bintang).'}</div>
      <div class="grid">${ids.map(id => this.cardHTML(id, { cls: this.save.cards[id] ? '' : 'locked' })).join('')}</div>`);
    el.scrollTop = top;
    this.on('[data-back]', () => { this.sfx('tap'); this.title(); });
    this.on('.card', e => { this.sfx('flip'); this.collection(e.dataset.id); });
  }
  rollPack() {
    const cleared = this.save.unlocked - 1;
    const pool = HERO_IDS.filter(id => HEROES[id].gate <= cleared);
    const roll = min => {
      const list = ['C', 'B', 'A', 'S'].slice(min);
      let r = Math.random() * list.reduce((a, k) => a + RARITY[k].weight, 0);
      const rar = list.find(k => (r -= RARITY[k].weight) <= 0) || list[0];
      const c = pool.filter(id => HEROES[id].rarity === rar);
      return c[Math.floor(Math.random() * c.length)] || pool[0];
    };
    return [roll(0), roll(0), roll(1)].map(id => {
      const cur = this.save.cards[id] || 0;
      if (!cur) { this.save.cards[id] = 1; return { id, note: 'BARU!' }; }
      if (cur < 5) { this.save.cards[id] = cur + 1; return { id, note: 'Bintang +1' }; }
      const back = RARITY[HEROES[id].rarity].dupe; this.save.coins += back; return { id, note: '+' + back + ' koin' };
    });
  }
  pack(got) {
    this.screen('pack', `${this.head('PAKET KARTU')}
      <div class="box" style="text-align:center">Isi 3 kartu, minimal satu kartu B ke atas.<br>Peluang: C 55% · B 30% · A 12% · S 3%</div>
      <div class="reveal">${got ? got.map((g, i) => `<figure style="animation-delay:${i * 0.35}s">${this.cardHTML(g.id, { cost: false, tag: 'div' })}<figcaption>${g.note}</figcaption></figure>`).join('') : '<div style="font-size:84px;align-self:center">🎁</div>'}</div>
      <div class="menu"><button class="big-btn" data-buy ${this.save.coins >= PACK_COST ? '' : 'disabled'}>BUKA (● ${PACK_COST})</button><span>Koin didapat dengan memenangkan level.</span></div>`);
    this.on('[data-back]', () => { this.sfx('tap'); this.title(); });
    this.on('[data-buy]', () => {
      if (this.save.coins < PACK_COST) return;
      this.save.coins -= PACK_COST;
      const res = this.rollPack();
      this.persist();
      this.sfx('pack');
      this.pack(res);
      if (res.some(g => HEROES[g.id].rarity === 'S' || HEROES[g.id].rarity === 'A')) setTimeout(() => this.app.audio.play('rare'), 500);
    });
  }
  help() {
    this.screen('help', `${this.head('CARA MAIN')}
      <div class="box"><ul>
        <li><b>Tujuan:</b> hancurkan <b>Gerbang Ordo</b> atau habisi semua gelombang. Kalau <b>Markas UPAE</b> hancur, kalah.</li>
        <li><b>💎 Kristal</b> ditambang oleh <b>Staf</b>. Ketuk kartu Staf untuk menambah penambang (maks ${MINER_MAX}).</li>
        <li>Ketuk <b>kartu</b> untuk menurunkan anggota UPAE. Maksimal ${POP_MAX} orang di lapangan.</li>
        <li><b>🛡 Bertahan</b> menjaga garis bendera · <b>⚔ Serang</b> maju · <b>🏠 Mundur</b> masuk markas untuk memulihkan diri.</li>
        <li>Ketuk <b>anggota</b> di lapangan lalu <b>🎮 Kendalikan</b> untuk menggerakkannya sendiri.</li>
        <li>Bulatan di kanan = <b>Jurus</b>. Kalau menyala, ketuk!</li>
        <li>Geser layar untuk melihat medan. Ketuk <b>🎯</b> agar kamera mengikuti pertempuran lagi.</li>
        <li>Layar terasa sempit saat HP tegak? Ketuk <b>⟳</b> untuk tampilan mendatar.</li>
        <li><b>Thermal Shock:</b> bekukan (Kaito) lalu serang dengan api (Renji) = damage ×3.</li>
        <li>Juggernaut berzirah tahan serangan biasa; bekukan dulu atau pakai pedang Qabu.</li>
        <li>Pemburu Putih menyerap elemen; pakai Qabu, Rukno, Sato, atau Prajurit.</li>
        <li>HP markas di bawah 35% membuka <b>Limit Breaker</b> milik Renji.</li>
        <li>Keyboard: 1/2/3 perintah · ←→ gerak · Spasi serang · Q jurus · Esc jeda.</li>
      </ul></div>`);
    this.on('[data-back]', () => { this.sfx('tap'); this.title(); });
  }
  settings(back) {
    const s = this.save;
    const opt = (k, label, val) => `<div class="opt"><span>${label}</span><button data-k="${k}">${val}</button></div>`;
    const yn = v => (v ? 'Nyala' : 'Mati');
    this.screen('settings', `${this.head('PENGATURAN')}
      <div class="box">
        ${opt('sound', 'Suara (SFX)', yn(s.sound))}
        ${opt('shake', 'Layar bergetar', yn(s.shake))}
        ${opt('cine', 'Potret saat jurus', yn(s.cine))}
        ${opt('numbers', 'Angka damage', yn(s.numbers))}
        ${opt('diff', 'Kesulitan (mulai level berikutnya)', s.diff[0].toUpperCase() + s.diff.slice(1))}
        ${opt('reset', 'Hapus semua progres', 'Hapus')}
      </div><p style="text-align:center;opacity:.7;font-size:13px">Progres tersimpan di browser ini. SFX: Kenney &amp; OpenGameArt (CC0).</p>`);
    this.on('[data-back]', () => { this.sfx('tap'); back(); });
    this.on('[data-k]', e => {
      const k = e.dataset.k;
      if (k === 'sound') { s.sound = !s.sound; this.app.audio.setMuted(!s.sound); }
      else if (k === 'diff') s.diff = { santai: 'normal', normal: 'sulit', sulit: 'santai' }[s.diff];
      else if (k === 'reset') {
        if (e.textContent !== 'Yakin? Ketuk lagi') { e.textContent = 'Yakin? Ketuk lagi'; return; }
        const keep = { sound: s.sound, rotate: s.rotate };
        for (const key of Object.keys(s)) delete s[key];
        Object.assign(s, newSave(), keep);
      } else s[k] = !s[k];
      this.app.game.fx.numbers = s.numbers;
      this.persist(); this.syncTools(); this.sfx('tap'); this.settings(back);
    });
  }
  pause() {
    const b = this.app.battle;
    if (!b || b.over || this.screenName === 'pause') return;
    this.app.paused = true; this.sfx('tap');
    const n = b.level.n;
    this.screen('pause', `<div class="title"><h2 style="font-size:46px">JEDA</h2></div>
      <div class="menu"><button class="big-btn" data-a="go">▶ LANJUT</button><button data-a="again">↻ Ulangi Level</button><button data-a="set">⚙ Pengaturan</button><button data-a="quit">✕ Keluar ke Menu</button></div>`);
    const resume = () => { this.screen('', ''); this.app.paused = false; };
    this.on('[data-a]', e => {
      this.sfx('tap');
      if (e.dataset.a === 'go') resume();
      else if (e.dataset.a === 'again') this.app.start(n, this.deck, this.diff);
      else if (e.dataset.a === 'set') this.settings(() => { this.screenName = ''; this.pause(); });
      else { this.app.menu(); this.levels(); }
    });
  }
  result() {
    const b = this.app.battle, r = b.result(), n = b.level.n, s = this.save;
    let coins = 0;
    const unlocked = [];
    if (r.win) {
      const first = !s.stars[n];
      coins = 50 + n * 8 + r.stars * 20 + (first ? 60 : 0);
      s.coins += coins;
      s.stars[n] = Math.max(s.stars[n] || 0, r.stars);
      s.unlocked = Math.max(s.unlocked, Math.min(20, n + 1));
      for (const id of HERO_IDS) if (HEROES[id].unlock === n && !s.cards[id]) { s.cards[id] = 1; unlocked.push(id); }
      this.persist();
    }
    this.hideControl(); this.closePanel();
    $('#hud').hidden = true;
    this.screen('result', `<div class="result"><h2 style="color:${r.win ? '#8affc0' : '#ff6a7a'}">${r.win ? (n === 20 ? 'TAMAT! KOTA SELAMAT' : 'MENANG!') : 'MARKAS HANCUR'}</h2></div>
      ${r.win ? `<div class="stars-big">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>` : ''}
      <div class="box" style="text-align:center">HP markas tersisa ${r.hp}% · Musuh dikalahkan ${r.kills}${r.win ? `<br><b class="coin">+ ● ${coins} koin</b>` : '<br>Tambah Staf dulu supaya kristal lancar, dan pakai Jurus saat boss datang.'}</div>
      ${unlocked.length ? `<div class="box" style="text-align:center"><b>Anggota baru bergabung!</b><div class="reveal" style="margin-top:8px">${unlocked.map(id => this.cardHTML(id, { cost: false, tag: 'div' })).join('')}</div></div>` : ''}
      <div class="actions"><button data-a="menu">Menu</button><button data-a="again">↻ Ulangi</button>${r.win && n < 20 ? '<button class="big-btn" data-a="next">LEVEL ' + (n + 1) + ' ▶</button>' : ''}</div>`);
    if (unlocked.length) this.sfx('rare');
    this.on('[data-a]', e => {
      this.sfx('tap');
      const a = e.dataset.a;
      if (a === 'again') this.app.start(n, this.deck, this.diff);
      else { this.app.menu(); if (a === 'next') { this.season = n + 1 > 10 ? 2 : 1; this.briefing(n + 1); } else this.title(); }
    });
  }

  // ------------------------------------------------------------ pertempuran
  startHUD(battle, deck, diff) {
    this.deck = deck.slice(); this.diff = diff; this.hintT = 0; this.boss = null; this.panel = null;
    this.screen('', '');
    $('#hud').hidden = false; $('#unitPanel').hidden = true; $('#bossBar').hidden = true; $('#ults').innerHTML = '';
    this.hideControl();
    this.app.speed = 1; $('#btnSpeed').textContent = '1×';
    this.app.game.follow = true; this.app.game.fx.numbers = this.save.numbers;
    this.syncTools();
    text($('#lvlTxt'), `LV ${battle.level.n}`);
    const d = $('#deck');
    d.innerHTML = `<button class="card staf" style="--r:#6ae8ff" data-id="staf"><img src="${portraitURL('staf')}" alt="Staf penambang" draggable="false"><span class="rar">⛏</span><span class="cost">💎${UNITS.staf.cost}</span><i class="cd"></i><b class="qty"></b><span class="nm">Staf</span></button>` + deck.map(id => this.cardHTML(id)).join('');
    d.querySelectorAll('.card').forEach(el => { el.onclick = () => this.pick(el.dataset.id); });
    this.ultEls = new Map();
    if (battle.level.n <= 2) this.hint('Ketuk kartu untuk menurunkan pasukan. Tambah Staf agar kristal cepat terkumpul.', 7);
    else if (!$('#app').classList.contains('wide')) this.hint('Ketuk ⟳ di kiri untuk layar mendatar yang lebih luas.', 4);
    else this.hint('', 0);
    this.banner('LV ' + battle.level.n, battle.level.title);
    this.refresh();
  }
  pick(id) {
    const b = this.app.battle;
    if (!b || b.over) return;
    const onField = id !== 'staf' && !HEROES[id].multi && b.allies.find(u => u.id === id);
    if (onField) { this.sfx('select'); this.openPanel(onField); this.jump(onField.x); return; }
    this.closePanel();
    const u = b.deploy(id);
    if (u) { this.hint('', 0); this.refresh(); return; }
    this.sfx('error');
    const name = id === 'staf' ? 'Staf' : HEROES[id].short;
    if (id === 'staf' && b.count('staf') >= MINER_MAX) this.hint(`Penambang sudah maksimal (${MINER_MAX}).`, 1.8);
    else if (b.cool[id] > 0) this.hint(`${name} siap lagi dalam ${Math.ceil(b.cool[id])} detik.`, 1.8);
    else if (b.crystals < b.cost(id)) this.hint(`Kristal kurang: ${name} butuh 💎${b.cost(id)}.`, 1.8);
    else this.hint(`Pasukan penuh (${POP_MAX}).`, 1.8);
  }
  jump(x) { const g = this.app.game; g.follow = false; g.camV = 0; g.v.camX = x - g.viewW * 0.5; g.clampCam(); this.syncTools(); }
  tapUnit(u) {
    if (this.app.battle.control) return;
    if (u) { this.sfx('select'); this.openPanel(u); }
    else this.closePanel();
  }
  openPanel(u) {
    this.panel = u.uid; this.app.game.selected = u.uid;
    const el = $('#unitPanel'), b = this.app.battle;
    el.hidden = false;
    el.innerHTML = `<img src="${portraitURL(u.id)}" alt="">
      <div class="info"><b style="color:${RARITY[u.card.rarity].color}">[${u.card.rarity}] ${u.card.name}</b><small>${ELEMENTS[u.card.element]} · ${u.card.atkName}</small><div class="bar"><i></i></div><small class="ul">Jurus: ${b.ultName(u)}</small></div>
      <div class="acts"><button data-ctl>🎮 Kendalikan</button><button data-ult>✦ Jurus</button><button data-x aria-label="Tutup">✕</button></div>`;
    el.querySelector('[data-ctl]').onclick = () => this.takeControl(u.uid);
    el.querySelector('[data-ult]').onclick = () => { if (this.tryUlt(u.uid)) this.closePanel(); };
    el.querySelector('[data-x]').onclick = () => { this.sfx('tap'); this.closePanel(); };
  }
  closePanel() { this.panel = null; this.app.game.selected = null; $('#unitPanel').hidden = true; }
  tryUlt(uid) {
    const b = this.app.battle, u = b?.ally(uid);
    if (!u) return false;
    if (b.castUlt(u)) return true;
    this.sfx('error');
    this.hint(u.ult > 0 ? `Jurus ${u.card.short} siap dalam ${Math.ceil(u.ult)} detik` : u.inBase ? 'Keluarkan dari markas dulu.' : 'Belum bisa dipakai sekarang.', 1.6);
    return false;
  }
  takeControl(uid) {
    const b = this.app.battle, u = b.ally(uid);
    if (!u) return;
    this.closePanel(); b.setControl(uid); this.sfx('ok');
    $('#ctrl').hidden = false; $('#bottom').hidden = true;
    text($('#ctrlName'), u.card.short);
    this.hint('◀ ▶ bergerak · ⚔ serang · ✦ jurus', 4);
  }
  hideControl() { if (!$('#ctrl').hidden) this.hint('', 0); $('#ctrl').hidden = true; $('#bottom').hidden = false; this.app.battle?.setControl?.(null); }
  bindControls() {
    const hold = (sel, down, up) => {
      const el = $(sel);
      el.addEventListener('pointerdown', e => { e.preventDefault(); this.app.audio.unlock(); el.setPointerCapture(e.pointerId); el.classList.add('held'); down(); });
      const end = () => { el.classList.remove('held'); up(); };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    };
    const inp = () => this.app.battle?.input || {};
    hold('#cLeft', () => { inp().dir = -1; }, () => { if (inp().dir === -1) inp().dir = 0; });
    hold('#cRight', () => { inp().dir = 1; }, () => { if (inp().dir === 1) inp().dir = 0; });
    hold('#cAtk', () => { inp().attack = true; }, () => { inp().attack = false; });
    $('#cUlt').onclick = () => this.tryUlt(this.app.battle?.control);
    $('#cExit').onclick = () => { this.sfx('tap'); this.hideControl(); };
  }
  bindMini() {
    const el = $('#mini');
    let held = false;
    const go = e => {
      if (!this.app.battle) return;
      // saat layar diputar, sumbu mendatar peta = sumbu tegak layar
      const r = el.getBoundingClientRect();
      const k = this.app.rotated ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
      this.jump(-1.5 + Math.max(0, Math.min(1, k)) * (FIELD.gate + 4.5));
    };
    el.addEventListener('pointerdown', e => { held = true; el.setPointerCapture(e.pointerId); go(e); });
    el.addEventListener('pointermove', e => { if (held) go(e); });
    el.addEventListener('pointerup', () => { held = false; });
    el.addEventListener('pointercancel', () => { held = false; });
  }
  drawMini() {
    const c = $('#mini'), g = c.getContext('2d'), b = this.app.battle, game = this.app.game;
    const W = c.width, H = c.height, X = x => (x + 1.5) / (FIELD.gate + 4.5) * W;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(8,10,22,.78)'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#3ad8ff'; g.fillRect(X(0) - 4, 4, 12, H - 8);
    g.fillStyle = '#8af0ff'; g.fillRect(X(FIELD.mine) - 2, H - 10, 5, 6);
    g.fillStyle = b.gate.alive ? '#b060ff' : '#443a58'; g.fillRect(X(FIELD.gate) - 5, 4, 12, H - 8);
    for (const u of b.allies) if (!u.inBase) { g.fillStyle = u.id === 'staf' ? '#7ac8e8' : '#4affa0'; g.fillRect(X(u.x) - 2, H / 2 - 2 + u.z * 8, 4, 6); }
    for (const u of b.foes) { g.fillStyle = '#ff4a5a'; const r = u.def.boss ? 5 : 2; g.fillRect(X(u.x) - r, H / 2 - r + u.z * 8, r * 2, r * 2 + 2); }
    g.strokeStyle = '#ffffff'; g.lineWidth = 2;
    g.strokeRect(X(game.v.camX), 1, X(game.v.camX + game.viewW) - X(game.v.camX), H - 2);
  }

  refresh() {
    const b = this.app.battle;
    if (!b) return;
    const hp = Math.max(0, Math.ceil(b.baseHp));
    text($('#baseHp'), String(hp));
    const bar = $('#baseBar');
    bar.style.width = (hp / b.baseMax) * 100 + '%';
    bar.style.background = hp > b.baseMax * 0.6 ? '' : hp > b.baseMax * 0.35 ? '#ffc23a' : '#ff3a4a';
    text($('#crystals'), String(Math.floor(b.crystals)));
    text($('#pop'), `${b.allies.length}/${POP_MAX}`);
    text($('#waveTxt'), `Gelombang ${b.wave}/${b.waves.length}`);
    document.querySelectorAll('#deck .card').forEach(el => {
      const id = el.dataset.id, cost = b.cost(id), multi = id === 'staf' || HEROES[id].multi, count = b.count(id);
      const out = !multi && count > 0, cool = Math.max(0, b.cool[id] || 0), max = id === 'staf' ? UNITS.staf.cool : UNITS[id].cool;
      el.classList.toggle('used', out);
      el.classList.toggle('poor', !out && (b.crystals < cost || (id === 'staf' && count >= MINER_MAX)));
      el.querySelector('.cd').style.height = out ? '0%' : Math.min(100, cool / max * 100) + '%';
      text(el.querySelector('.qty'), multi && count ? '×' + count : out ? 'DI MEDAN' : '');
    });
    document.querySelectorAll('#cmds button').forEach(el => el.classList.toggle('on', el.dataset.cmd === b.command));
    const w = $('#btnWave');
    const can = !b.queue.length && b.wave < b.waves.length && b.gate.alive && !b.over;
    w.hidden = !can || !!b.control;
    if (can) text(w, `▶ Gelombang ${b.wave + 1} · ${Math.max(0, Math.ceil(b.nextIn))}s · +30💎`);
    this.refreshUlts(b);
    const boss = b.foes.filter(f => f.def.boss).sort((a, c) => c.max - a.max)[0];
    $('#bossBar').hidden = !boss;
    if (boss) { text($('#bossBar b'), boss.def.name); $('#bossBar .bar i').style.width = Math.max(0, boss.hp / boss.max) * 100 + '%'; }
    if (this.panel) {
      const u = b.ally(this.panel);
      if (!u) this.closePanel(); else $('#unitPanel .bar i').style.width = (u.hp / u.max) * 100 + '%';
    }
    if (b.control) {
      const u = b.ally(b.control);
      if (!u) this.hideControl();
      else { const btn = $('#cUlt'); btn.classList.toggle('ready', b.ultReady(u)); text(btn, u.ult > 0 ? String(Math.ceil(u.ult)) : '✦'); }
    } else if (!$('#ctrl').hidden) this.hideControl();
  }
  refreshUlts(b) {
    const box = $('#ults'), heroes = b.allies.filter(u => u.card);
    const seen = new Set();
    for (const u of heroes) {
      seen.add(u.uid);
      let el = this.ultEls.get(u.uid);
      if (!el) {
        el = document.createElement('button');
        el.className = 'ult'; el.setAttribute('aria-label', 'Jurus ' + u.card.short);
        el.style.setProperty('--c', hex(u.card.color));
        el.innerHTML = `<img src="${portraitURL(u.id)}" alt="">`;
        el.onclick = () => this.tryUlt(u.uid);
        box.appendChild(el);
        this.ultEls.set(u.uid, el);
        el.ready = false;
      }
      const total = u.card.cd * 0.8, p = u.ult <= 0 ? 100 : Math.max(0, 100 - u.ult / total * 100);
      el.style.setProperty('--p', p.toFixed(0));
      const ready = b.ultReady(u);
      if (ready && !el.ready && !this.save.auto) this.app.audio.play('ready');
      el.ready = ready;
      el.classList.toggle('ready', ready);
      el.classList.toggle('off', u.inBase);
    }
    for (const [uid, el] of this.ultEls) if (!seen.has(uid)) { el.remove(); this.ultEls.delete(uid); }
  }
  update(real) {
    if (!this.app.battle || $('#hud').hidden) return;
    if (this.hintT > 0 && (this.hintT -= real) <= 0) $('#hint').textContent = '';
    if ((this.hud -= real) <= 0) { this.hud = 0.1; this.refresh(); this.drawMini(); }
  }
}
