-- ============================================================
-- MIGRASI 008 — soal isian singkat, status soal, dan perbaikan soal lama (fix15)
-- Jalankan di HeidiSQL (sesi Railway) -> tab Query -> tempel semua -> F9.
-- AMAN dijalankan berulang kali (setiap perubahan dicek dulu).
-- Tidak ada data yang dihapus.
-- ============================================================

-- 1. questions.question_type: 'multiple_choice' (bawaan, soal lama otomatis begini) atau 'short_answer'
SET @s := IF((SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND COLUMN_NAME = 'question_type') = 0,
  'ALTER TABLE questions ADD COLUMN question_type ENUM(''multiple_choice'',''short_answer'') NOT NULL DEFAULT ''multiple_choice'' AFTER subject',
  'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

-- 2. questions.short_answers: daftar jawaban yang diterima (JSON), hanya untuk isian singkat
SET @s := IF((SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND COLUMN_NAME = 'short_answers') = 0,
  'ALTER TABLE questions ADD COLUMN short_answers JSON NULL AFTER correct_option',
  'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

-- 3. Soal isian singkat tidak punya pilihan A-D dan kunci huruf, jadi kolomnya boleh kosong.
--    (Soal pilihan ganda tetap diwajibkan mengisinya lewat validasi di backend.)
--    MODIFY aman diulang: hasilnya sama.
ALTER TABLE questions
  MODIFY option_a TEXT NULL,
  MODIFY option_b TEXT NULL,
  MODIFY option_c TEXT NULL,
  MODIFY option_d TEXT NULL,
  MODIFY correct_option CHAR(1) NULL COMMENT 'A-E untuk pilihan ganda; NULL untuk isian singkat';

-- 4. Tempat menyimpan jawaban teks siswa (isian singkat)
SET @s := IF((SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attempt_answers' AND COLUMN_NAME = 'answer_text') = 0,
  'ALTER TABLE attempt_answers ADD COLUMN answer_text VARCHAR(255) NULL AFTER selected_option',
  'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s := IF((SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'practice_answers' AND COLUMN_NAME = 'answer_text') = 0,
  'ALTER TABLE practice_answers ADD COLUMN answer_text VARCHAR(255) NULL AFTER selected_option',
  'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

-- 5. Perbaikan soal lama: soal yang dibuat SEBELUM fitur status ini (masih 'draft' karena
--    migrasi 005 tidak mengisi ulang) dijadikan 'published' agar tetap tampil ke siswa.
--    Soal 'rejected' tidak disentuh. Batas tanggal membuat perintah ini aman diulang:
--    soal draft baru (mulai 30 Nov 2026) TIDAK ikut terbit.
UPDATE questions
   SET status = 'published'
 WHERE status = 'draft'
   AND created_at < '2026-11-30 00:00:00';

-- Cek hasil (harus ada kolom question_type & short_answers, dan soal lama berstatus published):
SELECT status, question_type, COUNT(*) AS jumlah FROM questions GROUP BY status, question_type;
