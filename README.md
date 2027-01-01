# ilham

## Traktor Bugis

Simulasi traktor tangan 3D dengan kamera orang pertama, berlatar kampung dan sawah Bugis.

**Main tanpa internet:** unduh `traktor-bugis.html`, lalu buka di Chrome. Semua gambar dan suara sudah ada di dalam berkas itu.

**Main dari kode sumber:** jalankan `python3 -m http.server` di folder ini, lalu buka `http://localhost:8000`.

### Urutan kerja

1. Di rumah: suruh Ana' memasang salaga dan mengikat rakkala di depan traktor, engkol mesin, lalu pegang setang.
2. Di jalan: sekitar 650 meter, ada jembatan dan tanjakan. Di tanjakan pakai gigi 3 sampai 5. Gigi 6 ke atas membuat mesin mati.
3. Di sawah: salaga tiga petak sampai rata, suruh Ana' mengganti alat, lalu rakkala tiga petak.

### Kendali

| Layar sentuh | Komputer | Guna |
|---|---|---|
| Kopling kiri, Kopling kanan (tahan) | A, D | Belok |
| Kopling utama | Spasi | Tahan atau lepas tenaga mesin, sekaligus rem |
| Gas | W, S | Putaran mesin |
| 1–8, N, R | 1–8, 0, R | Gigi, hanya saat kopling utama ditahan |
| Angkat / Turunkan | F | Salaga atau rakkala |
| Ana', Indo' | G, B | Perintah keluarga |
| Tombol kuning | E | Engkol, pegang setang, makan bekal |
| Ikon kamera | C | Kamera orang pertama atau dari belakang |

### Isi folder

- `index.html`: halaman dan tampilan tombol
- `js/dunia.js`: medan, jalan, rumah, pohon; `js/sawah.js`: tiga petak dan tanah yang berubah; `js/traktor.js`: model dan fisika traktor; `js/orang.js`: keluarga dan hewan; `js/suara.js`; `js/main.js`: tugas, kamera, tombol, simpan
- `satukan.py`: membuat `traktor-bugis.html` dari semua berkas di atas. Jalankan lagi setiap kali kode berubah.
- `SUMBER.md`: asal suara, tekstur, dan lisensinya
- `point.md`: catatan diskusi
