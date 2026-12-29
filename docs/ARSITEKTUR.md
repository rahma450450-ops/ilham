# Arsitektur game (catatan teknis)

Game browser 3D: **WebGL2 mentah** lewat lapisan tipis sendiri (`src/gl.js`) dan matematika sendiri (`src/m.js`), ES module biasa tanpa bundler. three.js **hanya** dipakai di pipeline aset (Node), tidak saat game jalan.

## Render (deferred, shader buatan sendiri)
Urutan satu bingkai ada di `render()` dalam `src/gfx/renderer.js`.

- **G-buffer** hanya dua tekstur: `tA` (akar albedo + AO material) dan `tN` rgb10a2 (normal oktahedral, roughness, kelas 2 bit: 0 biasa, 1 logam, 2 tembus cahaya, 3 emisif). Emisif memakai albedo sebagai warna dan roughness sebagai log2 kecerahan.
- **Decal** digambar ke G-buffer sebelum pencahayaan: darah, lubang peluru, gosong, poster.
- **Bayangan**: 4 cascade matahari atau bulan dengan penumbra sesuai jarak penghalang, satu peta untuk senter dan lampu mobil. Cascade jauh diperbarui tiap beberapa bingkai.
- **Ray tracing** (`src/gfx/bvh.js`, `light.js`): BVH berisi maksimal 8.192 kotak berarah (dinding, lantai, perabot, mobil, tanah) di sekitar pemain, disusun di JS dan ditelusuri di fragment shader. Setengah resolusi: cahaya pantul 1 sinar per piksel, diakumulasi antar bingkai, dihaluskan à-trous; pantulan mengikuti roughness, dengan sinar layar dulu lalu BVH.
  - Kotak tidak boleh menonjol dari permukaan yang terlihat, kalau tidak muncul bercak gelap. Kotak medan diletakkan di titik terendah selnya.
  - Sinar yang mulai di dalam kotak memakai rata-rata cahaya ruangan (`tAv`), bukan hitam.
- **AO**: GTAO setengah resolusi, dihaluskan, dipakai juga untuk meredam pantulan.
- **Cahaya sekitar**: peta lingkungan oktahedral 128² (langit + awan) yang dicicil per petak, ditambah rata-rata cahaya ruangan 32² dari sinar probe.
- **Awan volumetrik**: raymarch lapisan awan dengan noise Perlin-Worley 3D buatan GPU, resolusi dikurangi 3 sampai 6 kali sesuai preset lalu direproyeksi. Bayangan awan jatuh ke kota.
- **Kabut volumetrik**: raymarch dengan bayangan matahari, senter, dan lampu.
- **Basah**: peta tinggi dari atas (64 m) menentukan bagian yang kena hujan. Genangan hanya di permukaan rata.
- **Partikel GPU**: posisi dan kecepatan di tekstur float, menabrak kedalaman layar; asap, api, percikan, debu, darah, bara.
- **Pasca-proses**: TAA, bloom, eksposur otomatis, tone mapping, grading, vignette, grain.
- **Preset** di awal `renderer.js`: rendah (tanpa ray tracing), sedang (cahaya pantul), tinggi dan ultra (ditambah pantulan).
- **Resolusi dinamis** (`pace()` di `src/main.js`): menurunkan skala hanya setelah 1,8 detik lambat. Kalau penurunan tidak membantu, gambar dikembalikan tajam dan percobaan berikutnya ditunda.

## Dunia
- 5.120 × 5.120 m, 40 × 40 blok (±128 m), kota fiksi **Nusapura**, 23.385 gedung. Utara = −Z. Kota rata di y=0, bukit dan menara radio di utara, sungai x≈700, pantai dan pelabuhan di selatan.
- `plan.js` menentukan segalanya dari benih: zona, jalan, blok, gedung. Nomor gedung = nomor blok × 64 + urutan, jadi menambah gedung di akhir satu blok tidak menggeser yang lain, dan satu blok maksimal 63 gedung. Kapasitas gedung jauh: `cap` di `geo2.js`.
- `floors.js` + `interior.js`: denah, perabot, pintu, tangga, dan wadah barang tiap lantai, dibuat di Web Worker saat pemain mendekat. `goods.js`: barang rak toko dengan lembar label.
- `outdoor.js`: jalan, tanah, medan, jalan bukit, pagar, pohon, kampung di tengah blok ruko, mobil, tiang, papan nama.
- `stream.js` memuat dan melepas petak, menyusun BVH; `collide.js` tabrakan (kisi maksimal ±200 ribu sel) dan navigasi zombie bertingkat.
- Gedung jauh memakai fasad dengan interior mapping; gedung dekat diganti dinding asli berlubang pintu dan jendela.
- Segitiga harus berlawanan arah jarum jam dilihat dari sisi yang tampak. Sisi belakang dibuang.
- Mulai di Apartemen Cakrawala lantai 7 unit 704.

