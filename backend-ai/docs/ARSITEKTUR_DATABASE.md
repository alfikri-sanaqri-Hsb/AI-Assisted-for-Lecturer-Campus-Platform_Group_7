# Arsitektur Database — Sahabat AlFaRy

Dokumen ini menjelaskan keseluruhan struktur database **MySQL** (`railway`) yang digunakan oleh backend **Sahabat AlFaRy** — total **35 tabel** yang saling terhubung. Penjelasan dibuat terstruktur agar mudah dipahami baik oleh developer maupun pemula yang ingin mengerti fungsi setiap tabel, kolom (variabel), dan relasinya.

---

## 1. Gambaran Besar & Peta Relasi (ERD Sederhana)

Secara garis besar, seluruh database berpusat pada tabel `users` (akun pengguna), lalu bercabang ke 7 kelompok fitur:

```mermaid
flowchart LR
    U[users] --> UP[user_profiles]
    U --> UT[user_targets] --> PP[ptn_programs]
    U --> TR[tryout_registrations] --> T[tryouts]
    U --> TA[tryout_attempts] --> T
    TA --> AA[attempt_answers] --> Q[questions]
    TA --> TAS[tryout_attempt_subtests] --> TS[tryout_subtests] --> T
    TA --> PE[ptn_estimates]
    U --> SO[subscription_orders]
    U --> M[mentors] --> S[schedules]
    U --> UMP[user_material_progress] --> MAT[materials]
```

**Konsep kunci yang wajib dipahami:**
- **Primary Key (`id`):** Nomor identitas unik tiap baris data (auto-increment `1, 2, 3, ...`).
- **Foreign Key (`*_id`):** Kolom penghubung ke `id` di tabel lain (misal `user_id` merujuk ke `users.id`).
- **`ON DELETE CASCADE`:** Jika data induk dihapus (misal akun user dihapus), seluruh data turunannya ikut terhapus otomatis agar tidak ada data yatim.
- **`ON DELETE SET NULL`:** Jika data induk dihapus (misal pembuat soal dihapus), data soalnya tetap aman dan kolom `author_id` hanya diubah menjadi `NULL`.

---

## 2. Kelompok A — Akun, Profil, Keamanan & Pengaturan (5 Tabel)

### 1. `users`
**Fungsi:** Menyimpan akun utama seluruh pengguna (siswa, mentor, dan admin) untuk login, hak akses (RBAC), dan status langganan Premium.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID unik setiap pengguna. |
| `email` | `varchar(255)` (UNIQUE) | Email login, tidak boleh kembar antar akun. |
| `password_hash` | `varchar(255)` | Password yang sudah di-hash (bcrypt), bukan teks asli demi keamanan. |
| `role` | `enum('student','mentor','admin')` | Peran akun untuk membatasi akses endpoint (`requireRole`). |
| `status` | `varchar(50)` | Status akun (`active` / `inactive`). Akun nonaktif ditolak saat login. |
| `is_premium` | `tinyint(1)` | Penanda akses Premium (`1` = Premium aktif, `0` = Gratis). |
| `premium_until` | `datetime` (NULL) | Tanggal & jam berakhirnya masa Premium. |
| `created_at`, `updated_at` | `timestamp` | Waktu akun dibuat dan terakhir diperbarui. |

### 2. `user_profiles`
**Fungsi:** Menyimpan biodata lengkap user (dipisah 1-ke-1 dari `users` agar tabel login tetap ringan).
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID baris profil. |
| `user_id` | `int` (UNIQUE, FK) | Terhubung 1-ke-1 dengan `users.id`. |
| `full_name` | `varchar(255)` | Nama lengkap pengguna. |
| `nickname` | `varchar(50)` (NULL) | Nama panggilan. |
| `phone_number` | `varchar(20)` (NULL) | Nomor WhatsApp / telepon. |
| `profile_picture` | `varchar(255)` (NULL) | URL foto profil hasil upload Cloudinary. |
| `date_of_birth` | `date` (NULL) | Tanggal lahir (`YYYY-MM-DD`). |
| `major` | `varchar(100)` (NULL) | Target jurusan impian atau asal jurusan. |
| `university` | `varchar(150)` (NULL) | Asal sekolah (untuk siswa) atau universitas tujuan/asal. |
| `created_at`, `updated_at` | `timestamp` | Waktu pembuatan & pembaruan profil. |

