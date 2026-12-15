# Dokumentasi API — Backend Sahabat AlFaRy

Acuan tunggal (single source of truth) untuk integrasi **Mobile (Flutter)** dan **Web (Admin & Mentor)** sesuai source code aktual `backend-ai/`.

- **Staging URL (Railway):** `https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api`
- **Local URL:** `http://localhost:5000/api` (Android Emulator: `http://10.0.2.2:5000/api`)
- **Format Request/Response:** JSON (`snake_case`), standar respons: `{ "success": true|false, "message": "...", "data": ... }` (+ `meta` untuk paginasi).
- **Autentikasi:** Header `Authorization: Bearer <token>` (JWT).

> Untuk rincian khusus endpoint **Web Admin & Mentor** (`/api/admin/*` dan `/api/panel/mentor/*`), lihat `KONFIRMASI_INTEGRASI_FRONTEND.md`.
> Untuk detail **Proctoring**, **Notifikasi FCM**, **Keamanan**, dan **Alur Sistem**, lihat masing-masing file di folder `docs/`.

---

## 1. Health & Autentikasi

| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| `GET` | `/api/health` | Publik | Cek status server (`{ success: true, message: "Server running" }`) |
| `POST` | `/api/auth/register` | Publik | Registrasi siswa (`{ email, password, full_name }`), password min. 8 karakter |
| `POST` | `/api/auth/login` | Publik | Login siswa/mentor/admin (`{ email, password }`) → mengembalikan `id`, `email`, `token`, `role`, `full_name`, `phone_number`, `profile_picture` |
| `POST` | `/api/auth/forgot-password` | Publik | Kirim OTP reset password ke email |
| `POST` | `/api/auth/reset-password` | Publik | Reset password dengan OTP (`{ email, otp, new_password }`) |

---

## 2. Profil Pengguna, Home, Progress & Ranking (Role: `student`)

| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/users/dashboard` | Data profil & status akun user login |
| `PUT` | `/api/users/profile` | Update profil (`full_name`, `nickname`, `phone_number`, `date_of_birth`, `major`, `university`, `profile_picture`) |
| `PUT` | `/api/users/password` | Ubah password (`{ current_password, new_password }`) |
| `GET` | `/api/home` | Ringkasan halaman Home (profil, poin, streak, misi harian, jadwal mendatang, testimoni, promo) |
| `GET` | `/api/progress/summary` | Ringkasan poin, `streak_days`, dan objek `streak` (termasuk status & kuota restore) |
| `GET` | `/api/progress/overview` | Progres lengkap siswa (summary + streak, progres per subtes, kekuatan/kelemahan, riwayat tryout) |
| `GET` | `/api/progress/streak` | Status streak lengkap (`safe`/`at_risk`/`restorable`/`broken`/`inactive`, `hours_until_reset`, `can_restore`, `restorable_streak`, `missed_dates`, `restore_quota` 3x/bulan) |
| `POST` | `/api/progress/streak/restore` | Pulihkan streak yang baru terlewat (maks. 2 hari bolong, jatah **3x per bulan** WIB, ala TikTok) |
| `GET` | `/api/ranking` | Papan peringkat (`?mode=tryout|practice|all&limit=20`) |
| `GET` | `/api/settings` | Pengaturan publik & preferensi user |
| `POST` | `/api/feedback` | Kirim masukan siswa |
| `POST` | `/api/uploads?purpose=...` | Upload file ke Cloudinary (`profile`, `material`, `question`, `proctor`) |

---

## 3. Materi, Video Materi, Flashcard & Latihan Soal

| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/materials` | Daftar materi terbit (`?subject=...`) |
| `GET` | `/api/materials/recommended` | Rekomendasi topik/materi (`?limit=6`): user lama → materi dari subtes terlemah (akurasi terendah / salah terbanyak); user baru → materi dasar pemula (`mode: "personalized" \| "beginner"`) |
| `GET` | `/api/materials/:id` | Detail materi lengkap (termasuk `content`, `image_url`, & `file_url`) |
| `POST` | `/api/materials/:id/complete` | Tandai materi selesai dibaca (mencatat streak) |
| `GET` | `/api/videos` | Daftar video materi terbit (`?subject=...`), dilengkapi metadata embed & thumbnail |
| `GET` | `/api/videos/:id` | Detail 1 video materi beserta metadata embed & thumbnail |
| `POST` | `/api/videos/:id/watch` | Catat video sudah ditonton hari ini (untuk misi harian) |
| `GET` | `/api/flashcards/subtests` | Daftar 7 subtes resmi + `card_count` kartu terbit (`[{ subtest_id, subtest_name, card_count }]`) |
| `GET` | `/api/flashcards` | Daftar flashcard terbit. Filter opsional: `?subtest_id=1` (disarankan) atau `?subject=Penalaran Umum`. Wajib Bearer token siswa. Tiap kartu: `{ id, subtest_id, subtest_name, subject, question, answer, front, back, sort_order }` |
| `GET` | `/api/practice/questions` | Ambil soal latihan terbit (`?subject=...&limit=10`) |
| `POST` | `/api/practice/submit` | Submit jawaban latihan (mendukung `multiple_choice` & `short_answer`) |

