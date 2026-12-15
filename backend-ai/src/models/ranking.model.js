const pool = require('../config/database');

const MODES = ['all', 'practice', 'tryout'];

const XP_PER_CORRECT = 10;
const XP_PER_MATERIAL = 25;
const XP_PER_VIDEO = 15;
const XP_PER_TRYOUT = 50;
const XP_PER_ACTIVE_DAY = 10;

// Subquery total_xp konsisten dengan utils/level.js
const TOTAL_XP_EXPR = `(
  (SELECT COUNT(*) FROM practice_answers pa2 WHERE pa2.user_id = u.id AND pa2.is_correct = 1) * ${XP_PER_CORRECT} +
  (SELECT COUNT(*) FROM attempt_answers aa2 JOIN tryout_attempts ta2 ON ta2.id = aa2.attempt_id WHERE ta2.user_id = u.id AND aa2.is_correct = 1) * ${XP_PER_CORRECT} +
  (SELECT COUNT(*) FROM user_material_progress mp2 WHERE mp2.user_id = u.id) * ${XP_PER_MATERIAL} +
  (SELECT COUNT(*) FROM user_video_views vv2 WHERE vv2.user_id = u.id) * ${XP_PER_VIDEO} +
  (SELECT COUNT(*) FROM tryout_attempts ta3 WHERE ta3.user_id = u.id) * ${XP_PER_TRYOUT} +
  (SELECT COUNT(*) FROM user_activity_days ad2 WHERE ad2.user_id = u.id) * ${XP_PER_ACTIVE_DAY}
)`;

const QUERIES = {
  // Gabungan latihan + tryout: diurutkan berdasarkan total_xp
  all: `SELECT u.id AS user_id,
               COALESCE(p.full_name, 'Pengguna') AS full_name,
               p.profile_picture AS avatar_url,
               p.major,
               p.university AS target_ptn,
               ${TOTAL_XP_EXPR} AS total_xp,
               ${TOTAL_XP_EXPR} AS points,
               ${TOTAL_XP_EXPR} AS average_score
        FROM users u
        LEFT JOIN user_profiles p ON p.user_id = u.id
        WHERE u.role = 'student'
        HAVING total_xp > 0
        ORDER BY total_xp DESC, u.id ASC`,

  // Latihan Soal: urut berdasarkan TOTAL XP (descending), bukan rata-rata nilai latsol
  practice: `SELECT u.id AS user_id,
                    COALESCE(p.full_name, 'Pengguna') AS full_name,
                    p.profile_picture AS avatar_url,
                    p.major,
                    p.university AS target_ptn,
                    ${TOTAL_XP_EXPR} AS total_xp,
                    ${TOTAL_XP_EXPR} AS points,
                    ${TOTAL_XP_EXPR} AS average_score,
                    COALESCE((
                      SELECT ROUND(AVG(pa.is_correct) * 100, 1)
                      FROM practice_answers pa
                      WHERE pa.user_id = u.id
                    ), 0) AS practice_accuracy
             FROM users u
             LEFT JOIN user_profiles p ON p.user_id = u.id
             WHERE u.role = 'student'
             HAVING total_xp > 0
             ORDER BY total_xp DESC, u.id ASC`,

  // Tryout: HANYA mengambil skor dari 1 batch tryout (terbaru yang aktif atau tryout_id yang dipilih)
  // dengan tetap menghormati ranking_cutoff_at (is_ranked = 1). Tidak lagi merata-rata tryout lama.
  tryout: `SELECT u.id AS user_id,
                  COALESCE(p.full_name, 'Pengguna') AS full_name,
                  p.profile_picture AS avatar_url,
                  p.major,
                  p.university AS target_ptn,
                  MAX(a.correct_count) AS points,
                  ROUND(MAX(a.score), 1) AS score,
                  ROUND(MAX(a.score), 1) AS average_score,
                  MAX(a.score) AS highest_score,
                  ${TOTAL_XP_EXPR} AS total_xp
           FROM tryout_attempts a
           JOIN users u ON u.id = a.user_id
           LEFT JOIN user_profiles p ON p.user_id = u.id
           WHERE a.is_ranked = 1 __TRYOUT_FILTER__
           GROUP BY u.id, p.full_name, p.profile_picture, p.major, p.university
           HAVING MAX(a.score) > 0 OR MAX(a.correct_count) > 0
           ORDER BY score DESC, points DESC, u.id ASC`,
};

