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

## 2026-12-27: Proyek animasi "ARKA × KALA" (pertarungan anime 3D, 2 menit)

**Permintaan:** animasi pertarungan dahsyat 3D epic gaya anime, durasi 2 menit, gerakan bagus.

**Keputusan:**
- Dibuat 3D sungguhan (bukan AI video berbayar): Three.js + shader anime (MToon), dirender per frame di Chromium, lalu digabung dengan ffmpeg. Biaya: gratis.
- Karakter: model VRoid CC0 dari repo `madjin/vrm-samples` (`HairSample_Male` = ARKA, `Sakurada_Fumiriya` = KALA, diwarnai ulang).
- Gerakan: mocap CMU (bebas pakai, repo `una-dinosauria/cmu-mocap`) + pose kunci buatan sendiri + IK agar pukulan benar-benar kena.
- Musik dan efek suara: disintesis sendiri dengan Python.
- Target: 1920x1080, 24 fps, 2880 frame. Kode ada di folder `anime-fight/`.

**Alur cerita:**
1. 0:00–0:16 Bulan raksasa, arena melayang, saling tatap, judul.
2. 0:16–0:44 Tangan kosong: pukulan, tendangan, rentetan pukulan, Kala menembus pilar.
3. 0:44–1:12 Duel pedang energi dan kejar-kejaran di udara.
4. 1:12–1:46 Kala mengisi bola energi, Arka bangkit (aura emas), adu sinar, ledakan.
5. 1:46–2:00 Satu pukulan terakhir, matahari terbit, tamat.

**Status (27 Des):**
- Preview lengkap sudah dicek; diperbaiki: error rotasi pinggul di adegan S08, syal/jubah yang melompat di awal adegan, bara api yang menutupi wajah Kala, posisi matahari di adegan akhir, dan sinar emas yang terlalu silau.
- Musik + efek suara selesai (`tools/audio.py`, 150 BPM, disinkronkan dengan daftar kejadian film).
- Render final 1080p berjalan. Cara render ulang ada di `anime-fight/README.md`.
