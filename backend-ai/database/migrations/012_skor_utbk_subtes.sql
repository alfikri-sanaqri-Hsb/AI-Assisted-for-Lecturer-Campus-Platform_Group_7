-- ============================================================
-- MIGRASI 012 — skor UTBK (skala 0-1000) + nilai per subtes
-- HeidiSQL (sesi Railway) -> Query -> Load SQL file -> F9. Aman diulang.
-- Tidak menghapus data.
-- ============================================================

-- 1) Skor total bisa sampai 1000.00 (sebelumnya DECIMAL(5,2) maks 999.99)
ALTER TABLE tryout_attempts MODIFY COLUMN score DECIMAL(6,2) NOT NULL DEFAULT 0.00;

-- 2) Nilai per subtes untuk setiap attempt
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

-- Cek: harus ada 1 baris tabel dan kolom score DECIMAL(6,2)
SELECT COUNT(*) AS tabel_tas_ada FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tryout_attempt_subtests';
SELECT COLUMN_TYPE AS tipe_score FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tryout_attempts' AND COLUMN_NAME = 'score';