### 3. `password_resets`
**Fungsi:** Menyimpan kode OTP 6 digit untuk fitur *Lupa Password* Admin, Mentor, dan Siswa.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID permintaan reset. |
| `email` | `varchar(255)` | Email tujuan pengiriman OTP. |
| `code` | `varchar(6)` | Kode OTP 6 digit. |
| `expires_at` | `datetime` | Batas waktu berlakunya OTP (otomatis hangus lewat waktu ini). |
| `used_at` | `datetime` (NULL) | Diisi waktu saat OTP berhasil dipakai (mencegah OTP dipakai 2x). |
| `attempts` | `int` | Penghitung percobaan salah input OTP (untuk mencegah brute-force). |
| `created_at` | `timestamp` | Waktu OTP dibuat. |

### 4. `user_notification_settings`
**Fungsi:** Menyimpan preferensi notifikasi masing-masing siswa di menu Pengaturan Mobile.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `user_id` | `int` (PK, FK) | ID siswa pemilik pengaturan. |
| `info` | `tinyint(1)` | Izin notif informasi umum (`1` = aktif). |
| `reminder` | `tinyint(1)` | Izin pengingat jadwal belajar/tryout. |
| `promo` | `tinyint(1)` | Izin info promo langganan. |
| `online_class` | `tinyint(1)` | Izin pengingat kelas/live mentoring. |

### 5. `feedback`
**Fungsi:** Menampung masukan, laporan bug, atau kritik dari siswa lewat aplikasi Mobile.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID masukan. |
| `user_id` | `int` (FK) | ID siswa pengirim. |
| `topic` | `enum(...)` | Kategori masukan (`materi`, `tryout`, `progress`, `kesalahan`, `lainnya`). |
| `message` | `text` | Isi pesan masukan siswa. |
| `created_at` | `timestamp` | Waktu dikirim. |

---

## 3. Kelompok B — Konten Belajar: Materi, Video & Flashcard (3 Tabel)

### 6. `materials`
**Fungsi:** Menyimpan modul materi belajar per subtes UTBK (bisa berupa artikel teks langsung, tautan PDF/dokumen, atau keduanya) beserta alur persetujuan konten dari Mentor ke Admin.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID modul materi. |
| `subject` | `varchar(100)` | Nama subtes/mata pelajaran (misal `Penalaran Umum`). |
| `title` | `varchar(255)` | Judul modul materi. |
| `description` | `text` (NULL) | Ringkasan singkat yang muncul di kartu daftar materi. |
| `content` | `longtext` (NULL) | Isi lengkap modul materi (mendukung teks panjang terstruktur). |
| `content_url` | `varchar(500)` (NULL) | Link file PDF/Cloudinary atau tautan eksternal opsional. |
| `image_url` | `varchar(255)` (NULL) | URL gambar cover materi. |
| `estimated_minutes` | `int` | Perkiraan waktu baca (menit). |
| `sort_order` | `int` | Urutan tampil materi dalam satu subtes. |
| `status` | `enum('draft','pending_review','approved','published')` | Alur publikasi konten (draft → ajukan review → disetujui → terbit). |
| `is_published` | `tinyint(1)` | `1` jika sudah terbit dan boleh dilihat siswa di Mobile. |
| `author_id` | `int` (NULL, FK) | ID Admin atau Mentor pembuat materi. |
| `review_note` | `text` (NULL) | Catatan revisi/penolakan dari Admin jika ditolak. |
| `reviewed_at` | `timestamp` (NULL) | Waktu peninjauan Admin. |
| `created_at`, `updated_at` | `timestamp` | Waktu dibuat & diubah. |

### 7. `videos`
**Fungsi:** Menyimpan daftar video pembelajaran (link YouTube, sosmed, atau video langsung) yang ditampilkan di menu Video Materi Mobile.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID video. |
| `subject` | `varchar(100)` | Subtes terkait. |
| `title` | `varchar(255)` | Judul video. |
| `url` | `varchar(255)` | Link video asli (diubah backend menjadi `embed_url`, `player_url`, dan `thumbnail_url` saat dikirim ke Mobile). |
| `duration_minutes` | `int` | Durasi video dalam menit. |
| `sort_order` | `int` | Urutan tampil video. |
| `is_published` | `tinyint(1)` | `1` = tampil untuk siswa, `0` = disembunyikan. |

