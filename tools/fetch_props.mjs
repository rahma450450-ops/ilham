// node tools/fetch_props.mjs <scratch>: unduh sumber properti SimReady, ABO, Objaverse (Hugging Face)
import fs from 'fs'; import { execFile } from 'child_process'; import { PROPS } from './props.list.mjs';
const S = process.argv[2], H = 'https://huggingface.co/datasets/codepawl/', q = [...new Set(PROPS.map(p => p.f))].filter(f => !fs.existsSync(`${S}/${f}`)); ['sr', 'ab', 'glb'].forEach(d => fs.mkdirSync(`${S}/${d}`, { recursive: true })); let bad = 0;
const url = f => { const [d, n] = f.split('/'), id = n.replace('.glb', ''); return d === 'sr' ? `${H}simready-glb/resolve/main/glb/${id}.glb` : d === 'ab' ? `${H}abo-glb/resolve/main/objects/${id}/${id}.glb` : null; };
const get = f => new Promise(r => { const u = url(f); if (!u) { console.log('perlu fetch.py:', f); bad++; return r(); } execFile('curl', ['-sfL', '--retry', '4', '--retry-delay', '3', '-o', `${S}/${f}.tmp`, u], e => { if (e) { bad++; console.log('GAGAL', f, e.code); } else fs.renameSync(`${S}/${f}.tmp`, `${S}/${f}`); r(); }); });
console.log(q.length, 'berkas'); await Promise.all(Array.from({ length: 8 }, async () => { for (let f; (f = q.shift());) await get(f); })); console.log('selesai, gagal', bad);
