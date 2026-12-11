-- =============================================================================
-- MIGRASI 011: durasi subtes desimal + tabel flashcard
-- Aman dijalankan di database yang sudah berisi data (tidak menghapus data).
-- Jalankan di HeidiSQL pada database sahabat_alfary / railway.
-- =============================================================================

-- 1. Durasi subtes boleh desimal (contoh: 42.5 menit). Sebelumnya INT sehingga 42.5 terbulatkan.
ALTER TABLE tryout_subtests
  MODIFY COLUMN duration_minutes DECIMAL(6,1) NOT NULL DEFAULT 0;

-- 2. Tabel flashcard (materi hafalan singkat per subtes)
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
