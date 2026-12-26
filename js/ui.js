// Inti antarmuka: ikon, gambar malas-muat, notifikasi, panel, modal, HUD, dan label pelanggan.
import { G, bus } from './state.js';
import { ELEMENTS, TIERS, PACKS, defOf, parseKey, cardName, makeKey, FINISH } from './cards.js';
import { rp, rpShort, repLevel, REP, REP_NAMES } from './economy.js';
import { stockCount } from './inventory.js';
import { NPC, PEOPLE, TYPES, atCounter, queue } from './npc.js';
import { clock, phase, PHASE_N, isClosing } from './time.js';
import { dayName, eventOf, canJoin } from './events.js';
import { drawCard, drawPack, drawPerson, drawStandee, drawArt, picture, EICON } from './art.js';
import { project, W } from './world.js';
import { play } from './audio.js';
import { CFG } from './storage.js';

export const $ = s => document.querySelector(s);
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const I = {
  coin: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7v10M15 9.2c-1-1.4-5.6-1.6-5.6 1c0 2.4 5.6 1.2 5.6 3.8c0 2.4-4.8 2.4-6 .6', sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5', moon: 'M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10Z', star: 'M12 3l2.7 5.8l6.3.8l-4.6 4.4l1.2 6.3L12 17.2l-5.6 3.1l1.2-6.3L3 9.6l6.3-.8Z',
  people: 'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.5a3.3 3.3 0 0 1 0 6.3M18 14.5c2.2.7 3.5 2.600 3.500 5.500', box: 'M3 8l9-5l9 5v8l-9 5l-9-5ZM3 8l9 5l9-5M12 13v8', shelf: 'M3 3v18M21 3v18M3 11h18M3 19h18M7 11V6h4v5M14 11V5h4v6M7 19v-5h5v5', bag: 'M5 8h14l1 13H4ZM8.500 8V6.500a3.500 3.500 0 0 1 7 0V8', brush: 'M20 3L10 13M8 13c-3 0-3 3-3 4s-1 2-3 2c2 2 8 2 9-2c.5-2-1-4-3-4Z', truck: 'M2 6h12v11H2ZM14 10h4l4 4v3h-8M6 20a2 2 0 1 0 0-4a2 2 0 0 0 0 4M17.500 20a2 2 0 1 0 0-4a2 2 0 0 0 0 4', sword: 'M20 3l-9 11M20 3l-5 .5L6.500 13L10 16.500L19.500 8ZM5 12l7 7M7.500 15.500L3 20', note: 'M5 3h14v18l-3.500-2L12 21l-3.500-2L5 21ZM9 8h6M9 12h6', cal: 'M4 6h16v15H4ZM4 10h16M8 3v4M16 3v4M9 15h2M14 15h2', shop: 'M4 10v11h16V10M2.500 9L5 3h14l2.500 6c-1.500 2.500-4 2.500-4.750 0c-1.500 2.500-3.500 2.500-4.750 0c-1.500 2.500-3.500 2.500-4.750 0c-1 2.500-3.500 2.500-4.750 0ZM10 21v-6h4v6', book: 'M4 4h6a2 2 0 0 1 2 2v15a2 2 0 0 0-2-2H4ZM20 4h-6a2 2 0 0 0-2 2v15a2 2 0 0 1 2-2h6Z', menu: 'M4 6h16M4 12h16M4 18h16', x: 'M5 5l14 14M19 5L5 19', gear: 'M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100', save: 'M4 4h13l3 3v13H4ZM8 4v5h8V4M7 20v-6h10v6', play: 'M7 4l13 8l-13 8Z', fast: 'M3 5l9 7l-9 7ZM12 5l9 7l-9 7Z', shield: 'M12 3l8 3v6c0 5-4 8-8 9c-4-1-8-4-8-9V6Z', swap: 'M4 8h14l-4-4M20 16H6l4 4', bolt: 'M13 2L4 14h7l-1 8l10-13h-7Z', plus: 'M12 5v14M5 12h14', dice: 'M4 4h16v16H4ZM8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01', cup: 'M7 4h10v6a5 5 0 0 1-10 0ZM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 15v4M8 21h8', help: 'M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 18h.01', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
};
export const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
export const em = el => `<span class="em" style="background:${ELEMENTS[el].c}" title="${ELEMENTS[el].n}"><svg viewBox="0 0 24 24" ${el === 'angin' ? 'fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"' : 'fill="#fff"'}><path d="${EICON[el]}"/></svg></span>`;
export const tierTag = t => `<span class="tagx" style="background:${TIERS[t].c}">${TIERS[t].n}</span>`;

