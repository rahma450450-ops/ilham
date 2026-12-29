// Penyusun bingkai: bayangan -> G-buffer -> decal -> GTAO/GI/pantulan ray trace -> volumetrik/awan -> deferred -> transparan -> TAA -> bloom -> tone map.
import { gl, ext, Prog, tex, fbo, bindF, quad, st, delTex, rawTex, mip, sub } from '../gl.js';
import * as M from '../m.js'; import { Frame, NL } from './chunks.js'; import { Sky } from './sky.js'; import * as L from './light.js'; import * as P from './post.js';
export const PRESET = {
  rendah: { scale: 0.6, sm: 1024, casc: [8, 24, 80, 380], rt: 0, refl: 0, ssn: 10, rts: 0, vol: 6, volS: 4, cloudS: 6, cloudN: 64, cn: 22, dist: 0.6, atr: 0, part: 96, tex: 512, propTex: 1, env: 64 },
  sedang: { scale: 0.72, sm: 1536, casc: [9, 28, 100, 440], rt: 1, refl: 0, ssn: 12, rts: 48, vol: 9, volS: 4, cloudS: 5, cloudN: 96, cn: 30, dist: 0.8, atr: 3, part: 160, tex: 512, propTex: 1, env: 128 },
  tinggi: { scale: 0.85, sm: 2048, casc: [9, 30, 115, 500], rt: 1, refl: 1, ssn: 18, rts: 80, vol: 14, volS: 3, cloudS: 4, cloudN: 128, cn: 42, dist: 1, atr: 4, part: 224, tex: 1024, propTex: 0, env: 128 },
  ultra: { scale: 1, sm: 2048, casc: [10, 32, 120, 560], rt: 1, refl: 1, ssn: 26, rts: 128, vol: 22, volS: 2, cloudS: 3, cloudN: 128, cn: 56, dist: 1.35, atr: 4, part: 256, tex: 1024, propTex: 0, env: 128 } };
