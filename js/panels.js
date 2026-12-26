// Semua panel permainan: rak, stok, bengkel, pemasok, duel, pesanan, acara, toko, koleksi, jeda.
import { G, bus, clamp } from './state.js';
import { ELEMENTS, EKEYS, TIERS, FINISH, FLAWS, CHARACTERS, PACKS, PACK_SIZE, BODIES, ACCS, EYES, PATTERNS, STAT_LIM, describeFx, statsOf, statCost, defOf, getDef, makeKey, parseKey, cardName, designAppeal, powerOf } from './cards.js';
import { rp, rpShort, marketPrice, packCost, packMarket, priceOf, nice, repLevel, REP_NAMES, REP, UPGRADES, upCost, buyUpgrade, dailyCost, MATS, PRINT, canPay } from './economy.js';
import * as Inv from './inventory.js';
import { demand, wantText, matches, deliver } from './npc.js';
import { spend, clock } from './time.js';
import * as Ev from './events.js';
import { drawCard, clearCache, mix } from './art.js';
import { PANELS, renderPanel, openPanel, closePanel, modal, closeModal, confirmBox, toast, cardBtn, cardPic, pic, esc, ic, em, tierTag, $, hydrate, current } from './ui.js';
import { play } from './audio.js';
import { startDuel, startTournament } from './duel-ui.js';
import { CFG } from './storage.js';

const lure = p => p > 0.4 ? ['Banyak peminat', 'var(--good)'] : p > 0.15 ? ['Peminat sedang', '#8a6a12'] : p > 0.03 ? ['Sedikit peminat', '#a5571c'] : ['Hampir tak ada', 'var(--bad)'];
const ratio = (price, mk) => { const r = price / mk; return `<span style="color:${r > 1.22 ? 'var(--bad)' : r > 1.08 ? '#8a6a12' : 'var(--good)'}">${Math.round(r * 100)}% pasar</span>`; };

// ---------- Detail kartu ----------
export function showCard(key) {
  const d = defOf(key), st = statsOf(key), n = G.s ? Inv.count(key) : 0, live = G.playing, u = d.ab;
  const bar = (k, v, m) => `<div class="stat">${k}<i><b style="width:${v / m * 100}%"></b></i><span>${v}</span></div>`;
  modal(`<div class="dtl">${cardPic(key)}<div><h2>${esc(cardName(key))}</h2><p class="mut">${esc(d.title)}. ${esc(d.lore)}</p><div class="row" style="margin:8px 0">${em(d.el)} ${ELEMENTS[d.el].n} ${tierTag(d.tier)}</div>${bar('HP', st.hp, 180)}${bar('ATK', st.atk, 60)}${bar('DEF', st.def, 60)}${bar('SPD', st.spd, 50)}
  <p style="margin-top:8px"><b>${esc(u.n)}</b> (${u.cost} energi). ${describeFx(u.fx)}</p><p style="margin-top:6px"><b>Lemah terhadap ${ELEMENTS[d.weak].n}</b>, menerima kerusakan 1,5 kali.</p><p><b>${FLAWS[d.flaw][0]}.</b> ${FLAWS[d.flaw][1]}</p>
  ${live ? `<p style="margin-top:8px">Harga pasar <b>${rp(marketPrice(key))}</b>. Kamu punya ${n}.</p>` : ''}</div></div>
  <div class="row e">${live && n ? `<button class="b s" data-a="bulk">Jual cepat ${rp(nice(marketPrice(key) * 0.5))}</button><button class="b s" data-a="deck">Masukkan dek</button><button class="b s t" data-a="shelf">Pajang di rak</button>` : ''}<button class="b s" data-a="mclose">Tutup</button></div>`, {
    bulk: () => { const go = () => { const p = Inv.sellBulk(key); toast(`Terjual ke pengepul <b>${rp(p)}</b>`, 'plus'); closeModal(); renderPanel(); }; if (d.tier > 1 || parseKey(key).fin !== 'n') confirmBox('Jual cepat?', `Pengepul hanya membayar setengah harga pasar untuk ${esc(cardName(key))}.`, 'Jual', go, 1); else go(); },
    deck: () => { const D = G.s.deck; if (D.includes(key)) toast('Kartu ini sudah ada di dek.'); else { const i = D.findIndex(k => !k || !Inv.count(k)); if (i >= 0) { D[i] = key; toast('Masuk dek.'); } else { closeModal(); pickSlot(key); return; } } closeModal(); renderPanel(); },
    shelf: () => { closeModal(); const i = G.s.shelf.findIndex(x => !x); if (i < 0) return toast('Rak penuh. Tarik satu barang dulu atau tambah rak di Toko.', 'bad'); priceEditor(i, 'card', key); },
  }, { w: 1, stack: true });
}
function pickSlot(key) { modal(`<h2>Ganti kartu yang mana?</h2><div class="grid">${G.s.deck.map((k, i) => cardBtn(k, 'r:' + i)).join('')}</div><div class="row e"><button class="b" data-a="mclose">Batal</button></div>`, { r: i => { G.s.deck[i] = key; closeModal(); renderPanel(); } }); }