## Karakter
- Skeleton kanonik 21 tulang (`tools/humanoid.mjs`), semua avatar dan animasi dipetakan ke sini.
- Mesh tetap di pose bind; skin matrix = `[Rg*A | P - Rg*A*Pbind]`.
- Zombi digambar instanced, pose dihitung CPU, matriks di tekstur tulang.

## Pipeline aset
| Skrip | Hasil |
|---|---|
| `tools/build_materials.py` | `assets/mat` (34 material PBR) |
| `tools/build_chars.mjs` | `assets/chars.*`, `assets/ch` |
| `tools/build_clips.mjs` | `assets/clips.*` |
| `tools/fetch_props.mjs`, `tools/build_props.mjs <scratch> i/4`, `tools/pack_props.mjs` | `assets/props.*`, `assets/pr` (lembar atlas) |
| `tools/build_fps.mjs`, `tools/fps_info.mjs` | `assets/fps.*`, `assets/fp` (tangan + senjata) |
| `tools/sfx/build_sfx.py`, `pack_sfx.py` | `assets/sfx` (earshot, MP3 dalam satu paket) |
| `tools/credits.mjs` | `CREDITS.md` |
| `tools/ukuran.mjs` | `assets/ukuran.json` (ukuran unduhan untuk bilah muat; jalankan lagi kalau aset berubah) |

## Senjata orang pertama: rentang klip (detik)
Ruang model: +Z depan, +Y atas, kiri = +X, meter. Kamera dipasang di ruang model lalu dibalik jadi view.

| | tembak | isi ulang (kosong) | isi ulang | tarik | diam | hantam | kamera pinggang | kamera bidik |
|---|---|---|---|---|---|---|---|---|
| pistol | 7.48-7.80 | 0.42-2.15 | sama, slide dikunci | 4.65-5.93 | 5.93 | 6.83-7.48 | .1,.25,-.05 p-6 | 0,.171,-.12 |
| shotgun | 0-0.43 + pompa 0.43-1.13 | mulai 1.13-1.42, ulang 1.42-2.50, selesai 2.60-2.95 | sama | 3.35-4.25 | 4.25 | 5.32-6.0 | .1,.23,-.2 p-4 | 0,.183,-.2 |
| karabin | 0-0.22 | 2.28-4.48 | 0.28-2.28 | 4.6-5.92 | 5.92 | 6.82-7.40 | .1,.24,-.2 p-4 | 0,.222,-.12 |
| ak | 0-0.25 | 0.25-3.25 | 3.25-5.08 | 5.2-6.62 | 6.62 | 7.38-8.10 | .1,.24,-.2 p-4 | 0,.187,-.2 |
| linggis | tebas 1.17-1.85, 1.85-2.48, 2.48-3.18, 3.18-3.92 | | | 4.15-4.57 | 0-1.17 | | .02,.26,-.18 p-4 | |

## Menguji
| Perintah | Isi |
|---|---|
| `node test/floorcheck.mjs` | semua jenis denah: ruangan buntu, tangga, NaN |
| `node test/outcheck.mjs` | seluruh detail luar + tanah: NaN, waktu, ukuran |
| `node test/walk.mjs` | bot berjalan di 7 rute cerita memakai tabrakan yang sama dengan game |
| `node test/repl.cjs <port> "uji&q=tinggi&s=0.6&dyn=0" 960 540` | game di Chromium tanpa layar, dikendalikan lewat `test/e.sh <port> '<js>'`; pembantu di `test/bantu.js` |
