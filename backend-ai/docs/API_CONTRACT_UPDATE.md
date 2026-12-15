# API Contract Update — Sahabat AlFaRy (Mobile & Web)

> **Base URL Staging (Railway):** `https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api`  
> **Format Amplop Standar:** `{ "success": true, "message": "...", "data": ..., "meta": ... }`  
> **Auth Header:** `Authorization: Bearer <JWT_TOKEN>` (kecuali endpoint publik).

---

## 1. Ranking (Tryout Batch + Cutoff & Latihan Soal XP)

### `GET /api/ranking`
- **Query Params:**
  - `mode`: `tryout` | `practice` | `all` (default `all`)
  - `tryout_id` *(opsional, khusus `mode=tryout`)*: filter papan peringkat per batch tryout
  - `limit`: `1..100` (default `20`)
- **Aturan Batch Cutoff Tryout:**
  - Tabel `tryouts` memiliki kolom `start_date`, `end_date`, dan `ranking_cutoff_at` (default 1 hari sebelum `end_date`).
  - Saat siswa submit tryout: jika submit `<= ranking_cutoff_at`, `tryout_attempts.is_ranked = 1` (masuk leaderboard). Jika lewat, siswa tetap mendapat skor & pembahasan, namun `is_ranked = 0` (tidak masuk leaderboard).
- **Contoh Response (`GET /api/ranking?mode=tryout&tryout_id=6`):**
```json
{
  "success": true,
  "message": "Daftar ranking",
  "data": {
    "mode": "tryout",
    "tryout_id": 6,
    "total_users": 42,
    "my_rank": 3,
    "my_points": 146,
    "my_total_xp": 1850,
    "my_average_score": 919.05,
    "latest_tryout_avg_score": 919.05,
    "highest_tryout_avg_score": 919.05,
    "overall_tryout_avg_score": 409.6,
    "total_tryouts_completed": 3,
    "top": [
      {
        "rank": 1,
        "user_id": 12,
        "name": "Ojan Putra Purwo",
        "full_name": "Ojan Putra Purwo",
        "avatar_url": "https://res.cloudinary.com/.../avatar.jpg",
        "profile_picture": "https://res.cloudinary.com/.../avatar.jpg",
        "major": "Teknik Informatika",
        "points": 146,
        "total_xp": 1850,
        "average_score": 919.05,
        "is_me": true
      }
    ]
  }
}
```
- **Mode `practice` (`GET /api/ranking?mode=practice`):** Diurutkan berdasarkan `total_xp` (descending) dengan data profil lengkap (`user_id`, `name`, `avatar_url`, `total_xp`, `points`, `average_score`, `my_rank`).

---

## 2. Homepage, Lanjutkan Belajar, Banner Promo, Testimoni & Misi Harian

### `GET /api/home`
Mengembalikan seluruh data Homepage dalam satu request:
- `continue_learning`: melacak materi & subtes terakhir yang dibuka/diselesaikan (`subtest_id`, `subtest_name`, `material_id`, `material_title`, `progress_percentage`, `materials_completed`, `materials_total`, `last_accessed_at`). Persentase dihitung dinamis dari `(materi selesai / total materi published di subtes)`.
- `daily_missions`: otomatis reset setiap hari pukul **00:00 WIB** (`daily_missions_date`), dan otomatis tercentang (`is_completed: true`, `completed_at`) saat siswa menyelesaikan aktivitas terkait (latihan soal, tonton video, selesaikan materi).
- `recommended_topics` & `recommended_mode`: `'beginner'` (materi dasar untuk user baru) atau `'personalized'` (materi dari subtes dengan kesalahan terbanyak).
- `banners[]`: daftar banner promo aktif (sama dengan `GET /api/banners`).
- `testimonials[]`: daftar *Apa Kata Alumni* berstatus aktif.
- `schedules[]`: jadwal live terdekat dengan `meet_url`, `meeting_url`, `recording_url`, dan `recording_embed`.