// ---------- Rak ----------
export function priceEditor(i, kind, key) {
  const cur = G.s.shelf[i], edit = cur && cur.key === key && cur.kind === kind, mk = priceOf({ kind, key }), have = kind === 'card' ? Inv.count(key) : G.s.packs[key] || 0, max = edit ? cur.qty : Math.min(have, Inv.SLOT_CAP[kind]); let price = edit ? cur.price : mk, qty = max;
  const lo = Math.round(mk * 0.5), hi = Math.round(mk * 2);
  const box = modal(`<h2>${esc(kind === 'pack' ? PACKS[key].n : cardName(key))}</h2><div class="dtl" style="grid-template-columns:minmax(90px,150px) minmax(0,1fr)">${kind === 'pack' ? pic('pack:' + key, 'pic') : cardPic(key)}<div>
    <p>Harga pasar ${rp(mk)}</p><p style="font:400 30px/1.2 var(--d)" id="pe-p"></p><p id="pe-i" style="min-height:42px"></p><input type="range" id="pe-r" min="0" max="100" value="50" aria-label="Harga"><div class="row"><button class="b s" data-a="m:0.9">-10%</button><button class="b s" data-a="m:1">Harga pasar</button><button class="b s" data-a="m:1.1">+10%</button></div>
    ${edit ? `<p style="margin-top:10px">${qty} buah di petak ini.</p>` : `<label class="f" style="margin-top:12px"><span>Jumlah <b id="pe-q"></b></span><input type="range" id="pe-n" min="1" max="${max}" value="${max}" ${max < 2 ? 'disabled' : ''}></label>`}</div></div>
    <div class="row e">${edit ? '<button class="b" data-a="pull">Tarik ke stok</button>' : '<button class="b" data-a="mclose">Batal</button>'}<button class="b p" id="pajang" data-a="ok">${edit ? 'Simpan harga' : 'Pajang'}</button></div>`, {
    m: x => { price = nice(mk * +x); show(1); }, pull: () => { Inv.clearSlot(i); closeModal(); renderPanel(); },
    ok: () => { if (edit) Inv.setPrice(i, price); else { Inv.placeOnShelf(i, kind, key, qty, price); bus.emit('placed', i); } play('coin'); closeModal(); if (current()?.id !== 'rak') openPanel('rak'); else renderPanel(); } }, { w: 1 });
  const show = sync => { box.querySelector('#pe-p').textContent = rp(price); const [t, c] = lure(demand(kind, key, price) * (price / mk > 1.45 ? 0 : price / mk > 1.2 ? 0.35 : 1)); box.querySelector('#pe-i').innerHTML = `${ratio(price, mk)}. <b style="color:${c}">${t}</b> pada harga ini.`; if (sync) box.querySelector('#pe-r').value = price < mk ? (price - lo) / (mk - lo) * 50 : 50 + (price - mk) / (hi - mk) * 50; const q = box.querySelector('#pe-q'); if (q) q.textContent = qty + ' dari ' + have; };
  box.querySelector('#pe-r').oninput = e => { const v = +e.target.value; price = nice(v < 50 ? lo + (mk - lo) * v / 50 : mk + (hi - mk) * (v - 50) / 50); show(); }; const n = box.querySelector('#pe-n'); if (n) n.oninput = e => { qty = +e.target.value; show(); }; show(1);
}
function pickItem(i) {
  const s = G.s, cards = Inv.cardKeys().sort((a, b) => (defOf(b).custom ? 1 : 0) - (defOf(a).custom ? 1 : 0) || marketPrice(b) - marketPrice(a)), packs = Object.keys(s.packs);
  modal(`<h2>Pajang apa di petak ini?</h2>${cards.length + packs.length ? `<div class="grid">${packs.map(p => `<button class="cd" data-a="p:${p}">${pic('pack:' + p, 'pic')}<span class="q" style="margin:0">${s.packs[p]}</span><span>${PACKS[p].n}</span><b>${rpShort(packMarket(p))}</b></button>`).join('')}${cards.map(k => cardBtn(k, 'c:' + k, { q: Inv.count(k), sub: rpShort(marketPrice(k)), new: defOf(k).custom && s.tut >= 0 })).join('')}</div>` : '<p>Stokmu kosong. Beli paket di Pemasok atau cetak kartu di Bengkel.</p>'}<div class="row e"><button class="b" data-a="mclose">Batal</button></div>`, { p: k => { closeModal(); priceEditor(i, 'pack', k); }, c: k => { closeModal(); priceEditor(i, 'card', k); } }, { w: 1 });
}
PANELS.rak = {
  title: 'Rak pajangan',
  html() {
    const s = G.s, R = Math.ceil(s.shelf.length / 6); let h = `<div class="bar2"><button class="b t" data-a="auto">Isi otomatis</button><button class="b" data-a="level">Samakan ke harga pasar</button><span class="mut">Harga di atas 120% pasar sering ditolak pelanggan.</span></div>`;
    for (let r = 0; r < R; r++) h += `<h3>Rak ${'ABCD'[r]}</h3><div class="rack">${s.shelf.slice(r * 6, r * 6 + 6).map((x, j) => { const i = r * 6 + j; if (!x) return `<button class="slot e" data-a="slot:${i}">${ic('plus')}Petak kosong</button>`; return `<button class="slot" data-a="slot:${i}">${pic(x.kind + ':' + x.key, '')}<span>${esc(Inv.itemName(x))}, ${x.qty} buah</span><b>${rp(x.price)}</b>${ratio(x.price, priceOf(x))}</button>`; }).join('')}</div>`; return h;
  },
  on: { slot: i => { const x = G.s.shelf[i]; if (x) priceEditor(+i, x.kind, x.key); else pickItem(+i); }, auto: () => { const n = Inv.autoFill(); toast(n ? `${n} barang dipajang dengan harga pasar.` : 'Tidak ada stok yang bisa dipajang. Kartu dek tidak ikut dijual.'); if (n) bus.emit('placed', 0); renderPanel(); }, level: () => { G.s.shelf.forEach((x, i) => x && Inv.setPrice(i, priceOf(x))); toast('Semua harga mengikuti pasar.'); renderPanel(); } },
};

