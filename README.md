# Ekskavator EX-200: addon Minecraft Bedrock 1.26+

![preview](docs/preview.jpg)

**Unduh:** [`dist/Excavator_EX200_1.26.mcaddon`](dist/Excavator_EX200_1.26.mcaddon)

## Pasang
1. Buka file `.mcaddon`, Minecraft mengimpor otomatis.
2. Buat / edit dunia, lalu aktifkan **Behavior Pack** dan **Resource Pack** "Ekskavator EX-200". Tidak perlu fitur eksperimental.
3. Ambil telur spawn "Ekskavator EX-200" (Kreatif) atau racik di meja kerja:
   `besi, piston, tuas / blok besi, tungku, blok besi / minecart, blok redstone, minecart`.

## Kontrol
| Aksi | Cara |
|---|---|
| Naik / turun | Interaksi / jongkok |
| Jalan | Stik atau WASD (mesin berjalan ke arah pandang) |
| Arahkan lengan | Lihat titik yang mau digarap: kotak hijau = terjangkau, merah = tidak |
| Bekerja | Tahan **Lompat**, atau pakai item di hotbar |
| Ganti mode | Pilih ikon hotbar: Gali, Timbun, Ratakan, Bikin Jalan, Panel |

- **Gali**: hasil masuk muatan mesin (54 slot), ambil lewat Panel.
- **Timbun**: menuang tanah/batu dari muatan.
- **Ratakan**: area 5x5 setinggi rantai.
- **Bikin Jalan**: nyalakan, lalu dorong maju. Bukit dipotong, lubang dan air diberi pondasi, aspal diberi marka. Lebar 3/5/7, datar/menanjak/menurun.
- **Panel**: ukuran bucket, kecepatan, gaya kemudi, klakson, ambil muatan, kemas mesin jadi item.

## Tidak menembus objek
Badan, rantai, bobot belakang, dan lengan dicek ke blok di sekitarnya setiap tick. Peti dan wadah lain, bedrock, obsidian, serta pijakan mesin tidak bisa digali. Mode Jalan dan Ratakan hanya memotong medan alami; bangunan pemain dilewati atau jalan berhenti, kecuali "Izinkan bongkar bangunan" dinyalakan.

## Bangun ulang
```
pip install pillow numpy scipy
python3 tools/build_model.py    # model + tekstur
python3 tools/build_packs.py    # JSON, blok, ikon, bahasa
python3 tools/build_sounds.py <folder mp3 Freesound, nama file = nomor id>
python3 tools/pack.py           # .mcaddon
```
Sumber suara dan tekstur: [`addon/CREDITS.md`](addon/CREDITS.md).