```json
{
  "success": true,
  "message": "Data halaman home",
  "data": {
    "user": {
      "full_name": "Ojan Putra Purwo",
      "avatar_url": "https://res.cloudinary.com/.../avatar.jpg",
      "is_premium": true
    },
    "points": 1850,
    "streak_days": 2,
    "continue_learning": {
      "subtest_id": 1,
      "subtest_name": "Penalaran Umum",
      "material_id": 14,
      "material_title": "Pengantar Penalaran Umum",
      "materials_completed": 5,
      "materials_total": 7,
      "progress_percentage": 71,
      "last_accessed_at": "2026-12-14T12:30:00.000Z"
    },
    "daily_missions_date": "2026-12-14",
    "daily_missions": [
      {
        "id": "latihan_soal",
        "title": "Kerjakan 10 Soal Latihan",
        "progress": 10,
        "target": 10,
        "is_completed": true,
        "is_done": true,
        "completed_at": "2026-12-14T10:56:12.000Z"
      },
      {
        "id": "tonton_video",
        "title": "Tonton 3 Video Materi",
        "progress": 1,
        "target": 3,
        "is_completed": false,
        "is_done": false,
        "completed_at": null
      },
      {
        "id": "baca_materi",
        "title": "Selesaikan 1 Materi Belajar",
        "progress": 1,
        "target": 1,
        "is_completed": true,
        "is_done": true,
        "completed_at": "2026-12-14T09:15:00.000Z"
      }
    ],
    "banners": [
      {
        "id": "bnr_1734150000",
        "title": "Promo Tryout Akbar UTBK",
        "image_url": "https://res.cloudinary.com/.../banner.jpg",
        "link_url": "https://...",
        "sort_order": 1,
        "is_active": true
      }
    ],
    "testimonials": [
      {
        "id": 1,
        "name": "Rina Oktavia",
        "university": "Universitas Indonesia",
        "message": "Berkat Sahabat Alfary, saya bisa tembus UI di percobaan pertama!"
      }
    ]
  }
}
```

### `GET /api/banners` *(Publik, tanpa auth wajib)*
Mengembalikan array banner promo aktif (`is_active: true`) terurut berdasarkan `sort_order`.

### `GET /api/materials/recommended?limit=6`
Mengembalikan rekomendasi topik pintar (`meta.mode: "beginner" | "personalized"`).

---

## 3. Sistem Akses Free vs Premium & CRUD Video

### Aturan Akses Konten (Materi, Video, Tryout, Latihan Soal)
- Semua list konten (`GET /api/materials`, `GET /api/videos`, `GET /api/tryouts`) menyertakan:
  - `is_premium`: `boolean`
  - `access_level`: `"free"` | `"premium"`
  - `is_locked`: `boolean` (`true` bila konten premium dan user masih akun `free`)
- Jika user `free` mencoba membuka detail/mengerjakan/menonton konten premium (`GET /api/materials/:id`, `POST /api/materials/:id/complete`, `GET /api/videos/:id`, `POST /api/videos/:id/watch`, `POST /api/tryouts/:id/register`, `GET /api/tryouts/:id/questions`):
  - Backend mengembalikan **`403 Forbidden`**:
  ```json
  {
    "success": false,
    "code": "PREMIUM_REQUIRED",
    "message": "Materi ini khusus pengguna Premium. Upgrade akunmu untuk membuka akses."
  }
  ```

### Video Pembelajaran (Mobile & Admin/Mentor Web)
- **Mobile:**
  - `GET /api/videos?subject=...` → daftar video dengan `player_url` (`/api/videos/embed/:videoId` anti Error 152/153), `embed_url`, `thumbnail_url`, `access_level`, `is_locked`.
  - `GET /api/videos/:id` & `POST /api/videos/:id/watch` → tandai video ditonton (menambah XP & progres misi harian).
- **Admin Web (`/admin/videos`):** `GET/POST/PUT/DELETE /api/admin/videos`
- **Mentor Web (`/mentor/videos`):** `GET/POST/PUT/DELETE /api/panel/mentor/videos`
- **Payload Create/Update Video:**
```json
{
  "title": "Pembahasan Cepat Silogisme UTBK",
  "subject": "Penalaran Umum",
  "url": "https://youtu.be/WK02nJth4MI",
  "description": "Teknik menjawab soal silogisme dalam 30 detik",
  "duration_minutes": 12,
  "access_level": "free",
  "is_premium": false,
  "status": "published",
  "is_published": true
}
```

---

## 4. Progress, Statistik Tryout per Attempt & AI Statistik Belajar

### `GET /api/progress/overview`
- Setiap item di `tryouts[]` membawa `score` (`0–1000`) dan `score_percentage` (`0–100`, di-clamp maksimal `100` agar grafik tren tidak overflow).
- Menyertakan `summary.overall_tryout_avg_score` (rata-rata seluruh tryout) dan `subtest_mastery[]` (rata-rata penguasaan per subtes dari seluruh riwayat tryout).
- Tren latihan soal yang berat sudah dihapus.