// ---------- Gambar ----------
const DRAW = {
  card: k => picture('card:' + k, 300, 420, x => drawCard(x, k)), pack: k => picture('pack:' + k, 200, 280, x => drawPack(x, k), 1.5), npc: k => picture('npc:' + k, 160, 160, x => { const p = PEOPLE.find(p => p.n === k) || PEOPLE[0]; drawPerson(x, p.l, 0, TYPES[p.t].size); }, 1.5),
  sil: k => picture('sil:' + k, 150, 210, x => { x.fillStyle = '#2b4a4b'; x.fillRect(0, 0, 150, 210); const c = document.createElement('canvas'); c.width = 360; c.height = 280; const y = c.getContext('2d'); drawStandee(y, defOf(k + '~n')); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#173234'; y.fillRect(0, 0, 360, 280); x.drawImage(c, 2, 48, 146, 114); }),
  body: k => { const [b, a, c, d] = k.split('|'); return picture('body:' + k, 180, 140, x => { x.scale(0.5, 0.5); drawStandee(x, { body: b, look: { c: [a, c, d], eye: 'bulat', acc: 'none' } }); }); },
};
let jobs = [], busy = false;
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); jobs.push(e.target); pump(); } }, { rootMargin: '200px' }) : null;
function pump() { if (busy) return; busy = true; requestAnimationFrame(function go() { const t0 = performance.now(); while (jobs.length && performance.now() - t0 < 12) { const el = jobs.shift(); if (el.isConnected) fill(el); } if (jobs.length) requestAnimationFrame(go); else busy = false; }); }
function fill(el) { const d = el.dataset.pic, i = d.indexOf(':'); el.src = DRAW[d.slice(0, i)](d.slice(i + 1)); delete el.dataset.pic; }
export function hydrate(root) { root.querySelectorAll('img[data-pic]').forEach(e => { if (io) io.observe(e); else { jobs.push(e); pump(); } }); }
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
export const pic = (p, cls = 'pic', alt = '') => `<img class="${cls}" src="${BLANK}" data-pic="${esc(p)}" alt="${esc(alt)}">`;
export const cardPic = key => `<span class="${parseKey(key).fin === 'n' ? '' : 'foil'}" style="margin:0;display:block;overflow:visible">${pic('card:' + key, 'pic', cardName(key))}</span>`;
export function cardBtn(key, act, o = {}) { return `<button class="cd ${o.cls || ''}" data-a="${act}" ${o.off ? 'disabled' : ''}>${cardPic(key)}${o.q ? `<span class="q" style="margin:0;overflow:visible">${o.q}</span>` : ''}${o.new ? '<span class="new" style="margin:0">Baru</span>' : ''}<span>${esc(cardName(key))}</span>${o.sub ? `<b>${o.sub}</b>` : ''}</button>`; }

// ---------- Notifikasi ----------
export function toast(html, kind = '') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = html; const T = $('#toasts'); T.prepend(t); while (T.children.length > 4) T.lastChild.remove(); setTimeout(() => t.remove(), 4200);
}

// ---------- Panel ----------
export const PANELS = {}; let cur = null;
export const actions = {}; // aksi global: data-a="nama:arg"
export const current = () => cur;
export function openPanel(id, arg) {
  if (!PANELS[id]) return; play('tap'); if (cur && cur.id !== id) PANELS[cur.id].close?.(); cur = { id, arg, tab: PANELS[id].tab || null }; G.panel = true; $('#panel').hidden = false; renderPanel(true); bus.emit('panel', id);
}
export function closePanel(silent) { if (!cur) return; PANELS[cur.id].close?.(); const id = cur.id; cur = null; $('#panel').hidden = true; $('#panel').innerHTML = ''; G.panel = !$('#modal').hidden; if (!silent) play('back'); bus.emit('panelclose', id); }
export function setTab(t) { cur.tab = t; renderPanel(true); }
export function renderPanel(top) {
  if (!cur) return; const p = PANELS[cur.id], el = $('#panel'), old = el.querySelector('.body')?.scrollTop || 0;
  el.innerHTML = `<section class="sheet" role="dialog" aria-label="${p.title}"><header><h2>${p.title}</h2>${p.tabs ? `<div class="tabs">${p.tabs().map(([k, n]) => `<button data-a="tab:${k}" aria-pressed="${cur.tab === k}">${n}</button>`).join('')}</div>` : ''}<span class="sp"></span>${G.playing ? `<span class="cash">${rp(G.s.money)}</span>` : ''}<button class="x" data-a="close" aria-label="Tutup">${ic('x')}</button></header><div class="body">${p.html(cur.arg, cur.tab)}</div></section>`;
  const b = el.querySelector('.body'); p.after?.(b, cur.arg, cur.tab); hydrate(el); if (!top) b.scrollTop = old;
}

