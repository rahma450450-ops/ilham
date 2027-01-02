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

## 2027-01-01: Game RPG shounen 3D

### Permintaan
- Hero + rank: Paslacti (A), BigBom (B), Snc (S), Ghost Universal (SS), The Agoun (C), One Hit (A). Tiap hero punya kekuatan sendiri.
- Story dengan 5 bos utama, tiap bos punya kekuatan abstrak dan markas sendiri. Inti permainan: menghindar.
- SFX dicari di web, gerakan realistis dari referensi/animasi di web.

### Hasil vote
- Gaya: **3D Blender**
- Perangkat: **HP saja**
- Mabar: **lokal offline lewat hotspot/WiFi**
- Bahasa teks: **Indonesia netral** (tanpa slang/istilah lokal)

### Keputusan desain (judul: **Hukum Kelima**)
- "Kekuatan abstrak dan low" diartikan: tiap bos punya 3 serangan **abstrak** (Hukum) dan 2 serangan **dasar/low**.
- 5 bos + markas: Gravor (Berat, Benteng Jangkar), Silentia (Sunyi, Katedral Tanpa Suara), Chronex (Waktu, Pabrik Jam Abadi), Specula (Cermin, Istana Seribu Pantulan), Nihil (Hampa, Singgasana yang Terhapus).
- Tiap stage: halaman markas (gelombang 1), jembatan, ruang utama (gelombang 2), lalu bos.
- RPG: level 1-30, 4 stat per hero (kuat, tahan, fokus, gesit), 5 Inti dari bos.
- Mabar: satu HP Android jadi tuan rumah (APK berisi server kecil), teman masuk lewat aplikasi atau browser di hotspot yang sama. Maksimal 4 pemain.

### Teknis
- `game/` = game (three.js, tanpa proses build). `tools/` = skrip pembuat aset.
- Gerakan: data motion capture asli CMU (orang sungguhan), dipotong jadi 27 klip oleh `tools/build_anims.py`.
- Model hero/bos dan markas dibuat di Blender lewat `tools/build_chars.py` dan `tools/build_arenas.py`.
- Suara: 42 berkas Freesound lisensi CC0, daftar di `CREDITS-SFX.md`.
