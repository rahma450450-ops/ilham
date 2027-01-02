# Hukum Kelima

Game RPG aksi shounen 3D untuk HP. Enam hero, lima markas, lima bos. Kuncinya: menghindar.

- **Main:** pasang `HukumKelima.apk` di HP Android (Android 8 ke atas), atau buka folder `game/` lewat server web apa saja.
- **Mabar tanpa internet:** nyalakan hotspot, buka game, tekan *Mabar lokal*, lalu *Jadi tuan rumah*. Teman terhubung ke hotspot itu, lalu tekan *Gabung* di aplikasinya atau membuka alamat yang tampil di browser (iPhone juga bisa). Maksimal 4 pemain.

| Folder | Isi |
|---|---|
| `game/` | Game-nya (three.js, tanpa proses build). Data hero, bos, dan cerita ada di `js/data.js` |
| `android/` | Aplikasi Android dan server mabar |
| `tools/` | Pembuat aset: gerakan, karakter, markas, potret, suara, APK |
| `test/` | `node test/uji.js` (satu pemain) dan `node test/mabar.js <folder class>` (dua pemain) |

Catatan lengkap ada di [point.md](point.md), kredit di [CREDITS.md](CREDITS.md).