### Metadata Video (`GET /api/videos` & `GET /api/videos/:id`)
Setiap objek video mengembalikan field siap-putar:
```json
{
  "id": 7,
  "subject": "Pemahaman Bacaan dan Menulis",
  "title": "Soal Asli UTBK SNBT - Pemahaman Bacaan dan Menulis | Part 12",
  "url": "https://youtu.be/WK02nJth4MI",
  "duration_minutes": 15,
  "watched_today": false,
  "platform": "youtube",
  "video_id": "WK02nJth4MI",
  "embed_url": "https://www.youtube.com/embed/WK02nJth4MI?rel=0&playsinline=1",
  "thumbnail_url": "https://img.youtube.com/vi/WK02nJth4MI/hqdefault.jpg",
  "can_embed": true,
  "player_type": "youtube"
}
```
Nilai `player_type`: `"youtube"` | `"webview"` (TikTok/Instagram/Vimeo/Google Drive) | `"video_file"` (MP4/Cloudinary) | `"external"`.

---

## 4. Tryout UTBK (Registrasi, Pengerjaan, Hasil & 7 Subtes Resmi)

| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/tryouts` | Daftar tryout terbit + `is_registered`, `registered_at`, `question_count`, `subtest_count`, `attempt_count`, `duration_minutes` (number) |
| `GET` | `/api/tryouts/my` | Daftar **"Tryout Saya"** (tryout yang sudah didaftarkan siswa, alias: `/api/tryouts/registered`) |
| `GET` | `/api/tryouts/:id` | Detail tryout + `is_registered` + daftar `subtests` (`duration_minutes` bertipe `number`) + `timer_mode` (`per_subtest` / `total`) |
| `POST` | `/api/tryouts/:id/register` | Daftar tryout (idempoten). Opsional body: `{ "target_program_id": 346 }` |
| `DELETE` | `/api/tryouts/:id/register` | Batalkan pendaftaran tryout |
| `GET` | `/api/tryouts/:id/questions` | Ambil soal tryout terbit tanpa kunci jawaban (opsional `?subtest_id=...`) |
| `POST` | `/api/tryouts/:id/submit` | Submit jawaban `{ answers: [...], target_program_id? }`. Mengikat target PTN ke `attempt`, menghitung skor skala 0–1000 per subtes & rata-rata total, serta otomatis membuat & menyimpan (cache) prediksi AI PTN untuk `attempt` tersebut. |
| `GET` | `/api/tryouts/attempts/:attemptId` | Detail hasil & pembahasan tryout. **Read-only** (membaca `ptn_estimate` dari cache DB tanpa memanggil ulang AI). |

### Mapping Resmi 7 Subtes UTBK-SNBT (`review[]` & `subtests[]`)
Setiap item di `review` dan `subtests` pada `GET /api/tryouts/attempts/:attemptId` wajib membawa `subtest_id` (`1..7`) dan `subtest_name` resmi:
1. `1` — `Penalaran Umum`
2. `2` — `Pengetahuan dan Pemahaman Umum`
3. `3` — `Pemahaman Bacaan dan Menulis`
4. `4` — `Pengetahuan Kuantitatif`
5. `5` — `Literasi Bahasa Indonesia`
6. `6` — `Literasi Bahasa Inggris`
7. `7` — `Penalaran Matematika`

---

## 5. Target PTN & AI Prediksi Peluang PTN (Gemini)

| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/ptn/universities` | Daftar seluruh universitas unik (19 PTN, opsional `?cari=uni`) |
| `GET` | `/api/ptn/programs` | Cari prodi & passing grade (516 prodi; `?cari=...&universitas=...&jenjang=S1&per_halaman=100&halaman=1`) |
| `GET` | `/api/ptn/programs/:id` | Detail 1 program studi |
| `GET` | `/api/ptn/targets` | Daftar target prodi pilihan siswa (maks. 3) |
| `POST` | `/api/ptn/targets` | Tambah target (`{ "program_id": 346 }`) |
| `DELETE` | `/api/ptn/targets/:programId` | Hapus target |
| `POST` | `/api/ai/insights/ptn` | Prediksi peluang PTN (opsional `{ "attempt_id": 3 }` atau `{ "utbk_score": 650 }`). Tanpa `attempt_id` otomatis memakai attempt terbaru siswa & **cek cache DB dulu** (`cached: true`, tidak memanggil AI ulang jika sudah tersimpan). Limit harian nonaktif secara default (`AI_ENFORCE_DAILY_LIMIT=on` untuk mengaktifkan). |
| `GET` | `/api/ai/insights/ptn/attempt/:attemptId` | Ambil prediksi tersimpan khusus untuk `attemptId` (read-only, tanpa memicu AI) |
| `GET` | `/api/ai/insights/ptn/latest` | Ambil prediksi PTN terakhir milik siswa |
| `POST` | `/api/ai/insights/study` | Generate saran belajar AI berdasarkan progres |
| `GET` | `/api/ai/insights/study/latest` | Ambil saran belajar AI terakhir |

