# Konfirmasi Kontrak & Status Backend untuk Integrasi Frontend Web

Dokumen ini disusun langsung dari source code aktual `backend-ai/` (bukan asumsi historis) sebagai acuan integrasi Frontend Web (`web/`).

---

## 1. Repository, Branch, dan Commit SHA

| Item | Nilai Aktual |
|---|---|
| **Repository** | `https://github.com/alfikri-sanaqri-Hsb/AI-Assisted-for-Lecturer-Campus-Platform_Group_7.git` |
| **Branch Backend** | `feature/backend-ai` |
| **Commit SHA Terbaru** | `3f20ac22c8515f8c9a5671a839cb45d5fa542de3` (`3f20ac2`) |
| **Root Directory Deploy** | `backend-ai` |
| **Start Command** | `npm start` (`node server.js`, Node `>= 20`) |

---

## 2. Konfirmasi URL Staging

- **Endpoint Health Check**: `GET https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api/health`
  - **Response `200` (Terverifikasi Aktif)**: `{ "success": true, "message": "Server running" }`
- **URL Staging Aktif**: `https://ai-assisted-for-lecturer-campus-platformgroup7-production.up.railway.app/api`
- **Catatan CORS**: Backend mengizinkan origin sesuai env var `FRONTEND_URL` (default `http://localhost:3000`). Untuk staging/Vercel, pastikan `FRONTEND_URL` di Railway diisi URL web yang aktif.

---

## 3. Kontrak Authentication & RBAC

### A. Endpoint Auth (`/api/auth`)

| Method | Endpoint | Auth | Request Body | Response Sukses (`200`) | Error |
|---|---|---|---|---|---|
| `POST` | `/api/auth/login` | Publik | `{ "email": string, "password": string }` | `{ "success": true, "message": "Login berhasil", "data": { "id": number, "email": string, "token": string, "role": "admin" \| "mentor" \| "student" } }` | `400` input kosong, `401` email/password salah, `403` akun tidak aktif, `429` rate limit (maks 10x / 15 menit) |
| `POST` | `/api/auth/password-reset/request` | Publik | `{ "email": string }` | `{ "success": true, ... }` | `400`, `429` |
| `POST` | `/api/auth/password-reset/confirm` | Publik | `{ "email": string, "code": string, "new_password": string }` | `{ "success": true, ... }` | `400`, `429` |

> **Catatan**: `POST /api/auth/register` hanya membuat akun ber-role `student` (khusus mobile). Tidak ada register publik untuk `admin` atau `mentor`.

### B. Cara Kerja JWT & RBAC

1. Setiap endpoint terproteksi wajib mengirim header:
   ```
   Authorization: Bearer <token>
   ```
2. **Masa berlaku token**: default `7d` (env `JWT_EXPIRE`). Payload JWT berisi `{ id, email, role }`.
3. **Penjagaan akses (Middleware)**:
   - Token tidak ada / tidak valid / kedaluwarsa → **`401 Unauthorized`** (`{ "success": false, "message": "No token provided" | "Token tidak valid" | "Token sudah kedaluwarsa" }`).
   - Role tidak sesuai route (`student` atau `mentor` akses `/api/admin/*`, atau `admin` akses `/api/panel/mentor/*`) → **`403 Forbidden`** (`{ "success": false, "message": "Anda tidak punya akses ke fitur ini" }`).

---

## 4. Daftar Endpoint Admin (`/api/admin/*`) & Mentor (`/api/panel/mentor/*`)

Format amplop respons standar seluruh API:
- **Sukses**: `{ "success": true, "message": "...", "data": ..., "meta"?: { "total": number, "halaman": number, "per_halaman": number, "total_halaman": number } }`
- **Error**: `{ "success": false, "message": "..." }`
- **Status Error Umum**: `400` (validasi input), `401` (belum login/token invalid), `403` (role/izin ditolak), `404` (data tidak ditemukan), `409` (konflik status / duplikat), `429` (rate limit), `500` (server error).

### A. Endpoint Admin (`/api/admin/*`, wajib `role: admin`)

