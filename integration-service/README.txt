LAYANAN INTEGRASI JELAJAHLOKAL

Jalankan di laptop atau server terpisah dari STB.
GET /health memeriksa proses layanan. GET /api/nearby/{destination_id}
mencari koordinat destinasi resmi melalui GET /destinations/{id} pada
JelajahLokal lalu meminta daftar kegiatan donor dalam radius 3 km ke
DonorKita. Dokumentasi layanan tersedia di /docs.

Cara menjalankan (Python 3.10+)
  python -m venv .venv
  python -m pip install -r requirements.txt
  cp .env.example .env
  python -m uvicorn main:app --env-file .env --host 0.0.0.0 --port 8093

Aktifkan virtual environment sebelum menginstal. Isi JELAJAHLOKAL_API_URL
dan DONORKITA_API_URL (termasuk /api) serta DONORKITA_API_KEY dari dokumen
yang diberikan ke JelajahLokal. Endpoint DonorKita memakai X-API-Key dan
memiliki batas gateway 10 permintaan per detik per IP. API key tetap di
server. Kontak dan kontrak DonorKita ada di https://github.com/rnfaizi/DonorKita.

Untuk uji lokal saat endpoint DonorKita belum bisa diakses, set
DONORKITA_MOCK=true. Respons diberi meta.source=mock. Jalankan
python -m unittest -v untuk menguji kontrak permintaan dan fallback.

Cache server berlaku 60 detik. Saat upstream gagal, respons terakhir
dapat ditampilkan sampai 15 menit dan ditandai stale. Tanpa cache,
layanan memberi HTTP 503. Log xcall berisi nama layanan, path, status,
dan durasi tanpa header autentikasi. Saat tersedia lewat HTTPS, atur
EXPO_PUBLIC_INTEGRATION_API_URL pada mobile ke URL layanan + /api.
