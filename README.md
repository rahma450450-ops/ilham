# ilham

## Traktor Bugis

Simulasi traktor tangan 3D dengan kamera orang pertama, berlatar kampung dan sawah Bugis.

**Main tanpa internet:** unduh `traktor-bugis.html`, lalu buka di Chrome. Semua gambar dan suara sudah ada di dalam berkas itu.

**Main dari kode sumber:** jalankan `python3 -m http.server` di folder ini, lalu buka `http://localhost:8000`.

### Urutan kerja

1. Di rumah: suruh Ana' memasang salaga dan mengikat rakkala di depan traktor, engkol mesin, lalu pegang setang.
2. Di jalan: sekitar 650 meter, ada jembatan dan tanjakan. Sawah bukit lebih dulu (kiri jalan), sawah lembah di ujung.
3. Di sawah: 18 petak, ada yang luas, panjang, dan sempit. Bebas membajak petak mana saja dan dari arah mana saja. Kalau disalaga dulu, tanah lebih lunak dan rakkala lebih ringan.
4. Upah dihitung per petak yang selesai. Hari kerja ditutup dari menu jeda.

### Kendali

| Layar sentuh | Komputer | Guna |
|---|---|---|
| Dua joystick didorong | W | Maju |
| Joystick kiri atau kanan ditarik | A, D | Belok ke sisi itu |
| Dua joystick ditarik ke belakang | S | Mundur |
| Tuas jalan | Spasi | Traktor jalan sendiri, atau berhenti |
| Gas | X, Z | Putaran mesin |
| Rakkala pasang no 1–6 | 1–6 | 1 paling kiri, 3 di tengah, 6 paling kanan. Hanya saat rakkala terangkat |
| Angkat / Turunkan | F | Salaga atau rakkala |
| Ana', Indo' | G, B | Perintah keluarga |
| Tombol kuning | E | Engkol, pegang setang, makan bekal |
| Ikon kamera | C | Kamera orang pertama atau dari belakang |

### Isi folder

- `index.html`: halaman dan tampilan tombol
- `js/dunia.js`: medan, jalan, rumah, pohon; `js/sawah.js`: 18 petak dan tanah yang berubah; `js/traktor.js`: model dan fisika traktor; `js/orang.js`: keluarga dan hewan; `js/suara.js`; `js/main.js`: tugas, kamera, tombol, simpan
- `satukan.py`: membuat `traktor-bugis.html` dari semua berkas di atas. Jalankan lagi setiap kali kode berubah.
- `SUMBER.md`: asal suara, tekstur, dan lisensinya
- `point.md`: catatan diskusi