### 8. `flashcards`
**Fungsi:** Menyimpan kartu belajar cepat (*front* = pertanyaan/istilah, *back* = jawaban/penjelasan) yang dikelola Admin.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID flashcard. |
| `subject` | `varchar(100)` | Subtes terkait. |
| `front` | `text` | Teks sisi depan kartu (pertanyaan/konsep). |
| `back` | `text` | Teks sisi belakang kartu (jawaban/rumus). |
| `sort_order` | `int` | Urutan tampil kartu. |
| `is_published` | `tinyint(1)` | `1` = tampil di Mobile. |
| `status` | `enum('draft','published')` | Status publikasi kartu. |
| `author_id` | `int` (NULL, FK) | Pembuat kartu. |
| `created_at`, `updated_at` | `timestamp` | Waktu dibuat & diubah. |

---

## 4. Kelompok C — Paket Tryout, Subtes, Bank Soal & Hasil Ujian (7 Tabel)

### 9. `tryouts`
**Fungsi:** Menyimpan paket ujian Tryout UTBK beserta status alur penerbitannya.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID paket tryout. |
| `title` | `varchar(150)` | Nama paket (misal `Tryout UTBK Simulasi #01 (160 Soal, 7 Subtes)`). |
| `description` | `text` (NULL) | Deskripsi paket tryout. |
| `duration_minutes` | `int` | Total waktu pengerjaan (menit). |
| `is_published` | `tinyint(1)` | `1` = tampil dan bisa dikerjakan siswa. |
| `status` | `enum('draft','review','approved','published','rejected')` | Status workflow approval Admin/Mentor. |
| `review_note` | `text` (NULL) | Catatan peninjauan/alasan penolakan dari Admin. |
| `author_id` | `int` (NULL, FK) | Pembuat paket tryout. |
| `withdrawal_requested` | `tinyint(1)` | Penanda jika mentor mengajukan penarikan paket. |
| `withdrawal_reason` | `text` (NULL) | Alasan penarikan paket. |
| `created_at`, `updated_at` | `timestamp` | Waktu dibuat & diubah. |

### 10. `tryout_subtests`
**Fungsi:** Memecah satu paket tryout menjadi beberapa subtes (misal 7 subtes UTBK), masing-masing dengan timer & urutan tersendiri.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID subtes dalam paket tryout. |
| `tryout_id` | `int` (FK) | Merujuk ke `tryouts.id`. |
| `name` | `varchar(100)` | Nama subtes (misal `Penalaran Umum`, `Penalaran Matematika`). |
| `question_count` | `int` | Rencana jumlah soal di subtes tersebut. |
| `duration_minutes` | `decimal(6,1)` | Durasi timer subtes (mendukung desimal seperti `42.5` menit). |
| `sort_order` | `int` | Urutan pengerjaan subtes (`1..7`). |
| `created_at`, `updated_at` | `timestamp` | Waktu dibuat & diubah. |

### 11. `questions`
**Fungsi:** Menyimpan **seluruh soal** (baik soal di dalam Tryout maupun soal Bank Soal Latihan). Mendukung tipe Pilihan Ganda dan Isian Singkat.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID soal. |
| `tryout_id` | `int` (NULL, FK) | Jika terisi → soal milik paket tryout tsb. Jika `NULL` → soal masuk **Bank Soal / Latihan Mandiri**. |
| `subtest_id` | `int` (NULL, FK) | Mengaitkan soal ke subtes tertentu di `tryout_subtests.id`. |
| `subject` | `varchar(100)` | Nama subtes atau nama paket latihan (digunakan juga untuk filter & pemetaan subtes). |
| `question_type` | `enum('multiple_choice','short_answer')` | Jenis soal: pilihan ganda (`A–E`) atau isian singkat. |
| `question_text` | `text` | Teks pertanyaan soal. |
| `option_a` .. `option_e` | `text` (NULL) | Teks opsi jawaban A sampai E (`option_e` opsional). |
| `correct_option` | `char(1)` (NULL) | Kunci jawaban pilihan ganda (`A`–`E`). |
| `short_answers` | `json` (NULL) | Daftar variasi kunci jawaban benar untuk soal isian singkat (misal `["25", "dua puluh lima"]`). |
| `difficulty` | `enum('mudah','sedang','sulit')` | Tingkat kesulitan soal. |
| `explanation` | `text` (NULL) | Pembahasan soal. |
| `image_url` | `varchar(255)` (NULL) | URL gambar pendukung soal (dari Cloudinary). |
| `sort_order` | `int` | Nomor urut soal di dalam subtes/bank soal. |
| `status` | `enum('draft','review','approved','published','rejected')` | Status persetujuan soal (`published` baru tampil ke siswa). |
| `review_note` | `text` (NULL) | Catatan penolakan/revisi dari Admin. |
| `author_id` | `int` (NULL, FK) | Pembuat soal. |
| `created_at`, `updated_at` | `timestamp` | Waktu dibuat & diubah. |

