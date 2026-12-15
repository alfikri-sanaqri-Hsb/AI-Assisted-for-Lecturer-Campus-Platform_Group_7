# LAPORAN AUDIT DAY 2 — BACKEND CONTRACT & INTEGRATION READINESS

- **Tanggal audit:** 30 November 2026
- **Repository/branch target:** `C:\Users\LENOVO\OneDrive\Desktop\sahabat-alfary`, `feature/frontend-web`
- **Backend source yang diperiksa:** ref lokal `origin/feature/backend-ai`, commit `1d41c033101e545797cdd41514adfaca00221f65`
- **Jenis pekerjaan:** audit source dan runtime read-only; tidak ada implementasi.

## 1. Executive Summary

Audit source Day 2 telah diselesaikan terhadap frontend `web/` dan backend yang tersedia sebagai ref Git lokal. Source backend terdiri dari Express 5, route Admin dan Mentor yang role-gated, adapter untuk beberapa workflow web, serta API aplikasi siswa. Route source memperlihatkan **69 route entry Admin-only**, **7 route entry Mentor-only**, **4 route auth publik**, dan **1 route upload terautentikasi dengan izin per-purpose**. Route entry berarti setiap deklarasi HTTP method + path pada router, bukan jumlah fitur.

Kesiapan integrasi frontend masih **terhambat P1**. API adapter frontend mengirim path generik tanpa prefix role; kontrak data dashboard dan sebagian resource berbeda; respons pagination `meta` hilang di repository; beberapa workflow Mentor tidak memiliki endpoint ber-role Mentor. Dashboard server-rendered juga tidak dapat memperoleh Bearer token dari `sessionStorage` pada server. Source code menyediakan beberapa fungsi yang dapat dipakai (login, Admin CRUD, materi Mentor, profil dasar/password umum, dan upload), tetapi kesamaan nama endpoint tidak cukup untuk menyatakan integrasi berhasil.

**Status Day 2:** audit dan laporan selesai berdasarkan source yang dapat diperiksa; **bukan** integrasi backend runtime yang terverifikasi. Pemeriksaan `GET http://localhost:5000/api/health` gagal dengan `WebException`, dan koneksi TCP ke port 5000 tidak berhasil. Backend tidak dijalankan atau diubah. Remote GitHub tidak di-fetch pada audit ini; commit backend yang digunakan adalah ref lokal yang sebelumnya diketahui dan tidak dapat dianggap versi remote terbaru.

Tidak ditemukan P0 terverifikasi dari audit source/runtime ini. Prioritas temuan: **P0 0, P1 12, P2 5, P3 0** (lihat bagian 16). Kesimpulan ini tidak berarti backend aman/berfungsi saat runtime; belum ada test terhadap server.

## 2. Audit Scope

- Memeriksa status Git, ref backend yang tersedia, source route/controller/model/config/schema, dokumentasi backend, dan arsitektur frontend.
- Menelusuri method/path, middleware, payload/filter, envelope, role, ownership, paginasi, status konten dan penghapusan.
- Memeriksa health endpoint lokal dengan satu HTTP GET read-only dan koneksi TCP; tidak mencoba login atau memakai kredensial.
- Tidak menjalankan server, migration, seed/import, test backend, atau operasi yang mengubah database.
- Tidak membaca nilai `.env`, kredensial, token, password, atau secret. Nama variabel environment dibaca tanpa nilainya.
- Tidak mengubah source frontend/backend, konfigurasi, dependency, database, branch, atau `client/`.
- Satu-satunya file baru yang diperbolehkan adalah laporan ini.

## 3. Repository State

| Pemeriksaan | Hasil |
|---|---|
| Branch aktif | `feature/frontend-web` |
| HEAD | `0bbfb1b fix(web): update vitest and resolve dependency vulnerabilities` |
| Upstream | `origin/feature/frontend-web`; status branch menunjukkan setara |
| Perubahan lokal sebelum audit | `M web/docs/project_context.md`; `?? LAPORAN_AUDIT_DAY1.md`; `?? LAPORAN_AUDIT_M7_READINESS.md` |
| Keadaan akhir yang diharapkan | Perubahan dan file tersebut tetap; hanya `LAPORAN_AUDIT_DAY2.md` ditambahkan oleh tugas ini |
| Remote | `origin` mengarah ke repository GitHub proyek |
| Folder backend pada working tree target | Tidak ada (`Test-Path backend-ai` = `False`) |
| Ref backend lokal | `origin/feature/backend-ai` tersedia pada commit `1d41c03` |
| Fetch/remote freshness | Arahan menyebut fetch terdahulu gagal karena koneksi GitHub. Tidak ada fetch ulang pada audit ini; remote terbaru tidak terverifikasi |
| File laporan tujuan | `LAPORAN_AUDIT_DAY2.md` belum ada sebelum audit; tidak menimpa laporan lain |

`LAPORAN_AUDIT_DAY1.md`, `LAPORAN_AUDIT_M7_READINESS.md`, dan perubahan lokal `web/docs/project_context.md` dipertahankan. Tidak ada checkout/perpindahan branch.

## 4. Backend Source of Truth

Source yang benar-benar diperiksa adalah **ref lokal** `origin/feature/backend-ai` pada commit `1d41c03`, bukan source backend di working tree target dan bukan jaminan commit terbaru pada GitHub. Di ref tersebut `backend-ai/` berisi `package.json`, `server.js`, `database.sql`, `src/routes/`, `src/controllers/`, `src/models/`, `src/middleware/`, `src/config/`, `src/utils/`, `test/`, dan dokumentasi.

`origin/main` sebelumnya tercatat pada `641e4d9`, satu commit di belakang ref backend tersebut menurut riwayat lokal. Fetch terdahulu dilaporkan gagal, sehingga tidak dapat dipastikan apakah GitHub telah menerima perubahan setelah kedua ref lokal ini.

Dokumentasi yang dibandingkan:

- `backend-ai/docs/PANDUAN_FE_WEB.md`
- `backend-ai/docs/API.md`
- `backend-ai/docs/KEAMANAN.md`
- `backend-ai/docs/progress_be.md`
- `backend-ai/README.md`

Source route/controller lebih diutamakan jika berbeda dari dokumentasi. Klaim “Siap” dalam dokumentasi adalah klaim backend/documentation; tidak sama dengan verifikasi runtime audit ini.

## 5. Backend Source Audit

### Framework, run scripts, database, environment

| Area | Source evidence | Temuan |
|---|---|---|
| Framework/entry | `backend-ai/package.json`; `backend-ai/server.js:1-20` | Node.js CommonJS, Express `^5.2.1`; entry `server.js`; memasang route setelah middleware keamanan, CORS dan body parser |
| Port/health | `server.js:27-45` | Port `PORT` atau default `5000`; `GET /api/health` merespons envelope sukses sederhana |
| Scripts | `package.json` | `npm run start` menjalankan `node server.js`; `npm run dev` menjalankan `nodemon server.js`; tidak ada script `test` |
| Tests | `backend-ai/test/` dan `README.md` | Terdapat 9 file test; README menyarankan `node --test test/` dan menyatakan tes tidak menyentuh DB. Tidak dijalankan karena source tidak ada sebagai working tree dan runtime/dependency tidak disiapkan |
| Database | `src/config/database.js:1-34` | `mysql2/promise` connection pool dari `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` (default 3306). Koneksi diuji pada saat server start dan proses keluar bila gagal |
| Environment checks | `src/config/env.check.js:7-28` | `JWT_SECRET` wajib minimal 16 karakter; sample publik ditolak pada production; payment mode Midtrans membutuhkan konfigurasi server key. Nilai environment tidak dibaca |
| Environment variable names | `.env.example` | Mencakup `PORT`, `NODE_ENV`, `DB_*`, `JWT_SECRET`, `JWT_EXPIRE`, `FRONTEND_URL`, AI, payment, rate limit, dan Cloudinary. Hanya nama variabel yang diperiksa |
| Schema | `database.sql` | Model utama: `users`, `user_profiles`, `mentors`, `mentor_sessions`, `mentor_students`, `materials`, `videos`, `tryouts`, `questions`, `tryout_attempts`, `tryout_subtests`, `schedules`, `admin_settings`, `audit_logs`, dan data aplikasi siswa lainnya |

### Authentication, authorization, security, error handling

- `src/controllers/auth.controller.js:69-105`: login menerima `email` dan `password`; email dinormalisasi. Sukses 200 dengan `{success,message,data:{id,email,token,role}}`; kredensial salah 401; akun tidak aktif 403; input kosong 400.
- `src/utils/jwt.js:4-20`: JWT ditandatangani HS256 melalui `jsonwebtoken`; payload `id`, `email`, `role`; `expiresIn` memakai `JWT_EXPIRE` atau default `7d`. Tidak ditemukan refresh token maupun endpoint logout server.
- `src/middleware/auth.middleware.js:9-37`: membaca `Authorization: Bearer`, memverifikasi tanda tangan dan expiry, lalu memasang klaim ke `req.user`; tidak mengambil ulang status akun dari DB pada setiap request. Perubahan/nonaktif akun setelah token diterbitkan tidak mencabut token yang masih valid.
- `src/middleware/role.middleware.js:2-12`: memeriksa `req.user.role`; Admin routes seluruhnya memakai auth + `requireRole('admin')`, panel Mentor memakai auth + `requireRole('mentor')`.
- `src/routes/user.routes.js:12-21`: `PUT /api/users/profile` dan `PUT /api/users/password` hanya butuh autentikasi dan menggunakan ID dari token; tidak membatasi route tersebut ke role siswa. Endpoint profil ini hanya mengelola profil akun umum, bukan keseluruhan profil akademik Mentor.
- `src/routes/mentor.routes.js:8-12`, `material.routes.js:8-12`, `tryout.routes.js:8-15`: resource mobile dengan nama mirip dilindungi `requireRole('student')`; bukan endpoint dashboard Admin/Mentor.
- `server.js:29-33`: CORS mengizinkan satu origin dari `FRONTEND_URL` (default `http://localhost:3000`) dan credentials. Hanya source config yang diperiksa; browser CORS belum diuji.
- `src/middleware/error.middleware.js:7-22`: error terpusat; response `{success:false,message,...}`; detail disembunyikan untuk status 500 pada production, tetapi object error ditambahkan pada development.
- `src/middleware/rateLimit.middleware.js:8-57`: limiter in-memory; login default maksimal 10 percobaan per 15 menit per kombinasi IP/email, register 10 per jam/IP. Counter tidak berbagi antar instance dan hilang saat restart. Ini bertentangan dengan catatan lama di `PANDUAN_FE_WEB.md` yang menyatakan belum ada rate limit; `KEAMANAN.md` menyebut rate limit in-memory.
- `src/utils/listQuery.js:35-69`: query daftar memakai `halaman`, `per_halaman` (1–100), `cari` (maks 100 karakter), `urut`, `arah`; respons daftar menyertakan `meta` (`halaman`, `per_halaman`, `total`, `total_halaman`). Nilai tidak valid menjadi 400.
- `src/utils/validators.js`: validator string/URL/integer/ID/boolean/enum/date-time; ID DB positif numerik. Handler async meneruskan error ke middleware melalui `src/utils/handler.js`.

