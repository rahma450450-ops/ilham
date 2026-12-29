# Arsitektur game (catatan teknis)

Game browser 3D: WebGL2 + three.js r188, ES module biasa tanpa bundler. Semua dibuat dari kode di `src/` dan aset di `assets/`.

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
| `tools/build_props.mjs` | `assets/props.*`, `assets/pr` |
| `tools/sfx/*.py` | `assets/sfx` (earshot) |