### 12. `tryout_registrations`
**Fungsi:** Mencatat daftar tryout yang sudah didaftarkan siswa (untuk fitur **"Tryout Saya"**) beserta target PTN yang dipilih saat mendaftar.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID pendaftaran. |
| `user_id` | `int` (FK) | ID siswa yang mendaftar. |
| `tryout_id` | `int` (FK) | ID tryout yang didaftarkan. *(Unik per pasangan `user_id + tryout_id`)*. |
| `target_program_id` | `int` (NULL) | ID program studi target (`ptn_programs.id`) yang dipilih saat daftar tryout. |
| `registered_at` | `timestamp` | Waktu pendaftaran. |

### 13. `tryout_attempts`
**Fungsi:** Mencatat setiap sesi pengerjaan tryout yang sudah diselesaikan (disubmit) oleh siswa beserta skor akhirnya.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID attempt (riwayat pengerjaan). |
| `user_id` | `int` (FK) | ID siswa yang mengerjakan. |
| `tryout_id` | `int` (FK) | ID tryout yang dikerjakan. |
| `target_program_id` | `int` (NULL) | ID target PTN & jurusan (`ptn_programs.id`) yang terikat pada attempt ini untuk analisis AI. |
| `correct_count` | `int` | Jumlah total soal yang dijawab benar. |
| `total_questions` | `int` | Jumlah total soal dalam tryout. |
| `score` | `decimal(6,2)` | Skor total skala UTBK (`0–1000`), merupakan rata-rata nilai seluruh subtes. |
| `submitted_at` | `timestamp` | Waktu siswa menekan submit selesai. |

### 14. `tryout_attempt_subtests`
**Fungsi:** Menyimpan rincian nilai skala `0–1000` untuk **masing-masing subtes** dalam satu `attempt`.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID rincian nilai subtes. |
| `attempt_id` | `int` (FK) | Terhubung ke `tryout_attempts.id`. |
| `subtest_id` | `int` (FK) | Terhubung ke `tryout_subtests.id`. |
| `total_questions` | `int` | Jumlah soal di subtes ini. |
| `correct_count` | `int` | Jumlah jawaban benar di subtes ini. |
| `score` | `decimal(6,2)` | Nilai subtes skala `0–1000` (`(correct_count / total_questions) * 1000`). |

### 15. `attempt_answers`
**Fungsi:** Menyimpan jawaban per butir soal yang dipilih siswa pada sebuah `attempt` (dipakai untuk halaman Pembahasan / Cek Soal).
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID baris jawaban. |
| `attempt_id` | `int` (FK) | Merujuk ke `tryout_attempts.id`. |
| `question_id` | `int` (FK) | Merujuk ke `questions.id`. |
| `selected_option` | `char(1)` (NULL) | Pilihan huruf (`A`–`E`) yang dipilih siswa (untuk PG). |
| `answer_text` | `varchar(255)` (NULL) | Teks jawaban yang diketik siswa (untuk Isian Singkat). |
| `is_correct` | `tinyint(1)` | `1` jika benar, `0` jika salah/kosong. |

---

## 5. Kelompok D — Pengawasan Ujian / Proctoring (2 Tabel)

