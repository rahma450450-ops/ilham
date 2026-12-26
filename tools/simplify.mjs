// node simplify.mjs in.bin out.bin — batch index simplification, needs `npm i meshoptimizer` (NODE_MODS=dir with node_modules)
// in: u32 jobs, then per job: u32 nv, ni, target, lock | f32 pos | f32 uv | u32 idx ; out: per job u32 n | u32 idx
import fs from 'fs'; import { createRequire } from 'module';
const req = createRequire((process.env.NODE_MODS || process.cwd()) + '/x.js'); const { MeshoptSimplifier: M } = req('meshoptimizer'); await M.ready;
const b = fs.readFileSync(process.argv[2]), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); let o = 4; const out = [];
for (let k = new Uint32Array(a, 0, 1)[0]; k--;) {
  const [nv, ni, tg, lock] = new Uint32Array(a, o, 4); o += 16;
  const p = new Float32Array(a, o, nv * 3); o += nv * 12; const u = new Float32Array(a, o, nv * 2); o += nv * 8; const i = new Uint32Array(a, o, ni); o += ni * 4;
  const [r] = tg * 3 >= ni ? [i] : M.simplifyWithAttributes(i, p, 3, u, 2, lock ? [0, 0] : [.02, .02], null, tg * 3, lock ? .02 : .05, lock ? ['LockBorder'] : []);
  out.push(Buffer.from(new Uint32Array([r.length]).buffer), Buffer.from(new Uint32Array(r).buffer));
}
fs.writeFileSync(process.argv[3], Buffer.concat(out));
