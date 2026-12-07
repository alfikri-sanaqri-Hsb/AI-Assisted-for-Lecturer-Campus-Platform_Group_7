-- ============================================================
-- CEK MIGRASI 001-009 (HANYA MEMBACA, tidak mengubah apa pun)
-- HeidiSQL (sesi Railway) -> tab Query -> tempel semua -> F9.
-- Baris berstatus BELUM = migrasi itu belum pernah dijalankan.
-- ============================================================
SELECT '001 materi + mentor: materials.content_url' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'materials' AND COLUMN_NAME = 'content_url'
UNION ALL
SELECT '001 materi + mentor: materials.status' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'materials' AND COLUMN_NAME = 'status'
UNION ALL
SELECT '001 materi + mentor: mentors.user_id' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mentors' AND COLUMN_NAME = 'user_id'
UNION ALL
SELECT '002 users.premium_until' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'premium_until'
UNION ALL
SELECT '003 user_profiles.nickname' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_profiles' AND COLUMN_NAME = 'nickname'
UNION ALL
SELECT '004 tabel password_resets' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'password_resets'
UNION ALL
SELECT '009 tabel mentor_students harus SUDAH DIHAPUS' AS cek, IF(COUNT(*) = 0, 'SUDAH', 'BELUM - jalankan 009_hapus_mentor_students.sql') AS status FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mentor_students'
UNION ALL
SELECT '005 tabel tryout_subtests' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tryout_subtests'
UNION ALL
SELECT '005 tabel admin_settings' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'admin_settings'
UNION ALL
SELECT '005 tabel audit_logs' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'audit_logs'
UNION ALL
SELECT '005 mentors.permissions' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mentors' AND COLUMN_NAME = 'permissions'
UNION ALL
SELECT '005 questions.status' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND COLUMN_NAME = 'status'
UNION ALL
SELECT '005 tryouts.withdrawal_requested' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tryouts' AND COLUMN_NAME = 'withdrawal_requested'
UNION ALL
SELECT '005 schedules.mentor_id' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'schedules' AND COLUMN_NAME = 'mentor_id'
UNION ALL
SELECT '006 subscription_orders.snap_token' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'subscription_orders' AND COLUMN_NAME = 'snap_token'
UNION ALL
SELECT '006 subscription_orders.payment_url' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'subscription_orders' AND COLUMN_NAME = 'payment_url'
UNION ALL
SELECT '007 tabel tryout_proctor_sessions' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tryout_proctor_sessions'
UNION ALL
SELECT '007 tabel tryout_proctor_events' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tryout_proctor_events'
UNION ALL
SELECT '007 tabel device_tokens' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'device_tokens'
UNION ALL
SELECT '007 tabel schedule_reminders' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'schedule_reminders'
UNION ALL
SELECT '008 questions.question_type' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND COLUMN_NAME = 'question_type'
UNION ALL
SELECT '008 questions.short_answers' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND COLUMN_NAME = 'short_answers'
UNION ALL
SELECT '008 attempt_answers.answer_text' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attempt_answers' AND COLUMN_NAME = 'answer_text'
UNION ALL
SELECT '008 practice_answers.answer_text' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'practice_answers' AND COLUMN_NAME = 'answer_text'
UNION ALL
SELECT '009 materials.content' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'materials' AND COLUMN_NAME = 'content'
UNION ALL
SELECT 'kolom mentors.rating' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mentors' AND COLUMN_NAME = 'rating'
UNION ALL
SELECT 'kolom mentors.status' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mentors' AND COLUMN_NAME = 'status'
UNION ALL
SELECT 'kolom mentors.availability_notes' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'mentors' AND COLUMN_NAME = 'availability_notes'
UNION ALL
SELECT 'kolom schedules.ends_at' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'schedules' AND COLUMN_NAME = 'ends_at'
UNION ALL
SELECT 'kolom schedules.platform' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'schedules' AND COLUMN_NAME = 'platform'
UNION ALL
SELECT 'kolom schedules.meet_url' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'schedules' AND COLUMN_NAME = 'meet_url'
UNION ALL
SELECT 'kolom schedules.status' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'schedules' AND COLUMN_NAME = 'status'
UNION ALL
SELECT 'kolom schedules.student_ids' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'schedules' AND COLUMN_NAME = 'student_ids'
UNION ALL
SELECT 'kolom schedules.notes' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'schedules' AND COLUMN_NAME = 'notes'
UNION ALL
SELECT 'kolom schedules.managed_by_admin' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'schedules' AND COLUMN_NAME = 'managed_by_admin'
UNION ALL
SELECT 'kolom tryouts.status' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tryouts' AND COLUMN_NAME = 'status'
UNION ALL
SELECT 'kolom tryouts.review_note' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tryouts' AND COLUMN_NAME = 'review_note'
UNION ALL
SELECT 'kolom tryouts.author_id' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tryouts' AND COLUMN_NAME = 'author_id'
UNION ALL
SELECT 'kolom questions.review_note' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND COLUMN_NAME = 'review_note'
UNION ALL
SELECT 'kolom questions.author_id' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND COLUMN_NAME = 'author_id'
UNION ALL
SELECT 'kolom questions.image_url' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND COLUMN_NAME = 'image_url'
UNION ALL
SELECT '010 questions.subtest_id' AS cek, IF(COUNT(*) > 0, 'SUDAH', 'BELUM') AS status FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'questions' AND COLUMN_NAME = 'subtest_id';
