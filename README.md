# Volleyball: Langit Lapangan

Game voli 3D sudut pandang orang pertama, karakter anime, di lapangan terbuka. Berjalan di browser tanpa instalasi, atau sebagai aplikasi Android yang jalan tanpa internet dan bisa main bareng lewat hotspot.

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
| Jump serve | tahan lalu lepas (kencang), tekan untuk lompat, tekan lagi untuk pukul | sama, tombol merah |
| Servis lain | tahan, lepas di zona hijau, tekan lagi saat tangan lurus | sama, tombol merah |
| Terima Skyball | tahan Spasi / klik sampai bola kena tangan | tahan tombol merah |
| Bola tipuan | F / klik kanan | TIP |
| Dorong teman yang pusing | F / klik kanan | DORONG |
| Pilih servis atau penyerang | 1-6 | ketuk namanya |
| Ganti kamera (orang ke-1, ke-2, ke-3) | C | tombol kamera |
| Jeda | Esc | tombol jeda |

Mode Nonton: WASD jalan, seret mouse untuk melihat 360 derajat, roda untuk zoom, C terbang, F ikuti bola. Di HP: jempol kiri jalan, sisi kanan melihat, cubit untuk zoom.

## Mabar lewat hotspot (versi APK)

1. Pasang APK yang sama di semua HP (Android 7 ke atas).
2. Satu HP menyalakan hotspot, HP lain masuk ke wifi itu. Internet tidak dibutuhkan.
3. Satu orang buka **Mabar > Buat ruang**. Yang lain buka **Mabar** lalu ketuk ruang yang muncul.
4. Pilih pemain: satu tim atau tim sebelah. Tuan rumah menekan **Mulai main**. Maksimal 6 orang, sisanya komputer.

Kalau ruang tidak muncul, ketik alamat yang tertera di layar tuan rumah.

## Membuat APK

```
apt-get install -y aapt dalvik-exchange zipalign apksigner libandroid-23-java openjdk-21-jdk-headless
KEYSTORE=/lokasi/kunci.jks KEYPASS=sandi android/build.sh   # hasil: dist/skyball.apk
android/test/run.sh                                         # tes jaringan di komputer
```

Pakai kunci yang sama setiap kali. Pembaruan dengan kunci lain ditolak Android sampai aplikasi lama dihapus. Kunci tidak disimpan di repo ini. Naikkan `versionCode` di `android/AndroidManifest.xml` untuk setiap rilis.

Catatan diskusi, keputusan, dan peta berkas ada di `point.md`.

## Sumber aset

- Suara: [earshot](assets/sfx/LICENSE-EARSHOT.md) oleh Leon Lin (MIT).
- Karakter dasar: sampel VRoid (CC0), seragam dibuat lewat `tools/build_chars.py`.
- Latar: Poly Haven (CC0).
- three.js (MIT).
