// Lapisan tipis di atas WebGL2: program, tekstur, FBO, VAO.
export let gl = null; export const ext = {}, INC = {}, DEFS = {}; /* DEFS: #define untuk semua shader */ let vw = 0;
export function initGL(canvas, lgs, aa) { // lgs: menggambar langsung ke layar (preset hp), butuh kedalaman dan MSAA
  gl = canvas.getContext('webgl2', { antialias: !!(lgs && aa), alpha: false, depth: !!lgs, stencil: false, powerPreference: 'high-performance', desynchronized: false });
  if (!gl) return null;
  for (const [k, n] of Object.entries({ cbf: 'EXT_color_buffer_float', flin: 'OES_texture_float_linear', aniso: 'EXT_texture_filter_anisotropic', s3tc: 'WEBGL_compressed_texture_s3tc', srgb3: 'WEBGL_compressed_texture_s3tc_srgb', timer: 'EXT_disjoint_timer_query_webgl2', dbg: 'WEBGL_debug_renderer_info', half: 'EXT_color_buffer_half_float', par: 'KHR_parallel_shader_compile', lose: 'WEBGL_lose_context' })) ext[k] = gl.getExtension(n);
  ext.maxAniso = ext.aniso ? gl.getParameter(ext.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1; ext.gpu = ext.dbg ? gl.getParameter(ext.dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  vw = gl.createVertexArray(); return gl;
}
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler3D;precision highp sampler2DShadow;precision highp sampler2DArrayShadow;precision highp usampler2D;\n';
const incl = s => s.replace(/#include <(\w+)>/g, (_, k) => { if (INC[k] === undefined) throw Error('chunk tidak ada: ' + k); return incl(INC[k]); });
export const progs = [];
export class Prog {
  constructor(name, vs, fs, def = {}) { this.name = name; this.src = [vs, fs]; this.def = def; this.ok = false; this.start(); progs.push(this); }
  start() {
    const d = Object.entries({ ...DEFS, ...this.def }).filter(([, v]) => v !== false && v !== undefined).map(([k, v]) => `#define ${k} ${v === true ? 1 : v}\n`).join(''), mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, HEAD + d + incl(s)); gl.compileShader(o); return o; };
    this.p = gl.createProgram(); this.sh = [mk(gl.VERTEX_SHADER, this.src[0] || FSQ), mk(gl.FRAGMENT_SHADER, this.src[1])]; this.sh.forEach(s => gl.attachShader(this.p, s)); gl.linkProgram(this.p);
  }
  done() { // selesaikan link (dipanggil belakangan agar kompilasi paralel)
    if (this.ok) return this; if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) { const m = this.sh.map(s => gl.getShaderInfoLog(s) || '').join('\n') + gl.getProgramInfoLog(this.p); const ln = /ERROR: \d+:(\d+)/.exec(m), src = gl.getShaderSource(this.sh[gl.getShaderInfoLog(this.sh[0]) ? 0 : 1]).split('\n'); throw Error(`shader ${this.name}: ${m.slice(0, 900)}\n${ln ? src.slice(Math.max(0, ln[1] - 3), +ln[1] + 2).join('\n') : ''}`); }
    this.u = {}; let unit = 0; gl.useProgram(this.p); const n = gl.getProgramParameter(this.p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(this.p, i), l = gl.getUniformLocation(this.p, a.name); if (!l) continue; const nm = a.name.replace('[0]', ''), T = a.type, arr = a.size > 1; let f;
      switch (T) { case gl.FLOAT: f = arr ? v => gl.uniform1fv(l, v) : v => gl.uniform1f(l, v); break; case gl.FLOAT_VEC2: f = v => gl.uniform2fv(l, v); break; case gl.FLOAT_VEC3: f = v => gl.uniform3fv(l, v); break; case gl.FLOAT_VEC4: f = v => gl.uniform4fv(l, v); break; case gl.FLOAT_MAT4: f = v => gl.uniformMatrix4fv(l, false, v); break; case gl.FLOAT_MAT3: f = v => gl.uniformMatrix3fv(l, false, v); break; case gl.INT: case gl.BOOL: f = arr ? v => gl.uniform1iv(l, v) : v => gl.uniform1i(l, v); break; case gl.UNSIGNED_INT: f = v => gl.uniform1ui(l, v); break; case gl.INT_VEC2: f = v => gl.uniform2iv(l, v); break;
        default: { const u = unit; unit += a.size; if (arr) gl.uniform1iv(l, Array.from({ length: a.size }, (_, k) => u + k)); else gl.uniform1i(l, u); f = v => { if (arr) v.forEach((t, k) => bindTex(u + k, t)); else bindTex(u, v); }; } }
      this.u[nm] = f;
    }
    const b = gl.getUniformBlockIndex(this.p, 'F'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(this.p, b, 0); this.sh.forEach(s => gl.deleteShader(s)); this.ok = true; return this;
  }
  // sudah selesai dikompilasi di latar? (tanpa menunggu)
  get rdy() { return this.ok || !ext.par || gl.getProgramParameter(this.p, 0x91B1); }
  use(o) { if (!this.ok) this.done(); gl.useProgram(this.p); if (o) this.set(o); return this; }
  set(o) { const u = this.u; for (const k in o) { const f = u[k]; if (f && o[k] !== undefined && o[k] !== null) f(o[k]); } return this; }
}
const FSQ = `out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
// ikatan yang sama tidak dikirim ulang (unit 15 dipakai juga untuk unggah, jadi selalu dikirim)
const IK = Array.from({ length: 32 }, () => new Map()), IS = [];
export const bindTex = (u, t) => { const m = IK[u], s = t.s || null; if (u === 15 || m.get(t.tg) !== t.t) { m.set(t.tg, t.t); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(t.tg, t.t); } if (IS[u] !== s) { IS[u] = s; gl.bindSampler(u, s); } };
// salinan tekstur bayangan yang bisa dibaca mentah (tanpa pembandingan)
export const rawTex = t => { const s = gl.createSampler(); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.NONE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.samplerParameteri(s, k, v); return { ...t, s }; };
export const quad = () => { gl.bindVertexArray(vw); gl.drawArrays(gl.TRIANGLES, 0, 3); };
const FMT = () => ({ rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 4], srgb8: [gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, 4], rgb10: [gl.RGB10_A2, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, 4], r11: [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT, 4], rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, 8], rgba32f: [gl.RGBA32F, gl.RGBA, gl.FLOAT, 16], rg16f: [gl.RG16F, gl.RG, gl.HALF_FLOAT, 4], r16f: [gl.R16F, gl.RED, gl.HALF_FLOAT, 2], r32f: [gl.R32F, gl.RED, gl.FLOAT, 4], rgba16F: [gl.RGBA16F, gl.RGBA, gl.FLOAT, 8], r16F: [gl.R16F, gl.RED, gl.FLOAT, 2], r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE, 1], rg8: [gl.RG8, gl.RG, gl.UNSIGNED_BYTE, 2], d24: [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, 4], d16: [gl.DEPTH_COMPONENT16, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, 2], d32: [gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT, 4], bc1: [0x8C4C, 0, 0, .5], bc3: [0x83F3, 0, 0, 1], bc3s: [0x8C4F, 0, 0, 1] });
let F_ = null; export let vram = 0;
export function tex({ w, h, d = 0, arr = false, rt = 0, f = 'rgba8', mips = 1, min, mag, wrap, cmp, data, aniso }) {
  F_ ||= FMT(); if (!ext.cbf) f = f === 'r11' ? 'rgba16f' : rt ? { rgba32f: 'rgba16F', r32f: 'r16F' }[f] || f : f; const [inf, fm, ty, bp] = F_[f], tg = d ? (arr ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_3D) : gl.TEXTURE_2D, t = gl.createTexture(), lv = mips === true ? 1 + Math.floor(Math.log2(Math.max(w, h, arr ? 0 : d))) : mips;
  gl.activeTexture(gl.TEXTURE15); gl.bindTexture(tg, t); d ? gl.texStorage3D(tg, lv, inf, w, h, d) : gl.texStorage2D(tg, lv, inf, w, h); const dep = f[0] === 'd', L = gl.LINEAR;
  const nf = f === 'rgba32f' || f === 'r32f' ? (ext.flin ? L : gl.NEAREST) : dep && !cmp ? gl.NEAREST : L, P = (k, v) => gl.texParameteri(tg, k, v);
  P(gl.TEXTURE_MIN_FILTER, min ?? (lv > 1 ? gl.LINEAR_MIPMAP_LINEAR : nf)); P(gl.TEXTURE_MAG_FILTER, mag ?? nf); const wr = wrap ?? gl.CLAMP_TO_EDGE; P(gl.TEXTURE_WRAP_S, wr); P(gl.TEXTURE_WRAP_T, wr); if (d && !arr) P(gl.TEXTURE_WRAP_R, wr);
  if (cmp) { P(gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); P(gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); } if (aniso && ext.aniso) P(ext.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, ext.batasAniso || 16, ext.maxAniso));
  const o = { t, tg, w, h, d, f, fm, ty, lv, bytes: w * h * (d || 1) * bp * (lv > 1 ? 1.333 : 1) }; vram += o.bytes; if (data) sub(o, data); return o;
}
export function sub(o, data, x = 0, y = 0, w = o.w, h = o.h, z = 0) { gl.activeTexture(gl.TEXTURE15); gl.bindTexture(o.tg, o.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); o.d ? gl.texSubImage3D(o.tg, 0, x, y, z, w, h, o.tg === gl.TEXTURE_3D && z === 0 && data.length > w * h * 4 ? o.d : 1, o.fm, o.ty, data) : gl.texSubImage2D(o.tg, 0, x, y, w, h, o.fm, o.ty, data); }
export const mip = o => { gl.activeTexture(gl.TEXTURE15); gl.bindTexture(o.tg, o.t); gl.generateMipmap(o.tg); };
export const delTex = o => { if (o) { for (const m of IK) if (m.get(o.tg) === o.t) m.delete(o.tg); gl.deleteTexture(o.t); vram -= o.bytes; } };
export function fbo(cols, depth, layer = 0, level = 0) {
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); const at = (p, t, l) => t.d ? gl.framebufferTextureLayer(gl.FRAMEBUFFER, p, t.t, level, l) : gl.framebufferTexture2D(gl.FRAMEBUFFER, p, t.tg, t.t, level);
  cols.forEach((t, i) => at(gl.COLOR_ATTACHMENT0 + i, t, layer)); if (depth) at(gl.DEPTH_ATTACHMENT, depth, layer); gl.drawBuffers(cols.length ? cols.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]); if (!cols.length) gl.readBuffer(gl.NONE);
  const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (s !== gl.FRAMEBUFFER_COMPLETE) throw Error('FBO tidak lengkap 0x' + s.toString(16) + ' ' + cols.map(c => c.f)); const t = cols[0] || depth; return { f, n: cols.length, w: Math.max(1, t.w >> level), h: Math.max(1, t.h >> level) };
}
export const bindF = (o, vp) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.f : null); if (o && vp !== false) gl.viewport(0, 0, o.w, o.h); };
// ikat FBO yang akan ditimpa penuh: isi lama dibuang supaya GPU HP (tile) tidak memuatnya kembali
export const bindW = o => { bindF(o); gl.invalidateFramebuffer(gl.FRAMEBUFFER, INV[o.n || 1]); }; const INV = { 1: [0x8CE0], 2: [0x8CE0, 0x8CE1] };
export const buf = (data, usage, tg = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(tg, b); gl.bufferData(tg, data, usage ?? gl.STATIC_DRAW); return b; };
export const upd = (b, data, off = 0, tg = gl.ARRAY_BUFFER) => { gl.bindBuffer(tg, b); gl.bufferSubData(tg, off, data); };
// atribut: [lokasi, buffer, ukuran, tipe, {n:normalisasi,i:integer,s:stride,o:offset,d:divisor}]
export function vao(attrs, index) { const v = gl.createVertexArray(); gl.bindVertexArray(v); setAttrs(attrs); if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindVertexArray(null); return v; }
export function setAttrs(attrs) { for (const [l, b, n, ty, o = {}] of attrs) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); o.i ? gl.vertexAttribIPointer(l, n, ty, o.s || 0, o.o || 0) : gl.vertexAttribPointer(l, n, ty, !!o.n, o.s || 0, o.o || 0); gl.vertexAttribDivisor(l, o.d || 0); } }
export const st = { depth(t, w = t, f) { t ? gl.enable(gl.DEPTH_TEST) : gl.disable(gl.DEPTH_TEST); gl.depthMask(!!w); gl.depthFunc(f ?? gl.LEQUAL); }, cull(c) { c ? (gl.enable(gl.CULL_FACE), gl.cullFace(c === true ? gl.BACK : c)) : gl.disable(gl.CULL_FACE); }, blend(a, b, c, d) { if (a === undefined) return gl.disable(gl.BLEND); gl.enable(gl.BLEND); c === undefined ? gl.blendFunc(a, b) : gl.blendFuncSeparate(a, b, c, d); } };