#### 1. Dashboard & Audit & Pengaturan
| Method | Endpoint | Request | Response `data` |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | — | `{ total_students, total_mentors, total_tryouts, total_materials, pending_review, paid_orders, total_ai_insights }` |
| `GET` | `/api/admin/orders` | Query: `status`, `cari`, `urut`, `arah`, `halaman`, `per_halaman` | Daftar `subscription_orders` + `summary` (`paid_count`, `paid_amount`) |
| `GET` | `/api/admin/settings` | — | `{ platform_name, academic_year, support_email, allow_student_registration, duplicate_similarity_threshold, maintenance_mode, notify_on_content_submission, notify_on_schedule_conflict }` |
| `PUT` | `/api/admin/settings` | Body: `snake_case` (sebagian/semua key di atas) | Objek settings terbaru |
| `GET` | `/api/admin/audit-logs` | Query: `actor` (`ADMIN`\|`MENTOR`), `target`, `halaman`, `per_halaman` | Array log audit + `meta` |
| `POST` | `/api/admin/audit-logs` | Body: `{ action, target_type, target_id, target_title?, details? }` | Row audit log (`201`) |

#### 2. Manajemen Siswa
| Method | Endpoint | Request | Response `data` |
|---|---|---|---|
| `GET` | `/api/admin/students` | Query: `cari`, `urut` (`terbaru`\|`nama`\|`email`\|`tryout`\|`skor`), `arah`, `halaman`, `per_halaman` | Array `{ id, name, email, phone, school, status, is_premium, joined_at, tryout_count, avg_score, target_major, target_campus }` + `meta` |
| `GET` | `/api/admin/students/:id` | Params: `id` | Detail 1 siswa (`404` jika tidak ada) |
| `POST` | `/api/admin/students` | Body: `{ email, full_name, password? (default 'Siswa123'), university?, major?, phone_number?, target_program_id? }` | Detail siswa baru (`201`, plus `temp_password` jika password default) |
| `PUT` | `/api/admin/students/:id` | Body: `{ full_name?, university?, major?, phone_number?, date_of_birth?, status? ('active'\|'inactive') }` | Detail siswa terbaru |
| `PUT` | `/api/admin/students/:id/status` | Body: `{ status: 'active' \| 'inactive' }` | `{ id, status }` |
| `DELETE` | `/api/admin/students/:id` | Params: `id` | `{ id }` |

> **Tip Autocomplete PTN/Prodi**: Frontend dapat memanggil `GET /api/ptn/programs?cari=...` (516 prodi resmi di database) lalu mengirim `target_program_id` saat `POST /api/admin/students`.

#### 3. Manajemen Mentor & Sesi Live
| Method | Endpoint | Request | Response `data` |
|---|---|---|---|
| `GET` | `/api/admin/mentors` | Query: `cari`, `urut`, `arah`, `halaman`, `per_halaman` | Array `{ id, name, photo_url, university, major, bio, subjects, group_url, is_active, is_featured, user_id, rating, status, permissions, mentor_email, mentor_phone, materials_count, questions_count, tryouts_count }` + `meta` |
| `GET` | `/api/admin/mentors/:id` | Params: `id` | Detail mentor |
| `GET` | `/api/admin/mentors/:id/profile` | Params: `id` | `{ id, name, email, phone, title, subject, bio, availability_notes, rating, total_students_assisted }` |
| `POST` | `/api/admin/mentors` | Body: `{ name, email?, password? (default 'Mentor123'), phone?, university?, major?, bio?, subjects?, group_url?, photo_url?, is_active?, is_featured?, user_id? }` | Jika `email` diisi: `{ id, user_id, email, temp_password? }` (`201`, otomatis buat akun login `users` + profil) |
| `PUT` | `/api/admin/mentors/:id` | Body: sama seperti `POST` (tanpa buat akun baru) | `{ id }` |
| `PUT` | `/api/admin/mentors/:id/active` | Body: `{ is_active: boolean }` | `{ id, is_active }` |
| `PATCH` | `/api/admin/mentors/:id/permissions` | Body: `{ canCreateMaterials, canCreateQuestions, canCreateTryouts, canDirectPublish }` (boleh dibungkus `{ permissions: {...} }`) | Detail mentor terbaru |
| `PATCH` | `/api/admin/mentors/:id/status` | Body: `{ status: 'Aktif'\|'Menunggu Verifikasi'\|'Cuti'\|'Nonaktif', rating?: 0..5 }` | Detail mentor terbaru |
| `DELETE` | `/api/admin/mentors/:id` | Params: `id` | `{ id }` |
| `GET` | `/api/admin/mentors/:id/schedules` | Params: `id` | Daftar jadwal mentor tersebut |
| `GET/POST/PUT/DELETE` | `/api/admin/mentor-sessions[/:id]` | Body: `{ mentor_id, title, starts_at, duration_minutes, meeting_url, is_active }` | CRUD sesi live |