### Upload, ownership, status dan penghapusan

- `POST /api/uploads?purpose=profile|material|question|tryout`, multipart field `file`; auth middleware. `upload.middleware.js` menerima satu file maksimum 10 MB di memory; controller mengecek role per purpose dan signature/jenis file; response 201 berisi URL dan metadata file. Belum ada repository upload frontend yang ditemukan.
- Ownership panel Mentor menggunakan `req.user.id`, bukan nilai author yang dipercayai dari request: `mentor.panel.controller.js:46-74` mem-filter materi milik sendiri, membuat dengan author dari token, dan membatasi update/delete ke draft milik sendiri. Submit juga meneruskan user ID dari token ke workflow.
- Route Admin question update/delete berada di Admin-only router, tetapi `web.updateQuestion` tidak menerapkan larangan mengedit soal Mentor. Hanya role Admin yang diterapkan di router.
- `mentor.panel.routes.js` hanya menyediakan ringkasan, siswa binaan, dan materi. Tidak ada route panel Mentor untuk soal, paket tryout, jadwal, atau profil mandiri.
- Penghapusan resource pada model memakai SQL `DELETE` (contoh `admin.web.model.js` untuk siswa/mentor/soal/jadwal, `admin.content.model.js` untuk materi, `admin.tryout.model.js` untuk tryout). Beberapa hubungan DB cascade. Tidak ditemukan mekanisme archive/soft-delete umum. Materi dapat di-unpublish, tetapi itu bukan soft-delete terpisah.
- `admin.web.controller.js:16-27` menerima status web uppercase dan mengubahnya ke status lower-case. `DEACTIVATED` dipetakan ke `draft`; pengaturan status materi menafsirkan transisi tertentu sebagai unpublish/reject. Material workflow backend juga menggunakan `pending_review`/`review`, bukan sekadar enum frontend yang identik.

## 6. Backend Route Inventory

Prefix/middleware di bawah ini berasal dari route registration source. Semua 69 route di `admin.routes.js` mewarisi `authMiddleware` dan `requireRole('admin')` (`admin.routes.js:12-13`). Semua 7 route di `mentor.panel.routes.js` mewarisi `authMiddleware` dan `requireRole('mentor')` (`mentor.panel.routes.js:8-9`). Route auth tidak memiliki middleware autentikasi. Status runtime untuk **semua** endpoint: **NOT VERIFIED**.

Semua endpoint yang sukses menggunakan envelope `{success:true,message,data}`. Default GET/PUT/PATCH/DELETE adalah 200; POST create umumnya 201. Error middleware mengembalikan `{success:false,message}`. Auth/role menghasilkan 401/403; validator umumnya 400; tidak ditemukan umumnya 404; transisi status tertentu 409. Daftar paginasi menghasilkan `data` dan `meta`. Pengecualian dan input per-route ditandai pada tabel/matrix.

### 6.1 Admin-only: 69 route entry

Controller/model shorthand: `admin` = `admin.controller.js` → `admin.model.js`; `manage` = `admin.manage.controller.js` → `admin.model.js`/`admin.mentor.model.js`; `content` = `admin.content.controller.js` → `admin.content.model.js`; `tryout` = `admin.tryout.controller.js` → `admin.tryout.model.js`; `web` = `admin.web.controller.js` → `admin.web.model.js` dan/atau `admin.content.model.js`.

| ID | Method + path | Controller handler | Input/response note |
|---|---|---|---|
| A01 | `GET /api/admin/dashboard` | `admin.getDashboard` | Tanpa body; `data` ringkasan statistik dari model Admin |
| A02 | `GET /api/admin/students` | `admin.listStudents` | Query pagination/pencarian/sort standar; `data` rows + `meta` |
| A03 | `PUT /api/admin/students/:id/status` | `manage.setStudentStatus` | `:id`, status akun; status response 200 |
| A04 | `GET /api/admin/mentors` | `admin.listMentors` | Query pagination/pencarian/sort standar; rows + `meta` |
| A05 | `POST /api/admin/mentors` | `manage.createMentor` | `parseMentorBody`; 201 dengan ID |
| A06 | `GET /api/admin/mentors/:id` | `manage.getMentor` | `:id`; data mentor atau 404 |
| A07 | `PUT /api/admin/mentors/:id` | `manage.updateMentor` | `:id`, `parseMentorBody`; 200 |
| A08 | `PUT /api/admin/mentors/:id/active` | `manage.setMentorActive` | Body `is_active`; 200 |
| A09 | `GET /api/admin/mentor-sessions` | `manage.listSessions` | Query `mentor_id`, `akan_datang`, pagination; rows + `meta` |
| A10 | `POST /api/admin/mentor-sessions` | `manage.createSession` | Body dari `parseSessionBody`; 201 |
| A11 | `PUT /api/admin/mentor-sessions/:id` | `manage.updateSession` | `:id`, body `parseSessionBody`; 200 |
| A12 | `DELETE /api/admin/mentor-sessions/:id` | `manage.deleteSession` | `:id`; hard delete; 200/404 |
| A13 | `GET /api/admin/materials` | `content.listMaterials` | Query status, subject, cari/sort/pagination; rows + `meta` |
| A14 | `POST /api/admin/materials` | `content.createMaterial` | `parseMaterialBody`; status awal draft/published; 201 |
| A15 | `GET /api/admin/materials/:id` | `content.getMaterial` | `:id`; data materi atau 404 |
| A16 | `PUT /api/admin/materials/:id` | `content.updateMaterial` | `:id`, `parseMaterialBody`; 200 |
| A17 | `DELETE /api/admin/materials/:id` | `content.deleteMaterial` | `:id`; hard delete; 200/404 |
| A18 | `POST /api/admin/materials/:id/review` | `content.reviewMaterial` | `decision=approve|reject`, `review_note`; penolakan perlu alasan |
| A19 | `POST /api/admin/materials/:id/publish` | `content.publishMaterial` | `:id`; menjalankan transisi publish |
| A20 | `POST /api/admin/materials/:id/unpublish` | `content.unpublishMaterial` | `:id`; tarik publikasi melalui workflow status |
| A21 | `GET /api/admin/content-review` | `content.listContentReview` | Query status + pagination; **hanya antrean materi** dari `admin.content.model`, bukan gabungan materi/soal/tryout |
| A22 | `GET /api/admin/videos` | `content.listVideos` | Query subject, terbit, pagination; rows + `meta` |
| A23 | `POST /api/admin/videos` | `content.createVideo` | Body subject/title/url/duration/sort; 201 |
| A24 | `PUT /api/admin/videos/:id` | `content.updateVideo` | `:id`, body video lengkap; 200 |
| A25 | `DELETE /api/admin/videos/:id` | `content.deleteVideo` | `:id`; hard delete; 200/404 |
| A26 | `GET /api/admin/orders` | `manage.listOrders` | Baca pesanan langganan; paginasi menurut controller/model |
| A27 | `GET /api/admin/tryouts` | `tryout.listTryouts` | `data` daftar tryout; controller ini tidak menambahkan `meta` pagination |
| A28 | `POST /api/admin/tryouts` | `tryout.createTryout` | Body `title`, description, `duration_minutes`, `is_published`; duration integer >=0; 201 |
| A29 | `PUT /api/admin/tryouts/:id` | `tryout.updateTryout` | `:id`; body kolom tryout; response ID/404; API guide menyebut body ganti semua kolom |
| A30 | `DELETE /api/admin/tryouts/:id` | `tryout.deleteTryout` | `:id`; hard delete; dokumentasi menyebut riwayat pengerjaan siswa ikut terhapus |
| A31 | `GET /api/admin/tryouts/:id/questions` | `tryout.listQuestions` | `:id`; data soal terkait tryout |
| A32 | `POST /api/admin/tryouts/:id/questions` | `tryout.createQuestion` | Subject, question text, opsi A–D, correct A–D; 201 |
| A33 | `PUT /api/admin/questions/:id` | `web.updateQuestion` | Body lengkap melalui `parseQuestionBody`; saat ini tidak memeriksa kepemilikan/author |
| A34 | `DELETE /api/admin/questions/:id` | `web.deleteQuestion` | `:id`; hard delete |
| A35 | `GET /api/admin/mentors/:id/students` | `web.listMentorStudents` | `:id` profil Mentor; query cari/pagination; rows + `meta` |
| A36 | `POST /api/admin/mentors/:id/students` | `web.assignStudent` | Body `student_id`; 201 |
| A37 | `DELETE /api/admin/mentors/:id/students/:studentId` | `web.unassignStudent` | Path mentor/student; menghapus assignment |
| A38 | `GET /api/admin/mentors/:id/schedules` | `web.listSchedulesByMentor` | `:id` profil Mentor; query pagination; **Admin-only** |
| A39 | `PATCH /api/admin/mentors/:id/permissions` | `web.updateMentorPermissions` | Permission flags `canCreateMaterials`, `canCreateQuestions`, `canCreateTryouts`, `canDirectPublish` |
| A40 | `PATCH /api/admin/mentors/:id/status` | `web.updateMentorStatus` | Body status (Aktif/Cuti/Nonaktif/dll sesuai validator) dan rating opsional |
| A41 | `DELETE /api/admin/mentors/:id` | `web.deleteMentor` | `:id`; hard delete profil Mentor |
| A42 | `GET /api/admin/mentors/:id/profile` | `web.getMentorProfile` | `:id`; data profil lengkap untuk Admin |
| A43 | `PUT /api/admin/mentors/:id/profile` | `web.updateMentorProfile` | name/title/subject/bio/availability/phone/rating; Admin-only, tidak ada gating tahap pendaftaran |
| A44 | `GET /api/admin/students/:id` | `web.getStudentDetail` | `:id`; data siswa atau 404 |
| A45 | `POST /api/admin/students` | `web.createStudent` | email, full_name, password opsional, university, major, phone_number; 201 |
| A46 | `PUT /api/admin/students/:id` | `web.updateStudent` | full_name/university/major/phone_number/date_of_birth/status (active/inactive); 200 |
| A47 | `DELETE /api/admin/students/:id` | `web.deleteStudent` | `:id`; menghapus user siswa, bukan archive |
| A48 | `GET /api/admin/questions` | `web.listQuestions` | Query status, subject, tryout_id, author_id + cari/sort/pagination; rows + `meta` |
| A49 | `GET /api/admin/questions/:id` | `web.getQuestion` | `:id`; mapper membuat `options` dari option_a–d dan menambahkan E jika tersedia |
| A50 | `POST /api/admin/questions` | `web.createQuestion` | `parseQuestionBody`; status awal draft; author dari `req.user.id`; 201 |
| A51 | `PATCH /api/admin/questions/:id/status` | `web.setQuestionStatus` | Status draft/review/approved/published/rejected; reason wajib saat rejected |
| A52 | `GET /api/admin/tryouts/:id` | `web.getTryoutDetail` | `:id`; detail, subtests/question IDs sesuai model |
| A53 | `PATCH /api/admin/tryouts/:id/status` | `web.setTryoutStatus` | Status draft/review/approved/published/rejected; reason wajib rejected |
| A54 | `POST /api/admin/tryouts/:id/request-withdrawal` | `web.requestWithdrawal` | Reason wajib; route berada di router Admin, bukan Mentor |
| A55 | `GET /api/admin/tryouts/:id/subtests` | `web.listSubtests` | `:id`; data subtests |
| A56 | `POST /api/admin/tryouts/:id/subtests` | `web.createSubtest` | name, question_count, duration_minutes, sort_order; 201 |
| A57 | `PUT /api/admin/tryouts/:id/subtests/:subtestId` | `web.updateSubtest` | Path tryout/subtest + body subtest; ownership check terhadap tryout |
| A58 | `DELETE /api/admin/tryouts/:id/subtests/:subtestId` | `web.deleteSubtest` | Path tryout/subtest; hard delete |
| A59 | `GET /api/admin/schedules/check-conflicts` | `web.checkConflicts` | Query date/startTime/endTime/mentorId dan excludeId opsional; data konflik |
| A60 | `GET /api/admin/schedules` | `web.listSchedules` | Query mentor_id/status/type/date + pagination; rows + `meta` |
| A61 | `GET /api/admin/schedules/:id` | `web.getSchedule` | `:id`; detail jadwal |
| A62 | `POST /api/admin/schedules` | `web.createSchedule` | date/time/type/title/mentor/platform/meet/student IDs/notes; 201 |
| A63 | `PUT /api/admin/schedules/:id` | `web.updateSchedule` | `:id`; controller memakai parser field wajib yang sama dengan create |
| A64 | `DELETE /api/admin/schedules/:id` | `web.deleteSchedule` | `:id`; hard delete |
| A65 | `PATCH /api/admin/materials/:id/status` | `web.setMaterialStatus` | Web status diterjemahkan; transisi tidak valid dapat 409; reason dipakai saat reject |
| A66 | `GET /api/admin/settings` | `web.getSettings` | `data` object system settings terketik; bukan `/api/settings` milik user |
| A67 | `PUT /api/admin/settings` | `web.updateSettings` | Partial setting values; source menerima camelCase maupun snake_case; 200 |
| A68 | `GET /api/admin/audit-logs` | `web.listAuditLogs` | Query actor/target + pagination; rows + `meta` |
| A69 | `POST /api/admin/audit-logs` | `web.createAuditLog` | Action/target wajib; actor fields opsional, dan jika dikirim dapat berasal dari body; 201 |

