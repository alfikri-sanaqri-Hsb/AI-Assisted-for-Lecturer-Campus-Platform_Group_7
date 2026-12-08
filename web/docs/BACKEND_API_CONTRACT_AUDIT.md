# Audit Kontrak API Backend — Sahabat Alfary Web

**Tanggal:** 8 Desember 2026 (Asia/Jakarta)  
**Cakupan:** Frontend `web/`, project references (read-only), dan Backend `backend-ai` dari `rianfikri-beep/sahabat-alfary` branch `main`. Tidak ada perubahan pada `client/`, source Backend, atau `.env.local`.

## Kesimpulan

- Panduan Backend hanya mengonfirmasi base URL Web dev `http://localhost:5000/api`; tidak ditemukan URL staging/production yang dikonfirmasi.
- `.env.local` mengarah ke host Railway `ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app` dan mengaktifkan seluruh domain API. Tidak ada bukti host itu milik Sahabat Alfary.
- Health route terdokumentasi `GET /api/health` tidak merespons di localhost saat diperiksa.
- Backend source/docs yang ditemukan berisi login dan fitur aplikasi siswa. Route `/api/mentors` hanya untuk katalog siswa (`requireRole('student')`), bukan panel Mentor/Admin. Tidak ditemukan route panel Admin/Mentor.
- Dari fitur dashboard, satu operasi memiliki kontrak yang digunakan Frontend: `POST /auth/login`; source dan dokumentasi mendukung body serta response yang dipakai. Belum diuji ke staging yang benar.
- Path `/admin/...` dan `/panel/mentor/...` pada adapter adalah asumsi Frontend. Beberapa operasi masih langsung memanggil fetch API bila domain aktif; operasi unsupported berhenti lokal dengan 501.
- Ditambahkan HTTP guard fail-closed. Base URL dan pasangan path/method harus terverifikasi; selain itu request berhenti sebelum token dibaca atau body dikirim. `.env.local` tidak diubah.

## Bukti yang diperiksa

