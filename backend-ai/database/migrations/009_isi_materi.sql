-- ============================================================
-- MIGRASI 009 — kolom isi materi (fix16)
-- HeidiSQL (sesi Railway) -> tab Query -> Load SQL file -> F9. Aman diulang. Tidak ada data dihapus.
-- ============================================================
SET @s := IF((SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'materials' AND COLUMN_NAME = 'content') = 0,
  'ALTER TABLE materials ADD COLUMN content LONGTEXT NULL COMMENT ''isi materi yang ditulis langsung'' AFTER description',
  'SELECT 1');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

-- Cek: kolom content harus ada, materi lama isinya masih kosong
SELECT COUNT(*) AS jumlah_materi, SUM(content IS NOT NULL) AS sudah_ada_isi FROM materials;
