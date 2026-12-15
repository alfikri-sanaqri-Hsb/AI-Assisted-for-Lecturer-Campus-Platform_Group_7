# PETA ARSITEKTUR BACKEND-AI — Sahabat AlFaRy

Dokumen induk untuk memahami folder `backend-ai/` dari nol: struktur, fungsi tiap file, cara jalan, teknologi, aturan wajib, endpoint, cara kerja fitur, keputusan, dan kendala.

- **Sumber:** kode di GitHub, branch `feature/backend-ai`, commit `7c5d854` (13 Des 2026, "feat(video): add embed_url, thumbnail_url, player_type … GET /api/videos/:id"), folder `backend-ai/` (183 file di luar `node_modules`).
- **Cara verifikasi:** dibaca dari kode (routes, controllers, models, services, utils, ai, migrasi, docs, panduan). **Belum dijalankan** terhadap MySQL asli oleh penulis dokumen ini. Status "teruji di staging" hanya boleh ditulis bila Fauzan punya bukti (Postman/log).
- **Pembaca:** Fauzan (belajar + wawancara), AI agent lain (agar tidak salah aturan), Ryan (web), Alfikri (mobile).

> **Peringatan versi.** Kode di GitHub (`7c5d854`) sudah lebih baru dari dokumen Project sebelumnya (head `3f20ac2`). Ada perubahan penting: skor UTBK skala 0–1000, empat kategori estimasi PTN baru, flashcard, cache estimasi per attempt, metadata video embed. Lihat Bagian 12 untuk daftar ketidakcocokan yang harus dirapikan.

---

## 1. Gambaran sistem dalam satu halaman

```
 Mobile Flutter (Alfikri)  ─┐                          ┌─ Gemini API (AI)
 siswa                      │  HTTPS + JWT Bearer      ├─ Midtrans Snap (bayar, sandbox)
                            ├────────► backend-ai ─────┼─ Cloudinary (file/gambar)
 Web Next.js (Ryan)        ─┘   Express 5 · Node ≥20   ├─ Firebase FCM (notifikasi)
 admin + mentor                       │                └─ SMTP email (nodemailer, reset password)
                                      ▼
                                MySQL 8 (Railway)
```

Prinsip utama:
1. **Satu backend + satu database.** Web dan mobile tidak saling bicara; keduanya hanya memanggil REST API yang sama.
2. **Database = sumber kebenaran.** Siswa hanya melihat konten berstatus `published`.
3. **Kunci jawaban tidak pernah dikirim sebelum submit.** Penilaian dilakukan di server.
4. **AI tidak memutuskan angka.** Kategori dan skor dihitung kode; AI hanya menulis penjelasan lalu jawabannya divalidasi.
5. **Rahasia hanya di variabel lingkungan.** Tidak di kode, repo, chat, atau dokumen.

### 1.1 Peran pengguna

| Peran | Siapa | Akses |
|---|---|---|
| `student` | siswa (aplikasi mobile) | `/api/home, materials, tryouts, practice, videos, flashcards, progress, ranking, settings, subscriptions, mentors, ai, ptn` |
| `mentor` | pengajar (web) | `/api/panel/mentor/*`; membuat konten **hanya bila admin memberi izin** |
| `admin` | pengelola (web), **aktor utama pembuat konten** | `/api/admin/*`, `/api/proctor/review*` |

Token siswa ke endpoint admin = **403**; token admin ke endpoint siswa = **403**. Peran masuk dari JWT (`id`, `email`, `role`).

---

## 2. Stack, library, platform eksternal, dan deploy

### 2.1 Teknologi inti
| Hal | Pilihan | Alasan singkat |
|---|---|---|
| Runtime | Node.js ≥ 20 (`engines` di `package.json`) | `fetch` bawaan dipakai untuk Gemini, Midtrans, FCM tanpa library tambahan |
| Framework | **Express 5** + **JavaScript CommonJS** | TypeScript sempat dicoba lalu ditinggalkan (12 Nov) karena dosen bilang TS tidak wajib |
| Database | **MySQL 8** (lokal XAMPP / Railway) lewat `mysql2/promise` pool | tabel relasional; pool `connectionLimit: 10`; opsi TLS `DB_SSL=true` |
| Auth | JWT HS256 7 hari + bcrypt | sederhana, cukup untuk UAS; belum ada refresh/revoke token |
| Format API | JSON **snake_case** | keputusan tim (9 Des) |

### 2.2 Library npm (semua di `package.json`)
| Library | Dipakai untuk | Di mana |
|---|---|---|
| `express` ^5.2.1 | server HTTP, routing | `server.js`, `src/routes` |
| `mysql2` ^3.24.5 | koneksi dan query MySQL (async, pool, parameter `?`) | `src/config/database.js`, `src/models` |
| `jsonwebtoken` ^9.0.3 | membuat/verifikasi token | `src/utils/jwt.js` |
| `bcryptjs` ^3.0.3 | hash password | `src/utils/password.js` |
| `cors` ^2.8.6 | izin origin web | `server.js` |
| `dotenv` ^18.0.5 | memuat `.env` | `server.js` |
| `multer` ^2.5.0 | menerima unggahan file (memori, maks 10 MB) | `src/middleware/upload.middleware.js` |
| `cloudinary` ^2.11.0 | menyimpan file/gambar online | `src/services/upload.service.js` |
| `nodemailer` ^10.6.1 | email kode reset password | `src/utils/mailer.js` |
| `nodemon` (dev) | restart otomatis saat `npm run dev` | — |

**Sengaja tanpa library:** rate limit (buatan sendiri, `rateLimit.middleware.js`), header keamanan (`security.middleware.js`), Gemini/Midtrans/FCM (pakai `fetch` + `crypto` bawaan), migrasi database (file SQL manual). Alasan: tidak menambah dependency dan tetap mudah dijelaskan saat wawancara. **Aturan:** bila perlu library baru, beri tahu Fauzan dulu.

### 2.3 Platform eksternal
| Platform | Fungsi | Variabel `.env` | Catatan |
|---|---|---|---|
| **Google Gemini** | menulis Insight Belajar dan penjelasan Estimasi PTN | `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) | `AI_PROVIDER=mock` atau tanpa key → jawaban contoh |
| **Midtrans Snap (sandbox)** | pembayaran premium | `PAYMENT_MODE=midtrans`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION=false` | webhook `POST /api/payments/midtrans/notification` diverifikasi signature SHA-512 |
| **Cloudinary** | simpan foto profil, gambar soal, lampiran materi, foto bukti proctor | `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` | batas 10 MB (batas gratis) |
| **Firebase Cloud Messaging** | notifikasi push dan pengingat jadwal | `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` | harus dari project Firebase yang sama dengan aplikasi mobile |
| **SMTP / email** | kode reset password | `SMTP_USER`, `SMTP_PASS` (belum ada di `.env.example`) | tanpa keduanya `mailer` mengembalikan `null` (email tidak terkirim) |
| **Railway** | hosting backend + MySQL | variabel di tab Variables | lihat 2.4 |
| **HeidiSQL / phpMyAdmin** | menjalankan migrasi SQL dan memeriksa data | — | migrasi dijalankan **manual** |
| **Postman** | uji endpoint | — | bukti uji = screenshot Postman |
| **GitHub** | repo + commit (jumlah commit ikut dinilai) | — | backend ada di branch `feature/backend-ai`, **bukan `main`** |

### 2.4 Deploy
- **Railway** project `spectacular-cat`: satu service backend + satu service MySQL.
- Cara deploy: dari folder `backend-ai` jalankan `railway up`. Ini **mengunggah folder kerja, bukan commit Git** — jadi setelah `git push` tetap harus `railway up` lagi, dan migrasi SQL baru dijalankan sendiri di HeidiSQL.
- Variabel penting: `NODE_ENV=production`, `TRUST_PROXY=1`, `JWT_SECRET`, `DB_HOST/PORT/USER/PASSWORD/NAME`, `FRONTEND_URL`, `GEMINI_*`, `PAYMENT_MODE`, `MIDTRANS_*`, `CLOUDINARY_*`, `FCM_*`, `REMINDER_JOB=on` (hanya satu backend).
- URL resmi: `https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api`. Cadangan bila kredit habis: `http://localhost:5000/api` (emulator Android `10.0.2.2:5000`, HP fisik `http://<IP-laptop>:5000/api`).
- Kredit Railway ±$0.15–0.18/hari; batas trial ±23 Des → **backup database sebelum demo**.

---

## 3. Pohon folder dan fungsi tiap folder

```
backend-ai/
├── server.js                  # pintu masuk: middleware, daftar route, 404, error handler, start server
├── package.json               # dependency + script (start, dev)
├── .env.example               # contoh variabel (isi nyata hanya di .env / Railway, JANGAN commit)
├── database.sql               # database BARU lengkap (35 tabel + data contoh); menghapus DB lama!
├── README.md                  # cara menjalankan dari nol
├── data/
│   └── ptn_programs.csv       # 516 program studi PTN (dataset estimasi PTN)
├── database/migrations/       # perubahan tabel bertahap 008 s.d. 013 (jalankan manual, berurutan)
├── docs/                      # kontrak dan catatan untuk tim (API, web, mobile, keamanan, notifikasi, proctor)
├── panduan/                   # panduan operasional untuk Fauzan (push, deploy, cadangan, seed, cek migrasi)
├── scripts/                   # skrip sekali jalan: import PTN, seed demo, seed konten UTBK + data/
├── src/
│   ├── config/                # env, koneksi database
│   ├── routes/                # peta URL → controller (+ middleware peran)
│   ├── middleware/            # auth JWT, peran, rate limit, header aman, upload, error
│   ├── controllers/           # baca request, validasi, panggil model/service, kirim respons
│   ├── services/              # logika lintas-tabel / layanan luar (AI, bayar, upload, notif)
│   ├── models/                # SATU-SATUNYA tempat SQL
│   ├── ai/                    # prompt, skema JSON, validator, mock, filter prompt injection
│   └── utils/                 # fungsi murni/pembantu (skor, status, validasi, waktu WIB)
└── test/                      # tes otomatis (node --test), database & Gemini diganti stub
```

