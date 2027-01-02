# Hukum Kelima

Game RPG aksi 3D dunia terbuka untuk HP. Enam petarung, enam unsur, lima Penguasa setinggi 12 sampai 80 meter yang wujud aslinya memenuhi langit.

- **Main:** pasang `HukumKelima.apk` di HP Android (Android 8 ke atas), atau buka folder `game/` lewat server web apa saja.
- **Mabar tanpa internet:** nyalakan hotspot, buka game, tekan *Mabar lokal*, lalu *Buka duniaku*. Teman terhubung ke hotspot itu, lalu tekan *Gabung teman* di aplikasinya atau membuka alamat yang tampil di browser (iPhone juga bisa). Maksimal 4 pemain.

| Folder | Isi |
|---|---|
| `game/` | Game-nya (three.js, tanpa proses build). Teks, petarung, dan Inti ada di `js/data.js`, angka bos di `js/boss.js`, angka monster di `js/mobs.js` |
| `android/` | Aplikasi Android dan server mabar |
| `tools/` | Pembuat aset: bos, monster, petarung, dunia, gerakan, suara, APK |
| `test/` | `node test/uji.js dunia`, `node test/uji.js bos 0..4`, dan `node test/mabar.js <folder class>` (dua pemain) |

Catatan lengkap ada di [point.md](point.md), kredit di [CREDITS.md](CREDITS.md).
