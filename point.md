# Catatan Diskusi

## 2026-12-26: Instalasi plugin `claude-code-setup`

- Perintah `/plugin install claude-code-setup@claude-plugins-official` **gagal**: `/plugin` tidak tersedia di sesi cloud.
- Hasil cek: plugin **belum terinstal**.
- Plugin yang sudah aktif di sesi: `muapi-ai-fight-scene`, `ponytail`, `anime-pixel-hemat`, `unreal-engine-skills-for-claude-code`.
- `claude-code-setup` (buatan Anthropic, v1.0.1) ada di katalog Anthropic Directory. Fungsinya: menganalisis codebase lalu merekomendasikan hooks, skills, MCP server, dan subagent.
- Kartu instal sudah ditampilkan di chat.
- File `point.md` ini disimpan di branch `claude/determined-keller-hsztbh`.

## Langkah berikutnya

1. Klik instal di kartu tersebut.
2. Mulai sesi baru kalau plugin belum muncul di sesi ini.
3. Repo `ilham` masih kosong (hanya `README.md`), jadi rekomendasi plugin baru berguna setelah ada kode.

---

# Game: Kedai Kartu Arkana (2026-12-26)

## Permintaan

Pesan yang masuk hanya memuat bagian akhir spesifikasi (menu, HUD, siklus waktu, acara, tutorial, dan poin 10 persyaratan teknis). **Poin 1 sampai awal 9 tidak ikut terkirim.** Bagian yang hilang diisi dengan keputusan sendiri, lihat di bawah. Kalau poin aslinya ada, kirim lalu sesuaikan.

## Keputusan yang diambil

- Tema: toko kartu koleksi di Indonesia, nama kedai bisa diganti pemain.
- 64 karakter orisinal: 8 elemen x 8, tier Umum 24, Langka 16, Epik 8, Legendaris 8, Mitos 8. Nama, statistik, kemampuan, dan pasangan kelemahan semuanya berbeda.
- Elemen: Api, Air, Rimba, Petir, Batu, Angin, Bayang, Cahaya.
- Duel 3 lawan 3 bergiliran: Serang, Kemampuan (pakai energi), Bertahan, Ganti.
- Jam buka 08.00 sampai 22.00. Waktu hanya berjalan saat toko buka dan tidak ada panel terbuka.
- Hari 1 = Kamis. Jumat Malam Duel, Sabtu Turnamen, Minggu Pameran Kolektor, plus tema akhir pekan bergilir.
- Uang awal Rp 250.000. Peningkatan: rak, mesin cetak, kasir pembantu, dekorasi, meja arena.
- Semua gambar digambar kode, semua suara disintesis. Tidak ada API berbayar dan tidak ada permintaan internet saat bermain.

## Struktur

| Berkas | Isi |
|---|---|
| `js/economy.js` | uang, harga pasar, reputasi, peningkatan, tutup hari |
| `js/npc.js` | pelanggan, antrean, percakapan, pesanan khusus |
| `js/cards.js`, `js/cards-data.js` | aturan kartu, paket, kartu buatan, data 64 karakter |
| `js/battle.js` | mesin duel dan AI |
| `js/inventory.js` | stok, rak, cetak, dek |
| `js/storage.js` | simpan/muat (IndexedDB, cadangan localStorage), pengaturan, kode ekspor |
| `js/events.js`, `js/time.js` | kalender, turnamen, pameran, jam |
| `js/ui.js`, `js/panels.js`, `js/duel-ui.js`, `js/tutorial.js`, `js/main.js` | antarmuka |
| `js/world.js`, `js/arena.js`, `js/art.js`, `js/audio.js` | toko 3D, arena 3D, gambar, suara |
| `tests/logic.mjs` | uji logika (`npm test`) |
| `build.mjs` | membuat `dist/kedai-kartu.html`, satu berkas mandiri |

## Keseimbangan (hasil simulasi)

- Bot 28 hari: uang sekitar Rp 1,75 juta, reputasi 730, tingkat 7.
- Duel rata-rata sekitar 14 ronde.

## Status uji

Sudah lolos di Chromium: tutorial penuh, lima jenis pelanggan, pesanan khusus, laporan hari, duel, ganti kartu paksa, turnamen sampai juara, pameran, buka paket, lima peningkatan, simpan/muat slot, kode ekspor/impor, Continue setelah muat ulang, pengaturan, koleksi, layar 800x360, 390x800, 1366x768, mode tanpa WebGL, dan berkas mandiri lewat `file://`.

Belum diuji: kelancaran (FPS) dan suara di HP Android asli. Kalau berat, turunkan Settings > kualitas grafis.

## Langkah berikutnya

1. Pemain mencoba di HP, catat yang terasa berat atau membingungkan.
2. Kirim poin 1 sampai 9 spesifikasi asli supaya bagian yang ditebak bisa dicocokkan.
3. Lanjut di akun lain: buka repo `ilham`, branch `claude/bold-planck-gl8mln`, minta Claude membaca `point.md`.

## Tautan

- Halaman main (privat, hanya akun pembuat): https://claude.ai/artifact/HyP1rEhNo8yexN8mi39tN6
- Berkas mandiri: `dist/kedai-kartu.html`
- Simpanan tidak ikut pindah antar perangkat atau antar halaman. Pakai Save/Load > kode ekspor untuk memindahkannya.