#### 4. Materi, Video, & Peninjauan Konten
| Method | Endpoint | Request | Response `data` |
|---|---|---|---|
| `GET` | `/api/admin/materials` | Query: `status`, `subject`, `cari`, `urut`, `arah`, `halaman`, `per_halaman` | Daftar materi (ringan, tanpa isi `content` penuh) + `meta` |
| `GET` | `/api/admin/materials/:id` | Params: `id` | Detail 1 materi (termasuk `content` & `content_url`) |
| `POST` | `/api/admin/materials` | Body: `{ subject, title, description?, content_url?, content?, image_url?, estimated_minutes?, sort_order?, status? ('draft'\|'published') }` | `{ id, status }` (`201`) |
| `PUT` | `/api/admin/materials/:id` | Body: sama seperti `POST` | `{ id }` |
| `DELETE` | `/api/admin/materials/:id` | Params: `id` | `{ id }` |
| `PATCH` | `/api/admin/materials/:id/status` | Body: `{ status, reason? }` (wajib `reason` jika ditolak) | Detail materi terbaru |
| `POST` | `/api/admin/materials/:id/review` | Body: `{ decision: 'approve'\|'reject', review_note? }` | Detail materi terbaru |
| `POST` | `/api/admin/materials/:id/publish` | Params: `id` | Detail materi (`published`) |
| `POST` | `/api/admin/materials/:id/unpublish` | Params: `id` | Detail materi (`draft`) |
| `GET` | `/api/admin/content-review` | Query: `status` (default `pending_review`), `halaman`, `per_halaman` | Antrean materi pengajuan **Mentor** saja + `meta` |
| `GET/POST/PUT/DELETE` | `/api/admin/videos[/:id]` | Body: `{ subject, title, url, duration_minutes?, sort_order?, is_published? }` | CRUD video |

#### 5. Bank Soal & Paket Tryout & Subtes
| Method | Endpoint | Request | Response `data` |
|---|---|---|---|
| `GET` | `/api/admin/questions` | Query: `status`, `subject`, `tryout_id`, `subtest_id`, `author_id`, `cari`, `halaman`, `per_halaman` | Array soal (PG & isian singkat) + `meta` |
| `GET` | `/api/admin/questions/:id` | Params: `id` | Detail 1 soal |
| `POST` | `/api/admin/questions` | Body: `{ question_type?: 'multiple_choice'\|'short_answer', subject, question_text, options?/option_a..e?, correct_option?, short_answers?, tryout_id?, subtest_id?, difficulty?, explanation?, image_url?, sort_order? }` | Detail soal (`201`, `status: 'draft'`) |
| `PUT` | `/api/admin/questions/:id` | Body: sama seperti `POST` | Detail soal terbaru |
| `PATCH` | `/api/admin/questions/:id/status` | Body: `{ status: 'draft'\|'review'\|'approved'\|'published'\|'rejected', reason? }` | Detail soal terbaru (`reason` wajib jika `rejected`) |
| `DELETE` | `/api/admin/questions/:id` | Params: `id` | `{ id }` |
| `GET` | `/api/admin/tryouts` | — | Daftar paket tryout |
| `GET` | `/api/admin/tryouts/:id` | Params: `id` | Detail tryout + `subtests` + `question_ids` |
| `POST` | `/api/admin/tryouts` | Body: `{ title, description?, duration_minutes?, is_published? }` | `{ id }` (`201`) |
| `PUT` | `/api/admin/tryouts/:id` | Body: sama seperti `POST` | `{ id }` |
| `DELETE` | `/api/admin/tryouts/:id` | Params: `id` | `{ id }` |
| `PATCH` | `/api/admin/tryouts/:id/status` | Body: `{ status, reason? }` | Detail tryout (`409` jika publish tapi subtes/soal terbit belum lengkap) |
| `POST` | `/api/admin/tryouts/:id/request-withdrawal` | Body: `{ reason }` | Detail tryout |
| `GET/POST` | `/api/admin/tryouts/:id/subtests` | Body: `{ name, duration_minutes, question_count?, sort_order? }` | Daftar/detail subtes (memuat `attached_questions` & `published_questions`) |
| `PUT/DELETE` | `/api/admin/tryouts/:id/subtests/:subtestId` | Body: sama seperti `POST` | Update/hapus subtes |
| `PUT` | `/api/admin/tryouts/:id/subtests/:subtestId/questions` | Body: `{ question_ids: number[] }` | Mengatur urutan soal dalam subtes (`409` jika soal dipakai tryout lain) |