- [API guide](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/docs/API.md), [server routes](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/server.js)
- [Auth route](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/src/routes/auth.routes.js), [auth controller](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/src/controllers/auth.controller.js)
- [Auth middleware](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/src/middleware/auth.middleware.js), [role middleware](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/src/middleware/role.middleware.js)
- [User routes](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/src/routes/user.routes.js), [materials](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/src/routes/material.routes.js), [tryouts](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/src/routes/tryout.routes.js), [mentor directory](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/src/routes/mentor.routes.js), [database schema](https://github.com/rianfikri-beep/sahabat-alfary/blob/main/backend-ai/database.sql)
- Frontend: `web/src/repositories/api/api-adapter.ts`, `web/src/lib/api/http.ts`, `web/src/lib/auth/auth-service.ts`, `web/src/config/data-source.ts`, seluruh `web/src/services/`.

**Klasifikasi bukti:** Source-verified = terlihat di source Backend; Document-verified = ada di kontrak tertulis; Runtime-verified = terbukti pada Backend Sahabat Alfary terkonfirmasi; Unverified = belum ada bukti yang cukup.

## Base URL

| Item | Bukti | Status |
|---|---|---|
| Web dev | `http://localhost:5000/api` | Document-verified sebagai petunjuk lokal; bukan staging |
| Emulator Android | `http://10.0.2.2:5000/api` | Document-verified; bukan browser Web |
| CORS | `FRONTEND_URL`, default `http://localhost:3000` | Document-verified |
| Health | `GET /api/health` → `{success:true,message:"Server running"}` | Source-verified; local GET tidak merespons |
| `.env.local` | host Railway `ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app`, path `/api` | Unverified sebagai Backend Sahabat Alfary |
| Domain API | `auth,students,mentors,materials,questions,tryouts,schedules,settings,audit` aktif di `.env.local` | Konfigurasi terbaca; tiap endpoint tetap perlu bukti |

## Endpoint Backend yang terverifikasi

| Fitur | Route, role/auth | Request | Response/status | Bukti & relevansi dashboard |
|---|---|---|---|---|
| Login | `POST /auth/login`, public | `{email,password}` | `200` `{id,email,token,role}`; `400` input; `401` kredensial; `403` akun nonaktif | Source + docs; dipakai Frontend |
| Registrasi | `POST /auth/register`, public | `{email,password,full_name}` | `201` `{id,email,fullName}`; `400` validasi/duplikat | Source + docs; tidak dipakai panel |
| Profil user | `GET /users/dashboard`, Bearer | — | `200` profil (nama/email/telepon/foto/tgl lahir/major); `404` | Source + docs; belum terbukti profil panel |
| Update profil user | `PUT /users/profile`, Bearer | Parsial: `full_name`, `nickname`, `phone_number`, `date_of_birth`, `major`, `university`, `profile_picture` | `200` profil terbaru; `400` validasi | Source + docs; bukan kontrak mentor-profile |
| Ganti password | `PUT /users/password`, Bearer | `{current_password,new_password}` | `200`; `400` validasi/password lama salah; `404` user hilang | Source + docs |
| Materi siswa | `GET /materials[?subject=...]`, Bearer + role student | Filter `subject` opsional | `200` array item: id/subject/title/description/image/estimated_minutes/sort_order/is_completed | Source + docs; bukan authoring |
| Detail/selesai materi | `GET /materials/:id`; `POST /materials/:id/complete`, Bearer + student | ID angka; complete tanpa body | `200`; `400` ID invalid; `404` hilang; complete idempotent | Source + docs; bukan CRUD panel |
| Tryout siswa | `GET /tryouts`; `GET /tryouts/:id/questions`; `POST /tryouts/:id/submit`; `GET /tryouts/attempts/:attemptId`, Bearer + student | Submit `{answers:[{question_id,selected_option}]}` | `200` read; `201` hasil submit; `400` input; `404` tidak ada/bukan milik | Source + docs; bukan panel authoring/review |
| Progres siswa | `GET /progress/summary`, Bearer + student | — | `200`: total_points, streak_days, last_activity_date | Source + docs; bukan dashboard Admin/Mentor |
| Direktori Mentor | `GET /mentors`, `/mentors/sessions/next`, `GET /mentors/:id`, Bearer + student | filter featured/ID | Controller memformat profil dan sesi; ada 400/404 | Source-verified; katalog siswa saja |

Auth middleware memakai Bearer dan mengembalikan 401 untuk token hilang/tidak valid. Role middleware mengembalikan 403 jika role tak diizinkan. API guide menyebut 200/201/400/401/403/404/500. Source login mengirim id/email/token/role, lebih lengkap daripada contoh docs yang hanya menampilkan token.

## Matriks endpoint panel yang diasumsikan Frontend

Path/method berikut hanya kandidat yang tertulis di adapter; bukan bukti API Backend. Body adalah bentuk yang dikirim Frontend saat ini. DTO response, pagination, status HTTP, dan permission panel belum ditetapkan di Backend.

| Fitur | Role | Kandidat path/method Frontend | Request / status implementasi | Bukti |
|---|---|---|---|---|
| Dashboard agregat | Admin | GET `/admin/students`, `/admin/mentors`, `/admin/materials`, `/admin/questions`, `/admin/tryouts`, `/admin/schedules`, `/admin/audit-logs` | Menghitung metrik dari daftar | Unverified; tidak ada route panel |
| Dashboard agregat | Mentor | GET assignment, materi/soal/tryout/jadwal sendiri | Menghitung metrik per Mentor | Unverified |
| Siswa | Admin | GET `/admin/students[?halaman&per_halaman&cari&urut&arah]`, GET `/:id`, PUT `/:id`, PUT `/:id/status` | Body status `active/inactive`, field nama/telepon/universitas/major; create/delete berhenti 501 | Unverified; pagination dan DTO beda scope dari user profile |
| Siswa binaan | Mentor | GET `/admin/mentors/:mentorId/students` | Adapter `getByMentorId` meminta role Admin meski service dipanggil Mentor | Unverified + role mismatch lokal |
| Mentor | Admin | GET `/admin/mentors`, GET `/:id`, PATCH `/:id/status`, PATCH `/:id/permissions` | Custom pagination, body status/permissions; create/delete/profil umum 501 | Unverified |
| Materi | Admin | GET `/admin/materials`, detail GET, PATCH `/:id/status` | `{status,reason}` | Unverified; API materials yang ada hanya student read/complete |
| Review konten | Admin | PATCH `/admin/materials/:id/status`, `/admin/questions/:id/status` | status internal DRAFT/SUBMITTED/APPROVED/REJECTED/PUBLISHED/DEACTIVATED + reason | Unverified; schema Backend tidak punya workflow ini |
| Materi authoring | Mentor | GET `/panel/mentor/materials`, POST `/:id/submit`, DELETE `/:id` | Create/update 501; get-by-author mengabaikan parameter ID | Unverified; route panel tidak ada |
| Bank soal | Admin | GET `/admin/questions`, detail/filter `?author_id=`, POST, PATCH `/:id/status` | Field jawaban `correctAnswer` → `correct_option`; status + reason | Unverified; tidak ada route questions panel |
| Bank soal | Mentor | GET `/panel/mentor/questions`, POST, PUT, DELETE, POST `/:id/submit` | Naskah sendiri; edit/delete terbatas status oleh service | Unverified; ownership/permission Backend belum ada |
| Paket Tryout | Admin | GET `/admin/tryouts`, detail GET, PATCH `/:id/status` | Status/reason; delete 501 | Unverified; `GET /tryouts` yang ada hanya publik untuk siswa |
| Paket Tryout | Mentor | daftar/create/update/withdrawal | Semua dihentikan lokal 501 | Unverified |
| Jadwal | Admin | GET `/admin/schedules`, detail, GET `/check-conflicts`; create/update/delete 501 | ScheduleItem, tanggal/jam/Mentor belum kontrak | Unverified |
| Jadwal | Mentor | GET jadwal per Mentor | 501 lokal | Unverified |
| Pengaturan Admin | Admin | GET/PUT `/admin/settings` | AdminSettings | Unverified; `/settings` Backend adalah preferensi user/notifikasi |
| Profil Mentor | Mentor | read/update profile | 501 lokal; UI memakai field lebih luas dari user profile | Unverified; ID dan role belum ditetapkan |
| Audit log | Admin | GET/POST `/admin/audit-logs` | event + pagination custom | Unverified; route/tabel tidak ditemukan |

## Ketidaksesuaian schema, role, dan session

- Schema yang diperiksa memiliki `users` dan `user_profiles(user_id)`, tetapi tidak memiliki tabel `mentors` atau relasi `mentors.user_id`. Tidak ada `author_id`, workflow moderation, atau audit log.
- `materials`, `questions`, `tryouts` berorientasi fitur siswa; materi/tryout memakai `is_published` boolean, bukan state machine panel.
- `schedules` hanya membuktikan kolom jenis/judul/waktu mulai/aktif; tidak membuktikan assignment Mentor, peserta, link meeting, konflik, atau CRUD.
- Jangan menyamakan JWT `users.id`, Mentor profile ID, `author_id`, dan assignment ID. Kontrak relasi belum tersedia.
- `/users/profile` generik tidak membuktikan permission profil Mentor. Route hanya memakai auth middleware, tetapi controller/dokumen menyebut user siswa; konfirmasi akses role panel.
- API guide menyarankan `localStorage`, Web memakai `sessionStorage` (`alfary.session`). Perlu keputusan persistensi sesi, bukan asumsi diam-diam.
- Dokumentasi produk menyebut Admin dapat menambah/mengurangi materi di satu bagian, tetapi jawaban rinci menyebut Mentor/Tim Akademik membuat/mengedit dan Admin mereview/mengelola publikasi. Jangan membuka Admin create permission sebelum keputusan produk.

## Runtime

`GET http://localhost:5000/api/health` tidak merespons saat diperiksa. Host remote di `.env.local` tidak diuji, tidak ada login, bearer token, CRUD, atau request API panel. Runtime-verified: **0 operasi panel**. Diperlukan staging resmi, health 200, CORS origin, akun test non-produksi Admin/Mentor.

## Implementasi audit ini

`web/src/lib/api/http.ts` menolak base URL selain satu-satunya URL Web yang didokumentasikan (`http://localhost:5000/api`) dan menolak method/path di luar kontrak yang diperiksa. Penolakan terjadi sebelum token dibaca atau body/fetch diproses. Login memberi pesan spesifik untuk base URL tak terverifikasi. `.env.local`, Backend, dan `client/` tidak diubah.


> **Koreksi sumber (9 Desember 2026):** Referensi repository `rianfikri-beep/sahabat-alfary` pada audit ini bukan repository Backend yang ditunjuk oleh laporan Backend terbaru. Repository yang dilaporkan adalah [alfikri-sanaqri-Hsb/AI-Assisted-for-Lecturer-Campus-Platform_Group_7](https://github.com/alfikri-sanaqri-Hsb/AI-Assisted-for-Lecturer-Campus-Platform_Group_7), branch `main`. Rincian backend terbaru yang diterima menyebut commit `3f20ac2`; commit, source, dan runtime tidak diverifikasi langsung pada sesi ini. Gunakan matriks di README dan `BACKEND_ACTION_REQUIRED.md` sebagai status terkini. Deploy Railway pasca fix18 dan migrasi database tetap belum terkonfirmasi. Teks di bawah ini adalah audit historis terhadap repository yang disebut di dalamnya, bukan verifikasi source backend yang benar.