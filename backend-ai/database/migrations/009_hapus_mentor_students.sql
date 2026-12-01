-- ============================================================
-- MIGRASI 009 — Hapus tabel mentor_students (fitur Siswa Binaan dihapus)
-- Jalankan di HeidiSQL (sesi Railway) -> tab Query -> F9.
-- AMAN dijalankan berulang kali.
-- ============================================================

DROP TABLE IF EXISTS mentor_students;