### `GET /api/progress/tryout-stats?attempt_id=<id>`
- Tanpa `attempt_id`, otomatis memilih attempt terbaru siswa.
- `subtests[]` **hanya** menghitung benar, salah, total soal, akurasi, dan skor dari `attempt_id` yang dipilih (bukan akumulasi seluruh tryout).
```json
{
  "success": true,
  "message": "Statistik tryout per subtes",
  "data": {
    "selected_attempt": {
      "attempt_id": 5,
      "tryout_id": 6,
      "title": "Tryout UTBK Simulasi #01 (160 Soal, 7 Subtes)",
      "score": 919.05,
      "score_percentage": 92,
      "correct_count": 146,
      "total_questions": 160,
      "is_ranked": true,
      "submitted_at": "2026-12-14T10:56:12.000Z"
    },
    "attempts": [
      { "attempt_id": 5, "tryout_id": 6, "title": "Tryout UTBK Simulasi #01...", "score": 919.05, "score_percentage": 92 }
    ],
    "subtests": [
      {
        "subtest_id": 1,
        "subtest_name": "Penalaran Umum",
        "total_questions": 30,
        "correct_count": 28,
        "wrong_count": 2,
        "accuracy_percent": 93,
        "mastery_percent": 93,
        "score": 933.33
      }
    ]
  }
}
```

### `POST /api/ai/insights/study` & `GET /api/ai/insights/study/latest`
- Sekarang mengembalikan teks natural berbahasa Indonesia yang sudah diformat bersih (**tanpa JSON mentah bocor ke UI**):
  - `formatted_text` / `text`: string siap tampil langsung di UI.
  - `summary`, `strengths[]`, `weaknesses[]`, `next_steps[]`: field terstruktur rapi.
  - `disclaimer`: teks disclaimer standar.

### Kunci Jawaban Soal Esai / Isian Singkat (`short_answer`)
- Pada `GET /api/tryouts/attempts/:attemptId` (`data.review[]`) dan `POST /api/practice/submit` (`data.review[]`), setiap item mengembalikan:
  - `correct_option` (huruf opsi untuk PG, atau teks kunci untuk Isian Singkat)
  - `correct_answer` (string siap tampil)
  - `correct_answer_text` (teks lengkap opsi / isian)
  - `correct_answers` & `short_answers` (array variasi jawaban sah untuk Isian Singkat).

---

## 5. Mentor → Full Fitur Live Class & Toleransi 15 Menit

### `GET /api/mentors/sessions` *(alias: `GET /api/mentors/live-classes` & `GET /api/live-classes`)*
- Membaca langsung dari tabel `schedules` (sumber tunggal bersama Home & Web Admin) untuk 7 hari ke depan (`?days=7`).
- Status otomatis berbasis waktu server WIB (toleransi **15 menit** setelah `ends_at`):
  - `live_status: "upcoming"` → `can_join: false`, `status_message: "Live belum dimulai"`
  - `live_status: "live"` (mulai `starts_at` s/d `ends_at + 15 menit`) → `can_join: true`
  - `live_status: "ended"` (lewat `ends_at + 15 menit`) → `can_join: false`
- Mendukung Zoom (`meet_url` / `meeting_url` buka via `url_launcher`) dan rekaman YouTube (`recording_url` + `recording_embed` untuk putar di dalam aplikasi).

```json
{
  "success": true,
  "message": "Daftar jadwal sesi live mendatang",
  "data": [
    {
      "id": 9,
      "type": "Kelas Akademik",
      "title": "Bedah Soal Penalaran Umum",
      "starts_at": "2026-12-15T12:00:00.000Z",
      "ends_at": "2026-12-15T13:30:00.000Z",
      "closes_at": "2026-12-15T13:45:00.000Z",
      "label": "Besok, 19:00 WIB",
      "platform": "Zoom",
      "meet_url": "https://zoom.us/j/123456789",
      "meeting_url": "https://zoom.us/j/123456789",
      "recording_url": "https://youtu.be/WK02nJth4MI",
      "recording_embed": { "video_id": "WK02nJth4MI", "embed_url": "https://www.youtube.com/embed/WK02nJth4MI", "can_embed": true },
      "mentor_name": "Dr. Rian Pratama, M.Si.",
      "group_url": "https://wa.me/6281234567890",
      "live_status": "upcoming",
      "can_join": false,
      "status_message": "Live belum dimulai"
    }
  ]
}
```

---

## 6. Auth Lupa Password (Email OTP 15 Menit)

- **Request OTP:** `POST /api/auth/password-reset/request` *(alias: `POST /api/auth/forgot-password`)*
  - Body: `{ "email": "siswa@email.com" }`
  - Mengirim kode OTP 6 digit berlaku **15 menit** ke email terdaftar via SMTP Gmail (`smtp.gmail.com:465`, otomatis membersihkan spasi App Password) atau fallback HTTPS Resend (`RESEND_API_KEY`).
