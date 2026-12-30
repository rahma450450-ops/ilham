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

# Proyek Anime Web "SS+" (mulai 2026-12-30)

## Permintaan
- Anime animasi di web, grafik bagus, gerakan & pose pertarungan bagus, tanpa bug.
- Dialog diganti suara pakai TTS gratis open source.
- Gaya 2D/3D ditentukan Claude. Durasi 24 menit. Naskah: Epi 1, 2, 4, 5, 6, 7 + sistem kartu monster (Epi 3 tidak ada di naskah).

## Keputusan
- **Gaya: 3D cel-shaded (3D rasa anime)**, jalan langsung di browser (three.js). Alasannya: 24 tokoh harus konsisten, dan adegan tarung butuh kamera yang bisa berputar.
- **Model tokoh**: DIBUAT SENDIRI PAKAI KODE (permintaan user 2026-12-30: jangan pakai model jadi/VRoid). Kepala, rambut, seragam, tangan, dan monster semuanya prosedural di JavaScript.
- **Gerakan**: `open-vrma` di Hugging Face (Quaternius & KayKit CC0, CMU mocap) + pose kunci buatan sendiri.
- **Suara**: Supertonic 3 (open source, mendukung bahasa Indonesia, jalan di CPU).
- Branch kerja: `claude/inspiring-gates-19emzg`.