### 6.2 Mentor-only: 7 route entry

| ID | Method + path | Controller handler | Input, ownership, response |
|---|---|---|---|
| M01 | `GET /api/panel/mentor/summary` | `panel.summary` | Summary berdasarkan `req.user.id`; 200 envelope |
| M02 | `GET /api/panel/mentor/students` | `panel.getMyStudents` | Daftar assignment yang dicari dari akun Mentor token; query pagination; rute untuk siswa binaan yang sudah dihapus dari scope web |
| M03 | `GET /api/panel/mentor/materials` | `panel.listOwn` | Query status/pagination; filter author dari token; rows + `meta` |
| M04 | `POST /api/panel/mentor/materials` | `panel.create` | `parseMaterialBody`; status awal draft dan author dari token; 201 |
| M05 | `PUT /api/panel/mentor/materials/:id` | `panel.update` | Hanya draft milik akun token; response ID |
| M06 | `POST /api/panel/mentor/materials/:id/submit` | `panel.submit` | Submit materi milik akun token ke review; response materi |
| M07 | `DELETE /api/panel/mentor/materials/:id` | `panel.remove` | Hanya draft milik akun token; hard delete |

### 6.3 Auth, upload, dan endpoint lain yang namanya berdekatan

| Role | Method + path | Input/response |
|---|---|---|
| Publik, register membuat student | `POST /api/auth/register` | email/password/full_name; 201 envelope |
| Publik, Admin/Mentor/Student | `POST /api/auth/login` | email/password; 200 envelope `data:{id,email,token,role}`; 400/401/403 |
| Publik | `POST /api/auth/password-reset/request` | email; pesan sukses tidak membocorkan keberadaan email; batas kode/lockout berjalan |
| Publik | `POST /api/auth/password-reset/confirm` | email/code/new_password; min password 8, kode kedaluwarsa/percobaan dibatasi |
| Authenticated, role ditentukan `purpose` | `POST /api/uploads?purpose=...` | multipart `file`; ukuran maksimum 10 MB; 201 metadata |
| Authenticated user | `GET /api/users/dashboard`, `PUT /api/users/profile`, `PUT /api/users/password` | Bukan route Admin/Mentor panel; profile/password memakai `req.user.id`; password dapat dipakai sebagai kandidat perubahan password Mentor setelah kontrak tim dikonfirmasi |
| Student-only | `GET /api/mentors`, `GET /api/mentors/sessions/next`, `GET /api/mentors/:id` | `mentor.routes.js` memakai `requireRole('student')`; bukan API panel Mentor |
| Student-only | `GET /api/materials`, `GET /api/materials/:id`, `POST /api/materials/:id/complete` | `material.routes.js` memakai role student; bukan CRUD Mentor |
| Student-only | `GET /api/tryouts`, `GET /api/tryouts/attempts/:attemptId`, `GET /api/tryouts/:id`, `GET /api/tryouts/:id/questions`, `POST /api/tryouts/:id/submit` | `tryout.routes.js` memakai role student; bukan tryout authoring Admin/Mentor |

## 7. Admin API Matrix

Semua row mewarisi role Admin di server; path relatifnya berada di bawah `/api/admin`. Source verification bukan runtime verification.

| Feature | Endpoint source | Request/query | Response/data source | Frontend contract gap |
|---|---|---|---|---|
| Auth | Shared `POST /api/auth/login` | JSON email/password | Envelope data id/email/token/role | Frontend `POST /auth/login` cocok setelah base URL `/api`; tidak ada server logout/refresh |
| Dashboard | `GET /api/admin/dashboard` | Tidak ada | Aggregat dari `admin.model.getDashboardSummary()` | Frontend tidak memakai endpoint; agregasi 7 repository berbeda shape dan dashboard dijalankan Server Component |
| Siswa | GET list/detail; POST create; PUT detail/status; DELETE | Snake_case fields seperti full_name, phone_number, university, major; filter pagination | rows/data/meta; status backend active/inactive | Adapter memakai `/students`, status satu path generik, field tipe UI berbeda; identity DB numeric |
| Mentor | GET list/detail; POST/PUT; PUT active; PATCH status/permissions; DELETE; profile GET/PUT | `parseMentorBody`, active flag, permission flags, profile fields | Data row/profile atau ID; manager model dan `admin.web.model` | Adapter generik `/mentors`; frontend model counts/rating/permissions tidak sepenuhnya sama; update umum tidak dibatasi tahap pendaftaran |
| Materi | GET/POST/GET id/PUT/DELETE; POST review/publish/unpublish; PATCH status | `content_url` wajib; subject/title/description/image/estimated minutes/sort; status/review_note | Materi berbasis link, envelope; list punya meta | Frontend menyimpan content/summary/format/access/history; perlu mapper/keputusan apakah link-based API cukup |
| Soal | GET list/detail/POST/PATCH status dan PUT/DELETE; nested tryout questions terpisah | `author_id`, subject/status/tryout_id/pagination; opsi question bank dapat A–E; nested endpoint guide A–D | Mapper `toQuestionRow`; author saat POST dari token Admin | Prefix generik salah; nested question vs bank soal adalah dua kontrak; Admin PUT saat ini dapat mengubah naskah siapa pun |
| Tryout | GET/POST/PUT/DELETE; detail/status/withdrawal; subtests CRUD; nested questions | Endpoint lama memakai title/description/duration_minutes/is_published; API baru tambah status/reason/subtests | Envelope; beberapa list tidak punya meta | Frontend paket lebih kaya (author, target batch, history, status); requestWithdrawal Admin-only; delete berisiko menghapus attempts |
| Jadwal | CRUD, detail/list, conflict, jadwal per Mentor | starts_at/ends_at atau parser date + HH:mm; list query; body update parser membutuhkan field create | rows + meta/detail, student names dilampirkan | Adapter generik `/schedules`; frontend memakai date/startTime/endTime. Route Admin ada di source, tetapi panduan mengatakan belum tersedia |
| Content review | `GET /api/admin/content-review`; aksi via endpoint material/question/tryout masing-masing | Default antrean status material pending_review; list pagination | Route list hanya `admin.content.model.listMaterials()`; tidak termasuk soal/tryout | UI `ContentReviewService` menggabungkan 3 resource. Perlu agregasi FE melalui endpoint per-resource atau permintaan API agregat yang disepakati |
| Settings/audit | `/api/admin/settings` GET/PUT; `/api/admin/audit-logs` GET/POST | Setting parsial; audit target/action dan pagination/filter | Settings object, audit rows + meta | Adapter memakai `/settings`, `/audit-logs`; audit actor yang dikirim dari client dapat mengisi actor role/name |
| Video/upload lain | Admin CRUD `/videos`; upload shared | Video link; upload `purpose` sesuai role | Video rows/meta; upload metadata 201 | Belum ada modul video/upload khusus pada adapter utama web yang diperiksa |

