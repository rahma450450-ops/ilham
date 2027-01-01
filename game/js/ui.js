// Menu, dek kartu, paket kartu, dan HUD pertempuran.
import { HEROES, HERO_IDS, RARITY, ELEMENTS, ENEMIES, LEVELS, parseWave } from './data.js';
import { portraitURL, speakerURL } from './portraits.js';
import { CITY_MAX, MAX_LEVEL } from './battle.js';

const $ = s => document.querySelector(s);
const KEY = 'upae-vs-ordo-v1';
export const PACK_COST = 150;
const ORDER = { S: 0, A: 1, B: 2, C: 3 };
const DIFF = { santai: 0.75, normal: 1, sulit: 1.35 };
const CAMS = [['taktis', '📷 Taktis'], ['atas', '📷 Atas'], ['sinematik', '📷 Sinematik'], ['aksi', '📷 Aksi']];

export function newSave() {
  return { unlocked: 1, stars: {}, cards: { renji: 1, prajurit: 1, sato: 1, haruto: 1 }, coins: PACK_COST, deck: [], sound: true, quality: 'tinggi', cine: true, numbers: true, diff: 'normal', auto: false };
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
    this.sel = null;           // kartu yang sedang dipilih untuk ditaruh
    this.panelHero = null;
    this.season = save.unlocked > 10 ? 2 : 1;
    this.hudTimer = 0;
    this.screenName = '';
    $('#btnPause').onclick = () => this.pause();
    $('#btnSpeed').onclick = () => { this.app.speed = this.app.speed === 1 ? 2 : this.app.speed === 2 ? 3 : 1; $('#btnSpeed').textContent = this.app.speed + '×'; this.sfx('tap'); };
    $('#btnCam').onclick = () => this.cycleCam();
    $('#btnAuto').onclick = () => { this.save.auto = !this.save.auto; this.persist(); this.syncAuto(); this.sfx('tap'); };
    $('#btnWave').onclick = () => { if (this.app.battle?.callWave()) this.sfx('ok'); };
    this.syncAuto();
  }
  persist() { try { localStorage.setItem(KEY, JSON.stringify(this.save)); } catch (e) { /* abaikan */ } }
  sfx(n) { this.app.audio.unlock(); this.app.audio.play(n); }
  syncAuto() { $('#btnAuto').textContent = 'Auto Jurus: ' + (this.save.auto ? 'Nyala' : 'Mati'); $('#btnAuto').classList.toggle('on', this.save.auto); }
  cycleCam() {
    const w = this.app.world;
    const i = (CAMS.findIndex(c => c[0] === w.mode) + 1) % CAMS.length;
    this.setCam(CAMS[i][0]); this.sfx('tap');
  }
  setCam(mode) {
    const w = this.app.world, b = this.app.battle;
    w.mode = mode; w.cam.zoom = 1; w.cam.pan.set(0, 0, 0);
    if (mode === 'aksi') {
      const h = this.panelHero || b?.heroes[0];
      const v = h && this.app.view.heroes.get(h.uid);
      if (v) { w.follow = v.m; this.hint('Kamera mengikuti ' + h.card.short + '. Ketuk anggota lain untuk pindah.', 3); }
      else { w.mode = 'taktis'; this.hint('Tempatkan anggota dulu untuk kamera Aksi.', 2.5); }
    }
    $('#btnCam').textContent = CAMS.find(c => c[0] === w.mode)[1];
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
      <span class="rar">${c.rarity}</span>${cost ? `<span class="cost">⚡${c.cost}</span>` : ''}
      <span class="nm">${c.short}${stars ? `<span class="stars">${'★'.repeat(stars)}</span>` : ''}</span></${tag}>`;
  }
  describe(id) {
    const c = HEROES[id], owned = this.save.cards[id];
    const how = c.unlock ? `Selesaikan Level ${c.unlock}` : 'Dari awal';
    return `<b style="color:${RARITY[c.rarity].color}">[${c.rarity}] ${c.name}</b> · ${c.title} · ${ELEMENTS[c.element]}<br>
      <b>${c.atkName}</b> — ${c.passive}<br><b>Jurus ${c.ult}</b> — ${c.ultDesc}<br><i>"${c.quote}"</i>${owned ? '' : `<br><span class="coin">Terkunci: ${how}, atau dari Paket Kartu.</span>`}`;
  }
  banner(title, sub, cls = '') {
    const el = $('#banner');
    el.querySelector('b').textContent = title;
    el.querySelector('span').textContent = sub;
    el.className = cls; void el.offsetWidth; el.classList.add('show');
  }
  hint(text, t = 2.5) { $('#hint').textContent = text; this.hintT = t; }
  cutin(h, name) {
    const el = $('#cutin');
    el.style.setProperty('--c', '#' + h.card.color.toString(16).padStart(6, '0'));
    el.querySelector('img').src = portraitURL(h.id);
    el.querySelector('small').textContent = h.card.name;
    el.querySelector('b').textContent = name;
    el.className = ''; void el.offsetWidth; el.classList.add('show');
  }
  impact() { const c = $('#gl'); c.classList.add('impact'); setTimeout(() => c.classList.remove('impact'), 90); }
  hurt() { const f = $('#flash'); f.classList.remove('hurt'); void f.offsetWidth; f.classList.add('hurt'); }

  // ------------------------------------------------------------ layar
  title() {
    $('#hud').hidden = true;
    this.screen('title', `
      <div class="title"><h1>UPAE<span>VS ORDO KUROTSUKI</span></h1><p>Pertahankan kota Tokyo · Musim 1 &amp; 2 · 20 Level</p></div>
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
  deckFor() {
    const own = HERO_IDS.filter(id => this.save.cards[id]).sort((a, b) => ORDER[HEROES[a].rarity] - ORDER[HEROES[b].rarity]);
    const deck = this.save.deck.filter(id => this.save.cards[id]).slice(0, 6);
    for (const id of own) if (deck.length < 6 && !deck.includes(id)) deck.push(id);
    return deck;
  }
  briefing(n) {
    const lv = LEVELS[n - 1];
    this.app.preview(n);
    const foes = new Set();
    lv.waves.forEach(w => parseWave(w, 3).forEach(g => foes.add(g.type)));
    const deck = this.deckFor();
    const own = HERO_IDS.filter(id => this.save.cards[id]).sort((a, b) => ORDER[HEROES[a].rarity] - ORDER[HEROES[b].rarity]);
    const draw = focus => {
      const el = $('#screen'), top = el.scrollTop;
      this.screen('briefing', `${this.head('LV ' + n, 'Musim ' + lv.season)}
        <div class="box"><h2>${lv.title}</h2>${lv.brief.map(([who, line]) => `<div class="talk"><img src="${speakerURL(who)}" alt=""><div><b>${who}</b>${line}</div></div>`).join('')}</div>
        <div class="chips">${[...foes].map(t => `<span class="${ENEMIES[t].boss ? 'boss' : ''}">${ENEMIES[t].name}</span>`).join('')}</div>
        <div class="box"><b>DEK KAMU (${deck.length}/6) — ketuk kartu untuk pasang/lepas</b>
          <div class="grid" style="margin-top:8px">${own.map(id => this.cardHTML(id, { cls: deck.includes(id) ? 'sel' : 'used' })).join('')}</div>
          <div class="detail" style="margin-top:8px">${focus ? this.describe(focus) : ''}</div></div>
        <div class="actions"><button data-back2>Kembali</button><button class="big-btn" data-go ${deck.length ? '' : 'disabled'}>▶ PERTAHANKAN KOTA</button></div>`);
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
      <div class="box detail">${focus ? this.describe(focus) : 'Ketuk kartu untuk melihat kekuatannya. Kartu kembar dari Paket Kartu menambah bintang (damage +10% per bintang).'}</div>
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
      <div class="reveal">${got ? got.map((g, i) => `<figure>${this.cardHTML(g.id, { cost: false, tag: 'div' }).replace('class="card', `style="animation-delay:${i * 0.35}s" class="card`).replace(`style="--r:`, 'data-x="')}<figcaption>${g.note}</figcaption></figure>`).join('') : '<div style="font-size:84px;align-self:center">🎁</div>'}</div>
      <div class="menu"><button class="big-btn" data-buy ${this.save.coins >= PACK_COST ? '' : 'disabled'}>BUKA (● ${PACK_COST})</button><span>Koin didapat dengan memenangkan level.</span></div>`);
    if (got) document.querySelectorAll('.reveal .card').forEach((el, i) => { const id = got[i].id; el.style.setProperty('--r', RARITY[HEROES[id].rarity].color); });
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
        <li>Musuh keluar dari <b>gerbang ungu</b> dan berjalan menuju <b>Markas UPAE</b>. Kalau HP kota habis, kalah.</li>
        <li>Ketuk <b>kartu</b> di bawah, lalu ketuk <b>lingkaran biru</b> untuk menempatkan anggota.</li>
        <li>Energi ⚡ bertambah sendiri dan dari musuh yang kalah.</li>
        <li>Ketuk anggota untuk <b>naik level</b> (maks ${MAX_LEVEL}) atau menjualnya.</li>
        <li>Bulatan di kanan = <b>Jurus</b>. Kalau menyala, ketuk!</li>
        <li><b>Kamera 3D:</b> geser 1 jari = putar, cubit = zoom, 2 jari = geser. Tombol 📷 ganti mode.</li>
        <li><b>Kombo Thermal Shock:</b> bekukan (Kaito) lalu serang dengan api (Renji) = damage ×3.</li>
        <li>Musuh berzirah (Juggernaut) tahan serangan biasa; bekukan dulu atau pakai pedang Qabu.</li>
        <li>Pemburu Putih menyerap elemen; pakai Qabu, Rukno, Sato, atau Prajurit.</li>
        <li>HP kota di bawah 35% membuka <b>Limit Breaker</b> milik Renji.</li>
      </ul></div>`);
    this.on('[data-back]', () => { this.sfx('tap'); this.title(); });
  }
  settings(back) {
    const s = this.save;
    const opt = (k, label, val) => `<div class="opt"><span>${label}</span><button data-k="${k}">${val}</button></div>`;
    this.screen('settings', `${this.head('PENGATURAN')}
      <div class="box">
        ${opt('sound', 'Suara (SFX)', s.sound ? 'Nyala' : 'Mati')}
        ${opt('quality', 'Grafik', s.quality === 'tinggi' ? 'Tinggi (bloom)' : 'Hemat')}
        ${opt('cine', 'Kamera sinematik saat jurus', s.cine ? 'Nyala' : 'Mati')}
        ${opt('numbers', 'Angka damage', s.numbers ? 'Nyala' : 'Mati')}
        ${opt('diff', 'Kesulitan (mulai level berikutnya)', s.diff[0].toUpperCase() + s.diff.slice(1))}
        ${opt('reset', 'Hapus semua progres', 'Hapus')}
      </div><p style="text-align:center;opacity:.7;font-size:13px">Progres tersimpan di browser ini. SFX: Kenney &amp; OpenGameArt (CC0).</p>`);
    this.on('[data-back]', () => { this.sfx('tap'); back(); });
    this.on('[data-k]', e => {
      const k = e.dataset.k;
      if (k === 'sound') { s.sound = !s.sound; this.app.audio.setMuted(!s.sound); }
      else if (k === 'quality') { s.quality = s.quality === 'tinggi' ? 'hemat' : 'tinggi'; this.app.world.setQuality(s.quality); }
      else if (k === 'diff') s.diff = { santai: 'normal', normal: 'sulit', sulit: 'santai' }[s.diff];
      else if (k === 'reset') {
        if (e.textContent !== 'Yakin? Ketuk lagi') { e.textContent = 'Yakin? Ketuk lagi'; return; }
        const keep = { sound: s.sound, quality: s.quality };
        for (const key of Object.keys(s)) delete s[key];
        Object.assign(s, newSave(), keep);
      } else s[k] = !s[k];
      this.persist(); this.syncAuto(); this.sfx('tap'); this.settings(back);
    });
  }
  pause() {
    if (!this.app.battle || this.app.battle.over || this.screenName === 'pause') return;
    this.app.paused = true; this.sfx('tap');
    const n = this.app.battle.level.n;
    this.screen('pause', `<div class="title"><h2 style="font-size:46px">JEDA</h2></div>
      <div class="menu"><button class="big-btn" data-a="go">▶ LANJUT</button><button data-a="again">↻ Ulangi Level</button><button data-a="set">⚙ Pengaturan</button><button data-a="quit">✕ Keluar ke Menu</button></div>`);
    const resume = () => { this.screen('', ''); this.app.paused = false; };
    this.on('[data-a]', e => {
      this.sfx('tap');
      if (e.dataset.a === 'go') resume();
      else if (e.dataset.a === 'again') { this.app.start(n, this.deck, this.diff); }
      else if (e.dataset.a === 'set') { this.settings(() => { this.screenName = ''; this.pause(); }); }
      else { this.app.menu(); this.levels(); }
    });
  }

  // ------------------------------------------------------------ pertempuran
  startHUD(battle, deck, diff) {
    this.deck = deck.slice(); this.diff = diff; this.sel = null; this.panelHero = null; this.hintT = 0;
    this.screen('', '');
    $('#hud').hidden = false; $('#panel').hidden = true; $('#bossBar').hidden = true; $('#ults').innerHTML = '';
    this.app.speed = 1; $('#btnSpeed').textContent = '1×';
    this.setCam('taktis');
    $('#lvlTxt').textContent = `LV ${battle.level.n} · ${battle.map.name}`;
    const d = $('#deck');
    d.innerHTML = deck.map(id => this.cardHTML(id)).join('');
    d.querySelectorAll('.card').forEach(el => { el.onclick = () => this.pick(el.dataset.id); });
    this.boss = null; this.ultEls = new Map();
    this.hint('Ketuk kartu, lalu ketuk lingkaran biru. Gelombang pertama datang sebentar lagi.', 6);
    this.banner('LV ' + battle.level.n, battle.level.title);
    this.refresh();
  }
  pick(id) {
    const b = this.app.battle, c = HEROES[id];
    this.closePanel();
    const placed = b.heroes.find(h => h.id === id);
    if (placed && !c.multi) { this.sfx('tap'); this.openPanel(placed); return; }
    if (this.sel === id) { this.sel = null; this.sfx('tap'); }
    else if (b.energy < c.cost) { this.sfx('error'); this.hint(`Energi kurang: ${c.short} butuh ⚡${c.cost}`, 2); this.sel = id; }
    else { this.sel = id; this.sfx('select'); this.hint(`${c.name} — ${c.atkName}. Ketuk lingkaran biru.`, 4); }
    this.refresh();
  }
  tapPad(i) {
    const b = this.app.battle;
    if (!b || b.over) return;
    const w = this.app.world;
    if (i === null) { this.closePanel(); this.sel = null; this.refresh(); return; }
    const pad = b.pads[i];
    if (pad.hero) { this.sel = null; this.sfx('select'); this.openPanel(pad.hero); if (w.mode === 'aksi') w.follow = this.app.view.heroes.get(pad.hero.uid).m; }
    else if (this.sel) {
      if (b.place(this.sel, i)) { if (!HEROES[this.sel].multi || b.energy < HEROES[this.sel].cost) this.sel = null; this.hint('', 0); }
      else { this.sfx('error'); this.hint('Energi belum cukup.', 1.5); }
    } else { this.closePanel(); this.hint('Pilih kartu dulu di bawah.', 2); this.sfx('tap'); }
    this.refresh();
  }
  openPanel(h) {
    this.panelHero = h;
    const el = $('#panel'), b = this.app.battle;
    const s = b.stat(h), full = h.lvl >= MAX_LEVEL;
    el.hidden = false; $('#deck').style.visibility = 'hidden'; $('#btnWave').style.visibility = 'hidden';
    el.innerHTML = `${this.cardHTML(h.id, { cost: false, tag: 'div' })}
      <div><h2>${h.card.name}</h2><p><b>Lv ${h.lvl}</b> · ${ELEMENTS[h.card.element]} · Damage ${Math.round(s.dmg)} · Jangkauan ${s.range.toFixed(1)}</p>
      <p><b>Jurus ${b.ultName(h)}</b> — ${h.id === 'renji' && b.limitBreak ? 'Ledakan naga berdaya penuh. Gunakan sekarang!' : h.card.ultDesc}</p></div>
      <div class="acts"><button data-up ${full ? 'disabled' : ''}>${full ? 'LEVEL MAKS' : '⬆ Naik Lv ⚡' + b.upgradeCost(h)}</button><button data-ult>✦ Jurus</button><button data-sell>Jual ⚡${Math.round(h.invested * 0.6)}</button></div>
      <button class="close" aria-label="Tutup">✕</button>`;
    el.querySelector('[data-up]').onclick = () => { if (b.upgrade(h)) this.openPanel(h); else { this.sfx('error'); this.hint('Energi belum cukup.', 1.5); } };
    el.querySelector('[data-ult]').onclick = () => { if (b.castUlt(h)) this.closePanel(); else { this.sfx('error'); this.hint(h.ult > 0 ? `Jurus siap dalam ${Math.ceil(h.ult)} detik` : 'Belum ada musuh.', 1.5); } };
    el.querySelector('[data-sell]').onclick = () => { b.sell(h); this.closePanel(); };
    el.querySelector('.close').onclick = () => { this.sfx('tap'); this.closePanel(); };
    this.app.world.showRange(h, s.range);
  }
  closePanel() {
    this.panelHero = null;
    $('#panel').hidden = true; $('#deck').style.visibility = ''; $('#btnWave').style.visibility = '';
    this.app.world.showRange?.(null);
  }
  bossShow(e) { this.boss = e; $('#bossBar').hidden = false; $('#bossBar b').textContent = e.def.name; }

  refresh() {
    const b = this.app.battle;
    if (!b) return;
    const hp = Math.max(0, Math.ceil(b.cityHp));
    $('#cityHp').textContent = hp + '/' + CITY_MAX;
    $('#cityBar').style.width = (hp / CITY_MAX) * 100 + '%';
    $('#cityBar').style.background = hp > 12 ? '' : hp > 7 ? '#ffc23a' : '#ff3a4a';
    $('#energy').textContent = Math.floor(b.energy);
    $('#waveTxt').textContent = `Gelombang ${b.wave}/${b.waves.length}`;
    document.querySelectorAll('#deck .card').forEach(el => {
      const id = el.dataset.id, c = HEROES[id], placed = !c.multi && b.heroes.some(h => h.id === id);
      el.classList.toggle('used', placed);
      el.classList.toggle('poor', !placed && b.energy < c.cost);
      el.classList.toggle('sel', this.sel === id);
    });
    this.app.world.placing = !!this.sel;
    const wb = $('#btnWave');
    const can = !b.over && b.wave < b.waves.length && !b.queue.length;
    wb.hidden = !can;
    if (can) wb.textContent = b.wave === 0 ? `▶ MULAI GELOMBANG (${Math.ceil(b.nextIn)})` : `▶ PANGGIL +⚡${Math.round(b.nextIn * 3)}`;
    // tombol jurus
    const box = $('#ults');
    for (const [uid, el] of this.ultEls) if (!b.heroes.some(h => h.uid === uid)) { el.remove(); this.ultEls.delete(uid); }
    for (const h of b.heroes) {
      let el = this.ultEls.get(h.uid);
      if (!el) {
        el = document.createElement('button');
        el.className = 'ult';
        el.style.setProperty('--c', '#' + h.card.color.toString(16).padStart(6, '0'));
        el.innerHTML = `<img src="${portraitURL(h.id)}" alt="Jurus ${h.card.short}" draggable="false">`;
        el.onclick = () => { if (!b.castUlt(h)) { this.openPanel(h); this.sfx('tap'); } };
        box.appendChild(el);
        this.ultEls.set(h.uid, el);
      }
      const s = b.stat(h), p = Math.round(100 * Math.max(0, Math.min(1, 1 - h.ult / s.cd)));
      el.style.setProperty('--p', p);
      const ready = b.ultReady(h);
      if (ready && !el.classList.contains('ready')) this.app.audio.play('ready');
      el.classList.toggle('ready', ready);
      el.classList.toggle('off', h.disabled > 0);
    }
    if (this.boss) {
      if (this.boss.alive) $('#bossBar i').style.width = Math.max(0, (this.boss.hp / this.boss.max) * 100) + '%';
      else { this.boss = b.enemies.find(e => e.def.boss) || null; if (this.boss) this.bossShow(this.boss); else $('#bossBar').hidden = true; }
    }
    if (this.panelHero) {
      const btn = $('#panel [data-up]');
      if (btn && this.panelHero.lvl < MAX_LEVEL) btn.style.opacity = b.energy >= b.upgradeCost(this.panelHero) ? 1 : 0.45;
    }
  }
  update(dt) {
    if (this.hintT > 0 && (this.hintT -= dt) <= 0) $('#hint').textContent = '';
    if ((this.hudTimer -= dt) <= 0) { this.hudTimer = 0.12; if (!$('#hud').hidden) this.refresh(); }
  }

  // ------------------------------------------------------------ hasil
  result() {
    const b = this.app.battle, r = b.result(), n = b.level.n, s = this.save;
    let coins, unlocked = [];
    if (r.win) {
      const first = !s.stars[n];
      coins = 50 + n * 8 + r.stars * 20 + (first ? 60 : 0);
      s.stars[n] = Math.max(s.stars[n] || 0, r.stars);
      s.unlocked = Math.max(s.unlocked, Math.min(LEVELS.length, n + 1));
      unlocked = HERO_IDS.filter(id => HEROES[id].unlock === n && !s.cards[id]);
      for (const id of unlocked) s.cards[id] = 1;
      if (unlocked.length) s.deck = [...unlocked, ...s.deck].slice(0, 6);
    } else coins = 15 + Math.floor(r.kills / 4);
    s.coins += coins;
    this.persist();
    this.closePanel();
    $('#hud').hidden = true;
    this.app.audio.play(r.win ? 'win' : 'lose');
    const final = r.win && n === LEVELS.length;
    this.screen('result', `<div class="result"><h2>${r.win ? (final ? 'TOKYO SELAMAT!' : 'KOTA AMAN!') : 'MARKAS JEBOL...'}</h2>
        ${r.win ? `<div class="stars-big">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>` : ''}</div>
      <div class="box" style="text-align:center">HP kota ${r.hp}/${CITY_MAX} · ${r.kills} musuh dikalahkan · <span class="coin">+${coins} koin</span>
        ${final ? '<br><b>Akhir Musim Kedua. Terima kasih sudah menjaga kota!</b>' : ''}
        ${r.win ? '' : '<br>Tips: pakai jurus saat musuh bergerombol, naikkan level anggota, atau pilih "Santai" di Pengaturan.'}</div>
      ${unlocked.length ? `<div class="box" style="text-align:center"><b>ANGGOTA BARU BERGABUNG!</b><div class="reveal">${unlocked.map(id => `<figure>${this.cardHTML(id, { cost: false, tag: 'div' })}<figcaption>${HEROES[id].name}</figcaption></figure>`).join('')}</div></div>` : ''}
      <div class="actions"><button data-a="menu">Menu</button><button data-a="again">↻ Ulangi</button>${r.win && n < LEVELS.length ? '<button class="big-btn" data-a="next">Level ' + (n + 1) + ' ▶</button>' : ''}</div>`);
    this.on('[data-a]', e => {
      this.sfx('tap');
      if (e.dataset.a === 'again') this.app.start(n, this.deck, this.diff);
      else { this.app.menu(); this.season = n >= 10 ? 2 : 1; if (e.dataset.a === 'next') this.briefing(n + 1); else this.levels(); }
    });
  }
}
