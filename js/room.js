// Local multiplayer rooms over a hotspot or shared wifi. The Android app provides the sockets (window.SkyLan); no internet involved.
import { el } from './hud.js';
import { VENUES } from './world.js';
import { save, persist, myTeam, OPP, MY, CHARS, POSN, clone } from './teams.js';
import { HostSync, GuestSync } from './sync.js';
import { sfx } from './audio.js';
export const VER = 1, MAX = 6;
const L = () => window.SkyLan, str = (s, n, d) => (typeof s === 'string' && s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n)) || d, hex = (s, d) => /^#[0-9a-f]{6}$/i.test(s) ? s : d, num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
/** a team that came in over the network, reduced to known and harmless values */
export function cleanTeam(t) {
  const D = clone(MY); if (!t || typeof t !== 'object' || !Array.isArray(t.roster) || t.roster.length !== 7) return D; const pos = t.roster.map(p => p?.pos), ok = [...pos].sort().join() === MY.roster.map(p => p.pos).sort().join();
  return { name: str(t.name, 18, 'Tim Tamu'), c1: hex(t.c1, D.c1), c2: hex(t.c2, D.c2), c3: hex(t.c3, D.c3), ...(t.shorts ? { shorts: hex(t.shorts, D.c2) } : {}), pattern: num(t.pattern, 0, 7, 0) | 0, user: 1, roster: D.roster.map((d, i) => { const p = t.roster[i] || {}; return { id: i, name: str(p.name, 12, d.name), num: num(p.num, 0, 99, d.num) | 0, pos: ok ? p.pos : d.pos, char: CHARS.some(c => c[0] === p.char) ? p.char : d.char, hair: hex(p.hair, ''), skin: hex(p.skin, d.skin), height: num(p.height, 1.5, 2.02, d.height), serve: num(p.serve, 0, 4, 1) | 0, atk: num(p.atk, 0, 1, .5), def: num(p.def, 0, 1, .5) }; }) };
}
export class Room {
  constructor(app) { this.app = app; this.role = null; this.err = ''; }
  get ok() { return !!L(); } get nick() { return str(save.nick, 12, 'Pemain'); }
  // ---------- network ----------
  /** called every frame, also in menus and while paused */
  pump() { if (!this.role) return; const s = L().poll(); if (!s) return; let ev; try { ev = JSON.parse(s); } catch { return; } for (const [k, id, d] of ev) { try { if (k === 'm') this.role === 'host' ? this.hostMsg(id, d) : this.guestMsg(d); else if (k === 'o') { if (this.role === 'guest') this.tx({ k: 'hi', v: VER, nick: this.nick, team: myTeam() }); } else if (k === 'c' || k === 'x') this.closed(id, d); } catch (e) { console.warn('room', e); } if (!this.role) return; } }
  tx(o, id = 0) { L().send(id, typeof o === 'string' ? o : JSON.stringify(o)); }
  leave(say) { if (this.role === 'host') this.tx({ k: 'bye' }); const r = this.role; this.role = null; this.sync = null; this.wait = null; try { r && setTimeout(() => { if (!this.role) L().stop(); }, 150); } catch { } if (say) this.err = say; }
  quit() { this.leave(); this.app.toMenu(); }
  // ---------- host ----------
  host() {
    const r = L().start(this.nick); if (r !== 'ok') { this.err = 'Ruang gagal dibuat: ' + r; return this.menu(); } this.role = 'host'; this.err = ''; const t = myTeam(), Q = this.app.ui.q || {};
    this.lob = { venue: VENUES[Q.venue] ? Q.venue : 'taman', to: Q.to || 11, opp: Q.opp || 'pasar', busy: false, mem: [{ id: 0, nick: this.nick, t: 0, s: t.user }] }; this.teams = { 0: cleanTeam(t) }; this.push();
  }
  /** seats 0-6 are the roster places; a libero and the middles of one team cannot both be people, they share a place on court */
  free(t, s, id) { const T = this.rosters()[t]; if (!T) return false; const pos = T.roster[s]?.pos; if (!pos) return false; return !this.lob.mem.some(m => m.id !== id && m.t === t && (m.s === s || (pos === 'L' && T.roster[m.s].pos === 'MB') || (pos === 'MB' && T.roster[m.s].pos === 'L'))); }
  rosters() { if (this.role === 'guest') return this.lob.rs; const cap = this.lob.mem.find(m => m.t === 1), B = clone(cap && this.teams[cap.id] || OPP[this.lob.opp]), A = clone(this.teams[0]); if (B.c1.toLowerCase() === A.c1.toLowerCase()) [B.c1, B.c2] = [B.c2.toLowerCase() === A.c1.toLowerCase() ? '#e8ecf2' : B.c2, B.c1]; if (B.name === A.name) B.name = str(B.name, 16, 'Tim') + ' 2'; return [A, B]; }
  seat(id, t, s) { const m = this.lob.mem.find(m => m.id === id); if (!m || this.lob.busy) return; const o = m.t; m.t = t; if (!this.free(t, s, id)) { const f = [1, 2, 5, 0, 3, 4, 6].find(i => this.free(t, i, id)); if (id === 0 || f === undefined || o === t) { m.t = o; return; } s = f; } m.s = s; this.fix(); this.push(); }
  /** team 1 can change its roster when its captain changes; keep every seat legal */
  fix() { for (const m of this.lob.mem) if (!this.free(m.t, m.s, m.id)) { const f = [1, 2, 5, 0, 3, 4, 6].find(i => this.free(m.t, i, m.id)); if (f !== undefined) m.s = f; } }
  push(quiet) { const l = this.lob; L().info(JSON.stringify({ n: l.mem.length, m: MAX, v: VER, b: l.busy ? 1 : 0 })); const rs = this.rosters().map(t => ({ name: t.name, c1: t.c1, roster: t.roster.map(p => ({ name: p.name, pos: p.pos })) })); for (const m of l.mem) if (m.id) this.tx({ k: 'lob', l: { ...l, rs }, id: m.id }, m.id); if (!quiet && !l.busy && !this.app.game.active && !this.app.busy) this.lobby(); }
  hostMsg(id, s) {
    if (s.length > 40000) return; const m = JSON.parse(s), l = this.lob; if (!m || typeof m !== 'object') return;
    if (m.k === 'hi') { if (l.mem.some(x => x.id === id)) return; const no = m.v !== VER ? 'Versi game berbeda. Pasang APK yang sama.' : l.mem.length >= MAX ? 'Ruang penuh.' : l.busy ? 'Pertandingan sedang berjalan. Coba lagi setelah selesai.' : ''; if (no) { this.tx({ k: 'no', why: no }, id); setTimeout(() => L()?.kick(id), 400); return; }
      let nick = str(m.nick, 12, 'Teman'); while (l.mem.some(x => x.nick === nick)) nick = nick.slice(0, 10) + (1 + Math.random() * 98 | 0); this.teams[id] = cleanTeam(m.team); const a = l.mem.filter(x => x.t === 0).length, b = l.mem.length - a, me = { id, nick, t: b < a ? 1 : 0, s: 1 }; l.mem.push(me); this.fix(); sfx.play('perfect'); this.push(); return; }
    if (!l.mem.some(x => x.id === id)) return; if (m.k === 'seat') { if (m.t === 0 || m.t === 1) this.seat(id, m.t, num(m.s, 0, 6, 1) | 0); } else if (m.k === 'ready') { this.wait?.delete(id); this.wake?.(); } else this.sync?.input(id, m);
  }
  closed(id, why) {
    if (this.role === 'guest') { const was = this.app.game.active || this.app.busy; this.leave(this.bye || (this.joined ? 'Sambungan ke tuan rumah terputus.' : why || 'Tidak bisa tersambung ke ruang itu.')); this.bye = ''; if (was) { this.app.toMenu(); } this.menu(); return; }
    const l = this.lob, m = l.mem.find(x => x.id === id); if (!m) return; l.mem = l.mem.filter(x => x !== m); delete this.teams[id]; this.wait?.delete(id); this.wake?.(); if (this.sync) { const p = this.sync.drop(id); if (p) this.app.hud.toast(m.nick + ' keluar', 'Pemainnya diteruskan komputer', 'mini'); } if (!l.busy) { this.fix(); this.push(); }
  }
  async start() {
    const l = this.lob; if (l.busy) return; l.busy = true; const [A, B] = this.rosters(), T = [A, B], hu = []; for (const m of l.mem) { T[m.t].roster[m.s].name = m.nick; hu.push({ id: m.id, i: m.t * 7 + m.s }); } const vs = l.mem.some(m => m.t === 1);
    const cfg = { venue: l.venue, to: l.to, teams: T, humans: hu.map(h => h.i), first: Math.random() < .5 ? 0 : 1, skill: vs ? [.6, .6] : this.app.skill(.6, { pasar: .3, elang: .5, baja: .68, raja: .85 }[l.opp]) }; this.wait = new Set(l.mem.filter(m => m.id).map(m => m.id)); this.push(); for (const h of hu) if (h.id) this.tx({ k: 'start', cfg, me: h.i }, h.id);
    this.play(cfg, hu[0].i, () => { const seats = new Map(hu.filter(h => h.id && l.mem.some(m => m.id === h.id)).map(h => [h.id, h.i])); const S = new HostSync(this.app.game, seats, o => { for (const id of S.seats.keys()) this.tx(o, id); }); for (const h of hu) if (h.id && !seats.has(h.id)) this.app.game.players[h.i].ctl = null; return S; }, async () => { const end = Date.now() + 60000; while (this.role && this.wait.size && Date.now() < end) await new Promise(r => { this.wake = r; setTimeout(r, 1000); }); if (this.role) for (const m of l.mem) if (m.id) this.tx({ k: 'go' }, m.id); });
  }
  // ---------- guest ----------
  join(ip) { const r = L().join(ip); if (r !== 'ok') { this.err = r; return this.menu(); } this.role = 'guest'; this.joined = false; this.err = ''; this.bye = ''; const b = el('p', '', 'Menyambungkan ke ' + ip); this.app.ui.panel('Mabar', ['Batal', () => { this.leave(); this.menu(); }], [b]); }
  guestMsg(s) {
    if (s[0] === 'F') { this.sync?.take(s); return; } const m = JSON.parse(s); if (m.k === 'lob') { this.joined = true; this.lob = m.l; this.id = m.id; if (!m.l.busy && !this.app.game.active && !this.app.busy && !this.res) this.lobby(); }
    else if (m.k === 'no') this.bye = str(m.why, 120, 'Ditolak tuan rumah.'); else if (m.k === 'bye') this.bye = 'Tuan rumah menutup ruang.'; else if (m.k === 'go') { this.gone = true; this.wake?.(); }
    else if (m.k === 'pz') { this.app.hud.toast(m.on ? 'Dijeda' : 'Lanjut', m.on ? 'Tuan rumah menjeda pertandingan' : '', 'mini'); this.app.hud.hold(!!m.on); }
    else if (m.k === 'start') { const c = m.cfg; if (!c || !VENUES[c.venue] || !Array.isArray(c.teams)) return; const me = num(m.me, 0, 13, 1) | 0, flip = me >= 7, t = c.teams.map(cleanTeam); this.gone = false; if (flip) t.reverse(); const at = i => flip ? (i + 7) % 14 : i; this.play({ venue: c.venue, to: num(c.to, 1, 99, 11), teams: t, humans: (c.humans || []).map(i => at(num(i, 0, 13, 0) | 0)), first: 1, skill: [.6, .6], guest: true }, at(me), () => new GuestSync(this.app.game, flip, o => this.tx(o)), async () => { this.tx({ k: 'ready' }); while (this.role && !this.gone) await new Promise(r => { this.wake = r; setTimeout(r, 1000); }); }); }
    else this.sync?.take(s);
  }
  // ---------- both ----------
  play(cfg, me, mk, ready) {
    this.res = false; this.app.paused = false; const c = { ...cfg, userId: cfg.teams[0].roster[me].id, link: () => { this.sync = mk(); this.app.game.net = this.sync; this.app.hud.tags(this.app.game.players.filter(p => p.ctl && p !== this.app.game.user)); }, ready };
    this.app.match(c, r => { this.sync = null; this.res = true; if (this.role === 'host') { this.lob.busy = false; this.push(true); } this.app.ui.result(r, r.teams, { room: () => { this.res = false; this.app.stage.leave(); if (!this.role) return this.app.toMenu(); if (this.role === 'host') this.push(); else this.lobby(); }, menu: () => this.quit() }); });
  }
  // ---------- screens ----------
  menu() {
    const U = this.app.ui, body = []; clearInterval(this.tm); const back = () => { clearInterval(this.tm); try { L()?.scan(false); } catch { } this.err = ''; U.home(); };
    if (!this.ok) { const p = el('p', '', 'Mabar lewat hotspot butuh versi APK, karena browser tidak boleh membuka sambungan langsung antar HP. Pasang APK yang sama di semua HP, lalu buka menu ini lagi.'); U.panel('Mabar', ['Kembali', back], [p]); return; }
    if (this.err) body.push(el('p', 'er', this.err)); const i = el('input'); i.type = 'text'; i.maxLength = 12; i.value = save.nick || ''; i.placeholder = 'Namamu'; i.setAttribute('aria-label', 'Namamu'); i.oninput = () => { save.nick = i.value.trim(); persist(); };
    const list = el('div', 'rm'), draw = () => { let a = []; try { a = JSON.parse(L().found() || '[]'); } catch { } const s = JSON.stringify(a); if (s === this.fs) return; this.fs = s; list.replaceChildren(...(a.length ? a.map(r => { let q = {}; try { q = JSON.parse(r.info); } catch { } const b = U.btn('', () => { clearInterval(this.tm); L().scan(false); this.join(r.ip); }); b.append(el('b', '', 'Ruang ' + str(r.name, 12, '?')), el('span', '', q.b ? 'Sedang main' : `${q.n | 0} dari ${q.m | 0} pemain`)); b.disabled = !!q.b; return b; }) : [el('p', '', 'Mencari ruang. Pastikan HP ini tersambung ke hotspot atau wifi tuan rumah.')])); }; this.fs = null;
    const ip = el('input'); ip.type = 'text'; ip.inputMode = 'decimal'; ip.maxLength = 15; ip.placeholder = '192.168.43.1'; ip.setAttribute('aria-label', 'Alamat tuan rumah'); const go = U.btn('Gabung', () => { const v = ip.value.trim(); if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) { ip.focus(); return; } clearInterval(this.tm); L().scan(false); this.join(v); }), w = el('div', 'ipr'); w.append(ip, go);
    const st = el('div', 'seg'); st.append(U.btn('Nyalakan hotspot', () => L().settings('hotspot')), U.btn('Buka wifi', () => L().settings('wifi')));
    body.push(U.row('Namamu', '', i), U.row('Sambungan', 'Satu HP menyalakan hotspot, yang lain masuk ke wifi itu. Tidak butuh internet.', st), U.row('Ruang di sekitar', 'Muncul sendiri', list), U.row('Alamat manual', 'Kalau ruang tidak muncul. Alamatnya ada di layar tuan rumah.', w));
    U.panel('Mabar', ['Kembali', back], body, [U.btn('Buat ruang', () => { clearInterval(this.tm); L().scan(false); this.host(); }, 'go')]); L().scan(true); draw(); this.tm = setInterval(() => { if (!list.isConnected) { clearInterval(this.tm); L().scan(false); return; } draw(); }, 700);
  }
  lobby() {
    const U = this.app.ui, l = this.lob, H = this.role === 'host', rs = this.rosters(), me = l.mem.find(m => m.id === (H ? 0 : this.id)); if (!me) return; const y = this.sc?.isConnected ? this.sc.scrollTop : 0;
    const col = t => { const c = el('div', 'tm'), n = l.mem.filter(m => m.t === t).length; c.style.setProperty('--k', rs[t].c1); c.append(el('h3', '', rs[t].name), el('small', '', n ? n + ' orang, sisanya komputer' : 'Semua komputer')); rs[t].roster.forEach((p, s) => { const m = l.mem.find(m => m.t === t && m.s === s), b = U.btn('', () => H ? this.seat(0, 0, s) : this.tx({ k: 'seat', t, s }), m === me ? 'on' : m ? 'tk' : ''); b.append(el('span', '', m ? m.nick : p.name), el('small', '', POSN[p.pos])); b.disabled = !!m || H && t === 1; c.append(b); }); return c; };
    const g = el('div', 'tms'); g.append(col(0), col(1)); const body = [g];
    if (H) { let ip = ''; try { ip = L().ips(); } catch { } const V = { kampung: 'Kampung', taman: 'Taman', kota: 'Kota', stadion: 'Stadion', langit: 'Arena Skyball' }; body.unshift(el('p', 'er ok', l.mem.length > 1 ? `${l.mem.length} dari ${MAX} pemain di ruang.` : 'Menunggu teman. Mereka buka Mabar di HP masing-masing.' + (ip ? ' Alamat manual: ' + ip : '')));
      body.push(U.row('Lapangan', '', U.seg(Object.entries(V), l.venue, v => { l.venue = v; this.push(); })), U.row('Sampai poin', '', U.seg([[5, '5'], [11, '11'], [15, '15'], [25, '25']], l.to, v => { l.to = v; this.push(); }))); if (!l.mem.some(m => m.t === 1)) body.push(U.row('Lawan komputer', '', U.seg(Object.entries(OPP).map(([k, o]) => [k, o.name]), l.opp, v => { l.opp = v; this.push(); }))); }
    else body.unshift(el('p', 'er ok', 'Ketuk pemain yang mau kamu mainkan. Pindah ke tim sebelah untuk melawan temanmu. Tuan rumah yang memulai.'), ...[]);
    if (!H) body.push(el('p', '', `${VENUES[l.venue]?.name || ''}, sampai ${l.to | 0} poin.`)); U.panel('Ruang ' + l.mem[0].nick, ['Keluar', () => { this.leave(); this.app.toMenu(); }], body, H ? [U.btn(l.mem.length > 1 ? 'Mulai main' : 'Mulai sendiri', () => this.start(), 'go')] : null, 'lob'); this.sc = U.r.querySelector('.bd'); this.sc.scrollTop = y;
  }
}