## 8. Mentor API Matrix

| Feature | Endpoint source | Request/query | Role/ownership/response | Gap/kesimpulan |
|---|---|---|---|---|
| Login | `POST /api/auth/login` | email/password | Login menerima role Mentor jika akun ada/aktif; JWT dikembalikan | Path cocok; belum dicoba pada server |
| Dashboard | `GET /api/panel/mentor/summary` | Tanpa ID client; actor dari token | `panel.summary` memakai `req.user.id` | Endpoint ada tetapi frontend menghitung metrik melalui repository dan memberikan ID mock; belum memetakan response |
| Profil dasar | `PUT /api/users/profile` | `full_name`, nickname, phone_number, date_of_birth, major, university, profile_picture | Token menentukan user ID; berlaku pada route user terautentikasi | Dapat menangani sebagian profil umum; bukan profile lengkap UI dan tidak ada GET self-profile yang sepadan |
| Profil akademik/admin | `GET/PUT /api/admin/mentors/:id/profile` | ID profil Mentor; update name/title/subject/bio/availability/phone/rating | Admin-only | Mentor login tidak dapat memakai endpoint ini. Belum ada endpoint untuk baca profil Mentor sendiri atau data rating/students count |
| Password | `PUT /api/users/password` | current_password/new_password; minimal 8 karakter | Token menentukan user; hash bcrypt; salah password 400 | Endpoint umum ada; UI saat ini hanya simulasi lokal. Perlu kesepakatan apakah kontrak ini dianggap berlaku untuk Mentor |
| Materi | `/api/panel/mentor/materials` GET/POST/PUT/submit/DELETE | Backend meminta `content_url` dan data link-based; status filter/pagination | Middleware Mentor; author ID selalu dari token; edit/delete hanya draft sendiri | Endpoint tersedia; frontend adapter memanggil `/materials` dan mengirim schema rich editor, sehingga path dan payload perlu dipetakan |
| Soal | Tidak ada route panel Mentor | — | Route Admin `/api/admin/questions...` memerlukan role Admin | Tidak dapat disambungkan ke endpoint Admin tanpa perubahan role/kontrak; perlu route Mentor yang source-backed dan ownership token |
| Tryout | Tidak ada route panel Mentor | — | Route `/api/admin/tryouts...` Admin-only; `/api/tryouts...` student-only | Tidak ada authoring/submit/review Mentor |
| Submission/review | Materi `POST /api/panel/mentor/materials/:id/submit`; review Admin | Material ID | Ownership dicek dengan user token; Admin memiliki approve/reject/publish | Tidak ada submission route Mentor untuk question/tryout; `GET /api/admin/content-review` hanya materi |
| Withdrawal | `POST /api/admin/tryouts/:id/request-withdrawal` | reason wajib | Admin-only router; handler mencatat actor dari token Admin | Tidak dapat dipakai sebagai permintaan Mentor; endpoint Mentor tidak tersedia |
| Jadwal | Tidak ada route panel Mentor | — | `GET /api/admin/mentors/:id/schedules` ada, tetapi Admin-only | Mentor Schedule View perlu kontrak read-only berbasis sesi/identity; jadwal tetap dikelola Admin |
| Siswa binaan | `GET /api/panel/mentor/students` | Paginasi; assignment dari token | Mentor-only, assignment data | Frontend route `/mentor/students` redirect ke dashboard dan fitur ini tidak termasuk scope resmi; jangan sambungkan hanya karena endpoint ada |
| Upload | Shared `POST /api/uploads?purpose=...` | Multipart satu file | Material/question/tryout menerima Mentor/Admin; profile menerima student/mentor/admin | Backend ada; UI/API adapter tidak menggunakannya saat audit |

## 9. Authentication / RBAC Audit

| Area | Source evidence | Status | Risiko | Rekomendasi |
|---|---|---|---|---|
| Login input/response | `auth.routes.js:14-15`; `auth.controller.js:69-102` | Source verified; runtime tidak | Frontend login mengharapkan response `data`; struktur sesuai guide | Jalankan skenario akun uji setelah server tersedia; jangan menaruh password di source/log |
| Token | `utils/jwt.js:4-20` | HS256; default 7 hari (`JWT_EXPIRE`) | Token tersimpan di sessionStorage pada web; JWT tidak dicabut oleh logout server | Gunakan frontend session sesuai kesepakatan; pastikan endpoint memverifikasi token/role |
| Refresh/logout | `auth.routes.js:11-21` dan `KEAMANAN.md` | Tidak ada refresh/logout server | Token yang sudah diterbitkan berlaku sampai expiry | Putuskan expiry/revocation requirement; logout FE hanya menghapus sesi lokal |
| Status akun | `auth.controller.js:92-94` | Login menolak akun bukan active dengan 403 | `auth.middleware` tidak membaca status account kembali | Backend konfirmasi strategi pencabutan token untuk akun yang dinonaktifkan |
| Route Admin | `admin.routes.js:12-13` | Semua 69 route Admin memiliki auth + role Admin | FE service checks bukan security boundary, tetapi server middleware memberi boundary role | Uji request token Mentor ke Admin routes 403 pada runtime, dokumentasi mengklaim Postman test |
| Route Mentor | `mentor.panel.routes.js:8-9` | 7 route memakai auth + role Mentor | Tak tersedia untuk beberapa fitur utama; jangan bypass via Admin route | Backend sediakan/konfirmasi API Mentor khusus |
| Shared user endpoints | `user.routes.js:12-21` | Autentikasi tanpa role filter | Profile/password dapat digunakan dari role apa pun; identity berasal token | Konfirmasi profile/password contract yang boleh digunakan Mentor |
| Ownership | `mentor.panel.controller.js:17-21,46-74` | Materi Mentor dicek berdasarkan `req.user.id`, draft/ownership | Tidak ada pemeriksaan ownership untuk question/tryout panel karena endpointnya tidak ada | Semua operasi tambahan harus derive author dari token dan cek ownership/status di server |
| Identity dari client | `admin.web.controller.js` memakai `req.user.id` saat create question; Mentor panel juga token-backed | Sebagian benar di backend | Frontend Mentor selalu memakai `ACTIVE_MOCK_MENTOR.id` (`mnt-01`), sedangkan login/backend menggunakan ID numerik user dan model mentor terpisah | Turunkan actor dari session API; petakan user ID dan mentor profile ID dengan aturan backend |
| Input identity/role | Adapter status mengirim actor role/name; beberapa service menerima `requesterRole` literal | Client/service hanya untuk UX | Payload dari browser tidak boleh dianggap bukti hak akses | Backend selalu otorisasi dari `req.user`; jangan percayai actor/role dari body |
| Admin edit konten Mentor | `admin.routes.js:60`, `admin.web.controller.js` `updateQuestion` | Router role Admin saja; tidak ada author ownership guard | Admin dapat mengubah question yang dibuat Mentor, bertentangan dengan aturan proyek | Backend perlu memblokir perubahan substansi soal Mentor; audit actor dan aturan creator |
| Upload roles | `upload.controller.js:5-11,13-37` | Per-purpose check server | Route router hanya auth; kebijakan bergantung controller | Pertahankan role-specific checks dan uji per-purpose di runtime |

## 10. Frontend Architecture Audit

### Struktur dan data source

- Domain terpisah pada `web/src/services/`, `web/src/repositories/`, `web/src/types/`, serta API client `web/src/lib/api/`.
- `config/data-source.ts` memilih domain lewat `NEXT_PUBLIC_API_DOMAINS`; kosong berarti data mock. `auth` dapat diaktifkan terpisah; `API_BASE_URL` berasal dari `NEXT_PUBLIC_API_URL` atau `/api`.
- `repositories/index.ts` memilih mock/API repository per domain; komentarnya secara eksplisit menyebut adapter data masih skeleton dan hanya auth yang siap pada checkpoint itu.
- Service melakukan validasi/aturan bisnis client-side, tetapi tidak dapat menggantikan authorization/ownership backend.
- `api-adapter.ts` menaruh endpoint generik (`/students`, `/mentors`, `/materials`, `/questions`, `/tryouts`, `/schedules`, `/settings`, `/audit-logs`) dan serialisasi JSON string. Tidak ada repository Dashboard atau Content Review dedicated.
- `http.ts` mengirim Bearer dari `sessionStore`, mengubah object body ke snake_case, unwrap `{success,message,data}`, mengubah response keys ke camelCase, dan menangani 401. Ketika adapter lebih dahulu mengubah object menjadi `JSON.stringify(...)`, body string sengaja dikirim apa adanya sehingga converter request tidak berjalan.
- `Request<T>` mengembalikan `data` saja; metadata pagination envelope tidak tersedia pada repository yang hanya mengembalikan array.

### Auth, route, dan Server/Client boundary

- Session frontend memakai `sessionStorage` (`lib/auth/session.ts`); token tidak ditulis ke source.
- `AuthGuard` adalah penjaga tampilan client-side. Jika domain auth tidak diaktifkan, guard meneruskan halaman tanpa pemeriksaan.
- `admin/dashboard/page.tsx` dan `mentor/dashboard/page.tsx` adalah async Server Components yang membaca service/repository. Session store di server tidak memiliki `window.sessionStorage`; API call dari Server Component tidak dapat memperoleh Bearer token dari sesi browser melalui current `getToken`.
- Build sebelumnya (Day 1) menghasilkan 21 static prerendered routes. Ini bukan uji data freshness; kombinasi SSR/prerender + browser-only mock persistence berisiko menghasilkan snapshot/stale dashboard.
- Login service memakai `/auth/login`, menyimpan sesi di sessionStorage, membaca role response, lalu form mengarahkan ke dashboard role.