// ---------- Stok ----------
const F = { el: '', tier: '', sort: 'nilai' };
const filterBar = (extra = '') => `<div class="bar2"><select id="f-el" aria-label="Elemen" style="width:auto"><option value="">Semua elemen</option>${EKEYS.map(e => `<option value="${e}" ${F.el === e ? 'selected' : ''}>${ELEMENTS[e].n}</option>`).join('')}</select><select id="f-tier" aria-label="Tier" style="width:auto"><option value="">Semua tier</option>${TIERS.map((t, i) => `<option value="${i}" ${F.tier === String(i) ? 'selected' : ''}>${t.n}</option>`).join('')}</select>${extra}</div>`;
const bindF = b => { for (const [id, k] of [['#f-el', 'el'], ['#f-tier', 'tier'], ['#f-sort', 'sort']]) { const e = b.querySelector(id); if (e) e.onchange = () => { F[k] = e.value; renderPanel(true); }; } };
const pass = d => (!F.el || d.el === F.el) && (F.tier === '' || d.tier === +F.tier);
PANELS.stok = {
  title: 'Stok', tab: 'kartu', tabs: () => [['kartu', 'Kartu'], ['paket', 'Paket'], ['bahan', 'Bahan']],
  html(_, t) {
    const s = G.s;
    if (t === 'paket') { const k = Object.keys(s.packs); return k.length ? `<div class="packs">${k.map(p => `<div class="pk">${pic('pack:' + p, '')}<div class="tx"><h3>${PACKS[p].n}</h3><p>Punya ${s.packs[p]}. Harga jual segel sekitar ${rp(packMarket(p))}.</p><button class="b p buka" data-a="open:${p}">Buka paket</button><button class="b" data-a="sell:${p}">Pajang bersegel</button></div></div>`).join('')}</div>` : '<p>Belum ada paket. Beli di Pemasok.</p><p style="margin-top:12px"><button class="b t" data-a="go">Ke Pemasok</button></p>'; }
    if (t === 'bahan') return Object.entries(MATS).map(([m, [n, c]]) => `<div class="it"><div class="tx"><h3>${n}</h3><p class="mut">${rp(c)} per lembar</p></div><b style="font:400 24px var(--d)">${s.mats[m]}</b></div>`).join('') + '<button class="b t" data-a="mat">Beli bahan</button>';
    const all = Inv.cardKeys().filter(k => pass(defOf(k))), so = { nilai: (a, b) => marketPrice(b) - marketPrice(a), kuat: (a, b) => powerOf(b) - powerOf(a), jumlah: (a, b) => Inv.count(b) - Inv.count(a) }[F.sort];
    return filterBar(`<select id="f-sort" aria-label="Urutan" style="width:auto">${[['nilai', 'Paling mahal'], ['kuat', 'Paling kuat'], ['jumlah', 'Paling banyak']].map(([k, n]) => `<option value="${k}" ${F.sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="b s" data-a="dup">Jual kartu ganda ke pengepul</button>`) + (all.length ? `<div class="grid">${all.sort(so).map(k => cardBtn(k, 'card:' + k, { q: Inv.count(k), sub: rpShort(marketPrice(k)) })).join('')}</div>` : '<p>Tidak ada kartu yang cocok.</p>');
  },
  after: bindF,
  on: { card: k => showCard(k), open: p => openPackUi(p), sell: p => { const i = G.s.shelf.findIndex(x => !x); if (i < 0) return toast('Rak penuh.', 'bad'); priceEditor(i, 'pack', p); }, go: () => openPanel('pemasok'), mat: () => { openPanel('pemasok'); current().tab = 'bahan'; renderPanel(true); },
    dup: () => { const L = Inv.cardKeys().filter(k => Inv.count(k) > 2 && !defOf(k).custom && defOf(k).tier < 2); const v = L.reduce((a, k) => a + nice(marketPrice(k) * 0.5) * (Inv.count(k) - 2), 0); if (!v) return toast('Belum ada kartu Umum atau Langka yang lebih dari dua.'); confirmBox('Jual kartu ganda?', `Sisakan dua lembar tiap kartu Umum dan Langka, sisanya dijual ke pengepul seharga ${rp(v)}.`, 'Jual semua', () => { L.forEach(k => Inv.sellBulk(k, Inv.count(k) - 2)); renderPanel(); }); } },
};

// ---------- Buka paket ----------
export function openPackUi(pid) {
  const box = modal(`<h2 style="text-align:center">${PACKS[pid].n}</h2><button data-a="rip" id="rip" style="display:block;width:100%" aria-label="Sobek paket">${pic('pack:' + pid, 'pkbig')}</button><p style="text-align:center;margin-top:10px">Ketuk paket untuk menyobeknya</p><div class="row e"><button class="b" data-a="mclose">Nanti saja</button></div>`, {
    rip: () => {
      const got = Inv.openPack(pid); if (!got) return closeModal(); play('rip'); const left = G.s.packs[pid] || 0; let opened = 0;
      const b = modal(`<div class="open5">${got.map((g, i) => `<button class="fl t${defOf(g.key).tier}" style="--gl:${TIERS[defOf(g.key).tier].c}" data-a="f:${i}" aria-label="Balik kartu ${i + 1}"><span class="bk">A</span><span class="fr">${cardPic(g.key)}</span></button>`).join('')}</div><div class="vals">${got.map((_, i) => `<div id="v${i}"></div>`).join('')}</div><div class="row e" style="justify-content:center" id="pkend"><button class="b p" data-a="all">Balik semua</button></div>`, {
        f: i => flip(+i), all: () => got.forEach((_, i) => setTimeout(() => flip(i), CFG.fx === 'mati' ? 0 : i * 230)), again: () => { closeModal(); openPackUi(pid); }, done: () => { closeModal(); renderPanel(); },
        buy: () => { closeModal(); if (Inv.buyPack(pid, 1)) openPackUi(pid); else { toast('Uang tidak cukup.', 'bad'); renderPanel(); } },
      }, { w: 1, onClose: () => { if (current()) renderPanel(); } });
      const flip = i => { const e = b.querySelectorAll('.fl')[i]; if (!e || e.classList.contains('on')) return; e.classList.add('on'); const g = got[i], d = defOf(g.key); play(d.tier > 1 || parseKey(g.key).fin === 'h' ? 'rare' : 'flip'); b.querySelector('#v' + i).innerHTML = `${g.fresh ? '<b class="r">Baru! </b>' : ''}${rpShort(marketPrice(g.key))}`; if (++opened === PACK_SIZE) { const v = got.reduce((a, x) => a + marketPrice(x.key), 0); b.querySelector('#pkend').innerHTML = `<span>Nilai isi <b>${rp(v)}</b></span>${left ? `<button class="b t" data-a="again">Buka lagi (${left})</button>` : `<button class="b" data-a="buy" ${canPay(packCost(pid)) ? '' : 'disabled'}>Beli lagi ${rpShort(packCost(pid))}</button>`}<button class="b p" id="pkdone" data-a="done">Simpan ke stok</button>`; bus.emit('packdone'); } };
    },
  }, { w: 1 }); return box;
}

// ---------- Bengkel ----------
const COLS = [['#e2542c', '#ffd68a', '#4a1c14'], ['#2f97cf', '#d5f4ff', '#14405e'], ['#5d9e3e', '#e4f3b0', '#264f20'], ['#f2c21a', '#fff6c2', '#4a3510'], ['#a3846a', '#f0dfc8', '#3e2f24'], ['#35b3a4', '#e2fff6', '#155a54'], ['#7a4fb0', '#ecd8ff', '#2c1848'], ['#f08aa8', '#fff0f4', '#7a2f4a'], ['#3a3f52', '#ff8a5a', '#14161f'], ['#f4f1ea', '#9fb7c4', '#46545c']];
const fresh = () => ({ name: '', el: 'api', tier: 0, body: 'dragon', col: 0, eye: 'bulat', acc: 'crown', hp: 90, atk: 30, def: 23, spd: 23, pattern: 'hantam', abName: '', weak: 'air', flaw: 'ceroboh', fin: 'n', n: 5 });
let D = fresh();
const left = () => Math.round(TIERS[D.tier].budget - statCost(D));
const asDef = () => ({ ...D, id: 'draf', name: D.name.trim() || 'Tanpa Nama', look: { c: COLS[D.col], eye: D.eye, acc: D.acc }, ab: { n: D.abName.trim() || PATTERNS[D.pattern][0], cost: PATTERNS[D.pattern][1], fx: PATTERNS[D.pattern][2] }, custom: 1, preview: 1 });
const seg = (k, list) => `<div class="seg">${list.map(([v, n, off]) => `<button data-a="set:${k}:${v}" aria-pressed="${String(D[k]) === String(v)}" ${off ? 'disabled' : ''}>${n}</button>`).join('')}</div>`;
const fitStats = () => { const B = TIERS[D.tier].budget; D.hp = Math.round(B * 0.8); D.atk = Math.round(B * 0.27); D.def = Math.round(B * 0.2); D.spd = Math.floor(B - D.hp / 2.5 - D.atk - D.def); };
function costHtml() {
  const p = PRINT[D.tier], c = Inv.printCost(D.tier, D.n, D.fin), s = G.s, q = designAppeal(asDef()), val = nice(TIERS[D.tier].base * q.q * FINISH[D.fin].mul * s.trend[D.el]), L = (n, a, b) => `<span class="${a > b ? 'r' : ''}">${n} ${a}/${b}</span>`;
  const why = !D.name.trim() ? 'Beri nama kartumu dulu.' : left() < 0 ? 'Poin statistik melebihi batas.' : !canPay(p.design) ? 'Uang untuk biaya rancang kurang.' : !Inv.hasMats(c) ? 'Bahan kurang. Beli di Pemasok, tab Bahan.' : '';
  return `<div class="row" style="gap:14px"><span>Biaya rancang <b class="${canPay(p.design) ? '' : 'r'}">${rp(p.design)}</b></span>${L('Kertas', c.paper, s.mats.paper)}${L('Tinta', c.ink, s.mats.ink)}${c.foil ? L('Foil', c.foil, s.mats.foil) : ''}</div><p style="margin-top:6px">Perkiraan harga pasar <b>${rp(val)}</b> per lembar. ${q.why.join('. ')}.</p><div class="row" style="margin-top:10px"><button class="b p" id="cetak" data-a="make" ${why ? 'disabled' : ''}>${ic('brush')} Cetak ${D.n} kartu</button><span class="r">${why}</span></div>`;
}
PANELS.bengkel = {
  title: 'Bengkel kartu', tab: 'baru', tabs: () => [['baru', 'Kartu baru'], ['karya', 'Karyaku']],
  html(_, t) {
    const s = G.s;
    if (t === 'karya') return s.customs.length ? s.customs.map(c => { const mx = PRINT[c.tier].max - c.printed; return `<div class="it"><div style="width:74px">${cardPic(makeKey(c.id))}</div><div class="tx"><h3>${esc(c.name)}</h3><p class="mut">${ELEMENTS[c.el].n}, ${TIERS[c.tier].n}. Tercetak ${c.printed} dari ${PRINT[c.tier].max}. Harga pasar ${rp(marketPrice(makeKey(c.id)))}.</p></div><button class="b s" data-a="see:${c.id}">Lihat</button>${mx ? `<button class="b s t" data-a="re:${c.id}">Cetak ulang</button>` : '<span class="mut">Edisi habis</span>'}</div>`; }).join('') : '<p>Kamu belum merancang kartu. Buat yang pertama di tab Kartu baru.</p>';
    const mxT = s.up.bengkel, rg = (k, n) => `<label class="f"><span>${n} <b id="v-${k}">${D[k]}</b></span><input type="range" data-st="${k}" min="${STAT_LIM[k][0]}" max="${STAT_LIM[k][1]}" value="${D[k]}"></label>`;
    return `<div class="two"><div class="stick"><canvas class="pv" id="pv" width="600" height="840"></canvas></div><div>
      <label class="f"><span>Nama karakter</span><div class="row" style="flex-wrap:nowrap"><input type="text" id="d-name" maxlength="16" value="${esc(D.name)}" placeholder="Contoh: Nagara"><button class="b s" data-a="rand" aria-label="Acak rancangan">${ic('dice')} Acak</button></div></label>
      <label class="f" style="margin-bottom:4px"><span>Wujud</span></label><div class="bodies" style="margin-bottom:14px">${Object.entries(BODIES).map(([b, n]) => `<button data-a="set:body:${b}" aria-pressed="${D.body === b}">${pic('body:' + b + '|' + COLS[D.col].join('|'), '')}${n}</button>`).join('')}</div>
      <label class="f" style="margin-bottom:4px"><span>Warna</span></label><div class="sw" style="margin-bottom:14px">${COLS.map((c, i) => `<button data-a="set:col:${i}" aria-pressed="${D.col === i}" aria-label="Warna ${i + 1}">${c.map(x => `<i style="background:${x}"></i>`).join('')}</button>`).join('')}</div>
      <label class="f"><span>Mata</span>${seg('eye', Object.entries(EYES))}</label><label class="f"><span>Hiasan</span>${seg('acc', Object.entries(ACCS))}</label>
      <label class="f"><span>Elemen</span>${seg('el', EKEYS.map(e => [e, em(e) + ELEMENTS[e].n]))}</label>
      <label class="f"><span>Tier ${mxT < 5 ? `<small class="mut">Tingkatkan mesin cetak di Toko untuk tier lebih tinggi</small>` : ''}</span>${seg('tier', TIERS.map((x, i) => [i, x.n, i >= mxT]))}</label>
      <div class="sum"><div class="row"><h3>Statistik</h3><span class="sp"></span><span>Sisa poin <b id="v-left" class="${left() < 0 ? 'r' : 'g'}">${left()}</b></span><button class="b s" data-a="fit">Seimbangkan</button></div>${rg('hp', 'HP')}${rg('atk', 'ATK')}${rg('def', 'DEF')}${rg('spd', 'SPD')}</div>
      <label class="f"><span>Kemampuan</span><select id="d-pat">${Object.entries(PATTERNS).map(([k, [n, c, fx, mn]]) => `<option value="${k}" ${D.pattern === k ? 'selected' : ''} ${mn > D.tier ? 'disabled' : ''}>${n} (${c} energi)${mn > D.tier ? ', tier ' + TIERS[mn].n : ''}</option>`).join('')}</select><small class="mut" id="v-pat">${describeFx(PATTERNS[D.pattern][2])}</small></label>
      <label class="f"><span>Nama kemampuan</span><input type="text" id="d-ab" maxlength="20" value="${esc(D.abName)}" placeholder="${PATTERNS[D.pattern][0]}"></label>
      <div class="row" style="align-items:flex-start"><label class="f" style="flex:1 1 170px"><span>Lemah terhadap</span><select id="d-weak">${EKEYS.filter(e => e !== D.el).map(e => `<option value="${e}" ${D.weak === e ? 'selected' : ''}>${ELEMENTS[e].n}</option>`).join('')}</select></label><label class="f" style="flex:1 1 170px"><span>Sifat lemah</span><select id="d-flaw">${Object.entries(FLAWS).map(([k, [n]]) => `<option value="${k}" ${D.flaw === k ? 'selected' : ''}>${n}</option>`).join('')}</select><small class="mut" id="v-flaw">${FLAWS[D.flaw][1]}</small></label></div>
      <label class="f"><span>Lapisan</span>${seg('fin', Object.entries(FINISH).map(([k, f]) => [k, f.n + (f.mul > 1 ? ` (nilai ${String(f.mul).replace('.', ',')}x)` : '')]))}</label>
      <label class="f"><span>Jumlah cetak <b id="v-n">${D.n}</b></span><input type="range" id="d-n" min="1" max="${PRINT[D.tier].max}" value="${D.n}"></label>
      <div class="sum" id="cost">${costHtml()}</div></div></div>`;
  },
  after(b, _, t) {
    if (t === 'karya') return; const cv = b.querySelector('#pv'); let raf = 0;
    const draw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const x = cv.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 300, 420); drawCard(x, null, asDef()); }); }, up = () => { draw(); b.querySelector('#cost').innerHTML = costHtml(); const l = b.querySelector('#v-left'); l.textContent = left(); l.className = left() < 0 ? 'r' : 'g'; };
    draw(); const q = s => b.querySelector(s); q('#d-name').oninput = e => { D.name = e.target.value; up(); }; q('#d-ab').oninput = e => { D.abName = e.target.value; draw(); };
    b.querySelectorAll('[data-st]').forEach(r => r.oninput = () => { D[r.dataset.st] = +r.value; q('#v-' + r.dataset.st).textContent = r.value; up(); });
    q('#d-pat').onchange = e => { D.pattern = e.target.value; q('#v-pat').textContent = describeFx(PATTERNS[D.pattern][2]); q('#d-ab').placeholder = PATTERNS[D.pattern][0]; draw(); }; q('#d-weak').onchange = e => { D.weak = e.target.value; draw(); }; q('#d-flaw').onchange = e => { D.flaw = e.target.value; q('#v-flaw').textContent = FLAWS[D.flaw][1]; }; q('#d-n').oninput = e => { D.n = +e.target.value; q('#v-n').textContent = D.n; up(); };
  },
  on: {
    set: (k, v) => { D[k] = k === 'tier' || k === 'col' ? +v : v; if (k === 'tier') { fitStats(); D.n = Math.min(D.n, PRINT[D.tier].max); if (PATTERNS[D.pattern][3] > D.tier) D.pattern = 'hantam'; } if (D.weak === D.el) D.weak = EKEYS[(EKEYS.indexOf(D.el) + 1) % 8]; renderPanel(); }, fit: () => { fitStats(); renderPanel(); },
    rand: () => { const p = a => a[Math.floor(Math.random() * a.length)]; D.body = p(Object.keys(BODIES)); D.col = Math.floor(Math.random() * COLS.length); D.eye = p(Object.keys(EYES)); D.acc = p(Object.keys(ACCS)); D.el = p(EKEYS); D.weak = p(EKEYS.filter(e => e !== D.el)); D.flaw = p(Object.keys(FLAWS)); D.pattern = p(Object.keys(PATTERNS).filter(k => PATTERNS[k][3] <= D.tier)); D.name = p(['Ba', 'Ki', 'Sa', 'Mu', 'Ra', 'Lo', 'Te', 'Wi', 'Ga', 'Nu']) + p(['ra', 'lu', 'ngi', 'ndo', 'mba', 'sti', 'yu', 'ro', 'ka']) + p(['ka', 'ra', 'to', 'ma', 'ng', 'sa', 'li', 'wan', 'ya']); fitStats(); const m = Math.round(Math.random() * 14 - 7); D.atk = clamp(D.atk + m, ...STAT_LIM.atk); D.spd = clamp(D.spd - m, ...STAT_LIM.spd); renderPanel(); },
    make: () => { const d = asDef(); delete d.preview; d.name = D.name.trim(); d.abName = D.abName.trim(); const def = Inv.createDesign(d, D.n, D.fin); if (!def) return toast('Cetak gagal. Periksa uang, bahan, dan tier mesin.', 'bad'); play('print'); spend(20 + D.n * 2); printed(def, D.n, D.fin); D = { ...fresh(), tier: D.tier }; fitStats(); },
    see: id => showCard(makeKey(id)),
    re: id => { const c = getDef(id), mx = PRINT[c.tier].max - c.printed; let n = mx, fin = 'n'; const show = () => { const k = Inv.printCost(c.tier, n, fin), ok = Inv.hasMats(k); const b = modal(`<h2>Cetak ulang ${esc(c.name)}</h2><label class="f"><span>Jumlah <b>${n}</b></span><input type="range" id="re-n" min="1" max="${mx}" value="${n}"></label><div class="seg">${Object.entries(FINISH).map(([f, x]) => `<button data-a="fin:${f}" aria-pressed="${fin === f}">${x.n}</button>`).join('')}</div><p style="margin-top:12px" class="${ok ? '' : 'r'}">Butuh kertas ${k.paper}, tinta ${k.ink}${k.foil ? ', foil ' + k.foil : ''}. Kamu punya ${G.s.mats.paper}, ${G.s.mats.ink}, ${G.s.mats.foil}.</p><div class="row e"><button class="b" data-a="mclose">Batal</button><button class="b p" data-a="go" ${ok ? '' : 'disabled'}>Cetak</button></div>`, { fin: f => { fin = f; show(); }, go: () => { if (Inv.printCards(id, n, fin)) { play('print'); spend(10 + n * 2); closeModal(); printed(c, n, fin); } } }); b.querySelector('#re-n').onchange = e => { n = +e.target.value; show(); }; }; show(); },
  },
};
function printed(def, n, fin) { renderPanel(true); const key = makeKey(def.id, fin); modal(`<div style="text-align:center"><h2>${esc(def.name)} selesai dicetak</h2><div style="width:min(210px,40vh);margin:10px auto">${cardPic(key)}</div><p>${n} lembar masuk stok. Harga pasar ${rp(marketPrice(key))} per lembar.</p><div class="row" style="justify-content:center;margin-top:14px"><button class="b" id="prdone" data-a="mclose">Selesai</button><button class="b p" data-a="shelf">Pajang di rak</button></div></div>`, { shelf: () => { closeModal(); const i = G.s.shelf.findIndex(x => !x); if (i < 0) return toast('Rak penuh.', 'bad'); priceEditor(i, 'card', key); } }, { onClose: () => bus.emit('designdone') }); }

// ---------- Pemasok ----------
PANELS.pemasok = {
  title: 'Pemasok', tab: 'paket', tabs: () => [['paket', 'Paket kartu'], ['bahan', 'Bahan cetak']],
  html(_, t) {
    const s = G.s, lv = repLevel();
    if (t === 'bahan') return Object.entries(MATS).map(([m, [n, c]]) => `<div class="it"><div class="tx"><h3>${n}</h3><p class="mut">${rp(c)} per lembar. Punya ${s.mats[m]}.</p></div>${[1, 10, 50].map(q => `<button class="b s" data-a="mat:${m}:${q}" ${canPay(c * q) ? '' : 'disabled'}>+${q}<small>${rpShort(c * q)}</small></button>`).join('')}</div>`).join('') + '<p class="mut">Kertas dan tinta dipakai tiap kali mencetak. Foil untuk kartu Foil (1 lembar) dan Holo (3 lembar).</p>';
    return `<div class="packs">${Object.entries(PACKS).map(([id, p]) => { const lock = lv < p.lvl, c = packCost(id); return `<div class="pk ${lock ? 'lock' : ''}">${pic('pack:' + id, '')}<div class="tx"><h3>${p.n}</h3><p>${p.d}</p><div class="od" title="Peluang tiap tier">${p.odds.map((o, i) => `<i style="width:${o}%;background:${TIERS[i].c}"></i>`).join('')}</div><p style="font-size:13px" class="mut">${p.odds.map((o, i) => `${TIERS[i].n} ${String(o).replace('.', ',')}%`).join(', ')}. Foil ${p.foil}%, Holo ${String(p.holo).replace('.', ',')}%.</p>${lock ? `<b class="r">Terbuka di reputasi ${REP_NAMES[p.lvl - 1]}</b>` : `<div class="row"><button class="b s p beli" data-a="buy:${id}:1" ${canPay(c) ? '' : 'disabled'}>Beli 1<small>${rp(c)}</small></button><button class="b s" data-a="buy:${id}:5" ${canPay(c * 5) ? '' : 'disabled'}>Beli 5<small>${rpShort(c * 5)}</small></button></div>${s.packs[id] ? `<button class="b s t buka" data-a="open:${id}">Buka sekarang (${s.packs[id]})</button>` : ''}`}</div></div>`; }).join('')}</div>`;
  },
  on: { buy: (p, n) => { if (Inv.buyPack(p, +n)) { play('spend'); renderPanel(); } else toast('Uang tidak cukup.', 'bad'); }, mat: (m, n) => { if (Inv.buyMat(m, +n)) { play('spend'); renderPanel(); } }, open: p => openPackUi(p) },
};

// ---------- Duel ----------
export function deckHtml() { const s = G.s; return `<div class="row" style="align-items:flex-start;gap:12px"><div style="display:grid;grid-template-columns:repeat(3,minmax(0,112px));gap:10px;flex:1 1 300px">${[0, 1, 2].map(i => { const k = s.deck[i]; return k && defOf(k) && Inv.count(k) ? cardBtn(k, 'deck:' + i, { sub: 'Kekuatan ' + powerOf(k) }) : `<button class="slot e" data-a="deck:${i}">${ic('plus')}Pilih kartu</button>`; }).join('')}</div><div style="flex:1 1 220px"><h3>Dek duel</h3><p class="mut" style="margin:4px 0 10px">Kartu pertama turun lebih dulu. Cari elemen yang menjadi kelemahan lawan.</p><button class="b" data-a="autodeck">Pilih yang terkuat</button></div></div>`; }
export const deckOn = {
  deck: i => { const s = G.s, L = Inv.cardKeys().filter(k => s.deck.filter((d, j) => d === k && j !== +i).length < Inv.count(k)).sort((a, b) => powerOf(b) - powerOf(a)); modal(`<h2>Kartu ke-${+i + 1}</h2><div class="grid">${L.map(k => cardBtn(k, 'p:' + k, { sub: 'Kekuatan ' + powerOf(k), cls: s.deck[i] === k ? 'sel' : '' })).join('')}</div><div class="row e"><button class="b" data-a="mclose">Batal</button></div>`, { p: k => { s.deck[i] = k; closeModal(); renderPanel(); } }, { w: 1 }); }, autodeck: () => { Inv.autoDeck(); renderPanel(); },
};
PANELS.duel = {
  title: 'Meja arena',
  html() {
    const s = G.s, lv = repLevel(), ok = Inv.deckReady();
    return deckHtml() + `<h3 style="margin:18px 0 8px">Penantang hari ini</h3>${ok ? '' : '<p class="r" style="margin-bottom:8px">Lengkapi dek dengan 3 kartu dulu.</p>'}` + Ev.RIVALS.map(r => { const lock = lv < r.rep, done = s.duelDay[r.id], t = lock ? [] : Ev.rivalTeam(r); return `<div class="it">${pic('npc:' + ({ Bimo: 'Bimo', Tika: 'Tika', Rangga: 'Rangga', Sekar: 'Sekar', Gentar: 'Gentar' }[r.n] || (r.id === 'kirana' ? 'Nona Kirana' : r.id === 'wira' ? 'Pak Wira' : 'Laras')), 'av')}<div class="tx"><h3>${r.n}</h3><p class="mut">${r.d} Hadiah ${rp(Ev.duelPrize(r))}.</p></div>${lock ? `<b class="mut">Butuh reputasi ${REP_NAMES[r.rep - 1]}</b>` : `<div class="row" style="gap:5px">${t.map(k => em(defOf(k).el)).join('')}</div><button class="b s p" data-a="go:${r.id}" ${done || !ok ? 'disabled' : ''}>${done ? (done > 1 ? 'Sudah menang' : 'Besok lagi') : 'Tantang'}</button>`}</div>`; }).join('');
  },
  on: { ...deckOn, go: id => { const r = Ev.RIVALS.find(r => r.id === id); startDuel({ foe: Ev.rivalTeam(r), name: r.n, ai: r.ai, prize: Ev.duelPrize(r), rival: r }); } },
};

// ---------- Pesanan & buku kas ----------
PANELS.pesanan = {
  title: 'Pesanan', tab: 'aktif', tabs: () => [['aktif', 'Permintaan khusus'], ['kas', 'Buku kas']],
  html(_, t) {
    const s = G.s;
    if (t === 'kas') return s.log.length ? s.log.map(l => `<div class="it" style="padding:7px 12px;margin-bottom:5px"><span class="mut" style="width:118px">Hari ${l.d}, ${clock(l.m)}</span><span class="tx">${esc(l.n)}</span><b class="${l.a < 0 ? 'r' : 'g'}">${l.a > 0 ? '+' : ''}${rp(l.a)}</b></div>`).join('') : '<p>Belum ada transaksi.</p>';
    return (s.orders.length ? s.orders.map(o => { const m = Inv.cardKeys().filter(k => matches(k, o.want)), d = o.due - s.day; return `<div class="it">${pic('npc:' + o.n, 'av')}<div class="tx"><h3>${esc(o.n)}</h3><p>Mencari ${esc(wantText(o.want))}.</p><p class="mut">Bayaran ${rp(o.reward)}. ${d > 0 ? `Tenggat ${d} hari lagi.` : '<b class="r">Tenggat hari ini.</b>'}</p></div>${m.length ? `<button class="b s p" data-a="give:${o.id}">Serahkan</button>` : '<span class="mut">Belum punya kartunya</span>'}<button class="b s" data-a="drop:${o.id}">Batalkan</button></div>`; }).join('') : '<p>Belum ada pesanan. Pelanggan sesekali datang dengan permintaan khusus dan membayar jauh di atas harga pasar.</p>') + `<p class="mut" style="margin-top:12px">Pesanan selesai: ${s.stats.orders}. Paling banyak 5 pesanan sekaligus.</p>`;
  },
  on: { give: id => { const o = G.s.orders.find(o => o.id === +id), L = Inv.cardKeys().filter(k => matches(k, o.want)).sort((a, b) => marketPrice(a) - marketPrice(b)); modal(`<h2>Serahkan ke ${esc(o.n)}</h2><p>Bayaran ${rp(o.reward)}. Kartu termurah di urutan pertama.</p><div class="grid" style="margin-top:12px">${L.map(k => cardBtn(k, 'p:' + k, { q: Inv.count(k), sub: rpShort(marketPrice(k)) })).join('')}</div><div class="row e"><button class="b" data-a="mclose">Batal</button></div>`, { p: k => { closeModal(); if (deliver(o.id, k)) { play('good'); renderPanel(); } } }, { w: 1 }); }, drop: id => confirmBox('Batalkan pesanan?', 'Reputasimu turun sedikit.', 'Batalkan pesanan', () => { G.s.orders = G.s.orders.filter(o => o.id !== +id); G.s.rep = Math.max(0, G.s.rep - 1); renderPanel(); }, 1) },
};

// ---------- Acara & tren ----------
let expo = [];
PANELS.acara = {
  title: 'Acara dan pasar',
  html() {
    const s = G.s, e = Ev.eventOf(s.day), can = Ev.canJoin(), w = Array.from({ length: 7 }, (_, i) => s.day + i);
    let h = `<div class="week">${w.map((d, i) => { const v = Ev.eventOf(d); return `<div class="${i ? (v.id ? 'ev' : '') : 'on'}"><b>${i ? Ev.dayName(d) : 'Hari ini, ' + Ev.dayName(d)}</b><br>${v.id ? v.n : 'Hari biasa'}${v.theme ? `<br><small>${v.theme}</small>` : ''}</div>`; }).join('')}</div>`;
    h += `<div class="it now"><div class="tx"><h3>${e.n}</h3><p>${e.main}${e.themeD ? ` ${e.theme}: ${e.themeD}` : ''}</p>`;
    if (e.id === 'turnamen') { const p = Ev.tourPrizes(); h += `<p class="mut">Biaya daftar ${rp(Ev.tourFee())}. Juara ${rp(p[0])} dan kartu Foil, finalis ${rp(p[1])}, semifinalis ${rp(p[2])}.</p>`; }
    if (e.id === 'pameran') { const t = Ev.expoTheme(); h += `<p class="mut">Tema minggu ini: <b>${t.t}</b>. ${t.d} Kartu tetap menjadi milikmu.</p>`; }
    h += '</div>'; if (e.id === 'turnamen') h += `<button class="b p" data-a="tour" ${can && Inv.deckReady() && canPay(Ev.tourFee()) ? '' : 'disabled'}>${can ? (Inv.deckReady() ? 'Ikut turnamen' : 'Dek belum lengkap') : 'Sudah ikut'}</button>`; if (e.id === 'pameran') h += `<button class="b p" data-a="expo" ${can && Inv.cardKeys().length ? '' : 'disabled'}>${can ? 'Pilih kartu pameran' : 'Sudah ikut'}</button>`; h += '</div>';
    return h + `<h3 style="margin:18px 0 8px">Tren pasar elemen</h3><div class="tr">${EKEYS.map(k => { const v = s.trend[k] * (e.el === k ? 1.25 : 1), p = Math.round((v - 1) * 100); return `<div>${em(k)}${ELEMENTS[k].n}<span class="sp"></span><span class="${p < 0 ? 'r' : 'g'}">${p > 0 ? '+' : ''}${p}%</span></div>`; }).join('')}</div><p class="mut" style="margin-top:10px">Tren berubah tiap hari. Menjual banyak kartu yang sama juga menurunkan harganya untuk sementara.</p>`;
  },
  on: {
    tour: () => startTournament(),
    expo: () => { expo = []; const th = Ev.expoTheme(), L = Inv.cardKeys().sort((a, b) => Ev.expoScore(b, th) - Ev.expoScore(a, th)); const show = () => modal(`<h2>${th.t}</h2><p>${th.d} Pilih sampai 3 kartu. Tiga elemen berbeda memberi bonus 12 poin.</p><div class="grid" style="margin:12px 0">${L.slice(0, 40).map(k => cardBtn(k, 'p:' + k, { sub: Ev.expoScore(k, th) + ' poin', cls: expo.includes(k) ? 'sel' : '' })).join('')}</div><div class="row e"><button class="b" data-a="mclose">Batal</button><button class="b p" data-a="go" ${expo.length ? '' : 'disabled'}>Pamerkan ${expo.length} kartu</button></div>`, { p: k => { const b = $('#modal .box').scrollTop; if (expo.includes(k)) expo = expo.filter(x => x !== k); else if (expo.length < 3) expo.push(k); show(); $('#modal .box').scrollTop = b; }, go: () => { const r = Ev.runExpo(expo); spend(90); expoResult(r); } }, { w: 1 }); show(); },
  },
};
function expoResult(r) {
  play(r.place < 3 ? 'win' : 'good'); const mx = Math.max(...r.board.map(b => b.v));
  modal(`<h2>Peringkat ${r.place} di Pameran Kolektor</h2><p>Hadiah ${rp(r.prize)}.${r.bonus ? ' Termasuk bonus tiga elemen.' : ''}</p><div style="margin:12px 0">${r.board.map((b, i) => `<div class="stat" style="grid-template-columns:minmax(110px,170px) 1fr 40px"><span style="${b.you ? 'color:var(--coral2)' : ''}">${i + 1}. ${esc(b.n)}</span><i style="height:15px"><b style="width:${b.v / mx * 100}%;${b.you ? 'background:var(--coral)' : ''}"></b></i><span>${b.v}</span></div>`).join('')}</div>${r.offer ? `<div class="it"><div style="width:66px">${cardPic(r.offer.key)}</div><div class="tx"><b>${esc(r.offer.n)}</b> menawar ${esc(cardName(r.offer.key))} seharga <b>${rp(r.offer.price)}</b> (pasar ${rp(marketPrice(r.offer.key))}).</div></div>` : ''}<div class="row e">${r.offer ? '<button class="b p" data-a="sell">Jual kartu itu</button>' : ''}<button class="b" data-a="mclose">Selesai</button></div>`, { sell: () => { if (Ev.acceptOffer(r.offer)) play('coin'); closeModal(); } }, { onClose: () => renderPanel() });
}

// ---------- Toko ----------
PANELS.toko = {
  title: 'Toko', tab: 'naik', tabs: () => [['naik', 'Peningkatan'], ['lapor', 'Laporan']],
  html(_, t) {
    const s = G.s, lv = repLevel();
    if (t === 'lapor') { const H = s.history.slice(-10), mx = Math.max(1, ...H.map(h => Math.abs(h.income - h.expense))), S = s.stats; return `<h3>Laba bersih per hari</h3>${H.length ? `<div class="bars">${H.map(h => { const v = h.income - h.expense; return `<div class="${v < 0 ? 'z' : ''}"><span>${rpShort(v).replace('Rp ', '')}</span><i style="height:${Math.abs(v) / mx * 70}%"></i>H${h.day}</div>`; }).join('')}</div>` : '<p class="mut">Grafik muncul setelah hari pertama selesai.</p>'}<h3 style="margin:16px 0 8px">Catatan toko</h3><div class="tr">${[['Barang terjual', S.sold], ['Omzet', rpShort(S.revenue)], ['Kartu dicetak', S.made], ['Paket dibuka', S.packs], ['Duel menang', `${S.wins} dari ${S.wins + S.losses}`], ['Pesanan selesai', S.orders], ['Piala turnamen', S.cups], ['Koleksi', `${CHARACTERS.filter(c => s.seen[c.id]).length}/64`]].map(([a, b]) => `<div>${a}<span class="sp"></span><b>${b}</b></div>`).join('')}</div>`; }
    const nx = REP[lv]; return `<div class="sum" style="margin-top:0"><h3>${REP_NAMES[lv - 1]}</h3><p>Reputasi ${Math.floor(s.rep)}${nx ? `, ${Math.ceil(nx - s.rep)} lagi menuju ${REP_NAMES[lv]}` : ', tingkat tertinggi'}. Biaya harian ${rp(Object.values(dailyCost()).reduce((a, b) => a + b))} (${Object.entries(dailyCost()).map(([n, v]) => `${n.toLowerCase()} ${rpShort(v)}`).join(', ')}).</p></div>` + Object.entries(UPGRADES).map(([k, u]) => { const l = s.up[k], c = upCost(k); return `<div class="it"><div class="tx"><h3>${u.n} <span class="mut" style="font:700 14px Nunito,sans-serif">tingkat ${l} dari ${u.max}</span></h3><p>${u.d(l)}.</p>${c != null ? `<p class="mut">Berikutnya: ${u.d(l + 1)}.</p>` : ''}</div>${c == null ? '<b class="g">Maksimal</b>' : `<button class="b p s" data-a="up:${k}" ${canPay(c) ? '' : 'disabled'}>Tingkatkan<small>${rp(c)}</small></button>`}</div>`; }).join('');
  },
  on: { up: k => { if (buyUpgrade(k)) { play('level'); toast(`${UPGRADES[k].n} ditingkatkan.`, 'plus'); renderPanel(); } } },
};

// ---------- Koleksi ----------
PANELS.koleksi = {
  title: 'Koleksi', tab: 'semua', tabs: () => [['semua', '64 karakter'], ['karya', 'Karyaku']],
  html(_, t) {
    const s = G.s; if (t === 'karya') return s?.customs.length ? `<div class="grid">${s.customs.map(c => cardBtn(makeKey(c.id), 'see:' + makeKey(c.id), { sub: `Tercetak ${c.printed}` })).join('')}</div>` : '<p>Kartu rancanganmu akan tampil di sini.</p>';
    const L = CHARACTERS.filter(pass), n = CHARACTERS.filter(c => s?.seen[c.id]).length; return `${filterBar(`<b>${n} dari 64 ditemukan</b>`)}<div class="grid">${L.map(c => s?.seen[c.id] ? cardBtn(makeKey(c.id), 'see:' + makeKey(c.id), { sub: `No. ${c.no}` }) : `<button class="cd" data-a="hint:${c.id}">${pic('sil:' + c.id)}<span>Belum ditemukan</span><b>No. ${c.no}</b></button>`).join('')}</div>`;
  },
  after: (b, a, t) => t === 'semua' && bindF(b),
  on: { see: k => showCard(k), hint: id => { const c = getDef(id), P = Object.values(PACKS).filter(p => (!p.el || p.el.includes(c.el)) && p.odds[c.tier] > 0).map(p => p.n); modal(`<h2>Karakter nomor ${c.no}</h2><div class="row">${em(c.el)}${ELEMENTS[c.el].n} ${tierTag(c.tier)}</div><p style="margin-top:10px">${esc(c.title)}. Bisa muncul dari ${P.join(', ')}.</p><div class="row e"><button class="b" data-a="mclose">Tutup</button></div>`); } },
};
export { clearCache, mix, hydrate, closePanel, openPanel };