// ---------- Modal ----------
let modalH = null, modalClose = null; const stack = [];
export function modal(html, h = {}, o = {}) {
  if (modalH && !$('#modal').hidden && o.stack) stack.push([$('#modal').innerHTML, modalH, modalClose]);
  const m = $('#modal'); m.hidden = false; m.className = o.lite ? 'lite' : ''; m.innerHTML = `<div class="box ${o.w ? 'w' : ''}" role="dialog">${html}</div>`; modalH = h; modalClose = o.onClose || null; G.panel = true; hydrate(m); return m.firstChild;
}
export function closeModal() { const m = $('#modal'), f = modalClose; if (stack.length) { const [a, b, c] = stack.pop(); m.innerHTML = a; modalH = b; modalClose = c; hydrate(m); return; } m.hidden = true; m.innerHTML = ''; modalH = modalClose = null; G.panel = !!cur; f?.(); }
export const modalOpen = () => !$('#modal').hidden;
export function confirmBox(title, text, yes, cb, danger) { modal(`<h2>${title}</h2><p>${text}</p><div class="row e"><button class="b" data-a="_no">Batal</button><button class="b ${danger ? 'p' : 't'}" data-a="_yes">${yes}</button></div>`, { _no: closeModal, _yes: () => { closeModal(); cb(); } }, { stack: true }); }

export function wire() {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [n, ...a] = b.dataset.a.split(':');
    if (b.closest('#modal') && modalH?.[n]) { if (n !== '_no') play('tap'); return modalH[n](...a, b); }
    if (b.closest('#panel') && cur && PANELS[cur.id].on?.[n]) { play('tap'); return PANELS[cur.id].on[n](...a, b); }
    if (n === 'close') return closePanel(); if (n === 'tab') { play('tap'); return setTab(a[0]); } if (n === 'mclose') { play('back'); return closeModal(); }
    if (actions[n]) { play('tap'); actions[n](...a, b); }
  });
  document.addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && e.key !== 'Escape') return; if (e.key === 'Escape') { if (modalOpen()) { if ($('#modal [data-a="mclose"],#modal [data-a="_no"]')) closeModal(); } else if (cur) closePanel(); else if (G.playing && !G.duel) openPanel('jeda'); } const k = { 1: 'rak', 2: 'stok', 3: 'bengkel', 4: 'pemasok', 5: 'duel', 6: 'pesanan', 7: 'acara', 8: 'toko', 9: 'koleksi' }[e.key]; if (k && G.playing && !G.duel && !modalOpen()) openPanel(k); if (e.key === ' ' && G.playing && !cur && !modalOpen() && !G.duel) { e.preventDefault(); actions.serve(); } });
}