### Mock, tipe, form, dan komponen

- Mock repositories menyimpan state browser pada sessionStorage; kegagalan baca/tulis diserap menjadi fallback memori.
- `ACTIVE_MOCK_MENTOR` memiliki ID string `"mnt-01"`; backend memakai numeric DB/user IDs dan memisahkan user account ID dari mentor profile ID.
- Model frontend `Student`, `Mentor`, `LearningMaterial`, `QuestionBankItem`, `TryoutPackage`, `ScheduleItem` lebih kaya/berbeda dari row backend. Contoh: student UI punya `school/targetMajor/targetCampus`; backend student memakai `university/major`; frontend schedule memakai `date/startTime/endTime`; backend menyimpan `starts_at/ends_at`.
- `ContentReviewService` menggabungkan materi, soal, dan tryout dari tiga repository lalu menjalankan transisi per resource. Backend endpoint `content-review` sendiri hanya mengembalikan daftar materi.
- DataTable dan Modal memiliki UI sorting/filter/paginasi serta komponen form/konfirmasi; paginasi DataTable bersifat client-side pada data yang dimuat.
- Frontend tests yang telah diverifikasi pada Day 1: 60 unit tests dari 6 file lulus, lint, TypeScript, dan production build lulus. Ini baseline yang sudah pernah dijalankan, bukan pengujian ulang Day 2 atau bukti integrasi API.

## 11. Frontend vs Backend Mapping

| Feature | Frontend page/service/repository/adapter | Mock fallback | Frontend endpoint | Backend endpoint yang tersedia | Method/shape/role mismatch | Prioritas |
|---|---|---|---|---|---|---|
| Login | `/login`; `auth-service`; HTTP client | Tidak ada login mock pada jalur API; guard non-auth mode bebas | `POST /auth/login` | `POST /api/auth/login` | Cocok bila base `/api`; envelope unwrapped sesuai. Base URL README frontend memakai port 4000, source backend default 5000 | P2 |
| Admin dashboard | `/admin/dashboard`; `dashboardService` → 7 repositories | Mock per domain | Tidak ada dashboard repo; agregasi local | `GET /api/admin/dashboard` | FE membuat request banyak endpoint, BE menyediakan summary berbeda dan single request. SSR tidak memiliki token sessionStorage | P1 |
| Students Admin | `/admin/students`; `studentService`; `ApiStudentRepository` | `MockStudentRepository` | GET `/students`, GET `/students/:id`, POST/PUT/DELETE `/students...` | `/api/admin/students`, `/students/:id`, `/students/:id/status` | Prefix/method untuk status; backend fields dan enum berbeda; GET list memerlukan mapping `data/meta`; IDs numeric | P1 |
| Mentors Admin | `/admin/mentors`; `mentorService`; `ApiMentorRepository` | `MockMentorRepository` | `/mentors...`, PATCH permissions | `/api/admin/mentors...` | Prefix role hilang; profile/permission/status model perlu mapper; edit umum UI dan backend belum mematuhi aturan pendaftaran-only | P1 |
| Materials Admin | `/admin/materials`; `materialService`; `ApiMaterialRepository` | `MockMaterialRepository` | GET/POST/PUT/DELETE `/materials`; PATCH `/materials/:id/status` | `/api/admin/materials...`; status route | Prefix hilang; backend mengharuskan `content_url` (resource berbasis link), frontend memakai body content/format/summary; berbeda role dari `/api/panel/mentor/materials` | P1 |
| Materials Mentor | `/mentor/materials`; `materialService`; API repository yang sama | Mock | `/materials?authorId=...`, POST/PUT/DELETE `/materials`; update status review | `/api/panel/mentor/materials`, `/:id/submit`, `/:id` | Path dan operasi submit berbeda; `authorId` query tidak sesuai; backend mengisi author dari token dan hanya draft milik sendiri | P1 |
| Questions Admin | `/admin/question-bank`; `questionBankService`; `ApiQuestionBankRepository` | Mock | `/questions`, `/questions/:id/status` | `/api/admin/questions...`; nested `/tryouts/:id/questions` | Prefix hilang; option A-E didukung parser bank question backend, tetapi guide legacy nested tryout question menyatakan A-D; body/status/histori perlu mapper | P1 |
| Questions Mentor | `/mentor/question-bank`; service & same repository | Mock | generic `/questions?authorId=...`, create/update/status | Tidak ada endpoint panel Mentor; endpoint Admin tidak dapat digunakan oleh role Mentor | Role dan endpoint hilang | P1 |
| Tryout Admin | `/admin/tryout-packages`; `tryoutService`; `ApiTryoutRepository` | Mock | `/tryouts...`; status dan withdrawal generik | `/api/admin/tryouts...`, status/subtests/question routes | Prefix hilang; bentuk model lebih kaya dari endpoint old/simple tryout; list lama tak memakai pagination `meta` | P1 |
| Tryout Mentor | `/mentor/tryout-packages`; service & same repository | Mock | `/tryouts?authorId=...`; CRUD/status/withdrawal | Tidak ada endpoint panel authoring Mentor; withdrawal berada Admin-only | Role/endpoint mismatch dan author statis | P1 |
| Schedules Admin | `/admin/schedules`; `scheduleService`; `ApiScheduleRepository` | Mock | `/schedules`, conflict query camelCase | `/api/admin/schedules...` | Prefix; field DB start/end datetime berbeda; backend update PUT memerlukan parse body lengkap. Dokumentasi berbeda dengan source | P1 |
| Schedule Mentor | `/mentor/schedules`; service; same repository | Mock | `/mentors/:id/schedules` | `/api/admin/mentors/:id/schedules` (Admin-only) | Endpoint frontend menarget path/role yang tidak sesuai, ID mock non-numeric; tidak ada panel Mentor read-only | P1 |
| Content review Admin | `/admin/content-review`; `ContentReviewService` | Mock dari 3 domain | 3 repository resources; tidak ada API adapter khusus | `/api/admin/content-review` hanya materi; API questions/tryouts terpisah | Tidak ada satu endpoint unified setara. FE dapat mengagregasi resource yang tersedia setelah mapper/kontrak disepakati | P1 |
| Settings Admin | `/admin/settings`; `settingsService`; `ApiSettingsRepository` | Mock | `/settings` GET/PUT | `/api/admin/settings` | Tanpa `/admin`, `/api/settings` adalah settings user/mobile dengan shape berbeda | P1 |
| Audit logs | Settings/content activity; `ApiAuditRepository` | Mock | `/audit-logs` GET/POST | `/api/admin/audit-logs` | Prefix hilang; actor fields di payload harus dipertimbangkan, response list `meta` hilang | P1 |
| Profile Mentor | `/mentor/profile`; `settingsService`; `ApiSettingsRepository` | Mock | `/mentors/:id/profile` GET/PUT | Admin profile `/api/admin/mentors/:id/profile`; common `/api/users/profile` PUT untuk profil akun dasar | Admin endpoint tidak bisa dipakai Mentor; common profile tidak menyediakan GET lengkap/rating/stats/title; frontend static ID | P1 |
| Password Mentor | profile-view | Simulasi lokal | Tidak ada adapter call | `PUT /api/users/password` | Existing authenticated route mungkin dapat digunakan setelah disepakati; frontend saat ini menampilkan sukses simulasi tanpa request | P2 |
| Upload | Tidak ditemukan API repo/service upload | Mock/manual URL | Tidak ada | `POST /api/uploads?purpose=...` | Endpoint tersedia dengan role/filter file; belum digunakan UI | P2 |

## 12. Contract Mismatch Findings

1. **Prefix role hilang:** Adapter mengirim `/students`, `/mentors`, `/materials`, `/questions`, `/tryouts`, `/schedules`, `/settings`, `/audit-logs` terhadap base `/api`. Admin endpoint berada di `/api/admin/...`; Mentor materi berada di `/api/panel/mentor/...`. Root `/api/materials` dan `/api/tryouts` justru student-only; `/api/mentors` juga student-only.
2. **Body case converter dilewati:** API adapter mengirim `JSON.stringify(data)`. `http.ts` tidak mengubah string, sehingga konversi snake_case yang berlaku untuk object body tidak terjadi. Backend menerima beberapa alias camelCase secara eksplisit, tetapi tidak semua parser mendukungnya. Jangan menganggap seluruh body aman hanya karena response mapper tersedia.
3. **Partial PUT vs body wajib:** `I*Repository.update` menerima `Partial<T>` dan adapter menggunakan PUT. Sebagian backend PUT memakai parser dengan field wajib/full replacement, misalnya material/schedule, dan guide tryout menyebut body ganti semua kolom.
4. **Response envelope metadata:** HTTP client mengembalikan `data` dan membuang `meta`. Repository list menjanjikan array; pagination server `meta` hilang. Frontend sort/filter/page berjalan atas data di client dan tidak menyampaikan query server.
5. **Pagination/search/sort:** Backend memakai `cari`, `urut`, `arah`, `halaman`, `per_halaman` (max 100). FE tidak membuat query tersebut; `getByAuthorId` mengirim `authorId`, sedangkan backend question filter adalah `author_id`. Sebagian list legacy tryout tidak punya pagination.
6. **Schema berbeda:** Student web field pendidikan/status/ID berbeda dari tabel API; materi frontend rich content berbeda dari backend link-based `content_url`; tryout UI memiliki target batch/author/history selain model endpoint lama; schedule web memisahkan date/time sedangkan backend menyimpan starts_at/ends_at. Casing conversion saja tidak menyelesaikan semantic mapping.
7. **Status berbeda:** Frontend menggunakan DRAFT/SUBMITTED/APPROVED/REJECTED/PUBLISHED/DEACTIVATED; source backend menyimpan draft/review/approved/rejected/published dan materi punya `pending_review`. `DEACTIVATED` dipetakan ke draft/unpublish; schedule status berbeda domain. Transisi harus dites, bukan map nama saja.
8. **Actor identity:** FE status payload menyertakan `actor.role/name`; backend seharusnya memakai `req.user` untuk otorisasi. Mentor UI memakai ID mock string, sementara backend memakai integer ID akun dan ID profil mentor terpisah.
9. **Content review response:** Backend `GET /api/admin/content-review` hanya list materi, sementara FE menggabungkan materials/questions/tryouts. Response dan coverage tidak ekuivalen.
10. **Upload:** Backend endpoint dan validasi file ada; FE tidak memiliki adapter/service upload.
11. **Dokumentasi versus source:** PANDUAN menyebut jadwal umum belum tersedia, tetapi route/controller jadwal Admin tersedia pada commit ref. PANDUAN menyebut rate limit belum ada, tetapi auth route memasang limiter. Panduan menyuruh `scripts/create-admin.js`, sedangkan tree `scripts/` ref hanya memuat `import-ptn.js`.
12. **Port dokumentasi frontend:** `web/README.md:33` memberi contoh `http://localhost:4000/api`, sedangkan `server.js` default 5000 dan backend guide menggunakan 5000.
13. **Question choice documentation:** Guide nested question tryout menyebut opsi A–D; parser independent Admin question di `admin.web.controller.js` menyusun opsi A–D dan mendukung option E bila tersedia. Bentuk endpoint tidak sama. Pertahankan E pada UI; sepakati endpoint question family yang dipakai sebelum mapping.

