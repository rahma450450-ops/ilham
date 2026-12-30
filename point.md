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

# 2026-12-30: Game 3D mirip Garry's Mod ("Kotak Kacau")

**Permintaan:** game mirip Gmod, grafik bagus, gerakan bagus, ada nuke, monster, horor, dan peta.

**Keputusan:** game 3D di browser (Three.js + Rapier), jalan di HP dan PC, UI bahasa Indonesia. Branch: `claude/charming-bohr-w7fcmq`.

**Isi yang direncanakan:** physgun, gravity gun, toolgun, senjata, nuklir, zombie/monster dengan ragdoll, mobil, 3 peta (Padang Konstruk, Kota, Rumah Sakit horor), menu spawn.

**Progres (catatan kerja):**
- Aset (model, tekstur, suara, animasi mocap) sudah dikompres di `assets/`.
- Modul `src/`: core, assets, gfx, audio, fx, physics, npc sudah ditulis (belum dites saat catatan ini dibuat).
- Berikutnya: player, weapons, nuke, car, maps, ui, main, lalu tes dan publish.