// ---------- HUD ----------
const DOCK = [['rak', 'Rak', 'shelf'], ['stok', 'Stok', 'bag'], ['bengkel', 'Bengkel', 'brush'], ['pemasok', 'Pemasok', 'truck'], ['duel', 'Duel', 'sword'], ['pesanan', 'Pesanan', 'note'], ['acara', 'Acara', 'cal'], ['toko', 'Toko', 'shop'], ['koleksi', 'Koleksi', 'book']];
export function buildHud() {
  $('#hud').innerHTML = `<div class="top"><div class="chip m" title="Uang">${ic('coin')}<b id="h-m"></b></div><div class="chip" title="Hari dan jam"><span id="h-ph"></span><span><b id="h-t"></b><small id="h-d"></small></span></div><div class="chip rep" title="Reputasi">${ic('star')}<span><small id="h-r"></small><div class="bar"><i id="h-rb"></i></div></span></div><div class="chip" title="Pelanggan di dalam toko">${ic('people')}<b id="h-c"></b></div><div class="chip" title="Stok di rak">${ic('box')}<b id="h-s"></b></div><span class="sp"></span><button class="chip q" data-a="speed" id="h-sp" aria-label="Kecepatan waktu"></button><button class="chip q" data-a="panel:jeda" aria-label="Menu">${ic('menu')}</button></div>
  <div class="mid" id="h-mid"></div><nav class="dock">${DOCK.map(([id, n, i]) => `<button data-a="panel:${id}">${ic(i)}${n}<span class="dot" id="dot-${id}" hidden></span></button>`).join('')}</nav>`;
  midKey = '';
}
let midKey = '';
const put = (id, v) => { const e = document.getElementById(id); if (e && e.dataset.v !== String(v)) { e.dataset.v = v; e.innerHTML = v; } };
const dot = (id, v) => { const e = document.getElementById('dot-' + id); if (!e) return; e.hidden = !v; if (v) e.textContent = v; };
export function updateHud() {
  const s = G.s; if (!s || $('#hud').hidden) return; const p = phase(s.min), l = repLevel(), a = REP[l - 1], z = REP[l] ?? a + 1;
  put('h-m', Math.abs(s.money) >= 1e7 ? rpShort(s.money) : rp(s.money)); put('h-t', clock(s.min)); put('h-d', `Hari ${s.day}, ${dayName(s.day)}`); put('h-ph', ic(p === 'malam' ? 'moon' : 'sun')); put('h-r', `${REP_NAMES[l - 1]} (${Math.floor(s.rep)})`); document.getElementById('h-rb').style.width = (REP[l] ? (s.rep - a) / (z - a) * 100 : 100) + '%';
  put('h-c', NPC.list.length); put('h-s', stockCount()); put('h-sp', `<b>${s.speed}x</b>`);
  dot('pesanan', s.orders.length); dot('acara', canJoin() ? '!' : 0); dot('rak', s.shelf.every(x => !x) ? '!' : 0);
  const c = atCounter(), key = c ? 'c' + c.id : s.open ? 'o' : isClosing() ? 'x' : 'b' + (s.min > 480);
  if (key !== midKey) { midKey = key; $('#h-mid').innerHTML = c ? `<button class="b p" id="serve" data-a="serve">${ic('people')} Layani ${esc(c.name)}</button>` : !s.open && !isClosing() ? `<button class="b p" id="open" data-a="open">${ic('shop')} ${s.min > 480 ? 'Buka lagi' : 'Buka toko'}</button>` : ''; }
}
const bubs = new Map();
export function updateLabels() {
  const L = $('#labels'), live = new Set(); const front = atCounter();
  if (W.ok && G.playing && !G.duel) for (const c of NPC.list) {
    const say = c.sayT > 0 ? c.say : '', serve = c === front, key = serve ? 'S' + c.kind : say; if (!key) continue; live.add(c.id); let b = bubs.get(c.id);
    if (!b) { b = document.createElement('div'); b.className = 'bub'; L.append(b); bubs.set(c.id, b); }
    if (b.dataset.k !== key) { b.dataset.k = key; b.innerHTML = serve ? `<button data-a="serve" tabindex="-1">${{ buy: 'Mau bayar', seek: 'Cari kartu', sell: 'Jual kartu', order: 'Pesan khusus', duel: 'Tantangan duel' }[c.kind]}<i><b></b></i></button>` : `<span class="say">${esc(say)}</span>`; }
    if (serve) b.querySelector('i b').style.width = Math.max(0, c.pat / c.pat0 * 100) + '%'; const [x, y, v] = project(c.x, 2.05 * c.size + 0.05, c.z); b.style.transform = `translate(${x.toFixed(1)}px,${Math.max(96, y).toFixed(1)}px)`; b.style.display = v ? '' : 'none';
  }
  for (const [id, b] of bubs) if (!live.has(id)) { b.remove(); bubs.delete(id); }
  document.body.classList.toggle('fx', CFG.fx === 'penuh'); document.body.classList.toggle('inpanel', !!cur || modalOpen());
}
export { rp, rpShort, PACKS, makeKey, FINISH, phase, PHASE_N, eventOf, drawArt, queue };
