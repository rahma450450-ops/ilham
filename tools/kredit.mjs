// CREDITS.md -> assets/kredit.json (dipakai layar Tentang)
import fs from 'fs'; const t = fs.readFileSync(new URL('../CREDITS.md', import.meta.url), 'utf8'), L = [];
for (const l of t.split('\n')) { const m = /^\| ([^|]+) \| \[(.+)\]\((https[^)]+)\) \| ([^|]+) \| \[([^\]]+)\]/.exec(l); if (m) L.push([m[2].replace(/\]\s*$/, ''), m[3], m[4].trim(), m[5]]); }
const seen = new Set(), O = L.filter(q => !seen.has(q[1]) && seen.add(q[1])); fs.writeFileSync(new URL('../assets/kredit.json', import.meta.url), JSON.stringify(O)); console.log(O.length, 'karya');