### Aturan Klasifikasi Kelulusan Deterministik (Dihitung Backend)
Berdasarkan selisih `diff = skor_siswa - rata_rata_target`:
- `diff > 10` → **`Berpeluang Lulus Tinggi`**
- `-10 <= diff <= 10` → **`Berpeluang Lulus`**
- `-50 < diff < -10` (kurang 11–49 poin) → **`Kurang Aman`**
- `diff <= -50` (kurang 50 poin atau lebih) → **`Tidak Lulus / Kurang Aman`**

---

## 6. Langganan Premium & Pembayaran (Midtrans Snap / Simulasi)

| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| `GET` | `/api/subscriptions/plans` | Siswa | Daftar paket (1, 3, 6 bulan) |
| `GET` | `/api/subscriptions/status` | Siswa | Status premium (`is_premium`, `premium_until`, `last_order`) |
| `POST` | `/api/subscriptions/checkout` | Siswa | Buat transaksi. Wajib header `Idempotency-Key` (8–100 karakter), body `{ duration_months: 1|3|6, payment_method: "qris"|"kartu_debit_kredit" }`. Mencegah double checkout `pending` (24 jam) dan menolak `409` jika akun sudah Premium aktif (kecuali kirim `extend: true`). |
| `POST` | `/api/subscriptions/:id/verify` | Siswa | Cek status langsung ke Midtrans API lalu aktifkan premium otomatis bila `settlement`/`capture` |
| `POST` | `/api/subscriptions/:id/pay` | Siswa | Hanya aktif bila `PAYMENT_MODE=simulation` (`{ outcome: "success"|"failed" }`) |
| `POST` | `/api/payments/midtrans/notification` | Webhook Midtrans | Verifikasi SHA-512 `signature_key`, validasi `gross_amount`, update status idempoten (`FOR UPDATE`), dan otomatis mengaktifkan `is_premium` |

---

## 7. Endpoint Admin untuk Konten Mobile & Broadcast Notifikasi (Role: `admin`)

| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/admin/analytics` | Analitik dashboard admin (`?days=30` atau `?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD`): mengembalikan `registrations` (tren harian Siswa vs Mentor), `content_distribution` (Draft, Menunggu Verifikasi, Disetujui, Terbit, Ditolak — gabungan & per tipe), `learning_activity` (total & tren harian tryout, materi selesai, **latihan soal**, video ditonton, siswa aktif), serta `mentor_performance`. |
| `GET` | `/api/admin/students` | Daftar siswa dengan pencarian real-time (`?cari=`), filter status (`?status=active\|inactive`), filter premium (`?is_premium=1\|0`), pengurutan (`?urut=terbaru\|nama\|email\|tryout\|skor&arah=asc\|desc`), dan paginasi (`?halaman=&per_halaman=`). |
| `GET` / `PUT` | `/api/admin/promo` | Kelola banner promo/iklan di Home Mobile (`title`, `headline`, `price`, `discount_code`, `features[]`, `is_active`, opsional `send_notification: true` untuk langsung broadcast notif `promo`) |
| `GET` | `/api/banners` | **Publik (Mobile Home)** — Daftar banner promo gambar berstatus `is_active = true`, terurut sesuai `sort_order` |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/admin/banners` | CRUD banner promo Home Mobile (`title`, `image_url`, `link_url`, `sort_order`, `is_active`). Upload gambar lewat `POST /api/uploads?purpose=banner`. |
| `GET` | `/api/admin/orders` | Riwayat transaksi langganan Midtrans (`?status=pending\|paid\|failed&cari=&halaman=&per_halaman=`) |
| `POST` | `/api/admin/orders/:id/activate` | Aktivasi manual / tandai lunas pesanan `pending` (backup operasional bila webhook Midtrans tertunda; otomatis mengaktifkan `is_premium` siswa) |
| `GET` / `PUT` | `/api/admin/subscription-plans` | Kelola daftar & harga paket langganan siswa (`{ plans: [{ duration_months, plan_name, amount, description }] }`), otomatis dipakai di `/api/subscriptions/plans` & `/checkout` |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/admin/testimonials` | CRUD testimoni alumni yang tampil di Home Mobile |
| `POST` | `/api/admin/notifications/broadcast` | Kirim push notification FCM ke kategori `info` \| `promo` \| `reminder` \| `online_class` (`{ category, title, body }`) |
| `GET` / `POST` / `PUT` | `/api/admin/schedules` | Kelola jadwal & live class; mendukung `meet_url` (alias `meeting_url`) untuk Zoom dan `recording_url` (YouTube) yang otomatis mengembalikan `recording_embed` di `/api/home` |
| `GET` / `POST` / `PUT` | `/api/admin/mentors` | Kelola data mentor termasuk `group_url` (Link WhatsApp `https://wa.me/...` atau grup konsultasi) yang tampil di fitur Konsul Mentor mobile |

### Sistem XP & Level Siswa (`level_info` di `/api/home` & `/api/progress/*`)
- **Sumber XP:** `+10 XP` / soal benar, `+25 XP` / materi selesai, `+15 XP` / video ditonton, `+50 XP` / tryout selesai, `+10 XP` × hari streak aktif.
- **Ambang Naik Level:** `200 XP` per level (dapat diubah via env `XP_PER_LEVEL`).

## 8. Aturan Pengembangan & Git Workflow
- **Dilarang langsung `git push` ke GitHub tanpa konfirmasi eksplisit dari pemilik repo/user.** Setiap perubahan kode atau dokumentasi cukup disimpan & diverifikasi di lokal terlebih dahulu, lalu menunggu persetujuan sebelum di-commit/push.

## 9. Daftar Dokumentasi di `backend-ai/docs/`
- `API.md` — Kontrak API utama (dokumen ini)
- `ARSITEKTUR_DATABASE.md` — Penjelasan lengkap 35 tabel, kolom, dan relasi database MySQL
- `KONFIRMASI_INTEGRASI_FRONTEND.md` — Kontrak lengkap Panel Web Admin & Mentor
- `ALUR_WEB_BACKEND_MOBILE.md` — Arsitektur & alur sistem end-to-end
- `KEAMANAN.md` — Ringkasan kontrol keamanan backend
- `NOTIFIKASI.md` — Integrasi FCM HTTP v1 & cron pengingat jadwal
- `PENGAWASAN_TRYOUT.md` — Fitur proctoring tryout
