# Lantai 7

Game bertahan hidup 3D di browser. Nusapura, hari kesembilan wabah: kamu bangun di unit 704 Apartemen Cakrawala, listrik mati, lobi penuh mayat berjalan, dan adikmu belum pulang dari rumah sakit.

![Pemandangan fajar dari balkon unit 704](docs/gambar/balkon.jpg)

| | |
|---|---|
| ![Kampung di belakang ruko](docs/gambar/kampung.jpg) | ![Malam hujan dengan senter](docs/gambar/malam.jpg) |
| ![Jalan bukit menuju menara radio](docs/gambar/bukit.jpg) | ![Rak minimarket](docs/gambar/minimarket.jpg) |

## Isi

- **Kota 5 × 5 km** dengan 23.385 gedung. Semua lantai semua gedung bisa dimasuki dan digeledah: ruko, rumah, kampung, kantor, apartemen, gudang, RSUD, kantor polisi, sekolah, stadion.
- **Cerita** 6 bab, 30 langkah misi, dan 2 akhir. Setelah tamat, permainan lanjut bebas.
- **6 jenis zombie**: pejalan, pelari, perangkak, penjerit, raksasa, dan induk.
- **Senjata** jarak dekat (linggis, golok, kapak) dan api (pistol, shotgun, karabin, AK), plus molotov dan bom rakitan. Mobil bisa disetir.
- **Render** sendiri di WebGL2: material PBR, cahaya pantul dan pantulan lewat ray tracing, awan volumetrik yang diraymarch, kabut bervolume, partikel GPU, hujan dan genangan, siang dan malam.
- **231 suara** dibuat dengan [earshot](https://github.com/Leonxlnx/earshot): tembakan, langkah, zombie, pintu, cuaca, dan suasana.
- **Mode 3+** di Pengaturan mengganti darah dengan debu.

## Menjalankan

Tidak ada proses build. Cukup server berkas biasa (membuka `index.html` langsung dari folder tidak bisa, karena browser memblokir modul):

```
python3 -m http.server 8080
```

Lalu buka `http://localhost:8080`. Butuh browser dengan WebGL2; kartu grafis terpisah disarankan untuk preset Tinggi dan Ultra. Permainan tersimpan otomatis di browser.

## Kontrol

| Tombol | Fungsi |
|---|---|
| W A S D, Shift, C, Spasi | jalan, lari, jongkok, lompat |
| E (tahan) | berinteraksi, menggeledah |
| Klik kiri, klik kanan | menyerang, membidik |
| V, R, G, H, F | mendorong, isi peluru, lempar, obat, senter |
| 1 sampai 6, roda mouse, Q | ganti senjata |
| Tab, M, Esc | tas dan rakitan, peta, jeda |

Di HP, tombol sentuh muncul sendiri. HP memakai mesin gambar sendiri yang ringan dan tajam (`src/gfx/hp.js`): satu tahap gambar langsung ke layar, jarak pandang 300 m. Kelancaran diatur otomatis (Pengaturan > Gambar).

## APK Android

`tools/apk/buat.sh` merakit APK dari game ini tanpa Gradle (Android 7 ke atas, main tanpa internet). Cara pakai dan paket yang dibutuhkan ada di kepala berkasnya. Kunci tanda tangan tidak disimpan di repo.

## Folder

| Folder | Isi |
|---|---|
| `src/` | kode game (`gfx` render, `world` kota, `game` permainan, `ui` antarmuka) |
| `assets/` | model, animasi, tekstur, dan suara yang sudah dipaket |
| `tools/` | pembuat aset; `tools/terbit.sh <folder>` mengumpulkan berkas yang dibutuhkan pemain; `tools/apk/` merakit APK |
| `test/` | uji dunia tanpa browser: `floorcheck.mjs`, `outcheck.mjs`, `walk.mjs`; bot uji di browser: `repl.cjs`, `bantu.js`; batas GPU HP: `batas.cjs`; beban: `ukur.cjs`, `tahap.cjs`, `bagian.cjs`, `laju.cjs`; isi APK: `apk.cjs` |
| `docs/` | [catatan arsitektur](docs/ARSITEKTUR.md) |

Aset pihak ketiga dan lisensinya ada di [CREDITS.md](CREDITS.md). Catatan pengerjaan ada di [point.md](point.md).
