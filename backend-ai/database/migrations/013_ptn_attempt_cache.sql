-- Migrasi 013: Relasi target PTN per attempt tryout + cache prediksi AI per attempt_id
-- Aman dijalankan berulang (idempoten).

ALTER TABLE tryout_attempts
  ADD COLUMN IF NOT EXISTS target_program_id INT NULL AFTER tryout_id;

ALTER TABLE tryout_registrations
  ADD COLUMN IF NOT EXISTS target_program_id INT NULL AFTER tryout_id;

ALTER TABLE ptn_estimates
  ADD COLUMN IF NOT EXISTS attempt_id INT NULL AFTER user_id;
