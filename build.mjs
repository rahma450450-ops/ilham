// Membuat satu berkas HTML mandiri (dist/kedai-kartu.html) yang bisa dibuka langsung di HP atau PC
// tanpa server dan tanpa internet. Jalankan: npm install && npm run build
import { build } from 'esbuild';
import { readFileSync as rd, writeFileSync, mkdirSync } from 'node:fs';

const js = (await build({ entryPoints: ['js/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false, legalComments: 'none' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = rd('css/game.css', 'utf8').replace(/url\(["']?\.\.\/(fonts\/[^"')]+)["']?\)/g, (_, f) => `url(data:font/woff2;base64,${rd(f).toString('base64')})`);
const lic = `Three.js (MIT)\n${rd('lib/three.LICENSE', 'utf8')}\nFont Lilita One dan Nunito: SIL Open Font License 1.1, lihat folder fonts di repositori.`.replace(/--/g, '- -');
let html = rd('index.html', 'utf8');
const swap = (re, to) => { if (!re.test(html)) throw new Error('Tidak ditemukan di index.html: ' + re); html = html.replace(re, () => to); };
swap(/<link[^>]+css\/game\.css[^>]*>/, `<style>${css}</style>`);
swap(/<script[^>]+js\/main\.js[^>]*><\/script>/, '');
html = html.replace(/<link[^>]+(modulepreload|preload)[^>]*>/g, '');
html = html.includes('</body>') ? html.replace('</body>', () => `<script>${js}</script></body>`) : html + `<script>${js}</script>`;
html += `\n<!--\n${lic}\n-->\n`;
mkdirSync('dist', { recursive: true }); writeFileSync('dist/kedai-kartu.html', html);
console.log('dist/kedai-kartu.html', (html.length / 1024).toFixed(0) + ' KB');