- **Konfirmasi Reset:** `POST /api/auth/password-reset/confirm` *(alias: `POST /api/auth/reset-password`)*
  - Body: `{ "email": "siswa@email.com", "code": "123456", "new_password": "PasswordBaru123" }`

---

## 7. Pembayaran Midtrans & Panel Admin Operasional

- **Mobile Checkout:**
  - `GET /api/subscriptions/plans` → daftar paket langganan aktif.
  - `POST /api/subscriptions/checkout` (header `Idempotency-Key`, body `{ duration_months, payment_method }`) → mengembalikan `order_id`, `payment_url`, `snap_token`.
  - `POST /api/subscriptions/:id/verify` → cek status langsung ke Midtrans & aktifkan Premium bila `settlement`/`capture`.
  - `POST /api/payments/midtrans/notification` → webhook Midtrans (verifikasi SHA-512 & idempoten).
- **Admin Web Operasional:**
  - `GET /api/admin/orders?status=pending|paid|failed` → riwayat transaksi (`/admin/transactions`).
  - `POST /api/admin/orders/:id/activate` → aktivasi manual / tandai lunas backup operasional.
  - `GET/POST/PUT/DELETE /api/admin/banners` → CRUD banner promo Home Mobile (`/admin/banners`).
  - `GET/POST/PUT/DELETE /api/admin/testimonials` → CRUD testimoni alumni.
  - `GET /api/admin/analytics?days=30` → analitik pendaftar, distribusi konten, aktivitas belajar harian (termasuk latihan soal), & performa mentor.


---

## 8. In-App Live Class (Zoom Meeting SDK + Multi-Platform)

### Deteksi Multi-Platform Otomatis pada Jadwal Live Class
Semua endpoint jadwal live (`GET /api/home` → `schedules[]`, `GET /api/mentors/sessions`, `GET /api/mentors/live-classes`, `GET /api/live-classes`) kini otomatis mengembalikan:
- `platform_type`: `"zoom"` | `"youtube"` | `"google_meet"` | `"other"`
- `meeting_number` & `passcode` *(jika `platform_type === "zoom"`)*
- `video_id` & `embed_url` *(jika `platform_type === "youtube"` / YouTube Live)*
- `live_status`: `"upcoming"` (`can_join: false`) | `"live"` (`can_join: true`, sampai `ends_at + 15 menit`) | `"ended"` (`can_join: false`)

### `POST /api/zoom/signature`
- **Body:** `{ "meetingNumber": "123 456 7890", "role": 0 }` *(spasi & tanda `-` otomatis dibersihkan; `role` default `0`)*
- **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Zoom SDK signature berhasil dibuat",
  "data": {
    "signature": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "sdkKey": "ZOOM_SDK_CLIENT_ID",
    "meetingNumber": "1234567890",
    "role": 0,
    "expiresAt": "2026-12-14T18:00:00.000Z"
  }
}
```
- **Halaman Embed Fullscreen untuk WebView Mobile:**
  `https://<DOMAIN_WEB>/embed/zoom?meetingNumber=<meeting_number>&passcode=<passcode>&userName=<nama_siswa>&userEmail=<email_siswa>`
  *(Tanpa sidebar/navbar, otomatis request signature ke `/api/zoom/signature` dan langsung join ke room Zoom).*

---

## 9. AI Face Proctoring — Pencatatan Log Pelanggaran

### `POST /api/tryouts/attempts/:attemptId/violations` *(Auth: Bearer token siswa)*
- **Body:**
```json
{
  "violation_type": "NO_FACE",
  "face_count": 0,
  "timestamp": "2026-12-14T14:30:00.000Z"
}
```
  *(Nilai `violation_type` yang valid: `"NO_FACE"`, `"MULTIPLE_FACES"`, `"LOOKING_AWAY"`)*
- **Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Pelanggaran proctoring dicatat",
  "data": {
    "id": 1,
    "attempt_id": 5,
    "tryout_id": 6,
    "violation_type": "NO_FACE",
    "face_count": 0,
    "timestamp": "2026-12-14T14:30:00.000Z",
    "violation_count": 1
  }
}
```
- Total `violation_count` otomatis muncul di `GET /api/tryouts/attempts/:attemptId`, `GET /api/progress/overview` (`tryouts[]`), dan `GET /api/progress/tryout-stats`.

---

## 10. Testimoni Alumni (Publik)

### `GET /api/testimonials` *(Publik, tanpa auth wajib)*
Mengembalikan array testimoni alumni berstatus aktif (`is_active: true`) lengkap dengan `name`, `university`, `major`, `graduation_year`, `quote`, `message`, dan `avatar_url`.