### 3.1 Lapisan dan arah panggilan (WAJIB)
```
request → routes → middleware (auth, role, rateLimit) → controllers → (services) → models → MySQL
                                                           │
                                                           └→ utils (fungsi murni, tanpa SQL)
```
- **SQL hanya di `models/`**, selalu berparameter `?`. Nama kolom `ORDER BY` tidak bisa pakai `?`, jadi dipilih dari daftar putih (`sortMap`).
- Controller **tidak** menulis SQL (pengecualian lama: `ptnEstimate.service.js` memuat dua query `tryout_attempts` default — jangan ditiru, tambahkan ke model bila menyentuhnya).
- Controller async dibungkus `utils/handler.js` atau `try/catch → next(err)` agar error masuk ke `error.middleware`.

---

## 4. Keterangan setiap file

### 4.1 Root dan konfigurasi
| File | Fungsi |
|---|---|
| `server.js` | Memuat `.env`, `env.check`, header aman, CORS (`FRONTEND_URL`), body JSON ≤100 KB, logger sederhana, `GET /api/health`, mendaftarkan 22 router, 404 `{success:false,message:'Route tidak ditemukan'}`, error handler (WAJIB terakhir), lalu `listen` + `reminder.service.start()`. |
| `src/config/env.check.js` | Menolak start bila `JWT_SECRET` < 16 karakter; menolak contoh publik di production; menolak `PAYMENT_MODE=midtrans` tanpa `MIDTRANS_SERVER_KEY`; memperingatkan `simulation` di production. |
| `src/config/env.js` | **File kosong** (0 baris) di commit ini; tidak dipakai. Variabel dibaca langsung lewat `process.env`. |
| `src/config/database.js` | Pool `mysql2` (10 koneksi, keep-alive, TLS opsional `DB_SSL`), tes koneksi saat start ("✅ Database terhubung" atau keluar bila gagal). |
| `.env.example` | Daftar variabel + penjelasan. Catatan: di file ini `FRONTEND_URL` masih tertulis "hanya satu origin". |
| `database.sql` | Skema lengkap baru (35 tabel) + data contoh. **Menghapus** database lama — hanya untuk database baru. |
| `data/ptn_programs.csv` | 516 baris prodi (19 universitas; 493 data 2026 + 23 data 2025). Diimpor oleh `scripts/import-ptn.js`. |

### 4.2 `database/migrations/` (jalankan manual di HeidiSQL, urut, aman diulang)
| File | Isi |
|---|---|
| `008_soal_isian_singkat.sql` | soal `short_answer`: kolom `question_type`, `short_answers` (JSON), `answer_text` |
| `009_isi_materi.sql` | kolom `materials.content` (isi materi ditulis langsung) |
| `009_hapus_mentor_students.sql` | menghapus tabel siswa binaan (keputusan rapat 28 Nov) |
| `010_soal_per_subtes.sql` | `questions.subtest_id` + FK `fk_question_subtest` → soal terikat subtes (timer per subtes) |
| `011_durasi_desimal_flashcard.sql` | `tryout_subtests.duration_minutes` jadi `DECIMAL(6,1)` (mis. 42,5 menit) + tabel `flashcards` |
| `012_skor_utbk_subtes.sql` | `tryout_attempts.score` jadi `DECIMAL(6,2)` (muat 1000) + tabel `tryout_attempt_subtests` (nilai per subtes) |
| `013_ptn_attempt_cache.sql` | `target_program_id` di `tryout_attempts` dan `tryout_registrations`; `attempt_id` di `ptn_estimates` (cache estimasi per attempt) |

Aturan migrasi: **tidak memakai library migrasi** (Knex/Prisma). Setiap perubahan tabel = buat file migrasi bernomor **dan** perbarui `database.sql`.

### 4.3 `src/routes/` (peta URL)
| File | Prefix | Peran |
|---|---|---|
| `auth.routes.js` | `/api/auth` | publik (+ rate limit) |
| `user.routes.js` | `/api/users` | semua yang login |
| `home.routes.js` | `/api/home` | student |
| `material.routes.js` | `/api/materials` | student |
| `tryout.routes.js` | `/api/tryouts` | student |
| `practice.routes.js` | `/api/practice` | student |
| `video.routes.js` | `/api/videos` | student |
| `flashcard.routes.js` | `/api/flashcards` | student |
| `progress.routes.js` | `/api/progress` | student |
| `ranking.routes.js` | `/api/ranking` | student |
| `settings.routes.js` | `/api/settings` | semua yang login |
| `subscription.routes.js` | `/api/subscriptions` | student |
| `payment.routes.js` | `/api/payments` | publik (webhook Midtrans, diverifikasi signature) |
| `upload.routes.js` | `/api/uploads` | semua yang login (dibatasi per `purpose`) |
| `feedback.routes.js` | `/api/feedback` | semua yang login |
| `mentor.routes.js` | `/api/mentors` | student (katalog mentor) |
| `ai.routes.js` | `/api/ai` | student |
| `ptn.routes.js` | `/api/ptn` | login; target hanya student |
| `proctor.routes.js` | `/api/proctor` | student (sesi) / admin (tinjau) |
| `notification.routes.js` | `/api/notifications` | semua yang login |
| `admin.routes.js` | `/api/admin` | admin |
| `mentor.panel.routes.js` | `/api/panel/mentor` | mentor |