## 13. Missing Endpoint Findings

“Tidak tersedia” di bawah berarti tidak ditemukan pada route source ref yang diperiksa, bukan klaim remote terbaru. Endpoint Admin tidak dianggap bisa dipakai Mentor.

| Feature | Role | Endpoint expected | Endpoint available | Gap/kemungkinan existing | Priority / recommendation |
|---|---|---|---|---|---|
| Mentor profile self-read | Mentor | Kontrak GET self-profile berbasis token (path ditentukan backend) | Admin GET `/api/admin/mentors/:id/profile`; common `PUT /api/users/profile` tidak memiliki GET self profile | Tidak ada route Mentor self read yang setara; frontend perlu profil akademik/statistik | P1; backend putuskan kontrak mandiri atau gabungkan dengan `/api/users` profile |
| Mentor profile self-update | Mentor | Update profil dirinya, actor dari JWT | `PUT /api/users/profile` hanya profile akun dasar; Admin PUT profile tidak dapat dipakai Mentor | Existing route mungkin menangani nama/telepon/universitas/major, tetapi tidak title/subject/rating/stats | P1; sepakati bidang mana yang self-edit dan sumbernya |
| Mentor password | Mentor | Ubah kata sandi dengan password lama/baru | `PUT /api/users/password` berbasis user ID token, min 8 | Endpoint umum dapat digunakan tanpa ID mentor; UI belum memakainya | P2; konfirmasi role coverage dan sambungkan di frontend setelah test |
| Mentor question authoring/submission | Mentor | Operasi draft/list/update/submit/revise/delete untuk konten milik token | Tidak ada route panel soal; `/api/admin/questions...` Admin-only | Tidak bisa diselesaikan aman dengan API Admin yang ada | P1; backend perlu proposal kontrak role Mentor dan ownership/status |
| Mentor tryout authoring/submission | Mentor | Operasi draft/list/update/submit/revise untuk tryout milik token | Tidak ada route panel tryout; `/api/admin/tryouts...` Admin-only dan `/api/tryouts...` student-only | Endpoint existing berbeda role dan fungsi | P1; backend perlu proposal kontrak authoring Mentor |
| Mentor withdrawal request | Mentor | Permintaan penarikan konten terbit dengan alasan | `/api/admin/tryouts/:id/request-withdrawal` hanya Admin role | Tidak dapat digunakan oleh Mentor; handler mencatat request dari actor Admin | P1; sediakan operasi Mentor-scoped atau sepakati workflow alternatif |
| Mentor schedule visibility | Mentor | Read-only jadwal akun Mentor, identity dari token | Admin-only `/api/admin/mentors/:id/schedules`; Admin CRUD `/api/admin/schedules` | Bukan endpoint untuk Mentor; pengelolaan tetap Admin | P1 bila route UI dipertahankan; putuskan kebutuhan/kontrak read-only |
| Unified content review | Admin | Antrian terintegrasi materi, soal, tryout | `/api/admin/content-review` hanya materi; ada endpoint lists/status per resource | Dapat diatasi oleh agregasi frontend setelah mapping 3 domain, jadi backend endpoint baru tidak wajib | P1 integration task; backend konfirmasi query status dan workflow tiap resource |
| Dashboard summary | Admin | Metrik yang sesuai kartu UI | `GET /api/admin/dashboard` tersedia | Endpoint ada, tetapi fields yang didokumentasikan (students/mentors/tryouts/materials/orders/AI) tidak sama langsung dengan UI | P1; mapping metrik/response disepakati, bukan endpoint baru otomatis |
| Dashboard summary | Mentor | Summary dari actor token | `GET /api/panel/mentor/summary` tersedia | Endpoint ada; FE belum pakai dan menggunakan ID mock | P1; mapper dan integrasi frontend |
| Admin student management | Admin | CRUD/status/detail | GET/list, create/update/delete/status tersedia | Endpoint tersedia; body/field/status mapper perlu frontend. Delete adalah permanent | P1; front-end mapping dan keputusan delete |
| Admin mentor management | Admin | CRUD/status/permissions/profile | Route tersedia | Endpoint tersedia; update profile tidak memiliki stage gate dan delete hard | P1; tegaskan aturan pendaftaran-only serta API enforcement |
| Admin schedule | Admin | CRUD/conflict | Route source tersedia | Panduan lama bertentangan; response date/time perlu mapper | P1; backend konfirmasi commit/guide yang benar dan runtime test |

## 14. Backend Contract Requests

Ini adalah **permintaan untuk disepakati**, bukan endpoint yang dianggap ada atau sudah disetujui. Nama path baru sengaja tidak dibuat agar tidak mengarang kontrak.

| Request | Feature | Current source | Desired contract / method / input-response | Role & behavior | Reason / priority |
|---|---|---|---|---|---|
| BCR-01 | Konsistensi API source | Ref lokal `1d41c03`; tidak tahu remote terkini | Backend owner menetapkan commit aktif, memperbarui `PANDUAN_FE_WEB.md`/`API.md`, menandai source-vs-runtime-verified | Tim FE+BE | Kontrak saat ini dokumen jadwal/rate limit/setup berbeda dari source; **P1** |
| BCR-02 | Admin update profil Mentor | `PUT /api/admin/mentors/:id/profile` | Jelaskan/tegakkan apakah Admin hanya boleh mengubah pada pendaftaran awal; request fields name/title/subject/bio/phone/rating sesuai aturan; response menunjukkan status profil | Admin, server enforce stage | Peraturan proyek; FE saat ini dapat edit kapan saja; **P1** |
| BCR-03 | Admin soal dari Mentor | `PUT /api/admin/questions/:id` | Tegakkan aturan bahwa Admin tidak dapat mengubah substansi soal Mentor; tentukan 403/409 dan mekanisme status/review yang boleh diubah | Admin; ownership/creator dari DB/token | Mencegah pelanggaran aturan; saat ini updateQuestion tidak membatasi author; **P1** |
| BCR-04 | Soal Mentor | Tidak ada route panel | Backend usulkan metode list/create/update/submit/revision/delete dan body yang sesuai field soal web (opsi yang diputuskan tim, author dari JWT), envelope/data/status/error | Mentor-only; draft own; tidak publish | Fitur inti UI tanpa endpoint yang sesuai; **P1** |
| BCR-05 | Tryout Mentor | Tidak ada route panel | Backend usulkan metode list/create/update/submit/revision, subtests dan ownership; body/data termasuk hubungan soal hanya setelah kontrak disetujui | Mentor-only; draft own; tidak publish | Fitur inti UI tanpa endpoint yang sesuai; **P1** |
| BCR-06 | Withdrawal Mentor | Current route POST withdrawal ada di Admin router | Tentukan metode/route Mentor-scoped (jika workflow ini tetap in scope), body reason wajib, response status/withdrawal state dan ownership dari token | Mentor pemilik konten; Admin dapat review | Handler sekarang berada pada role Admin; **P1** |
| BCR-07 | Profil Mentor self-service | Common `PUT /api/users/profile`; Admin GET/PUT mentor profile | Tentukan field common profile vs Mentor profile, GET response self, update fields dan status code; identity dari JWT, bukan client ID | Mentor hanya profil sendiri | UI membutuhkan identity/profile yang bukan mock; **P1** |
| BCR-08 | Jadwal Mentor | Admin GET schedule per mentor | Putuskan apakah layar Mentor read-only tetap resmi; bila iya, kontrak list scoped by `req.user` plus pagination/fields date/time/status | Mentor read-only; Admin tetap CRUD owner | Hindari memakai endpoint Admin dengan token Mentor; **P1 jika layar dipertahankan** |
| BCR-09 | Material/editor mapping | `/api/admin/materials`, `/api/panel/mentor/materials` | Konfirmasi apakah materi memang link-based; tetapkan required `content_url`, fields status/author/review, create/update response dan list meta | Admin vs Mentor route terpisah | Form web rich-content tidak sama dengan schema backend; **P1** |
| BCR-10 | Delete/archive policy | Model memakai `DELETE`; unpublish untuk sebagian materi | Tentukan resource yang hard delete vs archive/unpublish dan apakah data terkait tryout attempts boleh terhapus; konfirmasi response 409 bila tidak aman | Hak per role ditetapkan backend | Mencegah kehilangan riwayat/data; **P1** |
| BCR-11 | Status/paginasi response | Semua list API admin | Bekukan status enum/transisi dan meta keys (`halaman`, `per_halaman`, `total`, `total_halaman`); field order/search filter per list | Admin/Mentor per route | Adapter FE butuh contract tests/mapping eksplisit; **P1** |

## 15. Runtime Verification Results

