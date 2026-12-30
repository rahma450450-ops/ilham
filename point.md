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

**Status: game selesai versi pertama.** Cara main dan tombol ada di `README.md`, lisensi aset di `LISENSI.md`.

**Yang sudah jadi:**
- 3 peta: Padang Konstruk, Kota (gedung bisa runtuh), Rumah Sakit (cari 3 sekring, nyalakan genset, kabur dari Si Pucat).
- Physgun, gravity gun, toolgun (8 alat), pistol, AK-12, shotgun, RPG, remote nuklir.
- 8 karakter/monster dengan gerakan mocap dan ragdoll, mobil, 35 benda, Serbuan Zombie, siang/senja/malam.
- Menu, HUD, pengaturan, kontrol sentuh untuk HP.

**Yang sudah dites (browser otomatis, render software):** ketiga peta, pindah peta, semua senjata dan alat utama, nuklir, mobil, ragdoll, serangan semua monster, misi rumah sakit sampai menang, menu di ukuran PC dan HP.

**Yang belum dites:** kelancaran (FPS) di HP/PC asli, suara didengar langsung, dan keseimbangan tingkat kesulitan.

**Link main:** https://claude.ai/artifact/W3L2njNjXEbXfb2FkmiwWU (pribadi, hanya pemilik akun). Model 3D tidak terkirim ke pengunjung link publik, jadi untuk dibagikan ke teman lebih cocok pakai hosting lain, misalnya GitHub Pages.

**Struktur kode (`src/`):** `main` (alur), `player`, `weapons`, `npc`, `physics`, `nuke`, `car`, `gfx`, `fx`, `audio`, `ui`, `build`, dan `map_*` (satu file per peta).

**Ide lanjutan:** peta baru, senjata baru, simpan/muat bangunan, main bareng (perlu server).
