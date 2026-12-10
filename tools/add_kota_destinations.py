"""Tambah destinasi tengah kota Bandung ke JelajahLokal (STB) lewat API, sebagai admin.
Pakai:  ADMIN_EMAIL=... ADMIN_PASSWORD=... python3 add_kota_destinations.py
Koordinat perkiraan; cek ulang di Google Maps bila perlu. Aman dijalankan ulang (nama yang sudah ada dilewati)."""
import os, json, urllib.request
BASE = os.environ.get("BASE", "https://chitatomigoreng.stei.site/api")

def call(method, path, body=None, token=None):
    req = urllib.request.Request(BASE + path, method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json",
                 "User-Agent": "Mozilla/5.0 (JelajahLokal seed script)",
                 "Accept": "application/json",
                 **({"Authorization": f"Bearer {token}"} if token else {})})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)

DEST = [
 ("Gedung Sate", "culture_history", -6.9025, 107.6188, "Jl. Diponegoro No.22, Bandung",
  "Gedung bersejarah bergaya arsitektur kolonial dengan ornamen tusuk sate pada menaranya, kini menjadi kantor Gubernur Jawa Barat dan Museum Gedung Sate. Taman di depannya terbuka untuk umum.", "Gedung Sate"),
 ("Museum Konferensi Asia Afrika", "culture_history", -6.9211, 107.6098, "Jl. Asia Afrika No.65, Bandung",
  "Museum yang mengabadikan Konferensi Asia Afrika 1955 di Gedung Merdeka, lengkap dengan ruang sidang dan koleksi foto dokumentasi. Letaknya di jalur pejalan kaki pusat kota.", "Museum Konferensi Asia Afrika"),
 ("Alun-Alun Bandung dan Masjid Raya", "culture_history", -6.9218, 107.6071, "Jl. Asia Afrika, Bandung",
  "Alun-alun kota dengan lapangan rumput sintetis dan Masjid Raya Bandung berkubah menara kembar. Cocok untuk bersantai setelah berkegiatan di pusat kota.", "Alun-Alun Bandung"),
 ("Jalan Braga", "local_culinary", -6.9175, 107.6091, "Jl. Braga, Bandung",
  "Kawasan pejalan kaki berarsitektur kolonial dengan kafe, restoran, dan toko lawas. Ramai pada sore sampai malam dan menjadi salah satu ikon wisata kota.", "Jalan Braga"),
 ("Museum Geologi Bandung", "culture_history", -6.9005, 107.6215, "Jl. Diponegoro No.57, Bandung",
  "Museum geologi dengan koleksi fosil, batuan, dan peragaan sejarah bumi. Tiket murah dan cocok untuk wisata edukasi keluarga di dekat Gedung Sate.", "Museum Geologi"),
 ("Taman Vanda dan Taman Balai Kota", "nature", -6.9094, 107.6091, "Jl. Merdeka, Bandung",
  "Taman kota yang teduh di sekitar Balai Kota dengan area duduk dan jalur jalan kaki. Cocok untuk istirahat singkat setelah kegiatan di pusat kota.", None),
]

tok = call("POST", "/auth/login", {"email": os.environ["ADMIN_EMAIL"], "password": os.environ["ADMIN_PASSWORD"]})["data"]["access_token"]
exist = {d["name"].lower() for d in call("GET", "/destinations?limit=200", token=tok)["data"]}
for name, cat, lat, lon, addr, desc, wiki in DEST:
    if name.lower() in exist:
        print("lewati (sudah ada):", name); continue
    body = {"name": name, "category": cat, "description": desc, "lat": lat, "lon": lon, "address": addr}
    if wiki: body["wikipedia_title"] = wiki
    r = call("POST", "/destinations", body, tok)["data"]
    print("OK", r["id"], name, r["status"])