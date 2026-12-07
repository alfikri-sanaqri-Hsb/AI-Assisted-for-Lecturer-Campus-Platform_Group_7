-- ============================================================
-- MIGRASI 010 — soal terikat ke subtes (tryout dengan timer per subtes)
-- HeidiSQL (sesi Railway) -> tab Query -> Load SQL file -> F9. Aman diulang. Tidak ada data dihapus.
-- ============================================================
SET @s := IF((SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND COLUMN_NAME = 'subtest_id') = 0,
  'ALTER TABLE questions ADD COLUMN subtest_id INT NULL COMMENT ''subtes tempat soal ini dikerjakan'' AFTER tryout_id, ADD INDEX idx_question_subtest (subtest_id)',
  'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s := IF((SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND CONSTRAINT_NAME = 'fk_question_subtest') = 0,
  'ALTER TABLE questions ADD CONSTRAINT fk_question_subtest FOREIGN KEY (subtest_id) REFERENCES tryout_subtests(id) ON DELETE SET NULL',
  'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

-- Cek: kolom subtest_id harus ada
SELECT COUNT(*) AS kolom_subtest_id_ada FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND COLUMN_NAME = 'subtest_id';
