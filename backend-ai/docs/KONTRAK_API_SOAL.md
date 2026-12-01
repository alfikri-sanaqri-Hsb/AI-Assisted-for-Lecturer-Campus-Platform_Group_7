# Kontrak API soal (fix15) — untuk tim web (Ryan) dan mobile (Alfikri)

Semua balasan: `{ success, message, data }` (+ `meta` untuk daftar). Header: `Authorization: Bearer <token>`.
Ini PERUBAHAN/penambahan kontrak. Isi tiap bagian: URL, method, dan posisi field.

## 1. Bentuk body soal (dipakai admin dan mentor, lokasi: Request Body)

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `question_type` | `"multiple_choice"` \| `"short_answer"` | tidak (bawaan multiple_choice) | alias diterima: `questionType`, `pilihan_ganda`, `isian_singkat` |
| `subject` | string ≤100 | ya | subtes/mapel (alias `topic`, `subtest`) |
| `question_text` | string ≤5000 | ya | alias `questionText` |
| `image_url` | URL http(s) | tidak | dari `POST /api/uploads?purpose=question` (alias `imageUrl`) |
| `sort_order` | int | tidak | **nomor soal**; 0/kosong = otomatis (alias `number`) |
| `difficulty` | `mudah`\|`sedang`\|`sulit` | tidak (sedang) | |
| `explanation` | string | tidak | pembahasan |
| `tryout_id` | int | tidak | hanya admin; mentor diabaikan |
| **Pilihan ganda:** `option_a`..`option_d` | string | ya | `option_e` opsional |
| **Pilihan ganda:** `correct_option` | `A`..`E` | ya | **kunci jawaban**; `E` hanya bila `option_e` ada |
| **Isian singkat:** `short_answers` | string[] 1-10 | ya | daftar jawaban yang diterima, mis. `["12","dua belas"]` (alias `shortAnswers`) |

Bentuk web juga diterima: `options: [{key:"A",text:"..."},...]` dan `correctAnswer`.
Kesalahan validasi → 400 dengan pesan Indonesia.

## 2. Bentuk soal di respons admin/mentor (lokasi: Response data)
Semua kolom lama, plus: `question_type`, `short_answers`, `options` (array; **kosong** untuk isian singkat),
`correct_answer` (huruf; `null` untuk isian singkat), `correct_answers` (array jawaban isian singkat; kosong untuk pilihan ganda),
`image_url`, `sort_order`, `status` (`draft|review|approved|published|rejected`), `rejection_reason`, `author_id`, `author_name`.

## 3. Admin (role admin) — base `/api/admin`
| Method | URL | Catatan |
|---|---|---|
| POST | `/questions` | body bagian 1. Tambahan: `status` = `draft` (bawaan) atau `published` untuk langsung terbit |
| PUT | `/questions/:id` | body lengkap seperti POST. Memasukkan ke tryout: kirim `tryout_id` |
| GET | `/questions` | query: `status, subject, tryout_id, author_id, cari, halaman, per_halaman, urut, arah` |
| GET | `/questions/:id` | |
| PATCH | `/questions/:id/status` | body `{ "status": "...", "reason": "..." }`; `reason` WAJIB bila `rejected` |
| DELETE | `/questions/:id` | |

## 4. Mentor (role mentor) — base `/api/panel/mentor/questions`
Mentor hanya melihat soal miliknya. Butuh izin dari admin (`PATCH /api/admin/mentors/:id/permissions`).
| Method | URL | Izin | Catatan |
|---|---|---|---|
| GET | `/` | — | query: `status, subject, cari, halaman, per_halaman`; hanya soal sendiri |
| GET | `/:id` | — | termasuk `rejection_reason` bila ditolak |
| POST | `/` | `canCreateQuestions` | body bagian 1; selalu `draft`; `tryout_id` diabaikan |
| PUT | `/:id` | `canCreateQuestions` | hanya status `draft`/`rejected`, selain itu 409 |
| DELETE | `/:id` | `canCreateQuestions` | hanya `draft`/`rejected` |
| POST | `/:id/submit` | `canCreateQuestions` | draft/rejected → `review` ("Ajukan ke Admin") |
| POST | `/:id/publish` | `canDirectPublish` | langsung terbit; tanpa izin → 403 |
Tanpa izin → 403 dengan pesan "Anda belum diberi izin ...". Soal orang lain → 404.

## 5. Upload gambar (admin & mentor)
`POST /api/uploads?purpose=question` — Request: multipart/form-data, field `file` (JPG/PNG/WEBP saja, maks 10 MB; PDF kini ditolak untuk tujuan ini).
Response: `data.url` → taruh di `image_url` soal.

## 6. Siswa / mobile (role student) — PERUBAHAN BENTUK
Soal yang tampil HANYA yang berstatus `published`.

**GET `/api/practice/questions?subject=&limit=`** dan **GET `/api/tryouts/:id/questions`** — Response, setiap soal:
tambahan `question_type`, `option_e` (bisa null), `image_url` (bisa null). Untuk `short_answer`, `option_a..e` bernilai null.
UI: `image_url` ada → tampilkan gambar di atas pertanyaan. `short_answer` → kotak teks, bukan pilihan huruf. `option_e` ada → tampilkan pilihan E.

**POST `/api/practice/submit`** dan **POST `/api/tryouts/:id/submit`** — Request Body `answers[]`, tiap item:
- pilihan ganda: `{ "question_id": 1, "selected_option": "B" }` (huruf A-E)
- isian singkat: `{ "question_id": 2, "answer_text": "12" }` (maks 255 karakter)
Penilaian isian singkat: huruf besar/kecil dan spasi berlebih diabaikan; angka dibaca sebagai angka ("12" = "12,0" = "12.0").

**GET `/api/tryouts/attempts/:attemptId`** (hasil) — Response `data.review[]`, tambahan per soal:
`question_type`, `image_url`, `answer_text` (jawaban teks siswa), `correct_answers` (array, null bila kunci terkunci/bukan isian singkat).
`options` bernilai `null` untuk isian singkat; `options.E` ada bila soal punya pilihan E. Aturan kunci terkunci (siswa gratis hanya N soal pertama) tidak berubah.
