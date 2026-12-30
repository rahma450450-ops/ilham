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

## 2026-12-30: Addon Ekskavator EX-200 (Minecraft Bedrock 1.26)

**Permintaan:** addon ekskavator 1.26, SFX dan tekstur dari web, realistis, kontrol enak, bisa menggali, tidak menembus objek, bisa bikin jalan.

**Status:** versi 1.0.0 jadi. File siap pasang: `dist/Excavator_EX200_1.26.mcaddon`. Branch: `claude/friendly-faraday-ax9f9w`.

**Keputusan**
- "Addon 1.26" diartikan Bedrock Edition. API stabil `@minecraft/server` 2.5.0 dan `server-ui` 2.0.0, tanpa eksperimen.
- Suara: rekaman ekskavator asli dari Freesound (hanya CC0 dan CC BY). Tekstur: material foto CC0 dari MatSynth. Kredit ada di `addon/CREDITS.md`.
- Model, animasi, dan ikon buatan sendiri (`tools/rig.py`, `tools/build_model.py`, `tools/build_packs.py`).
- Skrip utama: `addon/Excavator_BP/scripts/machine.js` (gerak, lengan IK, gali, jalan) dan `main.js` (kontrol, hotbar, panel).
- Mode Jalan dan Ratakan tidak membongkar bangunan pemain kecuali diizinkan di Panel.

**Pelajaran teknis**
- Jangan pakai `lock_rider_rotation` di kursi: kamera pemain jadi ikut berputar bersama kabin.
- `getMovementVector()`: kiri = x positif.

**Sudah diuji** di server Bedrock resmi (pemain simulasi, input stik/lompat disuntik): gali, timbun, ratakan, jalan datar/menanjak/diagonal, tabrakan dinding, tangga, peti aman, hotbar kembali. Hasil: 0 kali tembus. Versi 1.26.71 lengkap; 1.26.3 (gali, jalan) dan 1.26.13 (timbun) sebagian.

**Belum diuji** (butuh game asli di HP/PC): tampilan, suara, partikel, tombol sentuh, dan menu Panel.

**Langkah berikutnya**
1. Pasang di game, cek tampilan, suara, dan kontrol; laporkan yang kurang pas.
2. Ide lanjutan: dump truck untuk angkut tanah, bahan bakar solar, lampu kerja yang benar-benar menerangi.
