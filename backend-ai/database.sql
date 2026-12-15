-- =============================================================================
-- DATABASE SAHABAT ALFARY  (skema lengkap, versi 25 November 2026)
-- Platform bimbingan belajar persiapan PTN: backend Express + MySQL 8
-- =============================================================================
--
-- ISI FILE (33 tabel, urutannya sudah benar: tabel induk dibuat lebih dulu)
--
--   A. Akun & profil ........ users, user_profiles, user_activity_days, user_notification_settings
--   B. Materi & video ....... materials, user_material_progress, videos, user_video_views
--   C. Tryout & latihan ..... tryouts, questions, tryout_subtests, tryout_attempts,
--                             attempt_answers, practice_answers
--   D. Mentor & jadwal ...... mentors, mentor_sessions, schedules
--   E. Konten home .......... testimonials
--   F. AI & PTN ............. ai_insights, ai_audit_logs, ptn_programs, user_targets, ptn_estimates
--   G. Lain-lain ............ feedback, subscription_orders, password_resets
--   H. Web admin ............ admin_settings, audit_logs
--   I. Pengawasan tryout .... tryout_proctor_sessions, tryout_proctor_events
--   J. Notifikasi ........... device_tokens, schedule_reminders
--   Data contoh (seed) ...... bagian paling bawah, hanya untuk database KOSONG
--
-- CARA PAKAI
--   * Database KOSONG (baru) ... tempel/jalankan seluruh file ini.
--       - Di Railway: pilih database `railway` di HeidiSQL, File > Load SQL file, tekan F9.
--       - Di komputer lokal: lihat 2 baris CREATE DATABASE / USE di bawah (hapus tanda -- bila perlu).
--   * Database yang SUDAH BERISI DATA (misalnya Railway sekarang) ... JANGAN jalankan file ini penuh.
--       Seluruh perubahan sudah ada di database kamu. Perubahan baru cukup lewat file di
--       database/migrations/ (satu file satu perubahan, tidak menghapus data).
--   * File ini TIDAK memakai DROP DATABASE, jadi tidak akan menghapus apa pun.
--     Semua tabel memakai CREATE TABLE IF NOT EXISTS (aman bila sebagian tabel sudah ada).
--
-- RIWAYAT SINGKAT (asal tiap bagian, supaya mudah dilacak)
--   awal ................... tabel dasar dari database.sql lama
--   migrasi 001 ............ materials: alur review + link materi; mentors.user_id
--   migrasi 002 ............ users.premium_until
--   migrasi 003 ............ user_profiles.nickname
--   migrasi 004 ............ password_resets
--   migrasi 005 (fix8) ..... web admin: tryout_subtests, admin_settings, audit_logs,
--                            kolom baru di mentors, questions, tryouts, schedules
--   migrasi 006 ............ subscription_orders.snap_token, payment_url (Midtrans)
--   migrasi 007 (fix13) .... pengawasan tryout + notifikasi (4 tabel)
--
-- Urutan kolom di tabel boleh berbeda dengan database yang sudah jalan; kode memakai NAMA kolom,
-- bukan urutan, jadi tidak berpengaruh.
-- =============================================================================

-- (Hanya untuk komputer lokal yang belum punya database. Hapus tanda "-- " di dua baris ini.)
-- CREATE DATABASE IF NOT EXISTS sahabat_alfary CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE sahabat_alfary;


-- =============================================================================
-- A. AKUN & PROFIL
-- =============================================================================

