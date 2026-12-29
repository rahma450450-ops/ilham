// node tools/credits.mjs <scratch>: tulis CREDITS.md dari daftar aset yang benar-benar dipakai + metadata Objaverse
import fs from 'fs'; import { PROPS } from './props.list.mjs';
const S = process.argv[2], M = new Map(); for (const l of fs.readFileSync(`${S}/obja/all.jsonl`, 'utf8').split('\n')) if (l) { const x = JSON.parse(l); M.set(x.uid, x); }
const L = { by: ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'], cc0: ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'] };
const row = (uid, use) => { const x = M.get(uid); if (!x) { console.log('tak ada metadata', uid, use); return `| ${use} | \`${uid}\` | ? | ? |`; } const l = L[x.lic] || [x.lic, '']; return `| ${use} | [${x.name.replace(/\|/g, '/')}](${x.url}) | ${x.user} | [${l[0]}](${l[1]}) |`; };
const by = new Map(); for (const p of PROPS) if (p.f.startsWith('glb/')) { const u = p.f.slice(4, -4); by.set(u, [...(by.get(u) || []), p.k]); }
const fps = JSON.parse(fs.readFileSync('assets/fps.json')).w.map(w => [w.uid, 'senjata ' + w.name]), Z = [['73ef58af341e46afba1da53366ed79cf', 'zombie kurus + animasi'], ['f37f43b23fd541df8a2926571acfce70', 'zombie ghoul + animasi'], ['a024c6592c85493ea36f66e74903736f', 'zombie raksasa'], ['d2f9be4f379a410f8c88745921bde6a0', 'zombie penjerit']];
const names = d => [...new Set(PROPS.filter(p => p.f.startsWith(d + '/')).map(p => p.f.slice(3, -4)))].sort().join(', '), mats = JSON.parse(fs.readFileSync('assets/mat/mats.json')), ml = (Array.isArray(mats) ? mats : mats.mats || Object.values(mats)).map(m => m.src).filter(Boolean);
fs.writeFileSync('CREDITS.md', `# Kredit dan lisensi

Kode game di \`src/\`, \`tools/\`, \`test/\` dibuat khusus untuk proyek ini. Aset di bawah milik pembuatnya masing-masing. Semua model diubah: ukuran, jumlah segitiga, tekstur, dan rig disesuaikan untuk game.

## Suara
Semua SFX dan ambient dirender dengan **earshot** (https://github.com/Leonxlnx/earshot, lisensi MIT) lewat resep di \`tools/sfx/build_sfx.py\`.

## Karakter dan animasi
- Avatar manusia: **Microsoft Rocketbox** (https://github.com/microsoft/Microsoft-Rocketbox), MIT, © Microsoft Corporation.
- Mocap jalan dan lari: **100STYLE** (https://www.ianxmason.com/100style/), Ian Mason dkk., CC BY 4.0.

| Dipakai untuk | Karya | Pembuat | Lisensi |
|---|---|---|---|
${Z.map(([u, n]) => row(u, n)).join('\n')}

## Senjata orang pertama
| Dipakai untuk | Karya | Pembuat | Lisensi |
|---|---|---|---|
${fps.map(([u, n]) => row(u, n)).join('\n')}

## Kendaraan, properti jalan, barang, tanaman
| Dipakai untuk | Karya | Pembuat | Lisensi |
|---|---|---|---|
${[...by].map(([u, k]) => row(u, k.join(', '))).join('\n')}

## Perabot
- **Amazon Berkeley Objects** (https://amazon-berkeley-objects.s3.amazonaws.com/index.html), © Amazon.com, CC BY 4.0. Id: ${names('ab')}.
- **NVIDIA SimReady** (https://docs.omniverse.nvidia.com/simready/latest/index.html), © NVIDIA, CC BY 4.0. Id: ${names('sr')}.

## Tekstur PBR
**Poly Haven** (https://polyhaven.com), CC0. Id: ${[...new Set(ml)].join(', ')}.

## Pustaka
- **meshoptimizer** decoder (https://github.com/zeux/meshoptimizer), MIT, © Arseny Kapoulkine.
- Alat bangun saja (tidak ikut dikirim): glTF-Transform, sharp, three.js, Draco.
`); console.log('CREDITS.md', by.size + fps.length + Z.length, 'model');
