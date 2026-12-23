# Android APK releases

## Cara membuat rilis internal

1. Pastikan perubahan sudah masuk ke `main` dan check `Quality` lulus.
2. Jalankan workflow [Android APK](https://github.com/7dp/moniq/actions/workflows/android-apk.yml) dari branch `main`. Setelah EAS selesai, workflow otomatis menerbitkan GitHub Release berisi APK dan tag pada commit yang dibuild.
3. Ambil APK dari [Releases](https://github.com/7dp/moniq/releases). Jika perlu, instal di emulator atau perangkat Android untuk pemeriksaan tambahan.

Release otomatis diterbitkan tanpa smoke test. Jika ingin mencatat hasil uji atau masalah yang ditemukan sesudahnya, tambahkan catatan di bawah ini.

Jika build baru bermasalah, hentikan distribusinya dan perbaiki di branch baru sebelum membangun ulang dari `main`. APK lama yang lolos uji tetap menjadi rujukan, tetapi Android dapat menolak pemasangannya di atas versi yang lebih baru. Jangan uninstall aplikasi yang menyimpan data lokal tanpa memastikan datanya aman.

## Riwayat

### 2026-12-22 — APK preview build 2

- Commit sumber: [`9c32542`](https://github.com/7dp/moniq/commit/9c32542fff03b40c09fb111434677df787fe23d4)
- GitHub Actions: [run 51136000096](https://github.com/7dp/moniq/actions/runs/51136000096)
- APK EAS: [build e6f0e5ac](https://expo.dev/accounts/wicakr/projects/moniq/builds/e6f0e5ac-de75-433e-bdb0-28229bcfe042)
- Nomor build Android: `2`, dinaikkan otomatis oleh EAS dari `1`
- Uji: pengguna melaporkan APK terpasang dan smoke test lulus
- Masalah yang diketahui: tidak ada yang dilaporkan

### 2026-12-22 — APK preview pertama dari GitHub Actions

- Commit sumber: [`9c92258`](https://github.com/7dp/moniq/commit/9c922582bd070392a044423e6c54bbb17e5cb470)
- GitHub Actions: [run 51118063861, percobaan ulang berhasil](https://github.com/7dp/moniq/actions/runs/51118063861)
- APK EAS: [build 38bd31bb](https://expo.dev/accounts/wicakr/projects/moniq/builds/38bd31bb-380a-4844-9fed-9614136d5039)
- Nomor build Android: `1`, diinisialisasi oleh EAS pada run ini
- Uji: pengguna melaporkan APK terpasang di emulator dan smoke test lulus
- Masalah yang diketahui: tidak ada yang dilaporkan
