// Sutradara: naskah -> keadaan setiap tokoh dan kamera pada detik t. Tanpa memori, jadi aman dilompat maju mundur.
import * as THREE from 'three';
import { clamp, lerp, smooth, rng } from './geo.js';
import { visemes } from './film.js';
const D2R = Math.PI / 180, MON = { wolf: 1, med: 1 };
const LOCO = new Set(['walk', 'walkf', 'jog', 'lari', 'larininja', 'sprint', 'jalansaku', 'tundukjalan', 'hurtwalk', 'scaredwalk', 'sneak', 'jalan']);
const FAST = new Set(['terlempar', 'menghindar', 'terdorong', 'tangkis', 'roll', 'njump', 'dorong', 'pukulanzosen', 'lompatserang', 'hancur']);
const HOLD = new Set(['berlutut', 'terkapar', 'merangkak', 'bangkit', 'duduklantai', 'sikatlantai', 'siaga', 'pegangbahu']);
const SIT = /^(sit|duduk)/;
const nm = a => (typeof a === 'string' ? a : a?.n);
class Track { // riwayat satu tokoh dalam satu adegan
  constructor(id, c, t0) { this.id = id; this.mon = !!MON[id]; this.pos = []; this.rot = [[t0, c.r ?? 0]]; this.acts = []; this.ex = [[t0, c.ex ?? 'netral']]; this.hide = [[t0, !!c.hide]]; this.hurt = [[t0, c.hurt ?? 0]]; this.look = [[t0, null]]; this.prop = [[t0, c.prop ?? null]]; this.kain = !!c.kain; this.hantu = !!c.hantu; this.y = c.y ?? 0; this.base = c.a ?? 'idle'; this.seat = c.seat; this.x = c.x; this.exBase = c.ex ?? 'netral'; this.move(t0, [c.p[0], this.y, c.p[1]], c.to ? [c.to[0], this.y, c.to[1]] : null, c.T ?? 1, 0); if (c.to && c.r == null) this.face(t0, Math.atan2(c.to[0] - c.p[0], c.to[1] - c.p[1])); this.act(t0, this.base, 0); }
  move(t, a, b, T, arc, ease) { this.pos.push({ t, a, b: b ?? a, T: b ? T : 0, arc: arc ?? 0, ease }); }
  face(t, r) { this.rot.push([t, r]); }
  act(t, a, fade) { const o = typeof a === 'string' ? { n: a } : a; this.acts.push({ ...o, t0: t, fade }); }
  at(l, t) { let i = l.length - 1; while (i > 0 && l[i][0] > t) i--; return l[i]; }
  posAt(t, out = [0, 0, 0]) { let i = this.pos.length - 1; while (i > 0 && this.pos[i].t > t) i--; const s = this.pos[i], k0 = s.T ? clamp((t - s.t) / s.T) : 0, k = s.ease === 'out' ? 1 - (1 - k0) ** 2.2 : k0; for (let j = 0; j < 3; j++) out[j] = lerp(s.a[j], s.b[j], k); if (s.arc) out[1] += s.arc * 4 * k0 * (1 - k0); out[3] = s.T && t < s.t + s.T ? 1 : 0; return out; }
  rotAt(t, cutT) { let i = this.rot.length - 1; while (i > 0 && this.rot[i][0] > t) i--; const r = this.rot[i]; if (i === 0 || r[2]) return r[1]; const p = this.rot[i - 1][1]; let d = (r[1] - p) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return p + d * smooth(0, .34, t - r[0]); }
}
export function direct(S) { // bangun lintasan satu adegan
  const T = {}, t0 = S.t0; for (const [id, c] of Object.entries({ ...S.cast, ...S.mon })) T[id] = new Track(id, c, t0);
  for (const sh of S.shots) for (const [id, d] of Object.entries(sh.o.do ?? {})) if (!T[id]) { T[id] = new Track(id, { ...d, r: typeof d.r === 'number' ? d.r : 0, p: d.p ?? [0, 0], hide: 1, to: null }, t0); T[id].late = 1; T[id].hide.push([sh.t0, !!d.hide]); }
  for (const k of Object.values(T)) if (typeof k.rot[0][1] === 'string') { const q = T[k.rot[0][1]].posAt(t0), p = k.posAt(t0); k.rot[0][1] = Math.atan2(q[0] - p[0], q[2] - p[2]); }
  const nearMon = t => { for (const m of ['med', 'wolf']) if (T[m] && !T[m].at(T[m].hide, t)[1] && !T[m].hantu) return m; return null; }; let prev = null; const talkers = S.shots.filter(s => s.who && T[s.who]);
  S.shots.forEach((sh, si) => {
    const o = sh.o, t = sh.t0; sh.T = T; const m = nearMon(t);
    for (const [id, d] of Object.entries(o.do ?? {})) {
      const k = T[id], at = t + (d.at ?? 0), cur = k.posAt(at - 1e-4); if (d.y != null) k.y = d.y;
      const a0 = d.p ? [d.p[0], k.y, d.p[1]] : [cur[0], k.y, cur[2]], an = nm(d.a); let faced = false;
      if (d.to) { const fast = FAST.has(an); if (d.p && d.at) k.move(t, a0); k.move(at, a0, [d.to[0], k.y, d.to[1]], d.T ?? 1, d.arc, fast ? 'out' : null); if (d.r == null && LOCO.has(an ?? nm(k.base))) { k.rot.push([t + (d.at ?? 0), Math.atan2(d.to[0] - a0[0], d.to[1] - a0[2]), !d.at]); faced = true; } }
      else if (d.p || d.y != null) k.move(d.p ? t : at, a0);
      if (d.r != null && !faced) { let r = d.r; if (typeof r === 'string') { const q = T[r].posAt(at + .01), p = k.posAt(at + .01); r = Math.atan2(q[0] - p[0], q[2] - p[2]); } k.rot.push([at, r, (d.p || !d.at) && !!d.p]); }
      if (d.a) { const cont = !d.p && !d.at && an === nm(k.base) && typeof d.a === 'string'; if (!cont) { k.act(at, d.a, d.at ? .12 : d.p ? .001 : .16); k.base = d.a; } }
      if (d.ex) { k.ex.push([at, d.ex]); k.exBase = d.ex; } if (d.hide != null) k.hide.push([t, !!d.hide]); if (d.hurt != null) k.hurt.push([at, d.hurt]); if ('look' in d) { k.look.push([at, d.look]); k.lk = sh.id; } if ('prop' in d) k.prop.push([t, d.prop]);
    }
    const w = T[sh.who === 'hamhin' ? 'ham' : sh.who]; if (w && !w.mon) {
      if (o.ex) { w.ex.push([t, o.ex]); w.exBase = o.ex; } const b = nm(w.base), d = sh.t1 - sh.t0; let a = o.a; if (!a && d > 1.4 && b === 'idle' && !['datar', 'dingin', 'gelap'].includes(w.exBase)) a = hashS(sh.key) > .5 ? 'talk' : 'talk2'; if (!a && b === 'sit') a = 'sittalk';
      if (a && !(HOLD.has(b) && ['talk', 'talk2'].includes(a))) { const same = nm(a) === b && typeof a === 'string'; if (!same) w.act(t, a, si && !(o.do?.[sh.who]?.p) ? .2 : .001); if (HOLD.has(nm(a)) || SIT.test(nm(a)) !== SIT.test(b)) w.base = a; else if (!same) w.act(sh.t1 - .02, w.base, .3); }
      w.ex.push([sh.t1 + .05, { teriak: 'kesal', kaget: 'cemas' }[w.exBase] ?? w.exBase]); if (o.ex === 'teriak') w.exBase = 'kesal';
      // tatapan: pembicara melihat lawan bicara, pendengar melihat pembicara
      const near = talkers.map(x => x).filter(x => x.who !== sh.who).sort((x, y) => Math.abs(x.id - sh.id) - Math.abs(y.id - sh.id))[0]; const tg = o.look ?? (m && ['teriak', 'takut', 'tegas', 'berapi', 'kesal'].includes(o.ex) && !near ? m : near?.who); if (w.lk !== sh.id) w.look.push([t, tg ?? m]);
      for (const k of Object.values(T)) if (k !== w && !k.mon && k.lk !== sh.id) k.look.push([t + .12 + hashS(k.id) * .25, m && hashS(k.id + sh.key) > .45 ? m : sh.who === 'hamhin' ? null : sh.who]); prev = sh.who;
    } else if (!w || w.mon) { const f = m ?? (w ? sh.who : null); for (const k of Object.values(T)) if (!k.mon && k.lk !== sh.id) { if (f) k.look.push([t, f]); else if (!sh.who && !prev) k.look.push([t, null]); } }
  });
  for (const k of Object.values(T)) { k.ex.sort((a, b) => a[0] - b[0]); k.acts.sort((a, b) => a.t0 - b.t0); k.look.sort((a, b) => a[0] - b[0]); }
  S.T = T; return T;
}
const hashS = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; }; export { hashS };
// waktu lokal melambat pada shot "slow"
export function warp(sh, t) { return sh.o.slow ? sh.t0 + (t - sh.t0) * sh.o.slow : t; }
const VIS = new Map(); export function mouth(sh, t, V) {
  if (!sh?.who || t < sh.lt || t > sh.lt + sh.ld) return null; let e = VIS.get(sh.key); if (!e) VIS.set(sh.key, e = visemes(sh.text, sh.ld)); const x = t - sh.lt; let i = e.length - 1; while (i >= 0 && e[i][0] > x) i--; const v = i < 0 ? '-' : e[i][1], env = V[sh.key]?.e; let j = 1; if (env) { const f = x * 20; const a = Math.min(env.length - 1, Math.floor(f)), b = Math.min(env.length - 1, a + 1); j = lerp(env.charCodeAt(a) - 48, env.charCodeAt(b) - 48, f - a) / 40; } return { vis: j < .09 ? (v === '-' ? '-' : 'n') : v, jaw: clamp(j * 1.15) };
}
// ---------------- kamera ----------------
const KIND = { cu: { fov: 27, d: 1.12, y: -.02, cy: -.03 }, mcu: { fov: 29, d: 1.62, y: -.13, cy: .02 }, ms: { fov: 32, d: 2.55, y: -.36, cy: .1 }, low: { fov: 36, d: 1.75, y: -.14, cy: -.85 } };
export function parseCam(c) { if (typeof c !== 'string') return null; const p = c.split(' '), az = p.length > 1 && !isNaN(+p[p.length - 1]) ? +p.pop() : null; return { kind: p[0], a: p[1], b: p[2], az }; }
const seg = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1, k = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / l, 0, 1); return [Math.hypot(a.x + dx * k - p.x, a.z + dz * k - p.z), k, lerp(a.y, b.y, k)]; };
// heads: {id: Vector3 kepala}, rot: {id: arah badan}, bounds: {x0,x1,z0,z1,y1}, aspect
export function solveCam(spec, heads, rot, bounds, aspect, seed) {
  const V3 = THREE.Vector3, { kind, a, b } = spec, A = heads[a], narrow = clamp(1.5 / aspect, 1, 1.9); let best = null;
  const test = (pos, look, fov, ignore, pen) => { let s = pen; if (bounds) { const m = .15; if (pos.x < bounds.x0 + m || pos.x > bounds.x1 - m || pos.z < bounds.z0 + m || pos.z > bounds.z1 - m) s += 50; if (pos.y < .15 || pos.y > (bounds.y1 ?? 99) - .1) s += 50; for (const q of bounds.obs ?? []) { for (let i = 0; i <= 8; i++) { const x = lerp(pos.x, look.x, i / 9), y = lerp(pos.y, look.y, i / 9), z = lerp(pos.z, look.z, i / 9); if (x > q[0] && x < q[1] && z > q[2] && z < q[3] && y < q[4]) { s += 12; break; } } } }
    for (const [id, h] of Object.entries(heads)) { if (ignore.includes(id)) continue; const [d, k, y] = seg(h, pos, look), R = id === 'med' ? 1.2 : id === 'wolf' ? .7 : .30; if (y < h.y + .22 && k < .96) { if (d < R) s += 9 * (1.2 - k * .5); else if (d < R + .2) s += 2; } const dc = Math.hypot(pos.x - h.x, pos.z - h.z); if (dc < R + .15 && pos.y < h.y + .3) s += 20; } if (!best || s < best.s - 1e-6) best = { s, p: pos, l: look, fov }; };
  if (KIND[kind]) { const K = KIND[kind], sc = (a === 'med' ? 2.3 : a === 'wolf' ? 1.6 : 1); let az0 = spec.az ?? 20; if (az0 > 90) az0 -= 180; else if (az0 < -90) az0 += 180;
    for (const [da, pen] of [[0, 0], [14, .4], [-14, .4], [28, .9], [-28, .9], [-2 * az0, .5], [45, 1.6], [-45, 1.6], [65, 2.4], [-65, 2.4]]) for (const [f, p2] of [[1, 0], [.82, .5], [1.25, .6], [.66, 1.6]]) { const an = rot[a] + (az0 + da) * D2R, d = K.d * f * sc * narrow; const l = new V3(A.x, A.y + K.y * sc, A.z), pos = new V3(A.x + Math.sin(an) * d, Math.max(.22, A.y + K.cy * sc * (kind === 'low' ? Math.min(1, A.y / 1.5) : 1)), A.z + Math.cos(an) * d); test(pos, l, K.fov / Math.sqrt(f), [a], pen + p2); } best.lead = a; }
  else if (kind === 'two') { const B = heads[b], mid = new V3().addVectors(A, B).multiplyScalar(.5), dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), fv = rot[a], fx = Math.sin(fv) + Math.sin(rot[b]), fz = Math.cos(fv) + Math.cos(rot[b]); let n = Math.atan2(dz, -dx); if (Math.sin(n) * fx + Math.cos(n) * fz < 0) n += Math.PI;
    for (const [da, pen] of [[spec.az ?? 12, 0], [-18, .3], [30, .8], [-36, .9], [50, 1.6], [-55, 1.7], [180, 2], [150, 2.3], [210, 2.3]]) for (const [f, p2] of [[1, 0], [.8, .5], [1.25, .5]]) { const d = Math.max(1.75, L * .85 + 1.35) * f * narrow, an = n + da * D2R; test(new V3(mid.x + Math.sin(an) * d, mid.y - .02, mid.z + Math.cos(an) * d), new V3(mid.x, mid.y - .16, mid.z), 31 / Math.sqrt(f), [a, b], pen + p2); } }
  else if (kind === 'ots') { const B = heads[b], dx = B.x - A.x, dz = B.z - A.z, base = Math.atan2(-dx, -dz), L = Math.hypot(dx, dz); for (const [da, pen] of [[24, 0], [-24, .1], [34, .4], [-34, .5], [16, .8], [-16, .9], [50, 1.6], [-50, 1.7]]) for (const [f, p2] of [[1, 0], [.8, .5]]) { const an = base + da * D2R, d = L + .95 * f; test(new V3(B.x + Math.sin(an) * d, Math.max(A.y, B.y) + .06, B.z + Math.cos(an) * d), new V3(lerp(B.x, A.x, .12), B.y - .08, lerp(B.z, A.z, .12)), 30, [a, b], pen + p2); } }
  else throw new Error('kamera tidak dikenal: ' + kind);
  return best;
}
export const pick = (seed, n) => { const r = rng(seed); return Array.from({ length: n }, r); };
