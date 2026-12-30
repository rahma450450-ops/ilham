# SKYBALL: Langit Lapangan

Game voli 3D sudut pandang orang pertama, karakter anime, di lapangan terbuka. Berjalan di browser, tanpa instalasi.

## Menjalankan

```
python3 -m http.server 8000
```

Buka `http://localhost:8000`. Membuka `index.html` langsung dari folder tidak bisa, karena browser memblokir modul dari `file://`.

## Kontrol

| Aksi | Keyboard/mouse | Sentuh |
| --- | --- | --- |
| Gerak | WASD / panah | jempol kiri |
| Terima, umpan, lompat, smash, blok | Spasi / klik | tombol merah |
| Servis | tahan, lepas di zona hijau, tekan lagi saat tangan lurus | sama, tombol merah |
| Terima Skyball | tahan Spasi / klik sampai bola kena tangan | tahan tombol merah |
| Bola tipuan | F / klik kanan | TIP |
| Dorong teman yang pusing | F / klik kanan | DORONG |
| Pilih servis atau penyerang | 1-5 | ketuk namanya |
| Ganti kamera (orang ke-1, ke-2, ke-3) | C | tombol kamera |
| Jeda | Esc | tombol jeda |

Mode Nonton: WASD jalan, seret mouse untuk melihat 360 derajat, roda untuk zoom, C terbang, F ikuti bola. Di HP: jempol kiri jalan, sisi kanan melihat, cubit untuk zoom.

Catatan diskusi, keputusan, dan peta berkas ada di `point.md`.

## Sumber aset

- Suara: [earshot](assets/sfx/LICENSE-EARSHOT.md) oleh Leon Lin (MIT).
- Karakter dasar: sampel VRoid (CC0), seragam dibuat lewat `tools/build_chars.py`.
- Latar: Poly Haven (CC0).
- three.js (MIT).