// Ambil batch tryout terbaru yang aktif (prioritas: published terbaru -> atau tryout yang sudah ada attempt ranked)
async function getLatestActiveTryout() {
  const [[published]] = await pool.query(
    `SELECT id, title, start_date, end_date, ranking_cutoff_at
       FROM tryouts
      WHERE is_published = 1
      ORDER BY COALESCE(start_date, created_at) DESC, id DESC
      LIMIT 1`
  );
  if (published) {
    return {
      id: Number(published.id),
      title: published.title,
      start_date: published.start_date || null,
      end_date: published.end_date || null,
      ranking_cutoff_at: published.ranking_cutoff_at || null,
    };
  }
  const [[fallback]] = await pool.query(
    `SELECT t.id, t.title, t.start_date, t.end_date, t.ranking_cutoff_at
       FROM tryouts t
       JOIN tryout_attempts a ON a.tryout_id = t.id AND a.is_ranked = 1
      ORDER BY t.id DESC
      LIMIT 1`
  );
  if (!fallback) return null;
  return {
    id: Number(fallback.id),
    title: fallback.title,
    start_date: fallback.start_date || null,
    end_date: fallback.end_date || null,
    ranking_cutoff_at: fallback.ranking_cutoff_at || null,
  };
}

async function getTryoutBatchMeta(tryoutId) {
  const [[row]] = await pool.query(
    'SELECT id, title, start_date, end_date, ranking_cutoff_at FROM tryouts WHERE id = ? LIMIT 1',
    [Number(tryoutId)]
  );
  if (!row) return null;
  return {
    id: Number(row.id),
    title: row.title,
    start_date: row.start_date || null,
    end_date: row.end_date || null,
    ranking_cutoff_at: row.ranking_cutoff_at || null,
  };
}

// mode: 'all' (default) | 'practice' | 'tryout'
async function getRankedUsers(mode = 'all', options = {}) {
  const safeMode = MODES.includes(mode) ? mode : 'all';
  if (safeMode === 'tryout') {
    const params = [];
    let filterSql = '';
    if (options.tryoutId) {
      filterSql = 'AND a.tryout_id = ?';
      params.push(Number(options.tryoutId));
    }
    const sql = QUERIES.tryout.replace('__TRYOUT_FILTER__', filterSql);
    const [rows] = await pool.query(sql, params);
    return rows;
  }
  const [rows] = await pool.query(QUERIES[safeMode]);
  return rows;
}

// Ringkasan skor tryout milik user login (rata-rata terakhir & tertinggi)
async function getUserTryoutSummary(userId, tryoutId = null) {
  try {
    const params = [userId];
    let filterSql = '';
    if (tryoutId) {
      filterSql = 'AND tryout_id = ?';
      params.push(Number(tryoutId));
    }
    const [[latest]] = await pool.query(
      `SELECT score FROM tryout_attempts WHERE user_id = ? ${filterSql} ORDER BY submitted_at DESC, id DESC LIMIT 1`,
      params
    );
    const [[agg]] = await pool.query(
      `SELECT MAX(score) AS highest_score, ROUND(AVG(score), 1) AS avg_score, COUNT(*) AS total_attempts
         FROM tryout_attempts WHERE user_id = ? ${filterSql}`,
      params
    );
    return {
      latest_tryout_avg_score: latest && latest.score !== undefined ? Number(latest.score) : 0,
      highest_tryout_avg_score: agg && agg.highest_score !== null && agg.highest_score !== undefined ? Number(agg.highest_score) : 0,
      overall_tryout_avg_score: agg && agg.avg_score !== null && agg.avg_score !== undefined ? Number(agg.avg_score) : 0,
      total_tryouts_completed: agg ? Number(agg.total_attempts || 0) : 0,
    };
  } catch {
    return {
      latest_tryout_avg_score: 0,
      highest_tryout_avg_score: 0,
      overall_tryout_avg_score: 0,
      total_tryouts_completed: 0,
    };
  }
}

// Jumlah seluruh user siswa terdaftar
async function getTotalUsers() {
  const [rows] = await pool.query("SELECT COUNT(*) AS total FROM users WHERE role = 'student'");
  return Number(rows[0].total);
}

module.exports = {
  getRankedUsers,
  getLatestActiveTryout,
  getTryoutBatchMeta,
  getUserTryoutSummary,
  getTotalUsers,
  MODES,
};