### 16. `tryout_proctor_sessions`
**Fungsi:** Mencatat sesi pengawasan selama siswa mengerjakan tryout (verifikasi biometrik di HP & jumlah pelanggaran).
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID sesi pengawasan. |
| `user_id` | `int` (FK) | ID siswa yang diawasi. |
| `tryout_id` | `int` (FK) | ID tryout yang sedang dikerjakan. |
| `attempt_id` | `int` (NULL, FK) | Diisi saat tryout selesai disubmit (`tryout_attempts.id`). |
| `biometric_verified` | `tinyint(1)` | `1` jika verifikasi wajah/sidik jari di HP berhasil sebelum mulai. |
| `flag_count` | `int` | Total kejadian mencurigakan selama sesi berlangsung. |
| `started_at`, `ended_at` | `timestamp` | Waktu sesi dimulai dan ditutup. |

### 17. `tryout_proctor_events`
**Fungsi:** Log detail setiap pelanggaran atau foto bukti kamera selama sesi pengawasan berlangsung.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID kejadian. |
| `session_id` | `int` (FK) | Merujuk ke `tryout_proctor_sessions.id`. |
| `event_type` | `enum(...)` | Jenis kejadian (`face_missing`, `multiple_faces`, `face_turned_away`, `app_background`, `biometric_failed`, `camera_denied`, `snapshot`, `other`). |
| `detail` | `varchar(255)` (NULL) | Keterangan tambahan kejadian. |
| `image_url` | `varchar(500)` (NULL) | URL foto bukti kamera dari Cloudinary (khusus tipe `snapshot`). |
| `occurred_at` | `timestamp` | Waktu kejadian terekam. |

---

## 6. Kelompok E — Progres Belajar, Latihan & Streak (4 Tabel)

### 18. `practice_answers`
**Fungsi:** Mencatat riwayat jawaban latihan soal mandiri (di luar tryout) untuk perhitungan akurasi, poin ranking, dan misi harian.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID jawaban latihan. |
| `user_id` | `int` (FK) | ID siswa. |
| `question_id` | `int` (FK) | ID soal yang dijawab. |
| `selected_option` | `char(1)` (NULL) | Pilihan jawaban PG. |
| `answer_text` | `varchar(255)` (NULL) | Teks jawaban isian singkat. |
| `is_correct` | `tinyint(1)` | `1` jika benar, `0` jika salah. |
| `answered_date` | `date` | Tanggal pengerjaan (WIB) untuk hitung target 10 soal/hari. |

### 19. `user_material_progress`
**Fungsi:** Mencatat modul materi mana saja yang sudah ditandai **"Selesai"** oleh masing-masing siswa.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID progres. |
| `user_id` | `int` (FK) | ID siswa. |
| `material_id` | `int` (FK) | ID materi (`materials.id`). |
| `completed_at` | `timestamp` | Waktu materi diselesaikan. |

### 20. `user_video_views`
**Fungsi:** Mencatat video yang sudah ditonton siswa per tanggal (WIB) agar misi harian *"Tonton 3 Video Materi"* tidak terhitung dobel untuk video yang sama di hari yang sama.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `user_id` | `int` (PK, FK) | ID siswa. |
| `video_id` | `int` (PK, FK) | ID video (`videos.id`). |
| `watched_date` | `date` (PK) | Tanggal menonton (WIB). *(Gabungan 3 kolom ini menjadi Primary Key).* |

### 21. `user_activity_days`
**Fungsi:** Kalender aktivitas belajar harian (WIB) untuk menghitung **Streak Hari Belajar** berturut-turut di Home & Progress.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `user_id` | `int` (PK, FK) | ID siswa. |
| `activity_date` | `date` (PK) | Tanggal siswa aktif belajar (menyelesaikan materi, video, latihan, atau tryout). |

---

## 7. Kelompok F — Target PTN & Fitur AI Gemini (5 Tabel)

### 22. `ptn_programs`
**Fungsi:** Bank data referensi program studi PTN & passing grade SNBT (saat ini berisi **516 program studi** dari **19 PTN** hasil import `data/ptn_programs.csv`).
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID program studi. |
| `university` | `varchar(150)` | Nama universitas (misal `Universitas Indonesia`). |
| `program_name` | `varchar(150)` | Nama jurusan/prodi (misal `Ilmu Komputer`). |
| `degree` | `enum('S1','D3','D4')` | Jenjang pendidikan. |
| `path` | `varchar(30)` | Jalur masuk (misal `SNBT`). |
| `year` | `smallint` | Tahun acuan data skor. |
| `score_min`, `score_avg`, `score_max` | `decimal(6,2)` | Skor minimal, rata-rata, dan maksimal penerimaan untuk kalkulasi peluang lulus. |
| `pct_choice1` .. `pct_choice4` | `decimal(5,2)` (NULL) | Persentase sebaran pilihan 1–4 (opsional). |
| `applicants`, `capacity` | `int` (NULL) | Jumlah peminat & daya tampung (opsional). |
| `source` | `varchar(255)` | Keterangan sumber data laporan. |
| `source_type` | `enum('resmi','komunitas','dummy')` | Klasifikasi sumber data. |
| `created_at` | `timestamp` | Waktu data masuk. |

