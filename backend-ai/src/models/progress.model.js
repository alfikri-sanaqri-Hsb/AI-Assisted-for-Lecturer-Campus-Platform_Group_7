const pool = require('../config/database');

// Mencatat aktivitas belajar hari ini. Bisa dipanggil dengan pool atau conn.
async function recordActivity(db, userId, dateWib) {
  await db.query(
    `INSERT INTO user_activity_days (user_id, activity_date) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE activity_date = activity_date`,
    [userId, dateWib]
  );
}

// Poin = jumlah soal berbeda yang pernah dijawab benar, dari tryout dan latihan
async function getTotalPoints(userId) {
  const [[row]] = await pool.query(
    `SELECT COUNT(*) AS total_points FROM (
       SELECT ans.question_id
       FROM attempt_answers ans
       JOIN tryout_attempts a ON a.id = ans.attempt_id
       WHERE a.user_id = ? AND ans.is_correct = 1
       UNION
       SELECT pa.question_id
       FROM practice_answers pa
       WHERE pa.user_id = ? AND pa.is_correct = 1
     ) s`,
    [userId, userId]
  );
  return Number(row.total_points);
}

// Semua tanggal aktivitas user, urut dari paling lama
async function getActivityDates(userId) {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(activity_date, '%Y-%m-%d') AS d
     FROM user_activity_days
     WHERE user_id = ?
     ORDER BY activity_date ASC`,
    [userId]
  );
  return rows.map((r) => r.d);
}

// Jumlah materi aktif (published) per subtes dan jumlah yang sudah selesai
async function getSubjectProgress(userId) {
  const [rows] = await pool.query(
    `SELECT m.subject,
            COUNT(DISTINCT m.id) AS materials_total,
            COUNT(DISTINCT p.material_id) AS materials_completed
     FROM materials m
     LEFT JOIN user_material_progress p
       ON p.material_id = m.id AND p.user_id = ?
     WHERE m.is_published = 1
     GROUP BY m.subject
     ORDER BY m.subject`,
    [userId]
  );
  return rows;
}

// Jawaban yang sudah dipilih user per subtes, dari tryout dan latihan
async function getSubjectAccuracy(userId) {
  const [rows] = await pool.query(
    `SELECT q.subject,
            COUNT(*) AS answered,
            COALESCE(SUM(s.is_correct), 0) AS correct
     FROM (
       SELECT ans.question_id, ans.is_correct
       FROM attempt_answers ans
       JOIN tryout_attempts a ON a.id = ans.attempt_id
       WHERE a.user_id = ? AND ans.selected_option IS NOT NULL
       UNION ALL
       SELECT pa.question_id, pa.is_correct
       FROM practice_answers pa
       WHERE pa.user_id = ? AND pa.selected_option IS NOT NULL
     ) s
     JOIN questions q ON q.id = s.question_id
     GROUP BY q.subject`,
    [userId, userId]
  );
  return rows;
}

// 10 tryout terakhir yang dikerjakan user
async function getTryoutHistory(userId) {
  const [rows] = await pool.query(
    `SELECT a.id AS attempt_id, a.tryout_id, t.title, a.score,
            a.correct_count, a.total_questions, a.submitted_at,
            COALESCE(a.violation_count, 0) AS violation_count
     FROM tryout_attempts a
     JOIN tryouts t ON t.id = a.tryout_id
     WHERE a.user_id = ?
     ORDER BY a.submitted_at DESC, a.id DESC
     LIMIT 10`,
    [userId]
  );
  return rows;
}

// Hitung berapa kali siswa memakai Restore Streak di bulan tertentu (format YYYY-MM)
async function countMonthlyRestores(userId, monthKey) {
  const [[row]] = await pool.query(
    'SELECT COUNT(*) AS total FROM user_streak_restores WHERE user_id = ? AND month_key = ?',
    [userId, monthKey]
  );
  return Number(row ? row.total : 0);
}

// Pulihkan streak dalam 1 transaksi: isi tanggal bolong ke user_activity_days + catat kuota bulanan
async function applyStreakRestore(userId, { monthKey, missedDates, restoredStreakDays }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const dateStr of missedDates) {
      // eslint-disable-next-line no-await-in-loop
      await recordActivity(conn, userId, dateStr);
    }
    await conn.query(
      `INSERT INTO user_streak_restores (user_id, month_key, restored_dates, restored_streak_days)
       VALUES (?, ?, ?, ?)`,
      [userId, monthKey, JSON.stringify(missedDates), restoredStreakDays]
    );
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Ambil statistik aktivitas user untuk perhitungan XP & Level
async function getXpStats(userId) {
  const [correctQuestions, [[matRow]], [[vidRow]], [[tryRow]]] = await Promise.all([
    getTotalPoints(userId),
    pool.query('SELECT COUNT(*) AS total FROM user_material_progress WHERE user_id = ?', [userId]),
    pool.query('SELECT COUNT(*) AS total FROM user_video_views WHERE user_id = ?', [userId]),
    pool.query('SELECT COUNT(*) AS total FROM tryout_attempts WHERE user_id = ?', [userId]),
  ]);
  return {
    correctQuestions: Number(correctQuestions || 0),
    completedMaterials: Number(matRow ? matRow.total : 0),
    watchedVideos: Number(vidRow ? vidRow.total : 0),
    completedTryouts: Number(tryRow ? tryRow.total : 0),
  };
}

// Rekomendasi topik/materi berbasis riwayat (user lama -> subtes terlemah; user baru -> materi dasar pemula)
async function getRecommendedTopics(userId, limit = 6) {
  const [accuracyRows, [allMaterials]] = await Promise.all([
    getSubjectAccuracy(userId),
    pool.query(
      `SELECT m.id, m.subject, m.title, m.description, m.image_url, m.estimated_minutes, m.sort_order,
              (p.id IS NOT NULL) AS is_completed
         FROM materials m
         LEFT JOIN user_material_progress p ON p.material_id = m.id AND p.user_id = ?
        WHERE m.is_published = 1
        ORDER BY (p.id IS NOT NULL) ASC, m.sort_order ASC, m.id ASC`,
      [userId]
    ),
  ]);

  const activeAccuracy = accuracyRows
    .map((r) => {
      const answered = Number(r.answered || 0);
      const correct = Number(r.correct || 0);
      const wrong = Math.max(0, answered - correct);
      return {
        subject: r.subject,
        answered,
        correct,
        wrong_count: wrong,
        accuracy_percent: answered > 0 ? Math.round((correct / answered) * 100) : 0,
      };
    })
    .filter((r) => r.answered > 0)
    .sort((a, b) => (a.accuracy_percent - b.accuracy_percent) || (b.wrong_count - a.wrong_count));

  // User baru (belum ada riwayat pengerjaan soal/tryout) -> rekomendasikan materi dasar (sort_order = 1 tiap subtes)
  if (activeAccuracy.length === 0) {
    const picked = [];
    const seenSubjects = new Set();
    for (const m of allMaterials) {
      if (picked.length >= limit) break;
      if (!seenSubjects.has(m.subject)) {
        seenSubjects.add(m.subject);
        picked.push({
          id: Number(m.id),
          subject: m.subject,
          title: m.title,
          description: m.description,
          image_url: m.image_url || null,
          estimated_minutes: Number(m.estimated_minutes || 0),
          is_completed: Boolean(m.is_completed),
          reason: 'Materi dasar untuk memulai persiapan UTBK',
          accuracy_percent: null,
          wrong_count: 0,
        });
      }
    }
    return { mode: 'beginner', items: picked };
  }

  // User lama -> prioritaskan materi dari subtes dengan akurasi terendah / kesalahan terbanyak
  const accMap = new Map(activeAccuracy.map((a) => [a.subject, a]));
  const picked = [];
  const usedIds = new Set();

  for (const weak of activeAccuracy) {
    const mats = allMaterials.filter((m) => m.subject === weak.subject);
    for (const m of mats) {
      if (picked.length >= limit) break;
      if (usedIds.has(m.id)) continue;
      usedIds.add(m.id);
      picked.push({
        id: Number(m.id),
        subject: m.subject,
        title: m.title,
        description: m.description,
        image_url: m.image_url || null,
        estimated_minutes: Number(m.estimated_minutes || 0),
        is_completed: Boolean(m.is_completed),
        reason: `Perlu ditingkatkan: akurasi ${weak.subject} ${weak.accuracy_percent}% (${weak.wrong_count} soal salah)`,
        accuracy_percent: weak.accuracy_percent,
        wrong_count: weak.wrong_count,
      });
    }
    if (picked.length >= limit) break;
  }

  // Lengkapi jika masih kurang dari limit dengan materi belum selesai lainnya
  for (const m of allMaterials) {
    if (picked.length >= limit) break;
    if (usedIds.has(m.id)) continue;
    usedIds.add(m.id);
    const stat = accMap.get(m.subject);
    picked.push({
      id: Number(m.id),
      subject: m.subject,
      title: m.title,
      description: m.description,
      image_url: m.image_url || null,
      estimated_minutes: Number(m.estimated_minutes || 0),
      is_completed: Boolean(m.is_completed),
      reason: stat
        ? `Lanjutkan penguatan subtes ${m.subject} (akurasi ${stat.accuracy_percent}%)`
        : `Materi lanjutan untuk memperluas penguasaan ${m.subject}`,
      accuracy_percent: stat ? stat.accuracy_percent : null,
      wrong_count: stat ? stat.wrong_count : 0,
    });
  }

  return { mode: 'personalized', weak_subjects: activeAccuracy.slice(0, 3), items: picked };
}

// Statistik per subtes KHUSUS untuk satu attempt tryout tertentu (bukan akumulasi)
async function getTryoutAttemptSubtestStats(userId, attemptId) {
  const [[attempt]] = await pool.query(
    `SELECT a.id AS attempt_id, a.tryout_id, t.title, a.score, a.correct_count,
            a.total_questions, a.submitted_at, COALESCE(a.is_ranked, 1) AS is_ranked,
            COALESCE(a.violation_count, 0) AS violation_count
       FROM tryout_attempts a
       JOIN tryouts t ON t.id = a.tryout_id
      WHERE a.id = ? AND a.user_id = ?
      LIMIT 1`,
    [attemptId, userId]
  );
  if (!attempt) return null;

  const [rows] = await pool.query(
    `SELECT q.subtest_id, s.name AS subtest_name, q.subject,
            COUNT(*) AS total_questions,
            COALESCE(SUM(ans.is_correct), 0) AS correct_count
       FROM attempt_answers ans
       JOIN questions q ON q.id = ans.question_id
       LEFT JOIN tryout_subtests s ON s.id = q.subtest_id
      WHERE ans.attempt_id = ?
      GROUP BY q.subtest_id, s.name, q.subject
      ORDER BY COALESCE(s.sort_order, 0), q.subtest_id, q.subject`,
    [attemptId]
  );
  return { attempt, rows };
}

// Penguasaan rata-rata setiap subtes berdasarkan SELURUH riwayat tryout siswa
async function getOverallTryoutSubtestMastery(userId) {
  const [rows] = await pool.query(
    `SELECT q.subtest_id, s.name AS subtest_name, q.subject,
            COUNT(*) AS total_questions,
            COALESCE(SUM(ans.is_correct), 0) AS correct_count
       FROM attempt_answers ans
       JOIN tryout_attempts a ON a.id = ans.attempt_id
       JOIN questions q ON q.id = ans.question_id
       LEFT JOIN tryout_subtests s ON s.id = q.subtest_id
      WHERE a.user_id = ?
      GROUP BY q.subtest_id, s.name, q.subject`,
    [userId]
  );
  return rows;
}

module.exports = {
  recordActivity,
  getTotalPoints,
  getXpStats,
  getRecommendedTopics,
  getActivityDates,
  getSubjectProgress,
  getSubjectAccuracy,
  getTryoutHistory,
  getTryoutAttemptSubtestStats,
  getOverallTryoutSubtestMastery,
  countMonthlyRestores,
  applyStreakRestore,
};