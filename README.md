# Kedai Kartu Arkana

Game simulasi toko kartu 3D berbahasa Indonesia. Rancang kartumu sendiri, buka paket, pasang harga, layani pelanggan, lalu bertarung 3 lawan 3 di arena.

## Cara main

- **Paling mudah:** unduh `dist/kedai-kartu.html`, lalu buka di Chrome (Android atau PC). Tidak perlu internet.
- **Dari kode sumber:** `npm start`, lalu buka alamat yang muncul. Berkas `index.html` di akar repo memakai modul JavaScript, jadi harus lewat server.

## Pengembangan

- `npm test` menjalankan uji logika tanpa browser.
- `npm install && npm run build` membuat ulang `dist/kedai-kartu.html`.
- Peta modul dan angka keseimbangan ada di `point.md`.

## Lisensi aset

Semua gambar digambar oleh kode di `js/art.js`, dan semua suara disintesis di `js/audio.js`. Three.js memakai lisensi MIT. Font Lilita One dan Nunito memakai SIL OFL 1.1 (teks lisensi ada di `fonts/`).