#### 6. Jadwal Akademik
| Method | Endpoint | Request | Response `data` |
|---|---|---|---|
| `GET` | `/api/admin/schedules` | Query: `mentor_id`, `status`, `type`, `date`, `cari`, `halaman`, `per_halaman` | Daftar jadwal (otomatis mengubah jadwal lewat `ends_at` menjadi `Selesai`) + `meta` |
| `GET` | `/api/admin/schedules/check-conflicts` | Query: `date`, `start_time`, `end_time`, `mentor_id`, `exclude_id?` | Daftar jadwal bentrok |
| `GET` | `/api/admin/schedules/:id` | Params: `id` | Detail jadwal |
| `POST` | `/api/admin/schedules` | Body: `{ title, type, date, start_time, end_time?, mentor_id?, platform?, meet_url?, status?, student_ids?, notes? }` | Detail jadwal baru (`201`) |
| `PUT` | `/api/admin/schedules/:id` | Body: sama seperti `POST` | Detail jadwal terbaru |
| `DELETE` | `/api/admin/schedules/:id` | Params: `id` | `{ id }` |

---

### B. Endpoint Panel Mentor (`/api/panel/mentor/*`, wajib `role: mentor`)

| Method | Endpoint | Request | Response `data` & Aturan |
|---|---|---|---|
| `GET` | `/api/panel/mentor/summary` | — | Ringkasan materi, `own_questions`, `questions_rejected`, `own_tryouts` |
| `GET` | `/api/panel/mentor/materials` | Query: `status`, `halaman`, `per_halaman` | Materi milik mentor sendiri + `meta` |
| `POST` | `/api/panel/mentor/materials` | Body: `{ subject, title, description?, content_url?, content?, image_url? }` | `{ id, status: 'draft' }` (`403` jika belum punya izin `canCreateMaterials`) |
| `PUT` | `/api/panel/mentor/materials/:id` | Body: sama seperti `POST` | `{ id }` (hanya `draft` milik sendiri) |
| `POST` | `/api/panel/mentor/materials/:id/submit` | Params: `id` | Ajukan ke admin (`pending_review`) |
| `DELETE` | `/api/panel/mentor/materials/:id` | Params: `id` | `{ id }` (hanya `draft` milik sendiri) |
| `GET` | `/api/panel/mentor/questions` | Query: `status`, `subject`, `tryout_id`, `cari`, `halaman`, `per_halaman` | Soal milik mentor sendiri + `meta` |
| `GET` | `/api/panel/mentor/questions/:id` | Params: `id` | Detail soal milik sendiri |
| `POST` | `/api/panel/mentor/questions` | Body: sama seperti `/api/admin/questions` | Soal baru (`draft`, `403` jika belum punya izin `canCreateQuestions`) |
| `PUT` | `/api/panel/mentor/questions/:id` | Body: sama seperti `POST` | Soal terbaru (hanya `draft` / `rejected`) |
| `POST` | `/api/panel/mentor/questions/:id/submit` | Params: `id` | Ajukan soal (`review`) |
| `POST` | `/api/panel/mentor/questions/:id/publish` | Params: `id` | Terbit langsung (`published`, **wajib** izin `canDirectPublish`, jika tidak → `403`) |
| `DELETE` | `/api/panel/mentor/questions/:id` | Params: `id` | `{ id }` (hanya `draft` / `rejected`) |
| `GET` | `/api/panel/mentor/tryouts` | — | Daftar paket tryout milik mentor sendiri |
| `GET` | `/api/panel/mentor/tryouts/:id` | Params: `id` | Detail paket tryout milik sendiri |
| `POST` | `/api/panel/mentor/tryouts` | Body: `{ title, description?, duration_minutes? }` | Draft tryout baru (`403` jika belum punya izin `canCreateTryouts`) |
| `PUT` | `/api/panel/mentor/tryouts/:id` | Body: sama seperti `POST` | Detail tryout (hanya `draft` / `rejected`) |
| `POST` | `/api/panel/mentor/tryouts/:id/submit` | Params: `id` | Ajukan ke admin (`review`) |
| `DELETE` | `/api/panel/mentor/tryouts/:id` | Params: `id` | `{ id }` (hanya `draft` / `rejected`) |
| `GET` | `/api/panel/mentor/schedules` | Query: `halaman`, `per_halaman` | Jadwal milik mentor ini (read-only) |
| `GET` | `/api/panel/mentor/profile` | — | Profil mentor yang login |
| `PUT` | `/api/panel/mentor/profile` | Body: `{ name?, title?, subject?, bio?, availability_notes?, phone? }` | Profil mentor terbaru |

