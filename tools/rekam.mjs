// Rekam film jadi MP4, bisa dilanjutkan kalau terputus: node tools/rekam.mjs <folder kerja> <keluar.mp4> [jumlah proses] ; env H, RH, FPS, SH, MS, HANYA=1,2,3 MAKS=5
import { spawn, execFileSync } from 'child_process'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { serve, launch } from './shot.mjs';
const [dir, out, np = '4'] = process.argv.slice(2), E = process.env, FPS = E.FPS || '24', root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'); fs.mkdirSync(dir, { recursive: true });
const [web, port] = await serve(), enc = new Map(), url = `tools/rekam.html?h=${E.H || 720}&rh=${E.RH || E.H || 720}&fps=${FPS}&sh=${E.SH || 2048}&ms=${E.MS || 4}`;
const lama = web.listeners('request')[0]; web.removeAllListeners('request'); web.on('request', (q, r) => { if (!q.url.startsWith('/frame')) return lama(q, r); const f = enc.get(+q.url.split('i=')[1]), L = []; q.on('data', c => L.push(c)); q.on('end', () => { const ok = () => { r.writeHead(200); r.end(); }; f.stdin.write(Buffer.concat(L)) ? ok() : f.stdin.once('drain', ok); }); });
const nama = i => path.join(dir, String(i).padStart(4, '0') + '.mp4'); let P, antre, T0 = Date.now(), jadi = 0, total = 0;
async function buka() { const b = await launch(), p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', e => console.log('GALAT', e.message)); await p.goto(`http://localhost:${port}/${url}`); await p.waitForFunction('window.siap', null, { timeout: 120000 }); return [b, p]; }
async function kerja(k) {
  let [b, p] = await buka(); if (!P) { P = await p.evaluate('potongan'); antre = P.map((x, i) => i).filter(i => !fs.existsSync(nama(i)) && (!E.HANYA || E.HANYA.split(',').includes(String(i)))); total = antre.reduce((a, i) => a + P[i][1] - P[i][0], 0); }
  for (let i, c = 0; (i = antre.shift()) != null;) { const f = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', E.CRF || '20', '-tune', 'animation', '-threads', '1', '-pix_fmt', 'yuv420p', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '12288', nama(i) + '.tmp.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] }); enc.set(i, f);
    try { const r = await p.evaluate(([i, m]) => rekam(i, m), [i, +E.MAKS || 1e9]); await new Promise((z, no) => { f.on('close', x => x ? no(new Error('ffmpeg ' + x)) : z()); f.stdin.end(); }); fs.renameSync(nama(i) + '.tmp.mp4', nama(i)); jadi += r.n; const s = (Date.now() - T0) / 1000; console.log(`${k} #${i} ${r.n}f ${r.ms}ms | ${jadi}/${total} ${(jadi / s).toFixed(2)} f/s sisa ${Math.round((total - jadi) / (jadi / s) / 60)} mnt`, r.err.join(' ')); }
    catch (e) { console.log('ULANG', i, e.message.slice(0, 200)); f.kill('SIGKILL'); antre.push(i); await b.close().catch(() => {}); [b, p] = await buka(); }
    if (++c % 40 === 0) { await b.close(); [b, p] = await buka(); } }
  await b.close();
}
await kerjaAwal(); async function kerjaAwal() { const a = kerja('a'); while (!P) await new Promise(z => setTimeout(z, 200)); await Promise.all([a, ...'bcdefgh'.slice(0, np - 1).split('').map(kerja)]); }
web.close(); console.log('gambar selesai', ((Date.now() - T0) / 1000).toFixed(0), 'dtk');
if (!E.MAKS && !E.HANYA) { fs.writeFileSync(dir + '/daftar.txt', P.map((x, i) => `file '${path.resolve(nama(i))}'`).join('\n')); fs.writeFileSync(dir + '/suara.txt', ['op', 'ep1', 'ep2', 'kartu', 'ep4', 'ep5', 'ep6', 'ep7', 'ed'].map(x => `file '${path.join(root, 'audio', x + '.mp3')}'`).join('\n')); }
process.exit(0);
