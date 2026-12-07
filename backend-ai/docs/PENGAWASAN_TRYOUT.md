# Pengawasan Tryout (kamera, biometrik, aplikasi ditinggal)

## Prinsip

- Pencocokan sidik jari / Face Unlock dilakukan **oleh HP** (paket `local_auth`). Server tidak menerima data biometrik, hanya laporan "lolos / tidak".
- Deteksi wajah (ada wajah / lebih dari satu wajah / menoleh) dilakukan **di HP** (Google ML Kit). Server hanya menerima **catatan kejadian**.
- Server **tidak memutuskan siswa curang**. Admin melihat jumlah kejadian dan foto bukti, lalu menilai sendiri.
- Foto bukti disimpan di Cloudinary, hanya URL-nya di database.

## Alur

```
Siswa membuka tryout
 1. HP minta sidik jari / Face Unlock          (local_auth)
 2. POST /api/proctor/sessions                 -> dapat session_id
 3. Siswa mengerjakan soal. Selama itu HP:
      - deteksi wajah -> POST /api/proctor/sessions/:id/events
      - aplikasi ditinggal -> POST .../events (app_background)
      - foto bukti (opsional): POST /api/uploads?purpose=proctor -> URL,
        lalu POST .../events {event_type:"snapshot", image_url:URL}
 4. Siswa kirim jawaban: POST /api/tryouts/:id/submit  -> dapat attempt_id
 5. POST /api/proctor/sessions/:id/finish {attempt_id}
Admin: GET /api/proctor/review  ->  GET /api/proctor/review/:id
```

## Endpoint siswa (role student, header `Authorization: Bearer <token>`)

### POST /api/proctor/sessions
Body: `{ "tryout_id": 1, "biometric_verified": true }`
201: `{ "success": true, "data": { "session_id": 12, "tryout_id": 1, "biometric_verified": true, "event_types": [...] } }`
Kesalahan: 400 (tryout_id kosong/bukan angka), 404 (tryout tidak ada atau belum terbit).
Sesi lama siswa itu untuk tryout yang sama yang belum ditutup (misalnya aplikasi tertutup paksa) ditutup otomatis.

### POST /api/proctor/sessions/:id/events
Body: `{ "event_type": "face_missing", "detail": "wajah tidak terlihat 8 detik", "image_url": null }`

| event_type | arti | dihitung kejadian mencurigakan |
|---|---|---|
| `face_missing` | wajah tidak terlihat | ya |
| `multiple_faces` | lebih dari satu wajah | ya |
| `face_turned_away` | wajah menoleh lama | ya |
| `app_background` | aplikasi ditinggal / pindah aplikasi | ya |
| `biometric_failed` | sidik jari / Face Unlock gagal | ya |
| `camera_denied` | izin kamera ditolak | ya |
| `other` | lainnya (isi `detail`) | ya |
| `snapshot` | foto bukti, **`image_url` wajib** | tidak |

Aturan:
- Kejadian yang **sama** dalam 5 detik terakhir diabaikan (balasan 200, `recorded:false`), jadi HP boleh mengirim berkali-kali tanpa membanjiri database.
- Maksimal 300 kejadian per sesi (lebih dari itu: 429).
- `image_url` hanya diterima bila berasal dari Cloudinary milik kita (`https://res.cloudinary.com/<CLOUDINARY_CLOUD_NAME>/...`). Tautan lain ditolak 400.
- Sesi sudah ditutup: 409. Sesi milik orang lain atau tidak ada: 404.

### POST /api/proctor/sessions/:id/finish
Body (opsional): `{ "attempt_id": 50 }`. `attempt_id` harus hasil tryout milik siswa itu untuk tryout yang sama (404 bila tidak cocok).
200: `{ "data": { "session_id": 12, "attempt_id": 50, "flag_count": 3, "ended_at": "..." } }`

### Unggah foto bukti
`POST /api/uploads?purpose=proctor` (multipart, field `file`, hanya JPG/PNG/WEBP, maks 10 MB, hanya role student). Hasilnya `data.url`.

## Endpoint admin (role admin)

- `GET /api/proctor/review?halaman=1&per_halaman=10&cari=&tryout_id=&dicurigai=1&urut=terbaru|curiga|nama&arah=desc`
  `dicurigai=1` hanya sesi yang punya kejadian mencurigakan. Setiap baris: siswa, tryout, skor, `biometric_verified`, `flag_count`, `photo_count`, waktu mulai/selesai. Ada `meta` paginasi.
- `GET /api/proctor/review/:id` — detail sesi + semua kejadian berurutan waktu (termasuk `image_url`).

## Batasan yang jujur (sampaikan saat presentasi)

1. `biometric_verified` adalah **laporan dari aplikasi**. Server tidak bisa membuktikannya. Cukup untuk deteksi dan bukti, bukan keamanan mutlak.
2. Kamera tidak bisa mencegah orang lain yang duduk di luar pandangan kamera. Fitur ini bersifat pengawasan ringan, bukan anti-curang mutlak.
3. Foto bukti memakai URL Cloudinary yang tidak bisa ditebak tetapi **tidak diberi kata sandi**. Hapus foto lama lewat dashboard Cloudinary bila perlu. Baris di database ikut terhapus bila siswa/tryout dihapus.
4. Wajah termasuk data pribadi yang sensitif (UU PDP No. 27 Tahun 2022). Aplikasi **wajib** menampilkan persetujuan sebelum tryout: apa yang dicatat, untuk apa, dan siapa yang melihat.
5. Tryout tetap bisa dikirim tanpa sesi pengawasan (tidak ada pemaksaan di server) agar tidak merusak alur yang sudah jalan. Bila ingin diwajibkan, itu perubahan tersendiri.
