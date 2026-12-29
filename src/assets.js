// Pemuat aset: paket geometri meshopt, tekstur array, klip animasi.
import { gl, tex, sub, mip, buf, vao } from './gl.js';
import { MeshoptDecoder as D } from '../lib/meshopt_decoder.js';
export const BASE = new URL('../assets/', import.meta.url).href;
export const prog = { n: 0, t: 0, b: 0, T: 0, cb: null }; const tick = () => { prog.n++; prog.cb?.(prog.n / Math.max(1, prog.t)); };
// unduh dengan hitungan byte: prog.b = byte diterima, prog.T = total dari ukuran.json
export async function get(p, k) {
  for (let i = 0; ; i++) { let got = 0; try { const r = await fetch(BASE + p); if (!r.ok) throw Error(r.status + ' ' + p); if (!r.body?.getReader) { const o = await r[k](); prog.b += o.byteLength || o.size || o.length || 0; return o; } const R = r.body.getReader(), L = []; for (;;) { const { done, value } = await R.read(); if (done) break; L.push(value); got += value.length; prog.b += value.length; prog.cb?.(prog.n / Math.max(1, prog.t)); } const B = new Blob(L, { type: r.headers.get('content-type') || '' }); return k === 'blob' ? B : k === 'json' ? JSON.parse(await B.text()) : k === 'text' ? await B.text() : await B.arrayBuffer(); } catch (e) { prog.b -= got; if (i > 3) throw e; await new Promise(r => setTimeout(r, 500 * (i + 1) ** 2)); } }
}
export const json = p => get(p, 'json');
export async function pack(p) { prog.t += 2; const [m, b] = await Promise.all([json(p + '.json').then(x => (tick(), x)), get(p + '.txt', 'text').then(x => (tick(), x))]); return { ...m, bin: b64(b) }; }
// paket biner disimpan sebagai teks base64 karena halaman artifact hanya melayani jenis berkas umum
const b64 = s => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const a = atob(s), u = new Uint8Array(a.length); for (let i = 0; i < u.length; i++) u[i] = a.charCodeAt(i); return u; };
export const dec = (bin, [o, l], n, s) => { const t = new Uint8Array(n * s); D.decodeVertexBuffer(t, n, s, bin.subarray(o, o + l)); return t; };
// lokasi atribut mesh: 0 P(u16x4 int) 1 N(i8x4) 2 U(u16x2) 3 J 4 W; instance mulai 8
export function mesh(bin, g, { keep = false } = {}) {
  const P = dec(bin, g.P, g.n, 8), N = dec(bin, g.N, g.n, 4), U = dec(bin, g.U, g.n, 4), ib = new Uint8Array(g.i * 4); D.decodeIndexBuffer(ib, g.i, 4, bin.subarray(g.I[0], g.I[0] + g.I[1])); let I = new Uint32Array(ib.buffer); const small = g.n < 65536; if (small) I = Uint16Array.from(I);
  const at = [[0, buf(P), 4, gl.UNSIGNED_SHORT, { i: 1 }], [1, buf(N), 4, gl.BYTE, { n: 1 }], [2, buf(U), 2, gl.UNSIGNED_SHORT, { n: 1 }]]; if (g.J) at.push([3, buf(dec(bin, g.J, g.n, 4)), 4, gl.UNSIGNED_BYTE, { i: 1 }], [4, buf(dec(bin, g.W, g.n, 4)), 4, gl.UNSIGNED_BYTE, { n: 1 }]);
  const ix = buf(I, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER), b = g.b, o = { at, ix, n: g.i, ty: small ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, b, b0: b.slice(0, 3), be: [b[3] - b[0], b[4] - b[1], b[5] - b[2]], uv: [g.u[0], g.u[1]] };
  if (keep) o.cpu = { P: new Uint16Array(P.buffer), I }; return o;
}
export const inst = (m, extra) => vao([...m.at, ...extra], m.ix);
// tekstur array: list nama berkas (tanpa _a/_n) -> {a: albedo sRGB, n: normal/rough}
export async function layers(dir, names, size, { conc = 8, aniso = 8, wrap } = {}) {
  const n = names.length, mk = f => tex({ w: size, h: size, d: n, arr: true, f, mips: true, wrap: wrap ?? gl.REPEAT, aniso }), A = mk('srgb8'), N = mk('rgba8'); prog.t += n * 2; const q = []; names.forEach((s, i) => q.push([A, s + '_a.webp', i], [N, s + '_n.webp', i]));
  const run = async () => { for (let j; (j = q.shift());) { const [t, f, i] = j, b = await get(dir + f, 'blob'), im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); let src = im; if (im.width !== size || im.height !== size) { src = await createImageBitmap(im, { resizeWidth: size, resizeHeight: size, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); im.close(); } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); sub(t, src, 0, 0, size, size, i); src.close(); tick(); } };
  await Promise.all(Array.from({ length: conc }, run)); mip(A); mip(N); return { a: A, n: N, size };
}
export function clips(p) { const o = {}; for (const c of p.clips) { const n = c.n, Q = new Int16Array(dec(p.bin, c.Q, n * 21, 8).buffer), H = new Int16Array(dec(p.bin, c.H, n, 8).buffer); o[c.name] = { ...c, Q, H, dur: (c.loop ? n : n - 1) / c.fps }; } return o; }
// lembar atlas: <base><s>_a.webp berisi grid×grid sel; diunggah jadi lapisan array
export async function sheets(base, n, cell, grid, size, { aniso = 8, conc = 3 } = {}) {
  const per = grid * grid, mk = f => tex({ w: size, h: size, d: n, arr: true, f, mips: true, wrap: gl.REPEAT, aniso }), A = mk('srgb8'), N = mk('rgba8'), q = []; for (let s = 0; s * per < n; s++) q.push([A, `${base}${s}_a.webp`, s], [N, `${base}${s}_n.webp`, s]); prog.t += q.length;
  const run = async () => { for (let j; (j = q.shift());) { const [t, f, s] = j, im = await createImageBitmap(await get(f, 'blob'), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); for (let i = 0; i < per && s * per + i < n; i++) { const c = await createImageBitmap(im, (i % grid) * cell, ((i / grid) | 0) * cell, cell, cell, { resizeWidth: size, resizeHeight: size, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); sub(t, c, 0, 0, size, size, s * per + i); c.close(); } im.close(); tick(); } };
  await Promise.all(Array.from({ length: conc }, run)); mip(A); mip(N); return { a: A, n: N, size };
}