| Kategori | Hasil |
|---|---|
| SOURCE VERIFIED | `origin/feature/backend-ai` ref lokal tersedia; `package.json`, `server.js`, routes, controllers, middleware, model references, schema, dan dokumentasi diperiksa |
| DOCUMENTATION VERIFIED | Panduan FE/API/keamanan/progress/README pada ref lokal dibandingkan dengan source; konflik disebutkan di bagian 12 |
| RUNTIME VERIFIED | Tidak ada verifikasi endpoint sukses |
| Local health GET | Request `GET http://localhost:5000/api/health` gagal dengan `WebException`; respons body/status tidak dicatat |
| TCP backend port | `Test-NetConnection localhost:5000` menghasilkan `TcpTestSucceeded=False` |
| Server start | Tidak dijalankan; source `backend-ai/` tidak ada di worktree. Audit tidak menyalin/checkout source dan tidak mengisi env |
| Dependencies | Tidak dapat dipastikan sudah terpasang di lingkungan backend; tidak ada folder backend lokal |
| DB | Tidak diuji; backend source membutuhkan MySQL dan pool keluar saat koneksi gagal |
| Backend tests | Ada 9 file test. `package.json` tidak memiliki `test` script; README menyebut `node --test test/`. Tidak dijalankan karena source tidak berada di working tree dan environment backend belum disiapkan |
| Health route existence | `server.js` mendaftarkan `GET /api/health`; route source ada, server runtime tidak menjawab |
| Test account | Tidak dibuat dan tidak ada kredensial yang digunakan; guide menunjuk script create-admin yang tidak ada pada tree script ref ini |

**Batas klaim:** status “Siap” di `PANDUAN_FE_WEB.md` menyatakan backend telah diuji Postman oleh tim backend, bukan hasil yang dapat direproduksi saat audit ini. Local connection failure hanya menyatakan service tidak dapat diakses melalui `localhost:5000` saat pemeriksaan; tidak menentukan penyebab spesifik server mati, DB salah, atau konfigurasi lain.

## 16. Findings dan Prioritas

### Ringkasan hitungan

| Priority | Jumlah | Makna pada audit |
|---|---:|---|
| P0 | 0 | Tidak ada blocker kritis yang dapat dibuktikan dari pemeriksaan ini |
| P1 | 12 | Integrasi utama/fitur inti atau batas aturan bisnis terhambat |
| P2 | 5 | Risiko operasional, dokumentasi, runtime/testing atau integritas non-immediate |
| P3 | 0 | Tidak ada temuan kosmetik yang perlu dicatat untuk scope ini |

### P1

| ID | Finding / evidence | Impact | Dependency | Owner | Complexity | Action |
|---|---|---|---|---|---|---|
| P1-01 | Adapter path generik tidak memiliki prefix `/admin` atau `/panel/mentor`; `api-adapter.ts:39-327`, `admin.routes.js:12-13`, `mentor.panel.routes.js:8-17` | 404 atau mencapai route student-only yang memiliki nama sama | Contract ref backend yang disetujui | Frontend | M | Susun route map per role; jangan aktifkan domain sebelum cocok |
| P1-02 | Semua body adapter JSON-stringified sebelum HTTP case mapper; update interface parsial memetakan PUT meski beberapa parser backend memerlukan field wajib | Payload mismatch dan update gagal/merusak data | BCR-09/BCR-11 | Frontend + Backend | M | Kirim objek ke client; mapper eksplisit; tentukan semantics PUT/PATCH dan full body |
| P1-03 | HTTP unwrap membuang `meta`; FE repository hanya array dan tidak mengirim query pagination backend | Daftar terbatas, page count/search/sort tidak sinkron, skala data bermasalah | BCR-11 | Frontend | M | Pertahankan `data+meta` di kontrak repo dan map query server |
| P1-04 | FE domain type dan backend row berlainan; database IDs integer, frontend Mentor ID mock string; schedule date/time vs starts_at/ends_at; material link vs rich content | TypeScript cast tidak menjamin runtime shape; tampilan/action salah | BCR-09/BCR-11 | Both | L | Mapper per domain dan fixture dari response backend yang disetujui |
| P1-05 | Tidak ada endpoint Mentor untuk soal, tryout, withdrawal, jadwal read-only, dan self profile lengkap; panel hanya 7 routes | Bagian utama dashboard Mentor tidak dapat diintegrasikan aman | BCR-04–08 | Backend + Product | L | Sepakati mana yang rilis vs mock; backend menyediakan kontrak bila in scope |
| P1-06 | Identitas Mentor FE tetap `ACTIVE_MOCK_MENTOR.id` (`mnt-01`); login backend memberi user ID numerik dan model Mentor punya profile ID terpisah | Dashboard/data query terikat ke actor salah; API path ID invalid atau data tidak sesuai | Session/user/profile contract | Frontend | M | Ambil actor dari sesi dan map user ID ke mentor profile ID |
| P1-07 | Dashboard Server Components memakai repository API tanpa token yang dapat dibaca server dari sessionStorage; current `getToken` tergantung browser store | Domain API yang diaktifkan untuk dashboard akan membuat request server tanpa Bearer; statis/stale rendering risk | Runtime auth design | Frontend | L | Tentukan client fetching/BFF/cookie strategy; jangan mengaktifkan dashboard API dengan konfigurasi sekarang |
| P1-08 | Admin Mentor UI dan API mendukung edit profil umum sepanjang waktu; backend `updateMentorProfile` tanpa stage check; rule proyek hanya izinkan perubahan saat pendaftaran awal | Melanggar aturan produk/akses | BCR-02 | Both | M | Tegakkan stage gating di UI dan backend |
| P1-09 | Admin `PUT /api/admin/questions/:id` mengubah soal tanpa author ownership check; project rule melarang Admin mengubah substansi soal Mentor | Pelanggaran kewenangan yang dapat terjadi walau UI membatasi aksi | BCR-03 | Backend | M | Tambahkan guard creator/status di server; audit role saja tidak cukup |
| P1-10 | `GET /api/admin/content-review` hanya materi, sedangkan FE menyatukan 3 jenis konten; response/status transition tidak unified | Antrean review FE tidak dapat langsung bersumber dari endpoint tersebut | Keputusan BCR-11 | Both | M | Agregasi endpoint per resource dan map status, atau sepakati response unified |
| P1-11 | DELETE siswa/mentor/materi/soal/tryout/jadwal adalah hard delete; dokumentasi tryout menyatakan attempts ikut terhapus | Hilangnya data/riwayat dan berlawanan dengan prinsip archive/soft-hide | BCR-10 | Backend + Product | M | Tentukan resource yang boleh permanent delete dan minta konfirmasi saat operasi destructive |
| P1-12 | Service dashboard/admin menampilkan ringkasan agregat FE; API summary tersedia, namun shape berbeda; dashboard Mentor memakai static ID | Kartu metrik tidak konsisten dengan data API dan identitas sesi | BCR-07/BCR-11 | Frontend | M | Pilih sumber metrik resmi per role, mapper dan strategi render/freshness |

### P2

| ID | Finding / evidence | Impact | Dependency | Owner | Complexity | Action |
|---|---|---|---|---|---|---|
| P2-01 | Dokumen saling berbeda: guide bilang jadwal belum ada/rate limit belum ada; source punya route jadwal dan login limiter; guide/README menyebut create-admin script tetapi tree scripts hanya import-ptn; web README port 4000 vs source 5000 | Tim dapat menguji konfigurasi/endpoint yang salah | Backend source-of-truth decision | Backend | S | Perbarui guide dan instruksi setup setelah commit target disepakati |
| P2-02 | Runtime backend tidak tersedia di port 5000; tidak dapat menguji health, auth, CORS, payload, 401/403 | Semua respons nyata masih unknown | Backend server, MySQL/env, akun uji | Backend + QA | M | Sediakan lingkungan lokal dan jalankan smoke test read-only |
| P2-03 | `auth.middleware` memverifikasi JWT tanpa cek status user baru; token tidak dicabut server-side sampai expiry; refresh/logout tidak ada | Akun yang dinonaktifkan dapat memakai token tersisa selama valid | Security policy | Backend | M | Konfirmasi kebutuhan revocation/short expiry; tes token untuk akun nonaktif |
| P2-04 | Admin `createStudent` mengeluarkan password sementara tetap jika field password dihilangkan (`admin.web.controller.js` createStudent) | Kredensial bersama dapat diketahui/digunakan jika jalur itu dipakai di production | Prosedur provisioning akun | Backend + Security | M | Wajibkan secret unik/flow reset; jangan menampilkan/menyimpan password sementara bersama |
| P2-05 | `createAuditLog` menerima actor_role/name dari request body jika diberikan | Actor di log bisa tidak mencerminkan actor terautentikasi | Kontrak audit | Backend | S | Turunkan actor dari JWT; bila on-behalf-of diperlukan, simpan sebagai field berbeda dan audit |

## 17. Day 3 Plan — Runtime Readiness & Authentication

| Task | Priority | Dependency | Expected output | Definition of Done | Risiko |
|---|---|---|---|---|---|
| Tetapkan commit backend yang akan dijalankan dan source-of-truth kontrak | P1 | Owner backend; ref remote terkonfirmasi | Commit hash dan guide yang sinkron | Source yang berjalan sama dengan source yang dipakai FE; perubahan sesudah hash diketahui | Ref lokal bisa tertinggal dari GitHub |
| Siapkan MySQL lokal dan environment secara lokal | P1 | Backend developer; konfigurasi lokal sendiri | Server menyala pada port yang diputuskan | Health endpoint merespons 200; tidak perlu mengirim `.env`/password ke chat atau repo | DB/env salah membuat server exit; jangan reset DB bersama |
| Verifikasi health, CORS, login Admin dan Mentor | P1 | Server/DB aktif; akun uji tersedia | Bukti response login role dan CORS untuk origin web | GET health; login masing-masing role; invalid credentials 401, inactive account 403, token role salah ke route 403 | Jangan logging token/password; jangan buat akun baru tanpa izin |
| Verifikasi session FE dan 401 behavior | P1 | Auth contract dan server aktif | Logout lokal, expiry handling, 401 redirect dipahami | Token hanya sessionStorage/memori; Bearer pada request browser; 401 clear session; role redirect sesuai | Guard client-side bukan authorization server |
| Validasi ID dan role identity Mentor | P1 | Login Mentor + struktur data mentor | Mapping `users.id` ↔ `mentors.id` tertulis | Fitur Mentor tidak lagi memakai ID mock; actor berasal token | Dua ID berbeda dapat tertukar |
| Dokumentasikan runtime hasil per endpoint/status | P1 | Semua langkah di atas | Evidence source/document/runtime terpisah | Tidak ada klaim “terintegrasi” dari source-only | Environment mungkin berbeda di komputer anggota lain |