### 23. `user_targets`
**Fungsi:** Menyimpan daftar target jurusan PTN pilihan siswa (maksimal 3 pilihan).
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID baris target. |
| `user_id` | `int` (FK) | ID siswa. |
| `program_id` | `int` (FK) | Merujuk ke `ptn_programs.id`. |
| `created_at` | `timestamp` | Waktu target ditambahkan. |

### 24. `ptn_estimates`
**Fungsi:** Menyimpan **hasil prediksi AI peluang lolos PTN** (cache permanen per `attempt_id` agar saat membuka Detail/Riwayat Tryout tidak memanggil ulang API Gemini).
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID hasil estimasi. |
| `user_id` | `int` (FK) | ID siswa. |
| `attempt_id` | `int` (UNIQUE, NULL, FK) | Terikat ke `tryout_attempts.id` sehingga 1 attempt maksimal hanya memanggil AI 1 kali. |
| `output_json` | `json` | Hasil lengkap prediksi (skor yang dianalisis, status 4 kategori per prodi, penjelasan, strategi, penutup). |
| `provider` | `varchar(30)` | Penyedia AI (`gemini` atau `mock`). |
| `model` | `varchar(80)` | Nama model AI yang dipakai (misal `gemini-3.5-flash-lite`). |
| `created_at` | `timestamp` | Waktu prediksi dibuat. |

### 25. `ai_insights`
**Fungsi:** Menyimpan hasil saran belajar personal AI (*Study Insight*) berdasarkan performa subtes siswa.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID insight. |
| `user_id` | `int` (FK) | ID siswa. |
| `output_json` | `json` | Hasil rekomendasi belajar terstruktur dari AI. |
| `provider`, `model` | `varchar` | Penyedia & nama model AI. |
| `created_at` | `timestamp` | Waktu dibuat. |

### 26. `ai_audit_logs`
**Fungsi:** Catatan audit setiap pemanggilan AI (sukses, error provider, atau ditolak validator) untuk pemantauan kualitas & batas pemakaian harian.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID log AI. |
| `user_id` | `int` (NULL, FK) | ID user pemanggil AI. |
| `feature` | `varchar(40)` | Nama fitur (`ptn_estimate` atau `study_insight`). |
| `status` | `enum('success','invalid_output','provider_error')` | Status hasil panggilan AI. |
| `detail` | `varchar(300)` (NULL) | Catatan detail (misal attempt ke berapa atau pesan error). |
| `created_at` | `timestamp` | Waktu kejadian. |

---

## 8. Kelompok G — Mentor, Jadwal, Pembayaran, Notifikasi & Admin (9 Tabel)

### 27. `mentors`
**Fungsi:** Profil akademik Mentor yang tampil di halaman Daftar Mentor (Admin Web) & katalog Mentor, terhubung ke akun login di `users`.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID profil mentor. |
| `user_id` | `int` (UNIQUE, NULL, FK) | Akun login mentor di `users.id`. |
| `name` | `varchar(100)` | Nama lengkap mentor. |
| `photo_url` | `varchar(255)` (NULL) | Foto mentor (Cloudinary). |
| `university`, `major` | `varchar(100)` (NULL) | Latar belakang kampus & jurusan mentor. |
| `bio` | `text` (NULL) | Biografi & kredensial mentor. |
| `subjects` | `varchar(255)` (NULL) | Spesialisasi subtes yang diampu. |
| `group_url` | `varchar(255)` (NULL) | Tautan grup belajar (opsional). |
| `is_featured`, `is_active` | `tinyint(1)` | Penanda mentor unggulan & status aktif. |
| `rating` | `decimal(3,2)` | Rating pengajaran. |
| `status` | `enum('Aktif','Menunggu Verifikasi','Cuti','Nonaktif')` | Status keaktifan mentor di panel Admin. |
| `permissions` | `json` (NULL) | Hak akses granular mentor (`canCreateMaterials`, `canCreateQuestions`, `canCreateTryouts`, `canDirectPublish`). |
| `availability_notes` | `text` (NULL) | Catatan ketersediaan jadwal mengajar. |
| `created_at` | `timestamp` | Tanggal bergabung. |