const SR = 900; // rentang kedalaman bayangan (m)
export class Renderer {
  constructor(canvas, q) {
    this.cv = canvas; this.q = q; this.fr = new Frame(); this.layers = []; this.frame = 0; this.time = 0; this.reset = 1; this.scale = q.scale; this.lights = []; this.exp = [0.02, 9, 0.17]; this.grade = [0.055, 1.02, 0.85, 0.16]; this.over = [0, 0, 0, 0];
    this.cam = { p: [0, 1.7, 0], q: [0, 0, 0, 1], fov: 72, vmFov: 56 }; this.env = { sun: [0.5, 0.2, 0.3], moon: [-0.4, 0.6, 0.3], night: 0, cover: 0.45, cdens: 0.8, ctype: 0.6, haze: 3, fog: 0.0007, fogGlow: 1, fogLum: 1, vol: 0.006, volFall: 0.03, volMax: 110, wet: 0, rain: 0, puddle: 0, flash: 0, wind: [0.8, 0.6, 0.5], indoor: 0, sunC: null };
    this.fl = { p: [0, 0, 0], d: [0, 0, -1], on: 0, cos: 0.86, c: [1, 0.93, 0.8] }; this.sky = new Sky({ cloudN: q.cloudN, envSize: q.env });
    const sm = q.sm; this.tSM = tex({ w: sm, h: sm, d: 4, arr: true, f: 'd24', cmp: true }); this.tSMz = rawTex(this.tSM); this.fSM = [0, 1, 2, 3].map(i => fbo([], this.tSM, i)); this.tFL = tex({ w: 1024, h: 1024, f: 'd24', cmp: true }); this.fFL = fbo([], this.tFL); bindF(this.fFL); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    this.smA = [0, 1, 2, 3].map(() => ({ m: new Float64Array(16), c: [0, 0, 0], ok: false, pl: [] })); this.flPl = [];
    this.tOM = tex({ w: 256, h: 256, f: 'r32f', min: gl.NEAREST, mag: gl.NEAREST }); { const d = new Float32Array(65536).fill(-1e4); sub(this.tOM, d); } this.occ = [0, 0, 1 / 64];
    this.tBV = tex({ w: 1024, h: 32, f: 'rgba32f', min: gl.NEAREST, mag: gl.NEAREST }); this.tBL = tex({ w: 768, h: 32, f: 'rgba32f', min: gl.NEAREST, mag: gl.NEAREST }); this.bvN = 0; this.bvO = [0, 0, 0];
    const rt = { RTS: Math.max(8, q.rts), SSN: q.ssn, VN: q.vol, CN: q.cn }, p = (n, f, d) => new Prog(n, null, f, { ...rt, ...d }), R = this.pr = {};
    R.half = p('half', L.HALF); R.ao = p('gtao', L.GTAO); if (q.rt) { R.gi = p('gi', L.GI); R.git = p('gi-t', L.GIT); R.atr = p('atrous', L.ATR); } if (q.refl) { R.rf = p('refl', L.REFL); R.rft = p('refl-t', L.RFT); }
    R.vol = p('vol', L.VOL); R.volt = p('vol-t', L.VOLT); R.cl = p('awan', L.CLOUD); R.clt = p('awan-t', L.CLOUDT); R.lit = p('deferred', L.LIT); R.taa = p('taa', P.TAA); R.bd = p('bloom-d', P.BD); R.bu = p('bloom-u', P.BU); R.lum = p('lum', P.LUM); R.ada = p('adapt', P.ADA); R.fin = p('final', P.FIN);
    this.tLum = tex({ w: 64, h: 64, f: 'rgba16f', mips: true }); this.fLum = fbo([this.tLum]); this.ex = [0, 1].map(() => { const t = tex({ w: 1, h: 1, f: 'rgba16f', min: gl.NEAREST, mag: gl.NEAREST }); return { t, f: fbo([t]) }; }); this.black = tex({ w: 1, h: 1, f: 'rgba8', data: new Uint8Array(4) }); this.white = tex({ w: 1, h: 1, f: 'rgba8', data: new Uint8Array([255, 255, 255, 255]) });
    this.tms = {}; if (ext.timer && q.prof) this.tq = [];
  }
  async init(noise) { [this.tBN, this.tNz] = noise; }
  resize(w, h) {
    const s = this.scale, W = Math.max(160, Math.round(w * s / 2) * 2), Hh = Math.max(90, Math.round(h * s / 2) * 2); this.cv.width = w; this.cv.height = h; if (this.W === W && this.H === Hh) return; for (const t of this.owned || []) delTex(t); for (const f of this.ownF || []) gl.deleteFramebuffer(f.f); this.owned = []; this.ownF = []; this.W = W; this.H = Hh; this.reset = 1;
    const T = (w, h, f, o) => { const t = tex({ w, h, f, ...o }); this.owned.push(t); return t; }, F = (c, d) => { const f = fbo(c, d); this.ownF.push(f); return f; }, N = { min: gl.NEAREST, mag: gl.NEAREST }, two = f => [f(0), f(1)], hw = W >> 1, hh = Hh >> 1, q = this.q;
    this.tD = T(W, Hh, 'd24'); this.tA = T(W, Hh, 'rgba8', N); this.tN = T(W, Hh, 'rgb10', N); this.fG = F([this.tA, this.tN], this.tD); this.fA = F([this.tA]); this.fN = F([this.tN]);
    this.half = two(() => { const t = T(hw, hh, 'rgba16f', N); return { t, f: F([t]) }; }); this.tAO = T(hw, hh, 'r8', N); this.fAO = F([this.tAO]);
    const pp = (w, h, f, o) => two(() => { const t = T(w, h, f, o); return { t, f: F([t]) }; }); if (q.rt) { this.gi = pp(hw, hh, 'rgba16f'); this.gih = pp(hw, hh, 'rgba16f', N); } if (q.refl) { const t = T(hw, hh, 'rgba16f', N); this.rf0 = { t, f: F([t]) }; this.rf = pp(hw, hh, 'rgba16f'); }
    const vw = Math.ceil(W / q.volS), vh = Math.ceil(Hh / q.volS); { const t = T(vw, vh, 'rgba16f'); this.vol0 = { t, f: F([t]) }; } this.vol = pp(vw, vh, 'rgba16f'); const cw = Math.ceil(W / q.cloudS), ch = Math.ceil(Hh / q.cloudS); { const t = T(cw, ch, 'rgba16f'), z = T(cw, ch, 'rgba16f', N); this.cl0 = { t, z, f: F([t, z]) }; } this.cl = pp(cw, ch, 'rgba16f');
    { const t = this.tC = T(W, Hh, 'rgba16f'); this.fC = F([t], this.tD); this.fCn = F([t]); } this.taa = pp(W, Hh, 'rgba16f'); this.bl = []; let bw = hw, bh = hh; for (let i = 0; i < 6; i++) { const t = T(bw, bh, 'r11'), u = i ? T(bw, bh, 'r11') : null; this.bl.push({ t, f: F([t]), u: u && { t: u, f: F([u]) } }); bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); } { const t = T(hw, hh, 'r11'); this.blo = { t, f: F([t]) }; } this.i = 0; if (this.dfb) gl.deleteFramebuffer(this.dfb.f);
  }
  setBVH(b) { sub(this.tBV, b.nodes, 0, 0, 1024, b.nodes.length / 4096); sub(this.tBL, b.leaves, 0, 0, 768, b.leaves.length / 3072); this.bvN = b.n; this.bvO = b.o; }
  camSetup(dt) {
    const c = this.cam, q = this.q, F = this.fr, asp = this.W / this.H, e = this.env, n = 0.12, f = 9000; this.frame++; this.time += dt; const k = this.frame % 16 + 1, hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, jx = this.noJit ? 0 : hal(k, 2) - 0.5, jy = this.noJit ? 0 : hal(k, 3) - 0.5;
    const P0 = M.mpersp(M.m4(), c.fov * M.DEG, asp, n, f), Pj = P0.slice(); Pj[8] = -2 * jx / this.W; Pj[9] = -2 * jy / this.H; const Pv = M.mpersp(M.m4(), c.vmFov * M.DEG, asp, 0.012, 4); Pv[8] = Pj[8]; Pv[9] = Pj[9];
    const V = M.mview(M.m4(), [0, 0, 0], c.q), VP0 = M.mmul(M.m4(), P0, V), VP = M.mmul(M.m4(), Pj, V), pc = this.pcam || c.p, d = M.sub(c.p, pc), PVP = M.mmul(M.m4(), this.pVP || VP0, M.mtrs(M.m4(), d, [0, 0, 0, 1])), VM = M.mmul(M.m4(), Pv, V);
    this.VP = VP; this.V = V; this.pl = M.planes(VP0); this.fwd = M.qrot(c.q, [0, 0, -1]); this.pcam = [...c.p]; this.pVP = VP0; if (M.len(d) > 30) this.reset = 1;
    F.set('V', V); F.set('P', Pj); F.set('VP', VP); F.set('IVP', M.minv(M.m4(), VP)); F.set('PVP', PVP); F.set('VM', VM); F.set('IVM', M.minv(M.m4(), VM)); F.set('Cam', [...c.p, this.time % 3600]); F.set('PCam', [...pc, dt]); F.set('Res', [this.W, this.H, 1 / this.W, 1 / this.H]); F.set('Jit', [jx / this.W, jy / this.H, 2 * jx / this.W, 2 * jy / this.H]);
    F.set('VK', [P0[10], P0[14], Pv[10], Pv[14]]); F.set('Misc', [this.frame & 1023, e.indoor, this.bvN, 0]); F.set('BO', [...M.sub(c.p, this.bvO), 70]);
  }
  // warna cahaya matahari/bulan dari transmitansi (hitungan CPU sederhana, sama dengan LUT)
  sunSetup() {
    const e = this.env, F = this.fr, s = M.norm(e.sun), m = M.norm(e.moon), tr = (y, haze) => { const R = 6360, H = 6460, r = R + 0.15; let o = [0, 0, 0]; const mu = Math.max(y, -0.02), L = -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + H * H)); for (let i = 0; i < 30; i++) { const a = (i / 30) ** 2, b = ((i + 1) / 30) ** 2, t = (a + b) / 2 * L, h = Math.sqrt(r * r + t * t + 2 * r * t * mu) - R, dt = (b - a) * L, ra = Math.exp(-h / 8) * dt, mi = Math.exp(-h / 1.2) * haze * 4.44e-3 * dt, oz = Math.max(0, 1 - Math.abs(h - 25) / 15) * dt; o[0] += 5.802e-3 * ra + mi + 0.65e-3 * oz; o[1] += 13.558e-3 * ra + mi + 1.881e-3 * oz; o[2] += 33.1e-3 * ra + mi + 0.085e-3 * oz; } return o.map(v => Math.exp(-v)); };
    const day = M.smooth(-0.03, 0.03, s[1]), E = 6.4, T = tr(s[1], e.haze), mt = tr(m[1], e.haze), mk = M.smooth(0.02, 0.12, m[1]) * (e.moonI ?? 1), useSun = day > 0.001 && (day > 0.02 || mk === 0), dir = useSun ? s : m, col = useSun ? T.map((v, i) => v * E * day * [1, 0.97, 0.92][i]) : mt.map((v, i) => v * 0.07 * mk * [0.62, 0.78, 1][i] * (1 - day)); const nf = 1 - M.smooth(-0.16, 0.02, s[1]);
    const cs = tr(Math.max(s[1], 0) + 0.035, e.haze * 0.35), cd = M.smooth(-0.075, 0.0, s[1]); this.sunDir = dir[1] < 0.03 ? M.norm([dir[0], 0.03, dir[2]]) : dir; this.sunCol = col; this.night = nf; const fl = e.flash;
    this.sky.haze = [e.haze, 1]; const nb = 0.0085 * nf * (0.6 + mk); this.sky.night = [nb * 0.35 + fl * 0.5, nb * 0.55 + fl * 0.55, nb + fl * 0.7]; if (this.hz !== e.haze) { this.hz = e.haze; this.sky.dirty = true; }
    F.set('Sun', [...this.sunDir, useSun ? 0.018 : 0.03]); F.set('SunC', [...col, s[1]]); F.set('Moon', [...m, M.smooth(-0.02, 0.05, m[1]) * nf]); F.set('Sky', [s[0], s[2], s[1], nf]); F.set('Amb', [0.0012, 0.0014, 0.0018, 1]);
    F.set('Fog', [e.fog, e.fogGlow, e.fogLum, e.volMax]); F.set('Fog2', [e.volFall, 0.62, e.clampL ?? 14, e.vol]); F.set('Split', this.q.casc); F.set('Wet', [e.wet, e.rain, e.puddle, fl]); F.set('Wind', [e.wind[0], e.wind[1], e.wind[2], this.time * 0.6]); F.set('Occ', [this.occ[0] - this.cam.p[0], this.occ[1] - this.cam.p[2], this.occ[2], SR]);
    const f = this.fl; F.set('FLP', [...M.sub(f.p, this.cam.p), f.on]); F.set('FLD', [...M.norm(f.d), f.cos]); this.flc = [...f.c.map(v => v * f.on), 1]; const nl = Math.min(NL, this.lights.length); F.set('Cnt', [nl, 0, 0, 0]); for (let i = 0; i < nl; i++) { const l = this.lights[i]; F.set('LP', [l.p[0] - this.cam.p[0], l.p[1] - this.cam.p[1], l.p[2] - this.cam.p[2], l.r], i * 4); F.set('LC', [l.c[0], l.c[1], l.c[2], l.now ? 1 : 0], i * 4); }
    const k = (e.cloudI ?? 1); this.cu = { tCN: this.sky.tCN, tCD: this.sky.tCD, uCl: [e.cover, e.cdens, e.ctype, this.time * (e.cloudV ?? 1) + 400], uCS: useSun || nf < 0.9 ? cs.map((v, i) => v * E * cd * k) : col.map(v => v * 1.2), uCA: [0.30, 0.37, 0.5].map((v, i) => v * (0.012 * nf * mk + 1.15 * M.smooth(-0.12, 0.25, s[1])) * (1 - 0.45 * e.cover) + fl * 0.8), uWindC: 0 };
  }
  cascades(k) {
    const l = this.sunDir, up = Math.abs(l[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0], z = l, x = M.norm(M.cross(up, z)), y = M.cross(z, x), c = this.cam.p, F = this.fr, C = this.q.casc, off = [0.55, 0.6, 0.55, 0.4], every = [1, 1, 3, 10], mv = this.smL ? M.dist(l, this.smL) : 1; this.smL = [...l]; const todo = [];
    for (let i = 0; i < 4; i++) { const s = this.smA[i], R = C[i]; if (!s.ok || this.reset || (this.frame + i) % every[i] === 0) { const f = this.fwd, h = M.hypot(f[0], f[2]) || 1, o = R * off[i], ce = [c[0] + f[0] / h * o, c[1] + f[1] * o * 0.6, c[2] + f[2] / h * o], tx = 2 * R / this.q.sm; let u = M.dot(ce, x), v = M.dot(ce, y), w = M.dot(ce, z); u = Math.round(u / tx) * tx; v = Math.round(v / tx) * tx; w = Math.round(w / 4) * 4; const k = 0.5 / R, d = -1 / SR; // xyz -> 0..1
        s.x = x; s.y = y; s.z = z; s.u = u; s.v = v; s.w = w; s.k = k; s.d = d; s.ok = true; todo.push(i); } }
    for (let i = 0; i < 4; i++) { const s = this.smA[i], m = new Float32Array(16), cu = M.dot(c, s.x) - s.u, cv = M.dot(c, s.y) - s.v, cw = M.dot(c, s.z) - s.w; for (let a = 0; a < 3; a++) { m[a * 4] = s.x[a] * s.k; m[a * 4 + 1] = s.y[a] * s.k; m[a * 4 + 2] = s.z[a] * s.d; } m[12] = cu * s.k + 0.5; m[13] = cv * s.k + 0.5; m[14] = cw * s.d + 0.62; m[15] = 1; s.mr = m; F.set('SM', m, i * 16); }
    return todo;
  }
  clipM(m) { return M.mmul(M.m4(), new Float32Array([2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, -1, -1, -1, 1]), m); }
  // U: seragam umum untuk shader geometri
  shadowPass(todo) {
    st.depth(true); st.cull(false); gl.enable(gl.POLYGON_OFFSET_FILL); for (const i of todo) { const s = this.smA[i], VP = this.clipM(s.mr); bindF(this.fSM[i]); gl.clear(gl.DEPTH_BUFFER_BIT); gl.polygonOffset(1.6, 2.5); const pl = M.planes(VP); for (const l of this.layers) l.shadow?.(VP, pl, i, this.q.casc[i]); }
    if (this.fl.on > 0) { const f = this.fl, a = Math.acos(f.cos) * 2 + 0.06, o = M.sub(f.p, this.cam.p), V = M.mlook(M.m4(), o, f.d, Math.abs(f.d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]), P = M.mpersp(M.m4(), a, 1, 0.12, 60), VP = M.mmul(M.m4(), P, V), B = new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]); this.fr.set('FL', M.mmul(M.m4(), B, VP)); bindF(this.fFL); gl.clear(gl.DEPTH_BUFFER_BIT); gl.polygonOffset(1.5, 3); const pl = M.planes(VP); for (const l of this.layers) l.shadow?.(VP, pl, 9, 60); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  // peta tinggi dari atas (64 m) untuk hujan & basah
  rainMap(force) { const c = this.cam.p; if (this.env.wet <= 0 && this.env.rain <= 0) return; const q = 8, x = Math.round(c[0] / q) * q, z = Math.round(c[2] / q) * q; if (!force && this.occ[0] === x && this.occ[1] === z && this.occN > 0) { this.occN--; return; } this.occN = 240; this.occ = [x, z, 1 / 64]; if (!this.fOM) { this.dOM = tex({ w: 256, h: 256, f: 'd24' }); this.fOM = fbo([this.tOM], this.dOM); } const o = [x - c[0], z - c[2]], s = 1 / 32, VP = new Float32Array([s, 0, 0, 0, 0, 0, -1 / 200, 0, 0, s, 0, 0, -o[0] * s, -o[1] * s, 0, 1]); bindF(this.fOM); gl.clearBufferfv(gl.COLOR, 0, [-1e4, 0, 0, 1]); gl.clear(gl.DEPTH_BUFFER_BIT); st.depth(true); st.cull(false); for (const l of this.layers) l.top?.(VP); this.occA = c[1]; }
  tick(n) { if (this.tq) this.mark(n); }
  render(dt) {
    const q = this.q, R = this.pr, F = this.fr, i = this.i = 1 - (this.i | 0), j = 1 - i, S = this.sky, e = this.env; this.camSetup(dt); this.sunSetup(); const todo = this.cascades(); F.set('FL', M.m4()); st.blend(); S.update(e.sun[1] / M.len(e.sun), this.cam.p[1], 20 / Math.PI * 1.0);
    // bayangan (FL matriks diisi di sini, lalu UBO diunggah)
    F.up(); this.rainMap(); this.shadowPass(todo); F.up(); const U = this.U = { ...this.cu, tBN: this.tBN, tNz: this.tNz, tSky: S.tSky, tEnv: S.tEnv, tSM: this.tSM, tSMz: this.tSMz, tFL: this.tFL, tCSh: S.tCSh, uCSh: S.csh, tOM: this.tOM, tBV: this.tBV, tBL: this.tBL, uFLC: this.flc, tD: this.tD, tA: this.tA, tN: this.tN };
    st.depth(false, false); st.cull(false); if (this.frame % 6 === 1 || this.reset) S.shadow(U, this.cam.p[0], this.cam.p[2]); if (this.reset) { S.tile = 0; S.env({ ...U, tEnv: this.black }, 1); U.tEnv = S.tEnv; } else S.env({ ...U, tEnv: this.black }); U.tEnv = S.tEnv; U.uCSh = S.csh;
    // G-buffer
    bindF(this.fG); gl.clearColor(0, 0, 0, 0); gl.colorMask(true, true, true, true); st.depth(true); st.cull(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.depthRange(0.04, 1); for (const l of this.layers) l.gbuf?.(this.VP, this.pl); gl.depthRange(0, 0.04); for (const l of this.layers) l.view?.(); gl.depthRange(0, 1);
    st.depth(false, false); st.cull(false); for (const l of this.layers) l.decal?.(this.fA, this.fN, U);
    // setengah resolusi
    const hc = this.half[i], hp = this.half[j]; bindF(hc.f); R.half.use(U); quad(); U.tG = hc.t; U.tPG = hp.t; bindF(this.fAO); R.ao.use(U); quad(); U.tPC = this.bl[0].t; U.tAO = this.tAO; U.tGI = this.black; U.tRf = this.black;
    if (q.rt && e.rt !== 0) { const g0 = this.gi[0], g1 = this.gi[1], h = this.gih[i], hh = this.gih[j]; bindF(g0.f); R.gi.use(U); quad(); bindF(h.f); R.git.use({ ...U, tC: g0.t, tH: hh.t, uMax: this.reset ? 1 : (this.giMax || 28) }); quad(); let a = h, b = g0; for (let k = 0; k < q.atr; k++) { bindF(b.f); R.atr.use({ ...U, tC: a.t, uSt: 1 << k, uPhi: 1.4 }); quad(); [a, b] = [b, b === g0 ? g1 : g0]; } U.tGI = a.t; }
    if (q.refl && e.rt !== 0) { bindF(this.rf0.f); R.rf.use(U); quad(); bindF(this.rf[i].f); R.rft.use({ ...U, tC: this.rf0.t, tH: this.rf[j].t }); quad(); U.tRf = this.rf[i].t; }
    if (e.vol > 0) { bindF(this.vol0.f); R.vol.use({ ...U, uVS: q.volS }); quad(); bindF(this.vol[i].f); R.volt.use({ ...U, uVS: q.volS, tC: this.vol0.t, tH: this.vol[j].t }); quad(); }
    if (e.cover > 0.01) { bindF(this.cl0.f); R.cl.use({ ...U, uCS_: q.cloudS }); quad(); bindF(this.cl[i].f); R.clt.use({ ...U, tC: this.cl0.t, tCz: this.cl0.z, tH: this.cl[j].t, uRst: this.reset }); quad(); }
    bindF(this.fCn); R.lit.use({ ...U, tVol: this.vol[i].t, tCl: this.cl[i].t, uOpt: [q.rt && e.rt !== 0 ? 1 : 0, q.refl && e.rt !== 0 ? 1 : 0, e.cover > 0.01 ? 1 : 0, e.vol > 0 ? 1 : 0] }); quad();
    U.tVol = this.vol[i].t; for (const l of this.layers) l.fwd?.(this, U); st.depth(false, false); st.cull(false); st.blend();
    // TAA, bloom, exposure
    bindF(this.taa[i].f); R.taa.use({ ...U, tC: this.tC, tH: this.taa[j].t, uRst: this.reset }); quad(); const H = this.taa[i].t, B = this.bl; for (let k = 0; k < 6; k++) { const s = k ? B[k - 1].t : H; bindF(B[k].f); R.bd.use({ tC: s, uT: [1 / s.w, 1 / s.h], uK: 0 }); quad(); }
    let up = B[5].t; for (let k = 4; k >= 0; k--) { const d = k ? B[k].u : this.blo; bindF(d.f); R.bu.use({ tC: up, uT: [1 / up.w, 1 / up.h] }); quad(); gl.enable(gl.BLEND); gl.blendColor(0.55, 0.55, 0.55, 0.55); gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE_MINUS_CONSTANT_COLOR); R.bd.use({ tC: B[k].t, uT: [0, 0], uK: 0 }); quad(); st.blend(); up = d.t; }
    bindF(this.fLum); R.lum.use({ tC: B[1].t }); quad(); mip(this.tLum); bindF(this.ex[i].f); R.ada.use({ tC: this.tLum, tH: this.ex[j].t, uE: [this.exp[0], this.exp[1], this.exp[2], this.reset ? 1 : 1 - Math.exp(-dt * 2.2)] }); quad();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.out ? this.out.f : null); gl.viewport(0, 0, this.cv.width, this.cv.height); R.fin.use({ tC: H, tB: this.blo.t, tE: this.ex[i].t, tBN2: this.tBN, tNz: this.tNz, uM: this.over, uG: this.grade, uOut: [this.cv.width, this.cv.height] }); quad(); this.reset = 0;
  }
}