### 4.4 `src/middleware/`
| File | Fungsi |
|---|---|
| `auth.middleware.js` | Membaca `Authorization: Bearer <token>`, `verifyToken`, mengisi `req.user = {id,email,role,iat,exp}`; 401 bila tidak ada/salah/kedaluwarsa. |
| `role.middleware.js` | `requireRole('admin')` / `requireRole('admin','mentor')`; 403 "Anda tidak punya akses ke fitur ini". |
| `rateLimit.middleware.js` | Pembatas buatan sendiri (Map di memori, kunci IP+email): login 10/15 menit, register & permintaan reset 10/jam per IP; 429 + `Retry-After`. Hilang saat restart, tidak dibagi antar server. |
| `security.middleware.js` | `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, HSTS hanya production. |
| `upload.middleware.js` | `multer` memori, 1 file, ≤10 MB, field `file`; 413 bila kebesaran. |
| `error.middleware.js` | Penangkap error terakhir; di production error 5xx disamarkan "Terjadi kesalahan pada server". |

### 4.5 `src/controllers/`
| File | Fungsi |
|---|---|
| `auth.controller.js` | register siswa (email valid, password ≥8, role otomatis student, `ER_DUP_ENTRY` → 400) dan login (JWT + role + id + email). |
| `passwordReset.controller.js` | minta kode (kirim email) dan konfirmasi kode + password baru; kode berlaku 10 menit; maks 3 kode baru per jam per email; setelah 5 kali salah email dikunci 15 menit. |
| `user.controller.js` | `GET /users/dashboard`, `PUT /users/profile`, `PUT /users/password`. |
| `home.controller.js` | Data Beranda: user, poin, streak, "Lanjutkan Belajar", misi harian (10 soal, 3 video), promo, jadwal berlabel ("Besok, 10:00 WIB"), testimoni. |
| `material.controller.js` | daftar/detail materi published, tandai selesai (menambah aktivitas streak). |
| `practice.controller.js` | soal latihan acak (bank soal, `tryout_id` NULL, tanpa kunci) dan submit + penilaian. |
| `tryout.controller.js` | daftar, daftar saya, daftar/batal daftar, detail, soal per subtes, submit, hasil attempt; membentuk review (aturan kunci gratis 3 soal), rincian subtes, dan melampirkan estimasi PTN dari cache. |
| `video.controller.js` | daftar video, detail (`embed_url`, `thumbnail_url`, `player_type`), tandai ditonton hari ini. |
| `flashcard.controller.js` | siswa: baca flashcard published per subtes; admin: CRUD flashcard. |
| `progress.controller.js` | ringkasan (poin, streak) dan overview (riwayat tryout, progres per subtes, 2 kekuatan, 2 perlu ditingkatkan). |
| `ranking.controller.js` | papan peringkat; `mode` = kosong/`practice`/`tryout`. |
| `settings.controller.js` | profil + premium + toggle notifikasi (info, reminder, promo, online_class) + teks "Tentang". |
| `subscription.controller.js` | paket, status, checkout (wajib `Idempotency-Key`), pay (simulasi), verify (cek ke Midtrans). |
| `payment.controller.js` | webhook Midtrans: cek signature → petakan status → aktifkan premium. |
| `upload.controller.js` | unggah file ke Cloudinary dengan aturan `purpose` (lihat 7.9). |
| `feedback.controller.js` | simpan masukan pengguna. |
| `mentor.controller.js` | katalog mentor untuk siswa, detail, sesi berikutnya. |
| `ai.controller.js` | `POST/GET /ai/insights/study` (panggil `insight.service`). |
| `ptnEstimate.controller.js` | `POST /ai/insights/ptn`, hasil per attempt, hasil terbaru. |
| `ptn.controller.js` | katalog universitas/program (paginasi, cari, urut), target siswa (maks 3). |
| `notification.controller.js` | daftar/hapus token perangkat FCM, kirim tes. |
| `proctor.controller.js` | siswa: mulai sesi, catat kejadian, tutup sesi; admin: daftar & detail tinjau. |
| `admin.controller.js` | dashboard, daftar siswa, daftar mentor (versi dasar). |
| `admin.manage.controller.js` | status siswa, CRUD mentor, sesi mentor, daftar pesanan. |
| `admin.content.controller.js` | CRUD materi + review/publish/unpublish, antrean `content-review`, CRUD video. |
| `admin.tryout.controller.js` | CRUD tryout dasar dan soal per tryout (versi awal). |
| `admin.web.controller.js` (±720 baris) | endpoint khusus kontrak web Ryan: bank soal, status soal/tryout/materi, subtes, jadwal + cek bentrok, siswa CRUD, izin mentor, pengaturan, audit log. |
| `mentor.panel.controller.js` | panel mentor: ringkasan, materi milik sendiri (buat/ubah/ajukan/hapus). |
| `mentor.panel.extra.controller.js` | panel mentor: tryout, jadwal (baca), profil sendiri. |
| `mentor.question.controller.js` | panel mentor: bank soal (buat/ubah/ajukan/terbitkan/hapus). |

### 4.6 `src/models/` (semua SQL)
| File | Tabel/tugas |
|---|---|
| `user.model.js` | `users`, `user_profiles`; buat user+profil dalam transaksi, ubah profil/password. |
| `progress.model.js` | `user_activity_days`, poin (soal berbeda yang benar), tanggal aktivitas, progres materi, riwayat tryout. |
| `material.model.js` | `materials`, `user_material_progress`. |
| `practice.model.js` | `practice_answers`, ambil soal bank. |
| `tryout.model.js` | `tryouts`, `tryout_subtests`, `tryout_registrations`, `tryout_attempts`, `tryout_attempt_subtests`, `attempt_answers`; `submitAttempt` dalam transaksi. |
| `question.model.js` / `subject.model.js` | soal dan daftar mata pelajaran. |
| `video.model.js` | `videos`, `user_video_views`. |
| `flashcard.model.js` | `flashcards`. |
| `home.model.js` | jadwal, testimoni, promo untuk Beranda. |
| `ranking.model.js` | peringkat (mode gabungan/latihan/tryout). |
| `settings.model.js` | `user_notification_settings`. |
| `subscription.model.js` | `subscription_orders`, paket (65.000 / 175.000 / 299.000), `is_premium`, `premium_until`, `expireOldPremium`. |
| `mentor.model.js` | `mentors`, `mentor_sessions` (sisi siswa). |
| `ptn.model.js` | `ptn_programs`, `user_targets`. |
| `ptnEstimate.model.js` | `ptn_estimates` (hasil + cache per `attempt_id`). |
| `ai.model.js` | `ai_insights`, `ai_audit_logs`, hitung pemakaian AI hari ini. |
| `proctor.model.js` | `tryout_proctor_sessions`, `tryout_proctor_events` (jenis kejadian, dedupe, batas 300). |
| `device.model.js` | `device_tokens`, `schedule_reminders`. |
| `feedback.model.js` | `feedback`. |
| `admin.model.js` | dashboard (hitungan), daftar siswa/mentor. |
| `admin.mentor.model.js` | CRUD mentor + akun, sesi mentor, pesanan. |
| `admin.content.model.js` | materi (review/publish), video untuk admin. |
| `admin.tryout.model.js` | tryout dan soal untuk admin. |
| `admin.web.model.js` (±700 baris) | soal, subtes (`publishProblems`, `setSubtestQuestions`), jadwal (`findConflicts`, `syncExpiredSchedules`), pengaturan, audit log, CRUD siswa. |

### 4.7 `src/services/`
| File | Fungsi |
|---|---|
| `gemini.service.js` | Panggil REST Gemini: `x-goog-api-key`, `systemInstruction`, `responseMimeType: application/json` + `responseSchema`, `temperature 0.4`, `maxOutputTokens 8192`, timeout 30 dtk (`AbortController`). Pesan error tidak memuat key/prompt. |
| `insight.service.js` | Insight Belajar: snapshot anonim → kuota harian → Gemini/mock → validasi → ulang sekali (`MAX_ATTEMPTS=2`) → simpan + audit. |
| `ptnEstimate.service.js` | Estimasi PTN: tentukan attempt & target → cache → skor → kategori oleh kode → snapshot aman → AI → validasi → simpan + audit. |
| `payment.service.js` | Midtrans Snap: buat transaksi, cek status, verifikasi signature SHA-512 (`timingSafeEqual`), petakan status (`paid/failed/pending`). Order ID Midtrans = `SAL-<id>`. |
| `upload.service.js` | Kirim buffer ke Cloudinary. |
| `notification.service.js` | FCM HTTP v1; tanda tangan JWT service account memakai `crypto` bawaan. |
| `reminder.service.js` | Tiap menit cek jadwal yang mulai dalam `REMINDER_LEAD_MINUTES` (default 30), kirim notifikasi sekali (ditandai `schedule_reminders`); aktif bila `REMINDER_JOB=on`. |
| `auth.service.js`, `user.service.js`, `practice.service.js`, `tryout.service.js` | **File kosong** (0 baris) di commit ini. Logika auth/user/latihan/tryout ada di controller dan model. Jangan berasumsi ada kode di sana. |

### 4.8 `src/ai/`
| File | Fungsi |
|---|---|
| `insight.prompt.js` | System instruction (Role/Constraint/Output Schema) + skema JSON + validator + mock untuk Insight Belajar. |
| `ptn.prompt.js` | Sama untuk Estimasi PTN. Validator menolak: kategori diubah, program hilang/dobel, kata jaminan ("pasti lolos"), nama variabel teknis bocor (`score_avg`, `program_id`, …). |
| `safety.js` | Filter prompt injection: buang `<` `>`, karakter kontrol, potong panjang, ganti kalimat perintah dengan `[disaring]` dan hitung (`flagged`). |

### 4.9 `src/utils/`
| File | Fungsi |
|---|---|
| `jwt.js` | `generateToken` `{id,email,role}` 7 hari, `verifyToken` (401 bila salah/kedaluwarsa). |
| `password.js` | hash/compare bcrypt. |
| `handler.js` | pembungkus controller async + `mapDbError`. |
| `validators.js` | `str, int, bool, url, dateTime, bad(...)`; `mapDbError`. Semua salah input → 400, bukan 500. |
| `listQuery.js` | parser `halaman, per_halaman (1–100), cari (≤100), urut (daftar putih), arah`; `escapeLike`; `buildMeta`. |
| `ptnQuery.js` | sama, khusus katalog PTN. |
| `contentInput.js` | validasi body materi/video/mentor/sesi. |
| `questionInput.js` | validasi body soal (pilihan ganda & isian singkat), dipakai admin dan mentor agar aturannya sama. |
| `contentStatus.js` | mesin status materi (draft → pending_review → approved → published, reject wajib catatan). |
| `grading.js` | penilaian jawaban: pilihan ganda, isian singkat (normalisasi teks & angka). |
| `utbkScore.js` | skor UTBK opsi A (0–1000) per subtes dan total. |
| `utbkSubtests.js` | pemetaan resmi 7 subtes ke id 1–7 + alias. |
| `ptnEstimate.js` | rumus estimasi PTN (skala, kategori, keyakinan data). |
| `streak.js`, `wibTime.js` | tanggal WIB, hitung streak (toleransi 2 hari), waktu WIB teks. |
| `auditLog.js` | catat aksi admin/mentor ke `audit_logs`; **tidak pernah melempar error**. |
| `videoEmbed.js` | ubah URL video (YouTube, TikTok, Instagram, Vimeo, Drive, MP4) jadi `embed_url`, `thumbnail_url`, `player_type`. |
| `fileSignature.js` | cek byte awal file (anti-pemalsuan tipe) sebelum upload. |
| `mailer.js` | kirim email reset password (template HTML). |

### 4.10 `scripts/`
| File | Fungsi |
|---|---|
| `import-ptn.js` | impor `data/ptn_programs.csv` dengan validasi (min ≤ avg ≤ max, persen 0–100, sumber wajib). |
| `seed-konten-utbk.js` (+ `scripts/data/*`) | menambah 16 materi, video, flashcard, 1 tryout simulasi 160 soal / 7 subtes (timer per subtes, total 195 menit), 16 bank × 10 soal latihan. Tanpa `--ya` hanya menampilkan rencana. Hanya menambah, aman diulang. |
| `seed-demo.js` | data demo: 1 mentor (izin menyala), 2 siswa, 2 materi, 1 tryout mini 2 subtes, 1 jadwal. **Password demo ditulis di file ini → lihat Bagian 12.** |

> README menyebut `scripts/create-admin.js` tetapi file itu **tidak ada** di repo (commit 7c5d854). Jangan menjalankannya; buat admin lewat SQL atau tambahkan skripnya setelah bertanya.

### 4.11 `docs/` dan `panduan/`
| File | Isi |
|---|---|
| `docs/API.md` | ringkasan API untuk mobile (±400 baris). |
| `docs/PANDUAN_FE_WEB.md` | panduan web (login, envelope, paginasi, ID). |
| `docs/KONFIRMASI_INTEGRASI_FRONTEND.md` | jawaban rinci untuk pertanyaan web. |
| `docs/ALUR_WEB_BACKEND_MOBILE.md` | alur admin → backend → mobile, opsi hosting, tes end-to-end, keputusan skor UTBK. |
| `docs/KONTRAK_API_MATERI.md`, `KONTRAK_API_SOAL.md`, `KONTRAK_API_TRYOUT_SUBTES.md` | kontrak body/respons per fitur. |
| `docs/PENGAWASAN_TRYOUT.md`, `docs/NOTIFIKASI.md` | proctor dan FCM. |
| `docs/KEAMANAN.md` | ringkasan keamanan untuk presentasi. |
| `docs/CATATAN_*` | catatan serah terima fix13/15/17 untuk tim. |
| `docs/FGBSD.md` | URL resmi, CORS, cara pindah ke localhost. |
| `docs/progress_be.md` | ringkasan format API awal (versi lama). |
| `panduan/CEK_MIGRASI.sql` | cek migrasi mana yang sudah dijalankan. |
| `panduan/PANDUAN_PUSH_DAN_DEPLOY.md` | push Git + `railway up` + Variables. |
| `panduan/RENCANA_CADANGAN_DAN_MENJALANKAN.md` | menjalankan backend/web/mobile dan rencana cadangan. |
| `panduan/PANDUAN_KONTEN_UTBK_BACKEND.md` | langkah seed konten UTBK + flashcard. |

### 4.12 `test/` (±162 test case, `node --test test/*.test.js`; DB dan Gemini diganti stub `require.cache`)
`contentStatus`, `listQuery`, `material`, `mentorExtra`, `mentorQuestion`, `notification`, `payment`, `proctor`, `ptnEstimate`, `ptnQuery`, `question`, `ranking`, `rateLimit`, `seedDemo`, `tryoutSubtest`, `upload`, `utbkScore`, `validators`, `videoEmbed`. Jumlah lulus harus dicek ulang dengan menjalankannya di laptop (angka 156 di dokumen lama belum mencakup file baru).

---
## 5. ATURAN WAJIB (baca ini dulu jika kamu AI agent)

Aturan berikut sudah disepakati tim atau dibuktikan oleh kode. Melanggarnya adalah sumber eror dan revisi berulang.

### 5.1 Aturan kerja
1. **Acuan utama = rubrik penilaian UAS PBL.** Cek sebelum mengerjakan apa pun.
2. **Jobdesk hanya `backend-ai/`.** Jangan membuat/mengubah file di `web/`, `mobile/`, `frontendweb/`, `frontendMobile/`. Kebutuhan web/mobile ditulis sebagai catatan/kontrak.
3. **Jangan mengubah skema database atau konsep tanpa bertanya dulu.** Bila skema berubah: buat migrasi bernomor baru **dan** perbarui `database.sql`.
4. **Satu commit per langkah selesai** (jumlah commit akun GitHub Fauzan ikut dinilai).
5. **Penjelasan sederhana, bahasa Indonesia, langkah copy-paste, SELALU sebut lokasi** ("jalankan di terminal folder `backend-ai`", "buka tab Variables di Railway"). Tujuannya Fauzan paham kodenya (wawancara teknis per mahasiswa).
6. **Beri tahu bila memakai library baru** (default: jangan tambah).
7. **Rahasia (password, `JWT_SECRET`, API key, token) tidak boleh masuk repo, chat, atau dokumen.** Akun uji dikirim lewat pesan pribadi.
8. **Jangan menambah pekerjaan di luar yang diminta.**
9. **Jujur soal verifikasi:** AI tidak bisa menjalankan MySQL asli atau membuka komputer Fauzan; jangan klaim "sudah jalan di staging" tanpa bukti darinya. Cek apakah klaim di dokumen lama masih cocok dengan kode terbaru.

### 5.2 Aturan teknis kode
| Aturan | Detail |
|---|---|
| Stack | Express 5 + JavaScript **CommonJS** (`require`). Bukan TypeScript, bukan ESM. |
| Lapisan | `routes → middleware → controllers → models` (+ `services`, `utils`, `ai`). **SQL hanya di `models/`**, selalu berparameter `?`. |
| Respons sukses | `{ success: true, message, data, meta? }` |
| Respons gagal | `{ success: false, message }` |
| `meta` paginasi | `{ halaman, per_halaman, total, total_halaman }` (bukan `page/limit`) |
| Query daftar | `halaman`, `per_halaman` (1–100), `cari` (≤100), `urut` (daftar putih), `arah` (`asc/desc`); nilai salah → **400**, bukan error SQL |
| **Penamaan** | **snake_case** untuk semua body, query, dan respons API. Kolom DB snake_case. camelCase hanya variabel JavaScript. Web Ryan mengubah body ke snake_case dan respons ke camelCase di sisinya. |
| Pengecualian lama | `PATCH /api/admin/mentors/:id/permissions` masih memakai camelCase (`canCreateMaterials`, `canCreateQuestions`, `canCreateTryouts`, `canDirectPublish`); `GET /api/admin/schedules/check-conflicts` memakai `startTime/endTime/mentorId/excludeId`. Alias snake_case **belum ada** — jangan "memperbaiki" diam-diam, tanyakan dulu agar web tidak rusak. |
| Status kode | 200 ambil/ubah · 201 buat · 400 input salah · 401 token tidak ada/salah/kedaluwarsa · 403 peran salah / mentor belum diberi izin · 404 tidak ada · 409 konflik status (mis. tryout belum lengkap saat terbit, email dobel) · 413 file >10 MB · 415 tipe file ditolak · 422 aturan bisnis (mis. >3 target PTN, belum ada aktivitas) · 429 batas pemakaian · 502 layanan luar gagal · 503 layanan belum dikonfigurasi |
| Urutan route | Route statis **sebelum** `/:id` (contoh: `/tryouts/my`, `/tryouts/attempts/:attemptId` sebelum `/tryouts/:id`; `/schedules/check-conflicts` sebelum `/schedules/:id`; `/mentors/sessions/next` sebelum `/mentors/:id`). Error handler WAJIB paling akhir di `server.js`. |
| Kunci jawaban | Tidak pernah dikirim sebelum submit. Setelah submit: akun gratis hanya **3 soal pertama** (`FREE_ANSWER_KEY_LIMIT`), premium semua; field `answer_key_locked`. |
| Alur status konten | `draft → pending_review → approved → published`, atau `rejected` (alasan wajib). Siswa **hanya** melihat `published`. |
| Peran | Admin = aktor utama pembuat konten. Mentor fokus mengajar; izin membuat konten **default mati**, admin yang menyalakan. Mentor tanpa izin → **403** dengan pesan "Anda belum diberi izin … Hubungi admin." |
| Siswa binaan | **Dihapus** (rapat 28 Nov). Jangan membuat endpoint/tabel siswa binaan. `total_students_assisted` selalu 0. |
| Impor soal dari link/file | **Dibatalkan** (rapat 28 Nov). Soal dibuat manual. |
| Waktu | Semua tanggal aktivitas dan jadwal dalam **WIB** (`utils/wibTime.js`, `utils/streak.js`). Jangan pakai `NOW()` MySQL untuk membandingkan jadwal karena server hosting umumnya UTC. |
| Timer tryout | **Per subtes** (`tryout_subtests.duration_minutes`); total hanya info. Timer berjalan **di HP**; server belum memvalidasi waktu. Latihan soal **tanpa timer**. |
| Keamanan | bcrypt; JWT 7 hari `{id,email,role}`; `requireRole`; rate limit login/register; error 5xx disamarkan di production; webhook Midtrans wajib signature valid; foto proctor wajib dari Cloudinary milik kita; upload dicek byte awal file. |
| AI | Kategori/skor dihitung kode. AI hanya menulis teks. Jawaban AI wajib lolos validator. Jangan pernah mengirim nama/email/ID siswa ke AI. Jangan ubah prompt tanpa menyesuaikan validator dan mock. |
| Audit log | `logAdminAction` tidak boleh melempar error; aksi utama tetap jalan bila pencatatan gagal. |
| Tes | `node --test test/*.test.js` dari folder `backend-ai`. Tes memakai stub (`require.cache`), **tidak menyentuh database**. Tambah tes untuk fitur baru. |
| Migrasi | Manual di HeidiSQL, berurutan, idempoten. Setelah `railway up`, migrasi baru **tidak** otomatis jalan. |

### 5.3 Kesalahan yang pernah terjadi (jangan diulang)
- Menyarankan membuat tabel `mentor_students` (sudah dihapus) → salah.
- Menulis paginasi `page/limit` → yang benar `halaman/per_halaman/total_halaman`.
- Dokumen lain menulis parameter `check-conflicts` snake_case → kode memakai camelCase.
- Menjalankan `railway link` lalu memilih service MySQL, bukan service backend.
- Variabel `JWT_SECRET` kosong di Railway → server langsung keluar (`env.check`).
- Menganggap `git push` otomatis memperbarui Railway → deploy memakai `railway up`.
- Menyebut fitur "teruji di staging" padahal staging masih menjalankan kode lama.
- Mengacu `docs/KEAMANAN.md`/README yang sebagian sudah usang (CORS 1 origin, pembayaran simulasi). Cek kode dulu.

---

## 6. Alur menjalankan

### 6.1 Lokal dari nol (PowerShell, folder `backend-ai`)
1. `npm install`
2. `copy .env.example .env` → isi `DB_PASSWORD` (XAMPP biasanya kosong) dan `JWT_SECRET` (acak, ≥16 karakter). Biarkan `AI_PROVIDER=mock` bila tanpa kunci Gemini.
3. Nyalakan MySQL (XAMPP) → phpMyAdmin → tab **SQL** → tempel isi `database.sql` → Go (database `sahabat_alfary`).
4. Buat admin (lewat SQL: `UPDATE users SET role='admin' WHERE email='...'`) — skrip `create-admin.js` yang disebut README tidak ada di repo.
5. `npm run dev` (nodemon) atau `npm start`.
6. Cek `http://localhost:5000/api/health` → `{"success":true,"message":"Server running"}`.
7. Isi data PTN: `node scripts/import-ptn.js data/ptn_programs.csv`.
8. (Opsional) konten UTBK: `node scripts/seed-konten-utbk.js` (lihat rencana) lalu `... --ya`. Data demo: `node scripts/seed-demo.js --ya`.

### 6.2 Deploy ke Railway
1. Pastikan Variables di Railway terisi (2.4).
2. Jalankan migrasi baru di HeidiSQL (sesi Railway), cek dengan `panduan/CEK_MIGRASI.sql`.
3. Dari folder `backend-ai`: `railway up`; cek tab Deployments dan `GET <base>/health`; log harus memuat "Database terhubung".
4. Setelah `git push`, **ulangi `railway up`**.
5. Webhook Midtrans: Notification URL = `<base>/payments/midtrans/notification`.

### 6.3 Perjalanan satu request (contoh `POST /api/tryouts/5/submit`)
`server.js` (CORS, JSON ≤100 KB, logger) → header keamanan → `tryout.routes.js` → `authMiddleware` (isi `req.user`) → `requireRole('student')` → `tryout.controller.submitTryout` (validasi id & `answers`) → `tryout.model.submitAttempt` (transaksi: ambil soal published, nilai, simpan `tryout_attempts`, `attempt_answers`, `tryout_attempt_subtests`, catat aktivitas harian) → controller membangun hasil → mencoba `ptnEstimateService.generate` (gagal tidak membatalkan submit) → `201 { success, message, data }`. Error di mana pun → `next(err)` → `error.middleware`.

---

## 7. Daftar endpoint (fungsi dan tujuan)

Base: `/api`. Header: `Authorization: Bearer <token>` kecuali ditandai "publik". Semua JSON snake_case.

### 7.1 Publik
| Method | Path | Fungsi dan tujuan |
|---|---|---|
| GET | `/health` | memastikan server hidup (`Server running`); dipakai cek deploy |
| POST | `/auth/register` | daftar siswa (`email, password ≥8, full_name`); role otomatis student; rate limit 10/jam/IP |
| POST | `/auth/login` | login → `token, role, id, email`; rate limit 10/15 menit per IP+email |
| POST | `/auth/password-reset/request` | kirim kode reset ke email (3 kode/jam/email, berlaku 10 menit) |
| POST | `/auth/password-reset/confirm` | tukar kode + password baru (5 salah → kunci 15 menit) |
| POST | `/payments/midtrans/notification` | webhook Midtrans; verifikasi signature; mengubah status pesanan dan mengaktifkan premium |

### 7.2 Semua peran yang sudah login
| Method | Path | Fungsi dan tujuan |
|---|---|---|
| GET | `/users/dashboard` | profil dasar |
| PUT | `/users/profile` | ubah `full_name, nickname (≤50), phone_number, date_of_birth, major, university, profile_picture` (yang tak dikirim tak berubah) |
| PUT | `/users/password` | ganti password (`current_password`, `new_password`) |
| GET | `/settings` | profil + `is_premium` + toggle notifikasi |
| PUT | `/settings/notifications` | `info, reminder, promo, online_class` (boolean) |
| GET | `/settings/about` | teks Tentang Kami dan Bantuan |
| POST | `/feedback` | kirim masukan |
| POST | `/uploads?purpose=` | unggah file ke Cloudinary (7.9) |
| POST | `/notifications/devices` | daftarkan token FCM (`token`, `platform`) |
| DELETE | `/notifications/devices` | hapus token (saat logout) |
| POST | `/notifications/test` | kirim notifikasi uji (demo) |
| GET | `/ptn/universities` | daftar universitas (`cari`) |
| GET | `/ptn/programs` | katalog 516 prodi: `halaman, per_halaman, cari, urut, arah` + filter |
| GET | `/ptn/programs/:id` | detail satu prodi |

### 7.3 Siswa (`student`)
| Method | Path | Fungsi dan tujuan |
|---|---|---|
| GET | `/home` | Beranda: user, poin, streak, lanjutkan belajar, misi harian, promo, jadwal, testimoni |
| GET | `/materials?subject=` | daftar materi published + status `completed` |
| GET | `/materials/:id` | detail materi (`content` dan/atau `content_url`) |
| POST | `/materials/:id/complete` | tandai selesai (menambah streak) |
| GET | `/practice/questions?subject=&limit=` | soal latihan acak (1–50, default 10), **tanpa kunci**, hanya bank soal |
| POST | `/practice/submit` | `answers:[{question_id, selected_option | answer_text}]` → `total, correct, wrong`; menambah poin dan streak |
| GET | `/videos?subject=` | daftar video + `watched_today` |
| GET | `/videos/:id` | detail video: `embed_url, thumbnail_url, player_type` |
| POST | `/videos/:id/watch` | tandai ditonton hari ini (misi harian + streak) |
| GET | `/flashcards?subject=` | kartu hafalan published |
| GET | `/tryouts` | daftar tryout `is_published=1` |
| GET | `/tryouts/my`, `/tryouts/registered` | tryout yang saya daftar |
| GET | `/tryouts/:id` | detail sebelum mulai: subtes, durasi tiap subtes, total keterangan |
| POST | `/tryouts/:id/register` | daftar tryout (opsi `target_program_id`) |
| DELETE | `/tryouts/:id/register` | batal daftar |
| GET | `/tryouts/:id/questions?subtest_id=` | soal published per subtes, tanpa kunci |
| POST | `/tryouts/:id/submit` | kirim semua jawaban → nilai di server → `201` + `attempt_id`, skor, rincian subtes, review, `ptn_estimate` |
| GET | `/tryouts/attempts/:attemptId` | hasil attempt (+ estimasi PTN dari cache, **tidak** memanggil AI) |
| GET | `/progress/summary` | `total_points, streak_days, last_activity_date` |
| GET | `/progress/overview` | riwayat tryout, progres per subtes, 2 kekuatan, 2 perlu ditingkatkan |
| GET | `/ranking?mode=&limit=` | papan peringkat; `total_users, my_rank, my_points, top` |
| GET | `/subscriptions/plans` | paket 1/3/6 bulan |
| GET | `/subscriptions/status` | `is_premium`, `premium_until`, pesanan terakhir |
| POST | `/subscriptions/checkout` | buat pesanan (header `Idempotency-Key` wajib; `duration_months`, `payment_method`) |
| POST | `/subscriptions/:id/pay` | simulasi bayar (hanya `PAYMENT_MODE=simulation`) |
| POST | `/subscriptions/:id/verify` | cek status ke Midtrans lalu sinkronkan |
| GET | `/mentors` | katalog mentor aktif |
| GET | `/mentors/sessions/next` | sesi mentor terdekat |
| GET | `/mentors/:id` | detail mentor |
| POST | `/ai/insights/study` | buat Insight Belajar (AI) |
| GET | `/ai/insights/study/latest` | insight terakhir |
| POST | `/ai/insights/ptn` | buat Estimasi Peluang PTN (`utbk_score` manual opsional, `attempt_id` opsional) |
| GET | `/ai/insights/ptn/attempt/:attemptId` | estimasi tersimpan untuk satu attempt |
| GET | `/ai/insights/ptn/latest` | estimasi terakhir |
| GET / POST / DELETE | `/ptn/targets`, `/ptn/targets/:programId` | lihat / tambah (maks 3) / hapus program target |
| POST | `/proctor/sessions` | mulai sesi pengawasan (`tryout_id`, `biometric_verified`) |
| POST | `/proctor/sessions/:id/events` | catat kejadian (`face_missing, multiple_faces, face_turned_away, app_background, biometric_failed, camera_denied, snapshot, other`) |
| POST | `/proctor/sessions/:id/finish` | tutup sesi, kaitkan `attempt_id` |

### 7.4 Mentor (`/panel/mentor`, role `mentor`)
| Method | Path | Fungsi dan tujuan |
|---|---|---|
| GET | `/summary` | ringkasan panel |
| GET/POST/PUT/DELETE | `/materials`, `/materials/:id` | materi milik sendiri |
| POST | `/materials/:id/submit` | ajukan ke admin (draft → pending_review) |
| GET/POST/GET/PUT/DELETE | `/questions`, `/questions/:id` | bank soal sendiri |
| POST | `/questions/:id/submit`, `/questions/:id/publish` | ajukan / terbitkan langsung (hanya bila `canDirectPublish`) |
| GET/POST/PUT/DELETE | `/tryouts`, `/tryouts/:id` | tryout sendiri (hapus hanya draft) |
| POST | `/tryouts/:id/submit` | ajukan tryout |
| GET | `/schedules` | jadwal (hanya baca) |
| GET/PUT | `/profile` | profil mentor sendiri (`name, title, subject, bio, availability_notes, phone`) |

Semua aksi buat/ubah/ajukan/hapus butuh izin dari admin; tanpa izin → 403.

### 7.5 Admin (`/admin`, role `admin`)
| Kelompok | Endpoint | Fungsi dan tujuan |
|---|---|---|
| Dashboard | `GET /dashboard` | hitungan siswa, mentor, tryout, materi, antrean verifikasi |
| Siswa | `GET /students`, `GET /students/:id`, `POST /students`, `PUT /students/:id`, `DELETE /students/:id`, `PUT /students/:id/status` | kelola akun siswa; status `active/inactive` |
| Mentor | `GET /mentors`, `GET /mentors/:id`, `POST /mentors`, `PUT /mentors/:id`, `DELETE /mentors/:id`, `GET /mentors/:id/profile`, `GET /mentors/:id/schedules` | pendaftaran dan data mentor (profil diisi admin hanya saat mendaftar) |
| Mentor (status & izin) | `PUT /mentors/:id/active`, `PATCH /mentors/:id/status`, `PATCH /mentors/:id/permissions` | aktif/nonaktif; **izin membuat materi/soal/tryout dan terbit langsung** |
| Sesi mentor | `GET/POST/PUT/DELETE /mentor-sessions` | jadwal sesi mentor (link Zoom/Meet disimpan sistem) |
| Materi | `GET/POST /materials`, `GET/PUT/DELETE /materials/:id`, `POST /materials/:id/review`, `/publish`, `/unpublish`, `PATCH /materials/:id/status` | CRUD + peninjauan; menolak wajib alasan (`review_note` / `reason`) |
| Antrean | `GET /content-review` | satu antrean terpadu konten menunggu verifikasi |
| Video | `GET/POST /videos`, `PUT/DELETE /videos/:id` | kelola video (link) |
| Flashcard | `GET/POST /flashcards`, `PUT/DELETE /flashcards/:id` | kelola kartu hafalan |
| Bank soal | `GET/POST /questions`, `GET/PUT/DELETE /questions/:id`, `PATCH /questions/:id/status` | soal pilihan ganda / isian singkat; `?status=review` untuk antrean |
| Tryout | `GET/POST /tryouts`, `GET/PUT/DELETE /tryouts/:id`, `PATCH /tryouts/:id/status`, `POST /tryouts/:id/request-withdrawal`, `GET/POST /tryouts/:id/questions` | CRUD; terbit divalidasi (409 bila belum lengkap) |
| Subtes | `GET/POST /tryouts/:id/subtests`, `PUT/DELETE /tryouts/:id/subtests/:subtestId`, `PUT /tryouts/:id/subtests/:subtestId/questions` | durasi subtes + menyusun soal (urutan = nomor soal) |
| Jadwal | `GET /schedules`, `GET /schedules/check-conflicts`, `GET/POST/PUT/DELETE /schedules/:id` | jadwal tryout/kelas; cek bentrok sebelum simpan |
| Pesanan | `GET /orders` | daftar pesanan langganan (filter status, cari, halaman) |
| Pengaturan | `GET/PUT /settings` | pengaturan sistem |
| Audit | `GET /audit-logs`, `POST /audit-logs` | jejak aksi admin/mentor |
| Proctor | `GET /proctor/review`, `GET /proctor/review/:id` | admin meninjau sesi dan foto bukti |

> Catatan: ada dua jalur lama dan baru untuk soal/tryout (`admin.tryout.controller` dan `admin.web.controller`). Untuk web Ryan gunakan jalur `/admin/questions` dan `/admin/tryouts/:id/subtests`; jangan menghapus jalur lama tanpa bertanya.

---

## 8. Cara kerja fitur utama (alur dan logika)

### 8.1 Autentikasi dan peran
1. Register: validasi email, password ≥8, nama; cek email unik (dan `ER_DUP_ENTRY` untuk request ganda); `bcrypt` hash; `createUserWithProfile` (users + user_profiles dalam satu transaksi); role `student`.
2. Login: cari email (huruf kecil), bandingkan hash, `generateToken({id,email,role})` 7 hari. Pesan gagal sama untuk email salah dan password salah (tidak membocorkan akun).
3. Setiap request lain: `authMiddleware` memverifikasi token → `requireRole` memeriksa peran.
4. Keterbatasan: tidak ada refresh/revoke token; token berlaku sampai kedaluwarsa.

### 8.2 Poin, streak, dan misi harian
- **Poin** = jumlah soal **berbeda** yang pernah dijawab benar (tryout + latihan). Mengulang tidak menambah poin → mencegah "farming".
- **Streak**: tiap aktivitas (materi selesai, tryout, latihan, video) dicatat di `user_activity_days` per hari WIB. Toleransi bolong **2 hari** (`STREAK_GRACE_DAYS`): selisih antar tanggal ≤ 3 hari masih berlanjut; bila hari ini sudah lewat >3 hari dari aktivitas terakhir, streak 0.
- **Misi harian** di `/home` (rule-based, tanpa AI): 10 soal latihan dan 3 video (`DAILY_QUESTION_TARGET`, `DAILY_VIDEO_TARGET`).
- **Lanjutkan Belajar**: subtes dari materi terakhir yang diselesaikan, lengkap dengan persentase.

### 8.3 Materi, video, flashcard
- Materi punya `content` (isi tertulis) dan/atau `content_url` (link); minimal salah satu wajib. Siswa hanya melihat `is_published=1`.
- Video disimpan sebagai link; `videoEmbed.js` memetakan URL YouTube/TikTok/Instagram/Vimeo/Drive/MP4 menjadi `embed_url`, `thumbnail_url`, `player_type` agar Flutter/Web tahu cara memutar.
- Flashcard: kartu depan-belakang per subtes, status draft/published, dibuat admin.

### 8.4 Alur status konten (materi, soal, tryout)
```
draft --submit--> pending_review --approve--> approved --publish--> published
  ^                    |                                              |
  +------reject--------+      <------------unpublish------------------+
```
- Satu mesin status dipakai ulang (`utils/contentStatus.js`); web menambah status tampilan (`review`, `rejected`, `deactivated`) yang dipetakan ke mesin yang sama.
- Mentor: buat draft → ajukan. Admin: approve / reject (wajib catatan) / publish / unpublish. Admin bisa langsung `published`.
- Mentor dengan `canDirectPublish` boleh menerbitkan soal sendiri.

### 8.5 Latihan soal dan penilaian
- Latihan mengambil bank soal (`tryout_id IS NULL`). Soal tryout tidak ikut muncul (diperbaiki sebelumnya).
- `gradeAnswer`: pilihan ganda → huruf siswa = `correct_option`; isian singkat → teks siswa dibandingkan dengan daftar `short_answers` (huruf besar/kecil dan spasi diabaikan; angka dibandingkan sebagai angka, jadi `12`, `12,0`, `12.0` sama). **Tanpa AI**, hanya pencocokan.

### 8.6 Tryout dengan timer per subtes
1. Admin membuat tryout → subtes (`name`, `duration_minutes` boleh desimal) → soal dimasukkan ke subtes → terbit.
2. **Validasi terbit** (`publishProblems`) → 409 bila: ada subtes tanpa durasi, subtes tanpa soal terbit, atau ada soal terbit yang belum masuk subtes; tryout tanpa subtes butuh minimal satu soal terbit.
3. Mobile: `GET /tryouts/:id` (subtes + durasi) → untuk tiap subtes `GET /tryouts/:id/questions?subtest_id=` → timer di HP → setelah subtes terakhir `POST /tryouts/:id/submit` sekali.
4. Server menilai dalam **satu transaksi**: ambil soal published, nilai tiap jawaban, `hitungSkor`, simpan attempt, jawaban, nilai per subtes, aktivitas harian.
5. **Skor UTBK opsi A (0–1000):** nilai subtes = (benar ÷ jumlah soal subtes) × 1000; skor total = rata-rata nilai semua subtes; tryout tanpa subtes = (benar ÷ total) × 1000. Fungsinya terisolasi di `utbkScore.js` supaya nanti bisa diganti IRT tanpa mengubah controller/tabel.
6. Mapping 7 subtes resmi di `utbkSubtests.js` (PU, PPU, PBM, PK, LBI, LBE, PM) agar `subtest_id` 1–7 dan nama konsisten untuk mobile dan web; subtes non-UTBK memakai id/nama aslinya.
7. Hasil: `GET /tryouts/attempts/:attemptId` → rincian subtes, review per soal (kunci terkunci/terbuka), dan estimasi PTN dari cache.

### 8.7 AI Insight Belajar (`POST /ai/insights/study`)
Alur di `insight.service.js`: snapshot dari DB (poin, streak, 5 tryout terakhir, akurasi per subtes, 2 terkuat dan 2 terlemah) → anonimkan + sanitasi teks (`safety.js`) → bungkus `<data>` → **cek kuota** (gratis 3 / premium 10 per hari; 429) → bila tidak ada aktivitas sama sekali **422** → panggil Gemini (atau mock) → `extractJson` → `validate` → ulang sekali bila gagal → simpan di `ai_insights` + audit (`success` / `invalid_output` / `provider_error`) → `201` berisi insight, disclaimer, kuota. Dua kegagalan → **502**. Terukur: Postman Gemini 201 Created ±5,46 dtk.

### 8.8 Estimasi Peluang PTN (`POST /ai/insights/ptn`) — **versi kode terbaru**
1. **Tentukan attempt.** Bila `attempt_id` dikirim → pakai itu (404 bila bukan milik siswa). Bila tidak dan bukan skor manual → otomatis memakai attempt tryout **terbaru**.
2. **Kumpulkan target.** Program yang terikat di attempt (`target_program_id`) lebih dulu, lalu `user_targets` (maks 3). Tanpa target → **422**.
3. **Cache ketat.** Bila sudah ada estimasi untuk `attempt_id` itu **dan himpunan program target sama** → kembalikan dari DB, **tanpa memanggil AI** (hemat kuota dan konsisten saat riwayat dibuka).
4. **Tentukan skor siswa** (`basis`): manual (`utbk_score`, skala UTBK) · atau skor attempt (sudah skala 0–1000) · atau (jalur lama) rata-rata ≤3 tryout terbaru; bila rata-rata ≤100 dianggap persen dan dikonversi dengan `toUtbkScale` (400–800).
5. **Hitung oleh kode** (`evaluateTarget`): selisih ke min/rata-rata, **kategori**, tingkat keyakinan data.
6. **Snapshot aman** → batas harian (**dimatikan secara default**; nyalakan dengan `AI_ENFORCE_DAILY_LIMIT=on`) → Gemini/mock → validasi → ulang sekali.
7. **Gabung** hitungan kode + teks AI (`explanation`, `tip`) → simpan `ptn_estimates` (+ `attempt_id`) → audit.

**Kategori sekarang** (selisih = skor siswa − rata-rata skor prodi):
| Selisih | Kategori |
|---|---|
| > +10 | Berpeluang Lulus Tinggi |
| −10 s.d. +10 | Berpeluang Lulus |
| −49,99 s.d. −10,01 (di bawah rata-rata 11–49) | Kurang Aman |
| ≤ −50 | Tidak Lulus / Kurang Aman |

**Tingkat keyakinan data** dari jumlah laporan pada kolom `source` (regex `(\d+) laporan`): <3 atau tidak diketahui → `rendah`; 3–4 → `sedang`; ≥5 → `tinggi`. Dari 516 data: 384 rendah, 84 sedang, 48 tinggi (dihitung dari CSV).

**Validator jawaban AI** menolak bila: bukan JSON valid; `overview`/`closing`/`explanation`/`tip` di luar rentang panjang; jumlah `programs` ≠ jumlah target; `program_id` tak dikenal/dobel; **kategori diubah AI**; `strategy` bukan 2–4 item; ada kata jaminan ("pasti/dijamin lolos"); atau menyebut nama variabel teknis mentah (`score_avg`, `program_id`, …).

### 8.9 Katalog PTN dan target
- Data dari CSV (516 prodi, 19 universitas) via `import-ptn.js` (validasi: min ≤ rata-rata ≤ maks, persen 0–100, sumber wajib).
- `GET /ptn/programs` memakai `ptnQuery.js`: nilai lewat `?`, kolom urut dari daftar putih, karakter `LIKE` di-escape (`|`).
- Target siswa maks **3** (409 duplikat, 422 bila lebih).

### 8.10 Langganan premium dan pembayaran
- Paket: 1 bulan Rp65.000, 3 bulan Rp175.000, 6 bulan Rp299.000; metode `qris` / `kartu_debit_kredit`.
- **Idempotency-Key** wajib di checkout (8–100 karakter): request ulang dengan key sama mengembalikan pesanan yang sama (200); key sama untuk isi berbeda → 422 (`request_hash`). Mencegah pesanan ganda saat jaringan ulang.
- Akun yang sudah Premium aktif → 409 kecuali `extend: true`.
- `PAYMENT_MODE=simulation` → `/pay` menandai lunas (demo saja); `midtrans` → `ensurePaymentLink` membuat transaksi Snap (`payment_url`, `snap_token`), order ID `SAL-<id>`.
- **Webhook** `/payments/midtrans/notification`: `signature_key = SHA512(order_id + status_code + gross_amount + serverKey)` dibandingkan dengan `timingSafeEqual`; `settlement`/`capture(accept)` → `paid`; `deny/cancel/expire/failure` → `failed`; lainnya `pending`. `/verify` memeriksa status langsung ke Midtrans (tombol "Cek status pembayaran").
- `premium_until` diperiksa dan `expireOldPremium()` menurunkan status bila lewat.

### 8.11 Upload file (Cloudinary)
`POST /uploads?purpose=` + multipart field `file`:
| purpose | Boleh | Tipe |
|---|---|---|
| `profile` | student, mentor, admin | gambar; langsung disimpan ke profil |
| `material` | mentor, admin | gambar/PDF/DOC/DOCX/PPTX |
| `question` | mentor, admin | gambar |
| `tryout` | mentor, admin | gambar/dokumen |
| `proctor` | student | gambar |
Pemeriksaan: ukuran ≤10 MB (413), peran sesuai (403), Cloudinary terkonfigurasi (503), **byte awal file cocok dengan tipe yang diizinkan** (415, anti-pemalsuan ekstensi).

### 8.12 Pengawasan tryout (proctor)
- Pencocokan wajah/sidik jari dilakukan **di HP** (local_auth + ML Kit); **tidak ada data biometrik** ke server.
- Siswa: mulai sesi → kirim kejadian → tutup sesi + `attempt_id`. Backend mengabaikan kejadian jenis sama <5 detik (`PROCTOR_DEDUPE_SECONDS`), maksimal 300 kejadian/sesi, foto `snapshot` tidak dihitung kejadian mencurigakan.
- `image_url` wajib berasal dari Cloudinary milik kita (admin tidak membuka tautan acak).
- Sesi milik orang lain dijawab seolah tidak ada (ID tidak bisa ditebak). Admin meninjau di `/proctor/review`.
- Batasan jujur: deteksi hanya indikasi, bukan bukti pasti; izin kamera ditolak tidak otomatis menggagalkan tryout (keputusan tim).

### 8.13 Notifikasi dan pengingat
- Mobile mendaftarkan token FCM (`/notifications/devices`). `notification.service` memanggil FCM HTTP v1 dengan tanda tangan JWT service account (modul `crypto`).
- `reminder.service`: tiap `REMINDER_CHECK_SECONDS` (60) mencari jadwal yang mulai dalam `REMINDER_LEAD_MINUTES` (30); tipe `tryout` hanya untuk siswa dengan toggle **Pengingat**, tipe kelas live mengikuti **online_class**; ditandai di `schedule_reminders` agar sekali kirim. Aktif hanya bila `REMINDER_JOB=on` di **satu** backend.

### 8.14 Mentor (katalog, panel, izin)
- Siswa melihat katalog mentor dan sesi berikutnya (link Zoom/Meet disimpan; chat lewat grup WhatsApp/Telegram, bukan chat di sistem).
- Mentor login di web; ID: `users.id` = ID JWT = `author_id`; `mentors.id` = ID profil; `mentors.user_id` UNIQUE → `users.id`.
- Izin (`canCreateMaterials/Questions/Tryouts/DirectPublish`) default mati; admin menyalakan lewat `PATCH /admin/mentors/:id/permissions`.

### 8.15 Admin
Dashboard (hitungan), kelola siswa/mentor, konten, tryout, jadwal (dengan `findConflicts` dan `syncExpiredSchedules`), pesanan, pengaturan, dan audit log (setiap aksi penting memanggil `logAdminAction`; aktor = email dari JWT).

### 8.16 Peringkat
`mode` kosong = gabungan (poin = soal berbeda benar); `practice` = urut akurasi lalu jumlah benar; `tryout` = urut rata-rata skor semua percobaan. Respons memuat `total_users`, `my_rank`, `my_points`, dan `top` dengan `is_me`.

---

## 9. Keputusan desain dan alasannya

### 9.1 Mengapa `SCALE_MIN = 400` dan `SCALE_MAX = 800` (`utils/ptnEstimate.js`)
- Estimasi PTN membandingkan **skor siswa** dengan **skor prodi**. Keduanya harus berada di skala yang sama. Skor prodi di `ptn_programs.csv` memakai skala UTBK komunitas: `score_avg` minimum **399,13**, maksimum **782,73**, median ±660 (dihitung dari 516 baris; catatan sumber "skor dibagi 8"). Maka rentang praktis skor prodi ≈ **400–800**.
- Skor tryout di aplikasi dulu berupa **persen benar 0–100**. Agar sebanding, persen dipetakan **linear**: `skala = SCALE_MIN + (persen/100) × (SCALE_MAX − SCALE_MIN)` → 0% = 400, 100% = 800 (dibulatkan 2 desimal, persen dikunci 0–100 dengan `Math.min/max`).
- Alasan memakai **variabel** (bukan angka di dalam rumus): komentar kode menyebut "Ubah konstanta di bawah kalau mau menyesuaikan". Bila dataset atau konversi berubah, cukup satu tempat yang diganti, dan notenya (`SCALE_NOTE`) ikut berubah otomatis.
- **Batasan jujur:** ini **estimasi konversi, bukan rumus resmi IRT UTBK**. Akibatnya persen 50% selalu menjadi 600 meski nilai UTBK sungguhan bergantung tingkat kesulitan soal.
- **Status terbaru:** setelah migrasi 012, skor tryout sudah langsung skala **0–1000** (`utbkScore.js`), sehingga jalur utama estimasi memakai skor attempt apa adanya. `toUtbkScale` hanya dipakai pada jalur cadangan (attempt lama berskala persen). Rata-rata >100 diperlakukan sebagai sudah skala UTBK, ≤100 sebagai persen.
- `MARGIN = 30` adalah **konstanta lama** (dulu ambang kategori "menantang"); dipertahankan hanya agar ekspor tidak memutus kode lain. Kategori sekarang memakai ambang ±10 dan 50 terhadap **rata-rata** (bukan terhadap minimum).

### 9.2 Mengapa kategori dihitung kode, bukan AI
AI bisa mengarang atau tidak konsisten; angka dan label harus **dapat dijelaskan dan identik untuk masukan sama**. Karena itu AI wajib mengulang kategori persis, dan validator menolak bila diubah. Ini juga menjawab pertanyaan penguji "bagaimana mencegah halusinasi".

### 9.3 Mengapa tanpa melatih model sendiri
Tidak ada data historis yang menghubungkan skor siswa dengan hasil penerimaan nyata dan waktu proyek singkat; maka dipakai **LLM pre-trained via API + aturan sendiri** (keputusan 12 Nov).

### 9.4 Mengapa cache estimasi per attempt (migrasi 013)
Membuka riwayat tidak boleh memanggil AI lagi (hemat kuota/biaya, hasil stabil). Cache valid selama himpunan target sama; berubah target → hitung ulang.

### 9.5 Mengapa skor UTBK "opsi A" (dibagi rata)
Dari tiga opsi di `ALUR_WEB_BACKEND_MOBILE.md`: A (rata-rata skor subtes × 1000) sederhana, bisa dijelaskan, cepat. B (bobot jumlah soal) membuat subtes besar mendominasi. C (IRT) butuh parameter kesulitan soal yang belum dikalibrasi (semua soal masih `sedang`). Fungsi diisolasi agar bisa ditukar ke IRT.

### 9.6 Keputusan lain
| Keputusan | Alasan |
|---|---|
| Soal dibuat manual, impor link/file dibatalkan (28 Nov) | rapat tim; menyederhanakan dan menghindari soal berkualitas rendah |
| Siswa binaan dihapus (28 Nov) | di luar lingkup; mentor fokus mengajar |
| Admin = aktor utama pembuat konten (9 Des) | mentor tidak terbebani; izin mentor default mati |
| Timer per subtes (7 Des) | meniru UTBK asli; total waktu hanya info |
| Chat mentor lewat grup WhatsApp/Telegram, sesi via Zoom/Meet | tidak membangun sistem chat/video sendiri |
| Midtrans Snap sandbox (24 Nov) | pembayaran nyata tanpa uang asli untuk demo |
| Cloudinary untuk file | server hosting tidak menyimpan file; batas 10 MB gratis |
| Kunci jawaban gratis 3 soal pertama | insentif premium tanpa mengunci seluruh hasil |
| Rate limit buatan sendiri | tanpa dependency; cukup untuk satu server |
| Tanpa library migrasi | tidak menambah dependency; file SQL manual mudah dijelaskan |
| snake_case di API | konsistensi dengan kolom DB; web menerjemahkan di sisinya |
| Cache AI + kuota + mock | hemat biaya dan aman saat kuota Gemini habis |
| Kuota Insight: gratis 3 / premium 10 per hari | batas biaya API; Estimasi PTN default **tanpa batas** (`AI_ENFORCE_DAILY_LIMIT=on` untuk menyalakan) karena hasilnya di-cache per attempt |

---

## 10. Kendala yang dihadapi dan solusinya

| Kendala | Solusi |
|---|---|
| Data skor penerimaan resmi tidak lengkap | dataset komunitas + kolom `source` + tingkat keyakinan data; fitur dinamai **estimasi** + disclaimer |
| File PTN lama dan baru tertukar saat skema berubah, impor gagal | tabel dibuat ulang + impor ulang; skrip impor memvalidasi |
| Query menghilangkan kolom `source` sehingga keyakinan selalu "rendah" | query diperbaiki + tes `ptnEstimate` |
| Perubahan `.env` tidak terbaca; kuota Gemini gratis terbatas | restart server; provider `mock` |
| Keluaran AI rusak/menjanjikan berlebihan | skema JSON, validator, ulang sekali, larangan kata jaminan |
| `JWT_SECRET` kosong di Railway → crash | `env.check.js` menolak start dengan pesan jelas; isi di Variables |
| `railway link` memilih service MySQL | pilih service backend; deploy dengan `railway up` dari `backend-ai` |
| Mengira `git push` memperbarui staging | ditetapkan: setelah push **wajib** `railway up`; migrasi manual |
| Staging masih kode lama saat dokumen menyatakan fitur baru | dicek lewat tab Deployments (deployment `d5517c20` per 9 Des); pernyataan hanya berdasar bukti |
| Zona waktu: server UTC, jadwal WIB | `toWibDateTime`/`toWibDate`; perbandingan dari teks WIB |
| Latihan ikut menampilkan soal tryout | latihan hanya mengambil `tryout_id IS NULL` |
| Skor 1000 tidak muat di `DECIMAL(5,2)` | migrasi 012 → `DECIMAL(6,2)` |
| Durasi subtes 42,5 menit terbulat | migrasi 011 → `DECIMAL(6,1)` |
| Beda format `check-conflicts` (camelCase) antar dokumen | didokumentasikan sebagai pengecualian; alias snake_case menunggu keputusan |
| CORS satu origin padahal web dev + web deploy | **fix19** (`FRONTEND_URL` dipisah koma) — belum ada di GitHub |
| Email dobel saat register bersamaan | `UNIQUE` di DB + tangkap `ER_DUP_ENTRY` |
| Aksi audit gagal merusak alur | `logAdminAction` tidak pernah melempar error |
| Kredit Railway terbatas | rencana cadangan lokal + backup database sebelum demo |

---

## 11. Peta bagian mobile dan web → endpoint backend

### 11.1 Mobile Flutter (Alfikri, role `student`)
| Layar | Endpoint | Catatan |
|---|---|---|
| Login / Daftar / Lupa password | `/auth/*` | simpan token (SharedPreferences) |
| Beranda | `/home` | poin, streak, misi harian, jadwal |
| Materi | `/materials`, `/materials/:id`, `/materials/:id/complete` | |
| Latihan soal | `/practice/questions`, `/practice/submit` | tanpa timer |
| Tryout (daftar, detail, kerjakan, hasil) | `/tryouts*` | **timer per subtes di HP**; hasil memuat `subtests`, `review`, `ptn_estimate` |
| Pengawasan tryout | `/proctor/*`, `/uploads?purpose=proctor` | local_auth + ML Kit di HP |
| Video | `/videos`, `/videos/:id`, `/videos/:id/watch` | pakai `embed_url`/`player_type` |
| Flashcard | `/flashcards` | |
| Progres | `/progress/summary`, `/progress/overview` | |
| Peringkat | `/ranking` | |
| Mentor | `/mentors*` | |
| Premium | `/subscriptions/*` | `Idempotency-Key`; buka `payment_url` |
| AI Insight | `/ai/insights/study*` | tampilkan disclaimer + sisa kuota |
| Estimasi PTN | `/ptn/*`, `/ai/insights/ptn*` | target maks 3 |
| Pengaturan/Profil | `/settings*`, `/users/*`, `/uploads?purpose=profile` | |
| Notifikasi | `/notifications/*` | token FCM |
Catatan Android: URL `http://` lokal butuh izin cleartext; Railway memakai `https://`.

### 11.2 Web Next.js (Ryan, role `admin` dan `mentor`)
| Halaman web | Endpoint |
|---|---|
| Login | `/auth/login` (hanya admin/mentor yang diterima web) |
| Dashboard admin | `/admin/dashboard` |
| Siswa | `/admin/students*` |
| Daftar mentor | `/admin/mentors*`, `PATCH .../permissions` |
| Materi pembelajaran | `/admin/materials*`, `/uploads?purpose=material` |
| Flashcard | `/admin/flashcards*` |
| Bank soal | `/admin/questions*`, `/uploads?purpose=question` |
| Paket tryout + subtes | `/admin/tryouts*`, `/admin/tryouts/:id/subtests*` |
| Jadwal | `/admin/schedules*` (+ `check-conflicts`) |
| Peninjauan konten | `/admin/content-review`, `/admin/materials/:id/review|publish|unpublish`, `/admin/questions/:id/status`, `/admin/tryouts/:id/status` |
| Pengaturan | `/admin/settings`, `/admin/audit-logs` |
| Tinjau pengawasan | `/proctor/review*` (role admin; **bukan** di bawah `/admin`) |
| Panel mentor | `/panel/mentor/*` |
Web membaca `NEXT_PUBLIC_API_URL` dan `NEXT_PUBLIC_API_DOMAINS` (domain yang memakai backend nyata; sisanya data tiruan). `FRONTEND_URL` di backend harus memuat alamat web.

---

## 12. Ketidakcocokan dan risiko yang ditemukan (cek sebelum demo)

| # | Temuan | Dampak | Tindakan |
|---|---|---|---|
| 1 | **Laporan UAS Kecerdasan Buatan** (Bagian 2.5, 3.3, 4.3) masih menulis kategori *aman/peluang/menantang/jauh* dan `MARGIN = 30`. Kode terbaru memakai empat kategori baru dan ambang ±10/−50 terhadap rata-rata | penguji bisa melihat laporan berbeda dengan kode | perbarui laporan (kategori, tabel contoh, potongan kode `classify`) sebelum dikumpulkan 17 Des |
| 2 | Komentar di `ai/ptn.prompt.js` baris awal masih menyebut kategori lama (aman/peluang/…) padahal logika sudah baru | membingungkan pembaca/AI agent | perbarui komentar (perlu persetujuan) |
| 3 | `server.js` di GitHub: CORS **satu origin**; fix19 belum di-push | web yang di-deploy/pihak lain terblokir CORS | push fix19 + isi `FRONTEND_URL` dipisah koma |
| 4 | `docs/KEAMANAN.md` dan README masih menulis "satu origin" dan "pembayaran simulasi" | dokumen usang | rapikan |
| 5 | `scripts/seed-demo.js` menulis password demo di file (repo publik) | melanggar aturan rahasia; akun demo bisa dipakai siapa saja | pindahkan ke `.env`/argumen atau hapus akun demo setelah presentasi |
| 6 | Akun admin uji memakai password lemah di API publik | akses admin | **ganti password sekarang** |
| 7 | README menyebut `scripts/create-admin.js`, file tidak ada | langkah README gagal | tambahkan skrip atau ubah README |
| 8 | `.env.example` belum memuat `SMTP_USER/SMTP_PASS`, `AI_ENFORCE_DAILY_LIMIT`, `FREE_ANSWER_KEY_LIMIT`, `STREAK_GRACE_DAYS` | variabel tak terdokumentasi | tambahkan |
| 9 | Estimasi PTN **tidak membatasi** pemakaian harian secara default (`AI_ENFORCE_DAILY_LIMIT` tidak `on`) | biaya Gemini bisa membengkak | nyalakan di Railway bila perlu |
| 10 | Izin mentor dan `check-conflicts` masih camelCase | melanggar aturan snake_case | tunggu keputusan alias |
| 11 | Refresh/revoke token belum ada; timer tryout tidak divalidasi server | risiko keamanan/kecurangan | catat sebagai keterbatasan |
| 12 | `config/env.js` dan empat file `services/*` (auth, user, practice, tryout) **kosong** | file tak berguna | hapus atau isi (tanya Fauzan) |
| 13 | Migrasi 010–013 harus dijalankan manual di Railway; staging belum tentu memuat kode `7c5d854` | fitur baru gagal (kolom/tabel tak ada) | jalankan `CEK_MIGRASI.sql`, lalu `railway up` |
| 14 | Midtrans, Cloudinary, FCM, proctor, reset password lewat email **belum pernah diuji nyata** | risiko saat demo | uji di Postman/HP sebelum 14 Des |
| 15 | Jumlah tes: 156 lulus tercatat di dokumen lama; kini ±162 blok tes | angka di laporan/dok bisa salah | jalankan `node --test test/*.test.js` dan tulis angka sebenarnya |

---

## 13. Ringkasan satu paragraf untuk AI agent baru
`backend-ai` adalah API Express 5 (JavaScript CommonJS) + MySQL untuk aplikasi siswa Flutter dan panel Next.js. Lapisan wajib `routes → middleware → controllers → models` dengan SQL berparameter hanya di `models`. Semua JSON snake_case dengan amplop `{success,message,data,meta}`. Peran `student/mentor/admin` lewat JWT; admin adalah pembuat konten utama, izin mentor default mati. Konten siswa hanya `published`; kunci jawaban tidak dikirim sebelum submit; skor tryout 0–1000 dari nilai per subtes. AI (Gemini via REST, atau mock) hanya menulis teks; kategori/skor dihitung kode dan jawaban AI divalidasi. Deploy ke Railway dengan `railway up` (bukan dari Git), migrasi SQL manual. Jangan menambah library, mengubah skema/konsep, menyentuh `web/` atau `mobile/`, atau menuliskan rahasia; selalu jelaskan sederhana dalam bahasa Indonesia dan jujur tentang apa yang belum diuji.
