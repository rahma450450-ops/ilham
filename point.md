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

## 2026-12-29: Game "Ubin Naga" (slot mahjong tanpa uang)

### Permintaan
- APK mahjong mirip slot mahjong, lengkap dengan SFX dan musik, tanpa uang nyata, supaya kecanduan tidak menghabiskan uang.

### Keputusan
- Karya asli (nama, gambar, musik, SFX sendiri), bukan salinan game orang lain.
- Koin mainan saja: tidak ada top-up, iklan, atau izin internet.
- Peluang dibuat jujur seperti slot asli (balik modal sekitar 95%), ada menu "Statistik Jujur".

### Status: versi 1.0 selesai
- File APK: `ubin-naga/dist/UbinNaga.apk` (Android 7 ke atas).
- Fitur: 5×4 ubin, ubin jatuh beruntun, pengali ×1 ×2 ×3 ×5 (gratis ×2 ×4 ×6 ×10), ubin emas jadi WILD, 3 SCATTER = 10 putaran gratis, turbo, otomatis, musik dan SFX.
- Sudah diuji di browser Chromium dan simulasi 5 juta putaran. **Belum dicoba di HP asli.**

### Cara lanjut di akun/sesi lain
- Repo `rahma450450-ops/ilham`, branch `claude/loving-lamport-y3ri35`, folder `ubin-naga/`.
- Akun lain harus punya akses ke repo itu di GitHub. Kalau tidak, unduh repo sebagai ZIP dan unggah ke sesi baru.
- Bangun ulang: `ubin-naga/build.sh` (alat yang dibutuhkan tertulis di dalamnya). Cek peluang: `node ubin-naga/sim.js`.
- Kunci tanda tangan tidak disimpan di repo, jadi APK hasil bangun ulang perlu hapus aplikasi lama dulu (koin dan statistik ikut terhapus).

### Ide berikutnya (belum dikerjakan)
- Coba di HP, lalu sesuaikan suara, kecepatan, atau tampilan.
- Opsional: batas waktu bermain.
