const pool = require('../config/database');

async function getUserSummary(userId) {
  const [rows] = await pool.query(
    `SELECT u.email, u.is_premium, p.full_name, p.major, p.university, p.profile_picture,
            p.last_subtest_id, p.last_material_id, p.last_accessed_at
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE u.id = ?`,
    [userId]
  );
  return rows[0] || null;
}

// Materi terakhir yang dibuka ATAU diselesaikan user (untuk "Lanjutkan Belajar")
async function getLastAccessedOrCompletedMaterial(userId) {
  const [accessed] = await pool.query(
    `SELECT m.id AS material_id, m.subject, m.title, p.last_subtest_id, p.last_accessed_at AS accessed_at
       FROM user_profiles p
       JOIN materials m ON m.id = p.last_material_id
      WHERE p.user_id = ? AND m.is_published = 1
      LIMIT 1`,
    [userId]
  );
  if (accessed[0]) return accessed[0];

  const [completed] = await pool.query(
    `SELECT m.id AS material_id, m.subject, m.title, NULL AS last_subtest_id, p.completed_at AS accessed_at
       FROM user_material_progress p
       JOIN materials m ON m.id = p.material_id
      WHERE p.user_id = ? AND m.is_published = 1
      ORDER BY p.completed_at DESC, p.id DESC
      LIMIT 1`,
    [userId]
  );
  return completed[0] || null;
}

// Materi terakhir yang diselesaikan user (alias lama)
async function getLastCompletedMaterial(userId) {
  return getLastAccessedOrCompletedMaterial(userId);
}

// Jumlah materi yang diselesaikan user hari ini (WIB) untuk auto-checklist Misi Harian
async function countMaterialsCompletedOn(userId, dateWib) {
  try {
    const [[row]] = await pool.query(
      `SELECT COUNT(*) AS total, MAX(completed_at) AS last_at
         FROM user_material_progress
        WHERE user_id = ? AND DATE(CONVERT_TZ(completed_at, '+00:00', '+07:00')) = ?`,
      [userId, dateWib]
    );
    return { total: Number((row && row.total) || 0), last_at: row ? row.last_at : null };
  } catch {
    return { total: 0, last_at: null };
  }
}

// Tryout 2 hari terakhir beserta jumlah soal yang dijawab
async function getRecentAttempts(userId) {
  const [rows] = await pool.query(
    `SELECT a.id, a.submitted_at,
            (SELECT COUNT(*) FROM attempt_answers ans
             WHERE ans.attempt_id = a.id AND (ans.selected_option IS NOT NULL OR ans.answer_text IS NOT NULL)) AS answered
     FROM tryout_attempts a
     WHERE a.user_id = ? AND a.submitted_at >= NOW() - INTERVAL 2 DAY`,
    [userId]
  );
  return rows;
}

// Jadwal yang aktif & belum dibatalkan/selesai (selalu sertakan yang berstatus Berlangsung tanpa duplikat)
async function getUpcomingSchedules() {
  const nowWibExpr = 'DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 HOUR)';
  const isLiveExpr = "LOWER(TRIM(COALESCE(s.status, ''))) IN ('berlangsung', 'live', 'ongoing')";
  const [rows] = await pool.query(
    `SELECT DISTINCT s.id, s.mentor_id, s.type, s.title, s.starts_at, s.ends_at, s.platform, s.meet_url, s.recording_url, s.status, s.notes,
            COALESCE(m.name, 'Tim Mentor Sahabat AlFaRy') AS mentor_name,
            m.photo_url AS mentor_photo,
            m.group_url
     FROM schedules s
     LEFT JOIN mentors m ON m.id = s.mentor_id
     WHERE (s.is_active = 1 OR s.is_active IS NULL OR ${isLiveExpr})
       AND (s.status IS NULL OR LOWER(TRIM(s.status)) NOT IN ('dibatalkan', 'cancelled', 'canceled', 'selesai', 'ended', 'completed'))
       AND (s.type IS NULL OR LOWER(TRIM(s.type)) <> 'briefing mentor')
       AND (
         ${isLiveExpr}
         OR DATE_ADD(COALESCE(s.ends_at, DATE_ADD(s.starts_at, INTERVAL 60 MINUTE)), INTERVAL 15 MINUTE) >= ${nowWibExpr}
       )
     ORDER BY (${isLiveExpr}) DESC, s.starts_at ASC
     LIMIT 10`
  );
  return rows;
}

async function getTestimonials() {
  const [rows] = await pool.query(
    `SELECT id, name, university, message
     FROM testimonials
     WHERE is_published = 1
     ORDER BY sort_order, id
     LIMIT 10`
  );
  return rows;
}

module.exports = {
  getUserSummary,
  getLastAccessedOrCompletedMaterial,
  getLastCompletedMaterial,
  countMaterialsCompletedOn,
  getRecentAttempts,
  getUpcomingSchedules,
  getTestimonials,
};