## 18. Day 4 Plan — HTTP Client, Adapter & Contract Tests

| Task | Priority | Dependency | Expected output | Definition of Done | Risiko |
|---|---|---|---|---|---|
| Bekukan matrix request/response per role dan domain | P1 | Day 2 backend contract requests disetujui | Kontrak field/status/error/pagination | Tiap page/service punya source endpoint dan role yang cocok | Jangan implement path yang belum tersedia |
| Buat mapper request/response domain | P1 | Kontrak dan fixtures nyata | `data` plus `meta`, snake_case body, semantic field maps | Tidak ada `JSON.stringify` yang melewati serializer; fixture server cocok tipe | Perubahan schema dapat memecah UI jika tidak versioned |
| Pisahkan endpoint Admin/Mentor | P1 | Route table final | Adapter mengirim path yang benar per peran | Tidak ada data role lewat endpoint student/mobile | Jangan menganggap endpoint Admin shared |
| Tentukan strategi rendering dashboard API | P1 | Auth/session architecture | API fetch dengan token aman pada runtime | Dashboard tidak melakukan fetch server tanpa auth; data tidak tersnapshot stale | Perlu keputusan client fetch/BFF/cookie |
| Tambahkan test kontrak request | P1 | Fixtures dan adapter baru | Test URL/method/query/body/header/response/status | Lulus untuk happy, validation, 401, 403, 404, 409 dan pagination meta | Test mock bukan pengganti smoke server |
| Integrasikan hanya domain yang kontraknya tersedia | P1 | Day 3 auth verified | Satu domain diaktifkan bertahap | Mock lainnya tetap; tidak ada status “API” pada domain yang belum mapped | Partial feature dapat mencampur sumber data |

## 19. Decision Required

### Dari backend owner

1. Apakah `1d41c03` adalah commit backend yang dipakai untuk Day 3/4? Jika tidak, tunjuk commit/ref yang benar.
2. Kapan `PANDUAN_FE_WEB.md` diperbarui untuk konflik jadwal, rate limit, setup Admin, dan perubahan route?
3. Apakah Mentor question authoring, tryout authoring, withdrawal, read-only schedule, dan profile self-service termasuk scope integrasi MVP? Jika ya, berikan kontrak backend role-scoped.
4. Apakah `PUT /api/users/profile` serta `PUT /api/users/password` memang berlaku untuk role Mentor? Tentukan field profile yang termasuk.
5. Bagaimana backend membatasi Admin agar tidak mengubah substansi soal Mentor dan agar edit profil Mentor hanya terjadi pada pendaftaran awal?
6. Apakah DELETE pada resource tertentu sengaja permanent, termasuk hapus tryout bersama attempts? Resource apa yang harus archive/unpublish?
7. Apakah API materi tetap link-based (`content_url`) atau harus menerima rich editor content dari web?
8. Apakah A–E berlaku untuk question bank mandiri? Source controller mendukung E, sedangkan panduan endpoint nested tryout hanya A–D.

### Dari pemilik produk/frontend

1. Apakah halaman Jadwal Mentor read-only tetap diperlukan, mengingat pengelolaan jadwal adalah tanggung jawab Admin?
2. Apakah layar Mentor profile harus menampilkan rating/jumlah siswa sebagai data live, atau boleh menghilangkan/mengubah field yang belum punya endpoint?
3. Apakah content review sebaiknya digabung di frontend dari 3 endpoint atau meminta backend menyiapkan response agregat?
4. Apakah data yang belum punya kontrak tetap mock dan diberi label, atau dikeluarkan dari scope MVP?

## 20. Risk Register

| Risk | Likelihood | Impact | Evidence | Mitigation |
|---|---|---|---|---|
| Adapter generik diarahkan ke API student atau 404 | Tinggi | Tinggi | Root route `/materials`, `/tryouts`, `/mentors` student-role; Admin berada di `/admin` | Jangan aktifkan domain sebelum per-role mapping/contract tests |
| Token tidak tersedia saat server-side dashboard request | Tinggi jika API domain dashboard diaktifkan | Tinggi | dashboard async Server Components + token hanya sessionStorage | Rancang strategi render/auth sebelum integrasi dashboard |
| ID Mentor mock tidak sama dengan ID API | Tinggi | Tinggi | `"mnt-01"` vs integer user/profile IDs | Ambil identity dari session dan map memakai field API |
| Update/hapus data destructif | Sedang | Tinggi | Model memakai SQL DELETE; tryout delete menghapus attempts menurut guide | Confirm behavior, soft archive policy, UI confirmation; test pada database disposable |
| Rule peran soal/profil tidak ditegakkan server | Sedang | Tinggi | Admin handler update tanpa owner/stage check | Backend authorization/ownership tests |
| Frontend build/test hijau tetapi integrasi gagal | Tinggi | Sedang–tinggi | Tidak ada server runtime; frontend tests berfokus helper | Contract tests + smoke tests terhadap server target |
| Dokumen salah mengarahkan port/setup | Sedang | Sedang | Port 4000 vs 5000; script admin tidak ada | Sinkronkan dokumentasi berdasarkan commit aktif |
| Audit trail dapat menamai actor berbeda dari token | Sedang | Sedang | `createAuditLog` menerima actor dari body | Actor server-derived; model on-behalf-of terpisah jika dibutuhkan |

## 21. Audit Limitations

1. Backend ref adalah snapshot lokal `origin/feature/backend-ai`; tidak ada fetch terbaru karena fetch sebelumnya gagal. Source remote terbaru tidak diketahui.
2. Backend source tidak berada di working tree target, jadi dibaca melalui ref lokal Git; tidak ada checkout/copy.
3. Server localhost tidak merespons pada port 5000 saat audit. Health endpoint hanya berhasil dibuktikan terdaftar pada source.
4. Database, CORS browser, akun Admin/Mentor, login, request, response, test Postman dan role 401/403 tidak diuji saat runtime.
5. Tidak ada browser/E2E/frontend API test pada audit Day 2. Unit/lint/TypeScript/build yang disebut adalah hasil pemeriksaan Day 1 sebelumnya.
6. Backend tests tidak dijalankan; dependency install dilarang, package tidak memiliki script `test`, dan directory backend tidak tersedia di working tree. README menyarankan Node test runner; source test kemungkinan perlu dependency saat dieksekusi.
7. `.env` dan nilai secret tidak dibaca; environment yang benar-benar disetel tidak dapat diverifikasi.
8. Klaim dokumentasi “Siap diuji Postman” dilaporkan sebagai dokumentasi, bukan hasil audit.
9. Temuan delete/schema berdasarkan model/controller/DDL source. Tidak ada operasi tulis atau eksperimen untuk menguji cascade runtime.
10. Perhitungan 69 Admin dan 7 Mentor menghitung deklarasi pada dua route files, tidak mencakup semua API aplikasi siswa di backend.

## 22. Definition of Day 2 Completion

| Kriteria | Status |
|---|---|
| Repository state diperiksa | **SELESAI** |
| Backend source/ref dan keterbatasan remote dicatat | **SELESAI — ref lokal; freshness remote tidak terverifikasi** |
| Backend source audit dilakukan (config/auth/RBAC/error/upload/pagination/schema) | **SELESAI — source-only** |
| Semua route Admin pada router web diinventaris | **SELESAI — 69 route entry** |
| Semua route Mentor panel diinventaris | **SELESAI — 7 route entry** |
| Route auth/upload relevan didokumentasikan | **SELESAI — 4 auth, 1 upload** |
| Method/path/controller/payload/response/role/pagination/ownership dicatat | **SELESAI sejauh source menyatakan; item runtime ditandai belum diverifikasi** |
| Auth/RBAC ditinjau | **SELESAI — source; runtime tidak** |
| Frontend architecture dan mapping ditinjau | **SELESAI — source** |
| Mismatch dan endpoint belum tersedia dicatat | **SELESAI** |
| Runtime classification dilakukan | **SELESAI — health tidak terjangkau; source/docs dibedakan** |
| Prioritas dan contract requests disusun | **SELESAI** |
| Rencana Day 3/4 disusun | **SELESAI** |
| Laporan dibuat tanpa menimpa file lama | **SELESAI** |
| Source/config/dependency/database/branch berubah | **TIDAK — tidak ada perubahan** |
| File kerja sebelumnya dipertahankan | **YA** |

Day 2 dapat dinyatakan **selesai sebagai audit/documentation deliverable**, dengan runtime verification eksplisit belum selesai. Jangan menyebut backend/frontend integrated atau seluruh endpoint terverifikasi.

## 23. Final Conclusion

Frontend punya fondasi repository/service dan mock yang berguna, serta lapisan HTTP/auth yang menangani envelope, Bearer dan error. Source backend juga sudah memiliki cukup banyak route Admin dan sebagian route Mentor. Namun API adapter belum siap dipakai langsung: prefix per-role, bentuk model, paginasi, status, identity dan boundary Server/Client perlu diselaraskan.

### Lima blocker terpenting

1. Backend tidak berjalan/terjangkau lokal dan ref backend belum dikonfirmasi sebagai versi remote terkini.
2. Adapter path generik tidak sejalan dengan route Admin/Mentor; beberapa nama path backend adalah API student-only.
3. Dashboard Server Component tidak memperoleh token browser dari sessionStorage; dashboard Mentor memakai identitas mock.
4. Mentor tidak mempunyai endpoint panel untuk authoring soal/tryout, withdrawal, jadwal read-only, dan profil lengkap mandiri.
5. Batas aturan Admin untuk edit profil Mentor/soal Mentor serta dampak hard delete belum aman/disepakati.

### Langkah konkret berikutnya

Mulai Day 3 dengan meminta Backend memastikan commit source yang berjalan, menyiapkan DB/server lokal dan akun uji secara aman, lalu memverifikasi `/api/health`, login Admin/Mentor, role 401/403, CORS, serta mapping ID user Mentor. Setelah itu Day 4 menyelaraskan API contract matrix, membuat adapter yang mempertahankan `meta` dan mapper domain, menulis contract tests, dan mengaktifkan hanya satu domain yang sudah disepakati. Seluruh domain lain tetap Mock Mode sampai endpoint/role/payloadnya terverifikasi.