### 28. `mentor_sessions`
**Fungsi:** Tabel sesi live mentoring per mentor (disiapkan untuk jadwal sesi live khusus mentor).
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID sesi. |
| `mentor_id` | `int` (FK) | Merujuk ke `mentors.id`. |
| `title` | `varchar(150)` | Judul sesi live. |
| `starts_at` | `datetime` | Waktu mulai. |
| `duration_minutes` | `int` | Durasi sesi (menit). |
| `meeting_url` | `varchar(255)` (NULL) | Link Zoom / Google Meet. |
| `is_active` | `tinyint(1)` | Status aktif sesi. |
| `created_at` | `timestamp` | Waktu dibuat. |

### 29. `schedules`
**Fungsi:** Jadwal kegiatan utama (Simulasi Tryout, Kelas Akademik, Sesi Mentoring, Briefing Mentor) yang dibuat Admin Web dan tampil di Home Mobile & Panel Mentor.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID jadwal. |
| `type` | `varchar(50)` | Kategori jadwal (`Sesi Mentoring`, `Kelas Akademik`, `Briefing Mentor`, `Simulasi Tryout`, dll.). |
| `title` | `varchar(150)` | Judul kegiatan. |
| `mentor_id` | `int` (NULL, FK) | Mentor penanggung jawab (`mentors.id`). |
| `platform` | `varchar(30)` (NULL) | Platform (Zoom / Google Meet / Offline). |
| `meet_url` | `varchar(255)` (NULL) | Link pertemuan online. |
| `status` | `enum('Terjadwal','Berlangsung','Selesai','Dibatalkan')` | Status pelaksanaan jadwal. |
| `student_ids` | `json` (NULL) | Daftar ID siswa peserta (opsional). |
| `notes` | `text` (NULL) | Catatan tambahan jadwal. |
| `managed_by_admin` | `tinyint(1)` | Penanda jadwal dikelola Admin. |
| `starts_at`, `ends_at` | `datetime` | Waktu mulai & selesai jadwal. |
| `is_active` | `tinyint(1)` | `1` = aktif tampil. |
| `created_at`, `updated_at` | `timestamp` | Waktu dibuat & diubah. |

### 30. `schedule_reminders`
**Fungsi:** Pengunci (*lock*) agar cron job pengingat jadwal FCM tidak mengirim notifikasi pengingat yang sama lebih dari satu kali.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `schedule_id` | `int` (PK, FK) | ID jadwal yang sudah dikirim pengingatnya. |
| `recipients` | `int` | Jumlah perangkat yang dikirimi notifikasi. |
| `sent_at` | `timestamp` | Waktu notifikasi pengingat dikirim. |

### 31. `device_tokens`
**Fungsi:** Menyimpan token perangkat (FCM Token) milik siswa untuk pengiriman push notification ke Android/iOS/Web.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID baris token. |
| `user_id` | `int` (FK) | Pemilik perangkat (`users.id`). |
| `token` | `varchar(512)` (UNIQUE) | Token unik Firebase Cloud Messaging. |
| `platform` | `enum('android','ios','web')` | Jenis perangkat. |
| `created_at`, `updated_at` | `timestamp` | Waktu pendaftaran & pembaruan token. |

