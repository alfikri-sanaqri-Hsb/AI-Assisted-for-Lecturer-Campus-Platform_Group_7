const pool = require('../config/database');

async function getMentors(featuredOnly) {
  const [rows] = await pool.query(
    `SELECT id, name, photo_url, university, major, bio, subjects, group_url, is_featured
     FROM mentors
     WHERE is_active = 1 ${featuredOnly ? 'AND is_featured = 1' : ''}
     ORDER BY is_featured DESC, name ASC`
  );
  return rows;
}

async function findMentorById(id) {
  const [[row]] = await pool.query(
    `SELECT id, name, photo_url, university, major, bio, subjects, group_url, is_featured
     FROM mentors WHERE id = ? AND is_active = 1`,
    [id]
  );
  return row || null;
}

/**
 * Mengambil seluruh jadwal sesi live mendatang (7 hari ke depan + yang masih dalam toleransi 15 menit)
 * dari tabel `schedules` (sumber tunggal bersama Home & Web Admin).
 */
async function getUpcomingSessions(limit = 30, mentorId = null, daysAhead = 7) {
  const params = [];
  // schedules.starts_at / ends_at menyimpan wall-clock WIB; bandingkan terhadap WIB saat ini
  const nowWibExpr = 'DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 HOUR)';
  const isLiveExpr = "LOWER(TRIM(COALESCE(s.status, ''))) IN ('berlangsung', 'live', 'ongoing')";
  let sql = `
    SELECT DISTINCT s.id, s.mentor_id, s.type, s.title, s.starts_at, s.ends_at,
           s.platform, s.meet_url, s.recording_url, s.status, s.notes,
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
         OR (
           DATE_ADD(COALESCE(s.ends_at, DATE_ADD(s.starts_at, INTERVAL 60 MINUTE)), INTERVAL 15 MINUTE) >= ${nowWibExpr}
           AND s.starts_at <= DATE_ADD(${nowWibExpr}, INTERVAL ? DAY)
         )
       )`;
  params.push(Number(daysAhead) || 7);

  if (mentorId) {
    sql += ' AND s.mentor_id = ?';
    params.push(Number(mentorId));
  }
  sql += ` ORDER BY (${isLiveExpr}) DESC, s.starts_at ASC LIMIT ?`;
  params.push(Math.min(Math.max(Number(limit) || 30, 1), 100));

  const [rows] = await pool.query(sql, params);
  return rows;
}

module.exports = { getMentors, findMentorById, getUpcomingSessions };
