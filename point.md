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

## 2026-12-28: GPU di sesi cloud Claude Code

- Pertanyaan: Claude pakai GPU apa?
- Hasil cek container: **tidak ada GPU**. Hanya CPU Intel Xeon 2.30GHz (4 core) dan RAM 15 GB.
- Model Claude berjalan di server terpisah, bukan di container ini. Hardware persis yang melayani sesi ini tidak bisa dilihat dari sini.
- Kerja yang butuh GPU (render berat, training, Stable Diffusion) perlu PC sendiri yang punya GPU atau layanan GPU cloud.

## 2026-12-28: Bikin video pakai Wan 2.2 (open source)

- File Wan 2.2 TI2V-5B versi GGUF bisa diakses dari sesi cloud (repo Hugging Face `QuantStack/Wan2.2-TI2V-5B-GGUF`).
- Ukuran: model Q4_K_M 3,43 GB + text encoder umt5 Q4_K_M 3,66 GB + VAE 1,41 GB = sekitar 8,5 GB. Di atas kertas muat di RAM 15 GB dan disk (sisa 60 GB).
- **Belum diuji jalan.** Tanpa GPU, render lewat CPU 4 core bakal lambat; waktunya belum diukur.
- Alternatif: konektor ElevenLabs punya Wan 2.5 dan Wan 2.6 (bukan 2.2, bukan lokal, memotong kredit).
- Menunggu keputusan: jalur mana, dan ide/prompt videonya.

## 2026-12-28: Apakah Wan 2.2 5B setara Veo 3?

- **Tidak setara.** Veo 3 di atasnya: gerakan, detail, kepatuhan ke prompt, dan bisa bikin audio + dialog sekaligus.
- Wan 2.2 5B: 720p 24fps, klip sekitar 5 detik, tanpa suara. Versi 14B lebih bagus dari 5B, tapi umumnya masih di bawah Veo 3.
- Kelebihan Wan 2.2: gratis, open source (Apache 2.0), bisa lokal, bisa dilatih LoRA.
- Kalau butuh kualitas Veo: konektor ElevenLabs punya Veo 3.1 (memotong kredit).
- Sumber: pengetahuan umum, bukan hasil tes sendiri.
