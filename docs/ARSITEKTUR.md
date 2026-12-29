# Arsitektur game (catatan teknis)

Game browser 3D: **WebGL2 mentah** lewat lapisan tipis sendiri (`src/gl.js`) dan matematika sendiri (`src/m.js`), ES module biasa tanpa bundler. three.js **hanya** dipakai di pipeline aset (Node), tidak saat game jalan.

## Render (deferred, shader buatan sendiri)
- **G-buffer**: albedo+AO, normal oktahedral+roughness+flag logam, emisif/ID material, kedalaman.
- **Decal** layar penuh terpisah: darah, lubang peluru, poster.
- **Bayangan**: 3-4 cascade matahari/bulan, bayangan senter.
- **Ray tracing**: BVH kotak (OBB) bangunan/dinding/perabot/mobil di sekitar pemain, dibuat di JS, disimpan di tekstur RGBA32F, ditelusuri di fragment shader. Dipakai untuk GI/AO dan pantulan (jalan basah, kaca, lantai). Hasil diakumulasi per waktu lalu difilter à-trous.
- **Awan volumetrik**: raymarch lapisan 1200-3500 m, noise Perlin-Worley 3D dibuat di GPU, bisa ditembus kamera (mode drone), bayangan awan di tanah.
- **Partikel GPU**: posisi/kecepatan di tekstur float (ping-pong), tabrakan dengan depth buffer, asap/api/percikan/debu/darah/bara.
- **Pasca-proses**: TAA, bloom, exposure otomatis, tone mapping, grading, vignette, grain.
- Preset Rendah/Sedang/Tinggi/Ultra + resolusi dinamis.

## Dunia
- 5120 x 5120 m, chunk 128 m, kota fiksi **Nusapura**. Kota rata di y=0, bukit dan menara radio di utara, sungai x≈700, pantai dan pelabuhan di selatan.
- Bangunan jauh: fasad dengan interior mapping. Bangunan dekat: dinding asli berlubang pintu/jendela, denah dari seed, tangga sampai atap, perabot, wadah barang yang statusnya tersimpan.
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

## Senjata orang pertama: rentang klip (detik)
Ruang model: +Z depan, +Y atas, kiri = +X, meter. Kamera dipasang di ruang model lalu dibalik jadi view.

| | tembak | isi ulang (kosong) | isi ulang | tarik | diam | hantam | kamera pinggang | kamera bidik |
|---|---|---|---|---|---|---|---|---|
| pistol | 7.48-7.80 | 0.42-2.15 | sama, slide dikunci | 4.65-5.93 | 5.93 | 6.83-7.48 | .1,.25,-.05 p-6 | 0,.171,-.12 |
| shotgun | 0-0.43 + pompa 0.43-1.13 | mulai 1.13-1.42, ulang 1.42-2.50, selesai 2.60-2.95 | sama | 3.35-4.25 | 4.25 | 5.32-6.0 | .1,.23,-.2 p-4 | 0,.183,-.2 |
| karabin | 0-0.22 | 2.28-4.48 | 0.28-2.28 | 4.6-5.92 | 5.92 | 6.82-7.40 | .1,.24,-.2 p-4 | 0,.222,-.12 |
| ak | 0-0.25 | 0.25-3.25 | 3.25-5.08 | 5.2-6.62 | 6.62 | 7.38-8.10 | .1,.24,-.2 p-4 | 0,.187,-.2 |
| linggis | tebas 1.17-1.85, 1.85-2.48, 2.48-3.18, 3.18-3.92 | | | 4.15-4.57 | 0-1.17 | | .02,.26,-.18 p-4 | |
