# JelajahLokal Mobile

Aplikasi wisata Bandung Raya dan Jawa Barat untuk tugas PWAM. Folder ini berada di repositori yang sama dengan backend JelajahLokal.

| Navigasi | Layar |
| --- | --- |
| Tab | Jelajah, Rencana, Akun |
| Stack | Detail destinasi, Cerita budaya, Masuk, Form rencana, Form ulasan |

Wisatawan bisa mencari destinasi, menyaring kategori atau wisata tersembunyi, membaca cerita, melihat kondisi wilayah dan jadwal donor sekitar, menyimpan atau menghapus rencana kunjungan, serta menulis ulasan.

## Menjalankan aplikasi

Gunakan Node.js 22.13+ pada lini 22 LTS atau 24.3+ pada lini 24 LTS dan npm.

```bash
cd mobile
npm ci
cp .env.example .env
npm start
```

Buka di perangkat atau emulator dengan dukungan Expo SDK 58. Jalankan `npm run web` untuk memeriksa tampilan lewat browser. Untuk backend lokal di port 8080, gunakan `metro.config.js` dan set `EXPO_PUBLIC_CORE_API_URL=/api` sebelum menjalankan Expo Web. Untuk akun demo pada backend yang mengaktifkan `SEED_DEMO=true`, gunakan `wisatawan@demo.test` dan kata sandi sesuai `DEMO_PASSWORD` (bawaan lokal `demo123`).

`EXPO_PUBLIC_CORE_API_URL` harus mencakup `/api`. Untuk emulator Android yang memakai backend di laptop, gunakan `10.0.2.2` sebagai alamat laptop. Untuk HP, gunakan IP LAN laptop. Isi `EXPO_PUBLIC_INTEGRATION_API_URL` dengan alamat publik layanan integrasi + `/api`. Build rilis memakai HTTPS untuk kedua URL.

Pada Android, token disimpan melalui SecureStore. Pada browser, sesi hanya disimpan selama aplikasi web terbuka. Kelompok mitra memakai autentikasi antarlayanan di server.

## Demo lokal di Expo Go

Nyalakan backend demo di laptop pada port 8080. Sambungkan HP dan laptop ke Wi-Fi yang sama. Dari folder `mobile` di PowerShell, jalankan:

```powershell
$env:EXPO_PUBLIC_CORE_API_URL = "/api"
npm start -- --lan --clear
```

Pindai QR baru di Expo Go. Aplikasi menggunakan alamat jaringan Metro yang memuat proyek dan menjalankan permintaan API lewat proxy yang sama dengan Expo Web. Untuk memeriksa jaringan, buka `http://IP-LAPTOP:8081/api/health` dari Safari atau browser HP (sesuaikan port dengan yang muncul di terminal Expo). Build rilis menggunakan URL API publik HTTPS.

## Integrasi yang tampil di aplikasi

| Penyedia | Endpoint | Pemakaian |
| --- | --- | --- |
| JelajahLokal | `/auth/login`, `/destinations`, `/destinations/{id}`, `/destinations/{id}/stories`, `/stories/{id}`, `/destinations/{id}/reviews`, `/plans`, `/plans/{id}` | Login, eksplorasi, cerita, ulasan dan rencana |
| KotaSiaga | `/weather`, `/risk` lewat `GET /destinations/{id}/conditions` pada API JelajahLokal | Cuaca dan risiko wilayah pada detail destinasi |
| DonorKita | `GET /donation-events?lat&lon&radius_m=3000&limit=20` lewat `GET /api/nearby/{destination_id}` | Jadwal donor dalam radius 3 km, waktu WIB dan slot tersedia |

Konfigurasi KotaSiaga di STB memakai `SMARTCITY_API_URL=https://2bintang1hati.stei.site/api` dan `SMARTCITY_API_KEY` milik JelajahLokal. Adapter cuaca memiliki cadangan Open-Meteo. Konfigurasi DonorKita dijelaskan di `../integration-service/README.txt`. API key dan token diisi melalui konfigurasi server. Hanya alamat layanan yang masuk ke konfigurasi publik Expo.

Aplikasi menampilkan sumber simulasi, status memuat, hasil kosong, kegagalan dan percobaan ulang. Cache kondisi dan donor terpisah dari detail destinasi sehingga bagian lain tetap dapat dibuka saat mitra gagal.

## Uji dan build APK

```bash
npm test -- --runInBand
npx expo export --platform android
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform android --profile release
```

Tautkan proyek EAS ke akun kelompok. Pastikan dua URL HTTPS tersedia saat build dan didefinisikan pada environment EAS yang dipakai jika `.env` lokal diabaikan. Setelah build, unduh APK, namai `Aplikasi_Release.apk`, instal di Android dan ulangi skenario pada laporan uji. Panduan EAS: https://docs.expo.dev/build-reference/apk/