---

### C. Endpoint Upload File (Admin & Mentor)

| Method | Endpoint | Auth | Request | Response `data` (`201`) |
|---|---|---|---|---|
| `POST` | `/api/uploads?purpose=question\|material\|tryout\|profile` | Bearer (`admin` / `mentor`) | `multipart/form-data`, field **`file`** | `{ url, public_id, resource_type, format, bytes, purpose }` (`415` jika tipe file tidak sesuai) |

---

## 5. Akun Uji Admin & Mentor yang Aktif

Jika script `node scripts/seed-demo.js --ya` dijalankan pada database:
- **Akun Mentor Demo**:
  - Email: `mentor.demo@sahabat.id`
  - Password: `Demo12345`
  - Izin aktif (`permissions`):
    - `canCreateMaterials: true`
    - `canCreateQuestions: true`
    - `canCreateTryouts: true`
    - `canDirectPublish: false` *(harus diajukan ke Admin)*
- **Akun Admin**:
  - Tidak di-seed otomatis oleh `seed-demo.js`; menggunakan akun `role = 'admin'` yang sudah ada di tabel `users` database Railway. *(Kredensial akun uji Admin diberikan terpisah oleh pemilik database.)*

---

## 6. Perubahan dari Kontrak Sebelumnya

1. **Penghapusan Fitur Siswa Binaan**:
   - Seluruh endpoint siswa binaan (`GET /api/panel/mentor/students`, `GET/POST/DELETE /api/admin/mentors/:id/students*`) dan tabel `mentor_students` **telah dihapus**.
   - Field `total_students_assisted` pada profil mentor selalu `0`.
2. **Pemisahan Profil Mentor (`fix17`)**:
   - `PUT /api/admin/mentors/:id/profile` **telah dihapus**. Admin hanya mengisi profil saat membuat mentor (`POST /api/admin/mentors`), sedangkan Mentor mengubah profilnya sendiri via `PUT /api/panel/mentor/profile`.
   - `POST /api/admin/mentors` kini otomatis membuatkan akun login (`users` + `user_profiles`) jika field `email` dikirim.
3. **Penambahan Endpoint Panel Mentor**:
   - Ditambahkan `/api/panel/mentor/questions*`, `/api/panel/mentor/tryouts*`, `/api/panel/mentor/schedules`, dan `/api/panel/mentor/profile`.
   - Mentor wajib memiliki izin (`canCreateMaterials`, `canCreateQuestions`, `canCreateTryouts`, `canDirectPublish`) yang diaktifkan Admin; jika tidak, server mengembalikan `403`.
4. **Soal Isian Singkat & Susun Soal per Subtes (`fix15` & `fix18`)**:
   - Soal mendukung `question_type: "multiple_choice" | "short_answer"`, `short_answers` (array string), `image_url`, serta `subtest_id`.
   - Ditambahkan endpoint `PUT /api/admin/tryouts/:id/subtests/:subtestId/questions` dan validasi `409` saat menerbitkan tryout bila subtes belum memiliki durasi atau soal terbit.
5. **Peninjauan Konten & Auto-Selesai Jadwal**:
   - `GET /api/admin/content-review` kini hanya menampilkan pengajuan dari **Mentor** (`u.role = 'mentor'`).
   - `GET /api/admin/schedules` dan `GET /api/panel/mentor/schedules` otomatis memperbarui jadwal lewat `ends_at` menjadi status `Selesai`.
