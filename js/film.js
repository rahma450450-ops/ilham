// Menyusun naskah + panjang suara menjadi garis waktu 24 menit. Dipakai sama persis di peramban dan di alat pencampur audio.
import { OP, EP1, EP2, KARTU } from '../data/story1.js';
import { EP4, EP5, EP6, EP7, ED } from '../data/story2.js';
export const FILM = [OP, EP1, EP2, KARTU, EP4, EP5, EP6, EP7, ED];
export const TOTAL = 24 * 60;
// V: {kunci: {d: detik}}. Jeda antardialog dilar supaya total tepat 24:00.
export function compile(V, total = TOTAL) {
  const eps = []; let fixed = 0, flex = 0;
  for (const e of FILM) {
    const E = { id: e.id, no: e.no, title: e.title, scenes: [] }; let n = 0; eps.push(E);
    if (e.intro) { const d = V[e.id + '_intro']?.d ?? 6; E.intro = { key: e.id + '_intro', d }; fixed += d + 1.3; }
    for (const s of e.scenes) {
      const S = { ...s, ep: E, shots: [] }; E.scenes.push(S);
      s.beats.forEach((b, i) => {
        const o = b[b.length - 1], sh = { o, S, i }; S.shots.push(sh);
        if (typeof b[0] === 'number') { sh.base = b[0]; fixed += b[0]; }
        else {
          sh.who = b[0]; sh.text = b[1]; sh.key = `${e.id}_${n++}`; sh.ld = V[sh.key]?.d ?? b[1].length * .062; const nx = s.beats[i + 1], ac = !nx || typeof nx[0] === 'number', calm = ['tenang', 'sedih', 'misteri', 'mimpi'].includes(s.mus) ? 1.25 : 1;
          sh.pre = i === 0 ? .7 : o.card ? .35 : .16; sh.g = (/…$|^…/.test(b[1]) ? 1.45 : /[!]{1,}$/.test(b[1]) ? .7 : 1) * calm * (ac ? .8 : 1) * (o.trans ? 1.6 : 1) * (o.card ? 1.5 : 1); fixed += sh.pre + sh.ld; flex += sh.g;
        }
      });
    }
  }
  const G = (total - fixed) / flex; let t = 0; const shots = [], scenes = [];
  for (const E of eps) {
    E.t0 = t; if (E.intro) { E.intro.t0 = t; E.intro.lt = t + .5; t += E.intro.d + 1.3; E.intro.t1 = t; }
    for (const S of E.scenes) { S.t0 = t; for (const sh of S.shots) { sh.t0 = t; if (sh.who) { sh.lt = t + sh.pre; t += sh.pre + sh.ld + sh.g * G; } else t += sh.base; sh.t1 = t; sh.id = shots.length; shots.push(sh); } S.t1 = t; S.id = scenes.length; scenes.push(S); }
    E.t1 = t;
  }
  return { eps, scenes, shots, total: t, gap: G };
}
export const find = (arr, t) => { let a = 0, b = arr.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (arr[m].t0 <= t) a = m; else b = m - 1; } return arr[a]; };
// Bentuk mulut dari ejaan Indonesia: tiap huruf hidup = satu bentuk, bibir menutup untuk m/b/p
export function visemes(text, d) {
  const s = text.toLowerCase().replace(/1c/g, 'satu ce').replace(/250/g, 'dua ratus lima puluh').replace(/500/g, 'lima ratus').replace(/[0-9]/g, 'ua'), ev = []; let w = 0;
  for (const c of s) { if ('aiueo'.includes(c)) { ev.push([w, c]); w += 1; } else if ('mbp'.includes(c)) { ev.push([w, 'n']); w += .42; } else if (/[a-z]/.test(c)) { w += .28; } else if (c === '…') { ev.push([w, '-']); w += 1.7; } else if ('.?!'.includes(c)) { ev.push([w, '-']); w += 1.5; } else if (c === ',') { ev.push([w, '-']); w += .8; } }
  while (ev.length && w > 0 && ev[ev.length - 1][1] === '-') w = ev.pop()[0]; const k = d / Math.max(w, .5); return ev.map(([a, v]) => [a * k, v]);
}
