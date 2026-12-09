## 1. URL

Base URL resmi untuk integrasi sekarang adalah server Railway (staging):

| Keperluan | URL | Keterangan |
|---|---|---|
| **Utama (Railway)** | `https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api` | Server yang berjalan 24 jam. Gunakan ini secara default. |
| **Cadangan (localhost)** | `http://localhost:5000/api` | Dipakai hanya bila server Railway mati atau kredit habis. Backend dijalankan manual di laptop backend (`npm run dev` di folder `backend-ai`). |
| Emulator Android (cadangan) | `http://10.0.2.2:5000/api` | Khusus emulator Android untuk mengakses backend di laptop. |
| HP fisik (cadangan) | `http://<IP-laptop>:5000/api` | HP dan laptop harus satu Wi-Fi. |

Cek server hidup: `GET <base-url>/health` (lengkapnya `.../api/health`) harus membalas `{"success":true,"message":"Server running"}`.
`GET /` di domain Railway memang 404 ("Route tidak ditemukan"); itu normal.

**Cara pindah ke localhost bila Railway bermasalah:**
1. Jalankan backend di laptop: buka folder `backend-ai`, lalu `npm install` (sekali) dan `npm run dev`.
2. Di web, ubah `NEXT_PUBLIC_API_URL` menjadi `http://localhost:5000/api`, lalu jalankan ulang web.
3. Di Flutter, ubah base URL ke `http://10.0.2.2:5000/api` (emulator) atau IP laptop (HP fisik).
4. Kembali ke Railway dengan membalikkan langkah 2 dan 3.

Pindah URL hanya mengubah konfigurasi di sisi klien. Kode dan kontrak API tetap sama.

## 2. CORS

- Variabel `FRONTEND_URL` di Railway sekarang berisi `http://localhost:3000` (origin web saat development). 