-- 1. users: akun login (siswa, mentor, admin)
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('student', 'mentor', 'admin') NOT NULL DEFAULT 'student',
  status        VARCHAR(50)  NOT NULL DEFAULT 'active',
  is_premium    TINYINT(1)   NOT NULL DEFAULT 0,
  premium_until DATETIME     NULL,                 -- batas akhir premium (diisi saat pembayaran berhasil)
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_email (email),
  INDEX idx_role  (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. user_profiles: profil, satu baris per akun
CREATE TABLE IF NOT EXISTS user_profiles (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT          NOT NULL UNIQUE,
  full_name       VARCHAR(255) NOT NULL,
  nickname        VARCHAR(50)  NULL,
  phone_number    VARCHAR(20)  NULL,
  profile_picture VARCHAR(255) NULL,               -- URL foto (Cloudinary)
  date_of_birth   DATE         NULL,
  major           VARCHAR(100) NULL,
  university      VARCHAR(150) NULL,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_user_id (user_id),
  INDEX idx_major   (major),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. user_activity_days: satu baris per hari aktif (untuk streak)
CREATE TABLE IF NOT EXISTS user_activity_days (
  user_id       INT  NOT NULL,
  activity_date DATE NOT NULL,

  PRIMARY KEY (user_id, activity_date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3b. user_streak_restores: riwayat pemulihan streak (maks 3x per bulan)
CREATE TABLE IF NOT EXISTS user_streak_restores (
  id                   INT AUTO_INCREMENT PRIMARY KEY,
  user_id              INT         NOT NULL,
  month_key            CHAR(7)     NOT NULL,
  restored_dates       JSON        NOT NULL,
  restored_streak_days INT         NOT NULL DEFAULT 0,
  created_at           TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_usr_user_month (user_id, month_key),
  CONSTRAINT fk_usr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3c. streak_reminder_logs: pengunci notifikasi pengingat streak (6h, 3h, 1h sebelum ganti hari WIB)
CREATE TABLE IF NOT EXISTS streak_reminder_logs (
  user_id       INT                   NOT NULL,
  reminder_date DATE                  NOT NULL,
  window_key    ENUM('6h','3h','1h')  NOT NULL,
  sent_at       TIMESTAMP             NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (user_id, reminder_date, window_key),
  CONSTRAINT fk_srl_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. user_notification_settings: pilihan notifikasi per siswa
--    reminder = pengingat tryout (bawaan mati), online_class = kelas live (bawaan hidup)
CREATE TABLE IF NOT EXISTS user_notification_settings (
  user_id      INT        NOT NULL PRIMARY KEY,
  info         TINYINT(1) NOT NULL DEFAULT 1,
  reminder     TINYINT(1) NOT NULL DEFAULT 0,
  promo        TINYINT(1) NOT NULL DEFAULT 1,
  online_class TINYINT(1) NOT NULL DEFAULT 1,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- B. MATERI & VIDEO
-- =============================================================================

-- 5. materials: materi per subtes. Alur review: draft -> pending_review -> approved -> published
CREATE TABLE IF NOT EXISTS materials (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  subject           VARCHAR(100) NOT NULL,
  title             VARCHAR(255) NOT NULL,
  description       TEXT         NULL,
  content           LONGTEXT     NULL,             -- isi materi yang ditulis langsung (opsional bila ada content_url)
  image_url         VARCHAR(255) NULL,
  estimated_minutes INT          NULL DEFAULT 0,
  sort_order        INT          NOT NULL DEFAULT 0,
  is_published      TINYINT(1)   NOT NULL DEFAULT 1,
  content_url       VARCHAR(500) NULL,             -- link/berkas materi (YouTube, Drive, Cloudinary)
  status            ENUM('draft','pending_review','approved','published') NOT NULL DEFAULT 'published',
  author_id         INT          NULL,             -- mentor penulis (users.id)
  review_note       TEXT         NULL,             -- catatan saat ditolak
  reviewed_at       TIMESTAMP    NULL,
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_subject    (subject),
  INDEX idx_sort_order (sort_order),
  CONSTRAINT fk_materials_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. user_material_progress: materi yang sudah diselesaikan siswa
CREATE TABLE IF NOT EXISTS user_material_progress (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT       NOT NULL,
  material_id  INT       NOT NULL,
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_user_material (user_id, material_id),
  INDEX idx_user_id     (user_id),
  INDEX idx_material_id (material_id),
  FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE CASCADE,
  FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. videos: video pembelajaran
CREATE TABLE IF NOT EXISTS videos (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  subject          VARCHAR(100) NOT NULL,
  title            VARCHAR(255) NOT NULL,
  url              VARCHAR(255) NULL,
  duration_minutes INT          NULL DEFAULT 0,
  sort_order       INT          NOT NULL DEFAULT 0,
  is_published     TINYINT(1)   NOT NULL DEFAULT 0,

  INDEX idx_subject (subject)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. user_video_views: video yang ditonton siswa per hari (kunci 3 kolom mencegah hitung dobel)
CREATE TABLE IF NOT EXISTS user_video_views (
  user_id      INT  NOT NULL,
  video_id     INT  NOT NULL,
  watched_date DATE NOT NULL,

  PRIMARY KEY (user_id, video_id, watched_date),
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- C. TRYOUT & LATIHAN
-- =============================================================================

-- 9. tryouts: paket tryout.
--    is_published dibaca aplikasi mobile; status dipakai web admin. Keduanya berjalan berdampingan:
--    status = 'published'  <=>  is_published = 1
CREATE TABLE IF NOT EXISTS tryouts (
  id                   INT AUTO_INCREMENT PRIMARY KEY,
  title                VARCHAR(150) NOT NULL,
  description          TEXT         NULL,
  duration_minutes     INT          NULL DEFAULT 0,
  is_published         TINYINT(1)   NOT NULL DEFAULT 0,
  status               ENUM('draft','review','approved','published','rejected') NOT NULL DEFAULT 'draft',
  review_note          TEXT         NULL,
  author_id            INT          NULL,
  withdrawal_requested TINYINT(1)   NOT NULL DEFAULT 0,   -- mentor meminta tryout ditarik
  withdrawal_reason    TEXT         NULL,
  created_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_published (is_published),
  CONSTRAINT fk_tryout_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. questions: soal. tryout_id terisi = soal milik tryout; NULL = soal bebas untuk latihan.
--     question_type: pilihan ganda (A-D, E opsional) atau isian singkat (short_answers).
--     option_a-d dan correct_option boleh NULL hanya untuk isian singkat (dijaga validasi backend).
CREATE TABLE IF NOT EXISTS questions (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  tryout_id      INT          NULL,
  subtest_id     INT          NULL COMMENT 'subtes tempat soal ini dikerjakan',
  subject        VARCHAR(100) NOT NULL,
  question_type  ENUM('multiple_choice','short_answer') NOT NULL DEFAULT 'multiple_choice',
  question_text  TEXT         NOT NULL,
  option_a       TEXT         NULL,
  option_b       TEXT         NULL,
  option_c       TEXT         NULL,
  option_d       TEXT         NULL,
  option_e       TEXT         NULL,
  correct_option CHAR(1)      NULL COMMENT 'A-E untuk pilihan ganda; NULL untuk isian singkat',
  short_answers  JSON         NULL COMMENT 'daftar jawaban yang diterima (isian singkat)',
  difficulty     ENUM('mudah','sedang','sulit') NOT NULL DEFAULT 'sedang',
  explanation    TEXT         NULL,
  status         ENUM('draft','review','approved','published','rejected') NOT NULL DEFAULT 'draft',
  review_note    TEXT         NULL,
  author_id      INT          NULL,
  image_url      VARCHAR(255) NULL,
  sort_order     INT          NOT NULL DEFAULT 0,
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_tryout_id (tryout_id),
  INDEX idx_question_subtest (subtest_id),
  INDEX idx_subject   (subject),
  FOREIGN KEY (tryout_id) REFERENCES tryouts(id) ON DELETE SET NULL,
  CONSTRAINT fk_question_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. tryout_subtests: rincian subtes dalam satu tryout (web admin)
CREATE TABLE IF NOT EXISTS tryout_subtests (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  tryout_id        INT          NOT NULL,
  name             VARCHAR(100) NOT NULL,
  question_count   INT          NOT NULL DEFAULT 0,
  duration_minutes DECIMAL(6,1) NOT NULL DEFAULT 0,
  sort_order       INT          NOT NULL DEFAULT 0,
  created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_sub_tryout (tryout_id),
  CONSTRAINT fk_sub_tryout FOREIGN KEY (tryout_id) REFERENCES tryouts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- (migrasi 010) soal terikat ke subtes; dibuat di sini karena tryout_subtests baru ada setelah questions
ALTER TABLE questions ADD CONSTRAINT fk_question_subtest FOREIGN KEY (subtest_id) REFERENCES tryout_subtests(id) ON DELETE SET NULL;

-- 12. tryout_attempts: setiap kali siswa selesai mengerjakan satu tryout
CREATE TABLE IF NOT EXISTS tryout_attempts (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  user_id           INT          NOT NULL,
  tryout_id         INT          NOT NULL,
  target_program_id INT          NULL,
  correct_count     INT          NOT NULL DEFAULT 0,
  total_questions   INT          NOT NULL DEFAULT 0,
  score             DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  submitted_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_user_id        (user_id),
  INDEX idx_tryout_id      (tryout_id),
  INDEX idx_target_program (target_program_id),
  INDEX idx_submitted      (submitted_at),
  FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE CASCADE,
  FOREIGN KEY (tryout_id) REFERENCES tryouts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12b. tryout_attempt_subtests: nilai per subtes (skala 0-1000), migrasi 012
CREATE TABLE IF NOT EXISTS tryout_attempt_subtests (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  attempt_id       INT          NOT NULL,
  subtest_id       INT          NOT NULL,
  total_questions  INT          NOT NULL DEFAULT 0,
  correct_count    INT          NOT NULL DEFAULT 0,
  score            DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  UNIQUE KEY uq_attempt_subtest (attempt_id, subtest_id),
  INDEX idx_tas_subtest (subtest_id),
  CONSTRAINT fk_tas_attempt FOREIGN KEY (attempt_id) REFERENCES tryout_attempts(id) ON DELETE CASCADE,
  CONSTRAINT fk_tas_subtest FOREIGN KEY (subtest_id) REFERENCES tryout_subtests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12b2. tryout_registrations: pendaftaran tryout oleh siswa ("Tryout Saya")
CREATE TABLE IF NOT EXISTS tryout_registrations (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  user_id           INT       NOT NULL,
  tryout_id         INT       NOT NULL,
  target_program_id INT       NULL,
  registered_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_tryout_reg (user_id, tryout_id),
  INDEX idx_tr_tryout (tryout_id),
  CONSTRAINT fk_tr_user   FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE CASCADE,
  CONSTRAINT fk_tr_tryout FOREIGN KEY (tryout_id) REFERENCES tryouts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12c. flashcards: kartu belajar (migrasi 011)
CREATE TABLE IF NOT EXISTS flashcards (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  subject      VARCHAR(100) NOT NULL,
  front        TEXT         NOT NULL,
  back         TEXT         NOT NULL,
  sort_order   INT          NOT NULL DEFAULT 0,
  is_published TINYINT(1)   NOT NULL DEFAULT 1,
  status       ENUM('draft','published') NOT NULL DEFAULT 'published',
  author_id    INT          NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_flashcard_subject (subject),
  CONSTRAINT fk_flashcard_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. attempt_answers: jawaban siswa untuk tiap soal dalam satu attempt
CREATE TABLE IF NOT EXISTS attempt_answers (
  id              INT        AUTO_INCREMENT PRIMARY KEY,
  attempt_id      INT        NOT NULL,
  question_id     INT        NOT NULL,
  selected_option CHAR(1)    NULL COMMENT 'NULL = tidak dijawab',
  answer_text     VARCHAR(255) NULL COMMENT 'jawaban isian singkat siswa',
  is_correct      TINYINT(1) NOT NULL DEFAULT 0,

  INDEX idx_attempt_id  (attempt_id),
  INDEX idx_question_id (question_id),
  FOREIGN KEY (attempt_id)  REFERENCES tryout_attempts(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id)       ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. practice_answers: jawaban latihan soal harian (answered_date untuk hitung soal hari ini)
CREATE TABLE IF NOT EXISTS practice_answers (
  id              INT        AUTO_INCREMENT PRIMARY KEY,
  user_id         INT        NOT NULL,
  question_id     INT        NOT NULL,
  selected_option CHAR(1)    NULL COMMENT 'NULL = tidak dijawab',
  answer_text     VARCHAR(255) NULL COMMENT 'jawaban isian singkat siswa',
  is_correct      TINYINT(1) NOT NULL DEFAULT 0,
  answered_date   DATE       NOT NULL,

  INDEX idx_user_date (user_id, answered_date),
  INDEX idx_user_id   (user_id),
  FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- D. MENTOR & JADWAL
-- =============================================================================

-- 15. mentors: profil mentor. user_id (boleh kosong) = akun login mentor
CREATE TABLE IF NOT EXISTS mentors (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  user_id            INT           NULL,
  name               VARCHAR(100)  NOT NULL,
  photo_url          VARCHAR(255)  NULL,
  university         VARCHAR(100)  NULL,
  major              VARCHAR(100)  NULL,
  bio                TEXT          NULL,
  subjects           VARCHAR(255)  NULL,
  group_url          VARCHAR(255)  NULL,             -- link grup WhatsApp/Telegram
  is_featured        TINYINT(1)    NOT NULL DEFAULT 0,
  is_active          TINYINT(1)    NOT NULL DEFAULT 1,
  rating             DECIMAL(3,2)  NOT NULL DEFAULT 0.00,
  status             ENUM('Aktif','Menunggu Verifikasi','Cuti','Nonaktif') NOT NULL DEFAULT 'Aktif',
  permissions        JSON          NULL,
  availability_notes TEXT          NULL,
  created_at         TIMESTAMP     NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_mentors_user (user_id),
  CONSTRAINT fk_mentors_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. mentor_sessions: sesi live mentor (link Zoom/Meet)
CREATE TABLE IF NOT EXISTS mentor_sessions (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  mentor_id        INT          NOT NULL,
  title            VARCHAR(150) NOT NULL,
  starts_at        DATETIME     NOT NULL,
  duration_minutes INT          NOT NULL DEFAULT 60,
  meeting_url      VARCHAR(255) NULL,
  is_active        TINYINT(1)   NOT NULL DEFAULT 1,
  created_at       TIMESTAMP    NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_session_mentor (mentor_id),
  CONSTRAINT fk_session_mentor FOREIGN KEY (mentor_id) REFERENCES mentors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. schedules: jadwal tryout / kelas (tampil di home siswa dan web admin).
--     type berupa teks bebas: 'tryout', 'live_mentoring' (nilai lama) atau label web
--     ('Sesi Mentoring', 'Kelas Akademik', 'Briefing Mentor', 'Simulasi Tryout').
CREATE TABLE IF NOT EXISTS schedules (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  type             VARCHAR(50)  NOT NULL,
  title            VARCHAR(150) NOT NULL,
  mentor_id        INT          NULL,
  platform         VARCHAR(30)  NULL,
  meet_url         VARCHAR(255) NULL,
  recording_url    VARCHAR(255) NULL,
  status           ENUM('Terjadwal','Berlangsung','Selesai','Dibatalkan') NOT NULL DEFAULT 'Terjadwal',
  student_ids      JSON         NULL,
  notes            TEXT         NULL,
  starts_at        DATETIME     NOT NULL,
  ends_at          DATETIME     NULL,
  managed_by_admin TINYINT(1)   NOT NULL DEFAULT 1,
  is_active        TINYINT(1)   NOT NULL DEFAULT 1,
  created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_starts_at (starts_at),
  INDEX idx_active    (is_active),
  CONSTRAINT fk_schedule_mentor FOREIGN KEY (mentor_id) REFERENCES mentors(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- E. KONTEN HOME
-- =============================================================================

-- 19. testimonials: testimoni alumni di halaman home
CREATE TABLE IF NOT EXISTS testimonials (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(100) NOT NULL,
  university      VARCHAR(150) NULL,
  major           VARCHAR(150) NULL,
  graduation_year SMALLINT     NULL,
  message         TEXT         NULL,
  avatar_url      VARCHAR(500) NULL,
  is_published    TINYINT(1)   NOT NULL DEFAULT 0,
  sort_order      INT          NOT NULL DEFAULT 0,

  INDEX idx_published (is_published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- F. AI & PTN
-- =============================================================================

-- 20. ai_insights: hasil insight AI per siswa (layar Progres)
CREATE TABLE IF NOT EXISTS ai_insights (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT         NOT NULL,
  output_json JSON        NOT NULL,
  provider    VARCHAR(30) NOT NULL,
  model       VARCHAR(80) NOT NULL,
  created_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_insight_user (user_id, id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. ai_audit_logs: catatan tiap pemanggilan AI (isi prompt TIDAK disimpan)
CREATE TABLE IF NOT EXISTS ai_audit_logs (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT          NULL,
  feature    VARCHAR(40)  NOT NULL,
  status     ENUM('success','invalid_output','provider_error') NOT NULL,
  detail     VARCHAR(300) NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_audit_usage (user_id, feature, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 22. ptn_programs: data skor penerimaan per program studi (bukan "passing grade" resmi).
--     Diisi lewat CSV: node scripts/import-ptn.js
CREATE TABLE IF NOT EXISTS ptn_programs (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  university   VARCHAR(150) NOT NULL,
  program_name VARCHAR(150) NOT NULL,
  degree       ENUM('S1','D3','D4') NOT NULL DEFAULT 'S1',
  path         VARCHAR(30)  NOT NULL DEFAULT 'SNBT',          -- SNBT / MANDIRI
  year         SMALLINT     NOT NULL,
  score_min    DECIMAL(6,2) NOT NULL,                         -- skor terendah yang diterima
  score_avg    DECIMAL(6,2) NOT NULL,                         -- skor rata-rata yang diterima
  score_max    DECIMAL(6,2) NOT NULL,                         -- skor tertinggi yang diterima
  pct_choice1  DECIMAL(5,2) NULL,                             -- % diterima menurut urutan pilihan
  pct_choice2  DECIMAL(5,2) NULL,
  pct_choice3  DECIMAL(5,2) NULL,
  pct_choice4  DECIMAL(5,2) NULL,
  applicants   INT          NULL,                             -- jumlah peminat (opsional)
  capacity     INT          NULL,                             -- daya tampung (opsional)
  source       VARCHAR(255) NOT NULL,                         -- sumber data (wajib)
  source_type  ENUM('resmi','komunitas','dummy') NOT NULL DEFAULT 'resmi',
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_program (university, program_name, degree, path, year),
  INDEX idx_score      (score_avg),
  INDEX idx_university (university)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 23. user_targets: program yang dipilih siswa sebagai target (maksimal 3, dicek di backend)
CREATE TABLE IF NOT EXISTS user_targets (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT       NOT NULL,
  program_id INT       NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_user_program (user_id, program_id),
  CONSTRAINT fk_target_user    FOREIGN KEY (user_id)    REFERENCES users(id)        ON DELETE CASCADE,
  CONSTRAINT fk_target_program FOREIGN KEY (program_id) REFERENCES ptn_programs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 24. ptn_estimates: hasil estimasi peluang lolos PTN dari AI (cached per attempt_id)
CREATE TABLE IF NOT EXISTS ptn_estimates (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT         NOT NULL,
  attempt_id  INT         NULL,
  output_json JSON        NOT NULL,
  provider    VARCHAR(30) NOT NULL,
  model       VARCHAR(80) NOT NULL,
  created_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY uq_estimate_attempt (attempt_id),
  INDEX idx_estimate_user (user_id, id),
  CONSTRAINT fk_estimate_user    FOREIGN KEY (user_id)    REFERENCES users(id)           ON DELETE CASCADE,
  CONSTRAINT fk_estimate_attempt FOREIGN KEY (attempt_id) REFERENCES tryout_attempts(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- G. LAIN-LAIN
-- =============================================================================

-- 25. feedback: masukan siswa dari aplikasi
CREATE TABLE IF NOT EXISTS feedback (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT  NOT NULL,
  topic      ENUM('materi','tryout','progress','kesalahan','lainnya') NOT NULL,
  message    TEXT NOT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_feedback_user (user_id),
  CONSTRAINT fk_feedback_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 26. subscription_orders: pesanan langganan premium.
--     UNIQUE (user_id, idempotency_key) mencegah pesanan dobel.
--     snap_token dan payment_url diisi saat PAYMENT_MODE=midtrans.
CREATE TABLE IF NOT EXISTS subscription_orders (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT          NOT NULL,
  idempotency_key VARCHAR(100) NULL,
  request_hash    CHAR(64)     NULL,
  plan_name       VARCHAR(100) NOT NULL,
  duration_months INT          NOT NULL,
  amount          INT          NOT NULL,
  payment_method  VARCHAR(30)  NOT NULL,
  status          ENUM('pending','paid','failed') NOT NULL DEFAULT 'pending',
  paid_at         DATETIME     NULL,
  created_at      TIMESTAMP    NULL DEFAULT CURRENT_TIMESTAMP,
  snap_token      VARCHAR(100) NULL,
  payment_url     VARCHAR(255) NULL,

  UNIQUE KEY uq_order_idem (user_id, idempotency_key),
  CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 27. password_resets: kode lupa password (kode 6 digit dikirim lewat email)
CREATE TABLE IF NOT EXISTS password_resets (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  email      VARCHAR(255) NOT NULL,
  code       VARCHAR(6)   NOT NULL,
  expires_at DATETIME     NOT NULL,
  used_at    DATETIME     NULL,
  attempts   INT          NOT NULL DEFAULT 0,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_email   (email),
  INDEX idx_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 28. user_study_notes: catatan belajar pribadi siswa (layar Catatan Belajar Mobile)
CREATE TABLE IF NOT EXISTS user_study_notes (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT          NOT NULL,
  title      VARCHAR(150) NULL,
  content    TEXT         NOT NULL,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_user_study_notes_user (user_id, updated_at),
  CONSTRAINT fk_user_study_notes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- H. WEB ADMIN
-- =============================================================================

-- 28. admin_settings: pengaturan platform (pasangan key-value)
CREATE TABLE IF NOT EXISTS admin_settings (
  `key`      VARCHAR(100) PRIMARY KEY,
  `value`    TEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 29. audit_logs: riwayat aksi admin/mentor di web
CREATE TABLE IF NOT EXISTS audit_logs (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  actor_role   ENUM('ADMIN','MENTOR') NOT NULL DEFAULT 'ADMIN',
  actor_name   VARCHAR(255) NOT NULL DEFAULT 'Admin',
  action       VARCHAR(100) NOT NULL,
  target_type  ENUM('STUDENT','MENTOR','MATERIAL','QUESTION','TRYOUT','SCHEDULE','SETTINGS') NOT NULL,
  target_id    VARCHAR(50)  NOT NULL,
  target_title VARCHAR(255) NULL,
  details      TEXT         NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_audit_actor   (actor_role),
  INDEX idx_audit_target  (target_type),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- I. PENGAWASAN TRYOUT (migrasi 007)
-- =============================================================================

-- 30. tryout_proctor_sessions: satu sesi = satu kali siswa membuka tryout
CREATE TABLE IF NOT EXISTS tryout_proctor_sessions (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  user_id            INT        NOT NULL,
  tryout_id          INT        NOT NULL,
  attempt_id         INT        NULL COMMENT 'diisi saat sesi ditutup, merujuk hasil tryout',
  biometric_verified TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'laporan aplikasi: sidik jari/Face Unlock HP lolos',
  flag_count         INT        NOT NULL DEFAULT 0 COMMENT 'jumlah kejadian mencurigakan (selain foto bukti)',
  started_at         TIMESTAMP  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at           TIMESTAMP  NULL DEFAULT NULL,

  INDEX idx_ps_user    (user_id),
  INDEX idx_ps_tryout  (tryout_id),
  INDEX idx_ps_attempt (attempt_id),
  CONSTRAINT fk_ps_user    FOREIGN KEY (user_id)    REFERENCES users(id)           ON DELETE CASCADE,
  CONSTRAINT fk_ps_tryout  FOREIGN KEY (tryout_id)  REFERENCES tryouts(id)         ON DELETE CASCADE,
  CONSTRAINT fk_ps_attempt FOREIGN KEY (attempt_id) REFERENCES tryout_attempts(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 31. tryout_proctor_events: kejadian selama sesi (wajah hilang, dua wajah, aplikasi ditinggal, foto bukti, dst)
CREATE TABLE IF NOT EXISTS tryout_proctor_events (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  session_id  INT          NOT NULL,
  event_type  ENUM('face_missing','multiple_faces','face_turned_away','app_background',
                   'biometric_failed','camera_denied','snapshot','other') NOT NULL,
  detail      VARCHAR(255) NULL,
  image_url   VARCHAR(500) NULL COMMENT 'URL Cloudinary dari POST /api/uploads?purpose=proctor',
  occurred_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_pe_session (session_id, occurred_at),
  CONSTRAINT fk_pe_session FOREIGN KEY (session_id) REFERENCES tryout_proctor_sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- J. NOTIFIKASI (migrasi 007)
-- =============================================================================

-- 32. device_tokens: token perangkat untuk notifikasi FCM (satu token milik satu akun)
CREATE TABLE IF NOT EXISTS device_tokens (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT          NOT NULL,
  token      VARCHAR(512) NOT NULL,
  platform   ENUM('android','ios','web') NOT NULL DEFAULT 'android',
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_device_token (token),
  INDEX idx_device_user (user_id),
  CONSTRAINT fk_device_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 33. schedule_reminders: penanda pengingat jadwal sudah dikirim (agar tidak terkirim dua kali)
CREATE TABLE IF NOT EXISTS schedule_reminders (
  schedule_id INT       NOT NULL PRIMARY KEY,
  recipients  INT       NOT NULL DEFAULT 0,
  sent_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_reminder_schedule FOREIGN KEY (schedule_id) REFERENCES schedules(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =============================================================================
-- DATA CONTOH (SEED)
-- Hanya untuk database KOSONG. Jangan dijalankan di database yang sudah berisi data
-- (nanti datanya dobel). Hapus bagian ini bila tidak diperlukan.
-- =============================================================================

-- Pengaturan platform
INSERT IGNORE INTO admin_settings (`key`, `value`) VALUES
  ('platform_name', 'Sahabat AlFaRy'),
  ('academic_year', '2026/2027'),
  ('support_email', 'admin@sahabat-alfary.id'),
  ('allow_student_registration', '1'),
  ('duplicate_similarity_threshold', '70'),
  ('maintenance_mode', '0'),
  ('notify_on_content_submission', '1'),
  ('notify_on_schedule_conflict', '1');

-- Tryout contoh (status 'published' = is_published 1)
INSERT INTO tryouts (title, description, duration_minutes, is_published, status) VALUES
  ('SNBT 2024 - Sesi 1', 'Tryout simulasi SNBT sesi pertama', 90, 1, 'published'),
  ('SNBT 2024 - Sesi 2', 'Tryout simulasi SNBT sesi kedua',   90, 1, 'published');

-- Soal contoh: 3 soal milik Tryout 1, 5 soal bebas untuk latihan (tryout_id NULL)
INSERT INTO questions (tryout_id, subject, question_text, option_a, option_b, option_c, option_d, correct_option, status, sort_order) VALUES
  (1, 'Penalaran Umum',          'Jika semua A adalah B, dan semua B adalah C, maka...', 'Semua A adalah C', 'Semua C adalah A', 'Semua B adalah A', 'Tidak dapat disimpulkan', 'A', 'published', 1),
  (1, 'Penalaran Umum',          'Pola bilangan: 2, 4, 8, 16, ... nilai selanjutnya adalah?', '24', '28', '32', '36', 'C', 'published', 2),
  (1, 'Pengetahuan Kuantitatif', 'Jika x + 5 = 12, maka nilai x adalah?', '5', '6', '7', '8', 'C', 'published', 3),
  (NULL, 'Penalaran Umum',            'Antonim dari kata KONKRET adalah?', 'Nyata', 'Abstrak', 'Jelas', 'Riil', 'B', 'published', 1),
  (NULL, 'Penalaran Umum',            'Sinonim dari kata AMBIGU adalah?', 'Jelas', 'Tegas', 'Bermakna ganda', 'Pasti', 'C', 'published', 2),
  (NULL, 'Pengetahuan Kuantitatif',   'Nilai dari 3² + 4² adalah?', '25', '49', '7', '14', 'A', 'published', 3),
  (NULL, 'Literasi Bahasa Indonesia', 'Kalimat yang menggunakan EYD dengan benar adalah?', 'di rumah', 'Dirumah', 'Di-rumah', 'di Rumah', 'A', 'published', 4),
  (NULL, 'Penalaran Matematika',      'Rata-rata dari 10, 20, 30 adalah?', '15', '20', '25', '30', 'B', 'published', 5);

-- Materi contoh
INSERT INTO materials (subject, title, description, estimated_minutes, sort_order, is_published) VALUES
  ('Penalaran Umum',            'Pengantar Penalaran Umum', 'Dasar-dasar penalaran logis untuk SNBT',      20, 1, 1),
  ('Penalaran Umum',            'Analogi dan Silogisme',    'Teknik menjawab soal analogi dan silogisme',  25, 2, 1),
  ('Pengetahuan Kuantitatif',   'Aljabar Dasar',            'Persamaan dan pertidaksamaan linear',         30, 1, 1),
  ('Literasi Bahasa Indonesia', 'Membaca Kritis',           'Strategi memahami teks bacaan kompleks',      20, 1, 1),
  ('Penalaran Matematika',      'Statistika Dasar',         'Mean, median, modus, dan distribusi data',    25, 1, 1);

-- Jadwal contoh (3 dan 5 hari dari sekarang)
INSERT INTO schedules (type, title, starts_at, ends_at, is_active) VALUES
  ('tryout',         'Tryout SNBT Nasional Sesi 1',     DATE_ADD(NOW(), INTERVAL 3 DAY), DATE_ADD(NOW(), INTERVAL 3 DAY) + INTERVAL 90 MINUTE, 1),
  ('live_mentoring', 'Live Mentoring: Tips SNBT 2024',  DATE_ADD(NOW(), INTERVAL 5 DAY), DATE_ADD(NOW(), INTERVAL 5 DAY) + INTERVAL 60 MINUTE, 1);

-- Testimoni contoh
INSERT INTO testimonials (name, university, message, is_published, sort_order) VALUES
  ('Rina Oktavia', 'Universitas Indonesia',      'Berkat Sahabat Alfary, saya bisa tembus UI di percobaan pertama!', 1, 1),
  ('Budi Santoso', 'Institut Teknologi Bandung', 'Tryout-nya mirip banget dengan soal asli SNBT. Sangat membantu!',  1, 2),
  ('Dewi Lestari', 'Universitas Gadjah Mada',    'Mentor di sini sabar dan selalu siap membantu. Recommended!',      1, 3);

-- Video materi UTBK SNBT
INSERT INTO videos (subject, title, url, duration_minutes, sort_order, is_published) VALUES
  ('Pemahaman Bacaan dan Menulis', 'Soal Asli UTBK SNBT - Pemahaman Bacaan dan Menulis | Part 12', 'https://youtu.be/WK02nJth4MI', 15, 1, 1),
  ('Pemahaman Bacaan dan Menulis', 'Soal Asli UTBK SNBT - Pemahaman Bacaan dan Menulis | Part 11', 'https://youtu.be/SkVQFUmUVnQ', 15, 2, 1),
  ('Pemahaman Bacaan dan Menulis', 'Soal Asli UTBK SNBT - Pemahaman Bacaan dan Menulis | Part 10', 'https://youtu.be/ZBiJjaKiU1M', 15, 3, 1),
  ('Pemahaman Bacaan dan Menulis', 'Soal Pemahaman Bacaan dan Menulis | Soal UTBK SNBT | Part 9',  'https://youtu.be/9pejdmfJziU', 15, 4, 1),
  ('Pemahaman Bacaan dan Menulis', 'Soal Pemahaman Bacaan dan Menulis | Soal UTBK SNBT | Part 8',  'https://youtu.be/_tjt8nrErWg', 15, 5, 1),
  ('Pemahaman Bacaan dan Menulis', 'Soal Pemahaman Bacaan dan Menulis | Soal UTBK SNBT | Part 7',  'https://youtu.be/ncuSpQACAwM', 15, 6, 1),
  ('Pemahaman Bacaan dan Menulis', 'Soal Pemahaman Bacaan dan Menulis | Soal Asli UTBK SNBT | Part 3', 'https://youtu.be/jdV8YNINrwc', 15, 7, 1);


-- =============================================================================
-- MEMBUAT AKUN ADMIN PERTAMA (opsional, jalankan sendiri bila perlu)
-- 1) Daftar akun lewat POST /api/auth/register (jadi siswa).
-- 2) Ganti email di bawah, hapus tanda "-- " di depannya, lalu jalankan:
--
-- UPDATE users SET role = 'admin' WHERE email = 'emailkamu@contoh.com';
-- =============================================================================
