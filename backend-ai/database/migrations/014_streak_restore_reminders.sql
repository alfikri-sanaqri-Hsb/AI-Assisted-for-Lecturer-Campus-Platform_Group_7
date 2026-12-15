-- Migrasi 014: Fitur Restore Streak (maks 3x/bulan) & Log Pengingat Streak (6h, 3h, 1h sebelum ganti hari WIB)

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

CREATE TABLE IF NOT EXISTS streak_reminder_logs (
  user_id       INT                   NOT NULL,
  reminder_date DATE                  NOT NULL,
  window_key    ENUM('6h','3h','1h')  NOT NULL,
  sent_at       TIMESTAMP             NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, reminder_date, window_key),
  CONSTRAINT fk_srl_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
