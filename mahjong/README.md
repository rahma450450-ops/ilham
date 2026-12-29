# Mahjong Santai

Mahjong solitaire (cocokkan pasangan) untuk Android. Koin isi ulang hanya untuk petunjuk, acak, dan tema.
Tidak ada taruhan uang dan tidak ada penarikan. "Taruhan Poin" memakai poin gratis yang tidak bisa dibeli.

## Build

    apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 openssl default-jdk
    ./build.sh /lokasi/folder-kunci

Folder kunci berisi `koin.pem` (penanda kode koin), `app.keystore`, dan `keystore.pass`.
Simpan di luar git. Pakai kunci yang sama setiap build, kalau tidak APK lama tidak bisa diperbarui.
Hasil di `dist/`: `MahjongSantai.apk` (untuk pemain) dan `AdminKoin-RAHASIA.apk` (hanya untuk pemilik).

## Mengatur pembayaran

Isi `app/assets/config.js`, lalu build ulang (naikkan `versionCode` di fungsi `manifest` bila perlu).

## Alur isi koin

1. Pemain memilih paket, transfer, lalu kirim bukti dan ID Perangkat lewat WhatsApp.
2. Pemilik memastikan uang masuk, membuat kode di aplikasi Admin, dan mengirimnya.
3. Pemain menempel kode di menu toko.

## Uji

    node test/play.js /tmp   # butuh Playwright

## Catatan

Pembayaran transfer manual tidak sesuai aturan Google Play (barang digital wajib Play Billing),
jadi APK ini untuk dipasang langsung.
