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

## 2026-12-31: Game horror APK "MALAM KARTEL '86"

### Permintaan
Game horror 18+, pilih map & mode, impostor yang membunuh player, bot pintar, maks 12 pemain, karakter humanoid, grafik horror kartel 1980-an, mabar lokal hotspot/WiFi offline, jumpscare, vote dengan hukuman potong kepala + peringatan "dia hantu / bukan hantu", SFX/musik dari web, gerakan tidak kaku, langsung jadi APK.

### Keputusan
- Engine: **Godot 4.4.1** (GDScript, renderer `gl_compatibility` supaya jalan di HP kelas bawah). Proyek ada di folder `game/`.
- Tafsir "kartel 1980an": latar kartel fiksi tahun 1986 + efek kaset VHS. Impostor = **HANTU** yang menyamar.
- Karakter: Microsoft Rocketbox (MIT), 12 orang dewasa + algojo + hantu buatan sendiri dari model itu.
- Gerakan: mocap asli (100STYLE CC-BY 4.0, CMU, Rocketbox) di-retarget ke kerangka yang sama.
- Suara: OpenGameArt CC0. freesound.org TIDAK dipakai karena robots.txt-nya melarang bot.
- Tekstur: Poly Haven CC0. Properti: Quaternius CC0.
- 4 map: Vila Don Moreno, Pelabuhan San Cuervo, Motel Neon 86, RS Santa Muerte.
- 4 mode: Klasik, Peran Khusus (Dukun + Penjaga), Buru, Wabah.
- LAN: ENet + UDP broadcast, host yang berkuasa, bot jalan di host.