### 32. `subscription_orders`
**Fungsi:** Mencatat seluruh transaksi pembelian paket Premium (Midtrans Snap / Simulasi) agar idempoten, aman dari double-charge, dan terlacak statusnya.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID pesanan (dikirim ke Midtrans dengan format `SAL-<id>`). |
| `user_id` | `int` (FK) | ID siswa pembeli. |
| `idempotency_key` | `varchar(100)` (NULL) | Kunci unik dari frontend untuk mencegah order dobel jika tombol diklik 2x. |
| `request_hash` | `char(64)` (NULL) | Hash SHA-256 dari parameter checkout untuk validasi idempotency key. |
| `plan_name` | `varchar(100)` | Nama paket (misal `Sahabat Premium 3 Bulan`). |
| `duration_months` | `int` | Lama langganan (1, 3, atau 6 bulan). |
| `amount` | `int` | Nominal harga (Rupiah). |
| `payment_method` | `varchar(30)` | Metode bayar (`qris` atau `kartu_debit_kredit`). |
| `status` | `enum('pending','paid','failed')` | Status transaksi (`pending` → menunggu bayar; `paid` → lunas; `failed` → gagal/kedaluwarsa). |
| `snap_token` | `varchar(100)` (NULL) | Token transaksi dari Midtrans Snap. |
| `payment_url` | `varchar(255)` (NULL) | URL halaman bayar Midtrans yang dibuka di WebView Mobile. |
| `paid_at` | `datetime` (NULL) | Waktu pembayaran lunas. |
| `created_at` | `timestamp` | Waktu order dibuat. |

### 33. `testimonials`
**Fungsi:** Menyimpan testimoni alumni yang ditampilkan di halaman Home aplikasi Mobile.
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID testimoni. |
| `name` | `varchar(100)` | Nama alumni. |
| `university` | `varchar(150)` (NULL) | Kampus tujuan yang berhasil ditembus. |
| `message` | `text` (NULL) | Isi testimoni. |
| `is_published` | `tinyint(1)` | `1` = tampil di Home Mobile. |
| `sort_order` | `int` | Urutan tampil. |

### 34. `audit_logs`
**Fungsi:** Catatan jejak aktivitas Admin & Mentor di Web Dashboard (siapa menambah, mengubah, menerbitkan, atau menghapus data apa).
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `id` | `int` (PK) | ID log. |
| `actor_role` | `enum('ADMIN','MENTOR')` | Peran pelaku aksi. |
| `actor_name` | `varchar(255)` | Nama pelaku aksi. |
| `action` | `varchar(100)` | Nama aksi (misal `CREATE_QUESTION`, `PUBLISH_TRYOUT`). |
| `target_type` | `enum('STUDENT','MENTOR','MATERIAL','QUESTION','TRYOUT','SCHEDULE','SETTINGS')` | Jenis entitas yang diubah. |
| `target_id` | `varchar(50)` | ID entitas yang diubah. |
| `target_title` | `varchar(255)` (NULL) | Judul/nama entitas agar mudah dibaca manusia. |
| `details` | `text` (NULL) | Rincian perubahan. |
| `created_at` | `timestamp` | Waktu aksi terjadi. |

### 35. `admin_settings`
**Fungsi:** Menyimpan konfigurasi global platform yang diatur dari menu Pengaturan Admin Web (format key–value).
| Kolom | Tipe | Fungsi / Penjelasan |
|---|---|---|
| `key` | `varchar(100)` (PK) | Nama kunci pengaturan (misal `platform_name`, `academic_year`, `allow_student_registration`). |
| `value` | `text` (NULL) | Nilai pengaturan. |
| `updated_at` | `timestamp` | Waktu terakhir diubah. |

---

## 9. Ringkasan Alur Penting Antar Tabel (Untuk Presentasi / Pemahaman)

1. **Alur Registrasi & Login:**
   - Daftar di Mobile → membuat 1 baris di `users` (`role = 'student'`) + 1 baris di `user_profiles` dalam 1 transaksi database.
2. **Alur Konten Admin/Mentor → Mobile:**
   - Admin/Mentor membuat data di `materials`, `questions`, `tryouts`, `flashcards`, `videos`. Mobile hanya membaca baris yang `is_published = 1` / `status = 'published'`.
3. **Alur Tryout & Prediksi AI:**
   - Daftar tryout (`tryout_registrations`) → Kerjakan & Submit → menyimpan skor di `tryout_attempts`, skor per subtes di `tryout_attempt_subtests`, jawaban per soal di `attempt_answers` → backend memanggil Gemini 1x dan menyimpan hasilnya di `ptn_estimates` (terikat `attempt_id`) agar tidak generate ulang.
4. **Alur Pembayaran Midtrans:**
   - Checkout → buat baris `pending` di `subscription_orders` + simpan `payment_url` Midtrans → setelah bayar (via webhook atau `/verify`), `subscription_orders.status` berubah menjadi `paid` dan `users.is_premium` otomatis menjadi `1` beserta tanggal `premium_until`.
