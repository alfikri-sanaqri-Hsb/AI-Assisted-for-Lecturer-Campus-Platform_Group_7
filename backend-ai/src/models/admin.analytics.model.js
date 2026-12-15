const pool = require('../config/database');
const { toWibDate } = require('../utils/streak');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function addDaysIso(isoDate, delta) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

/**
 * Bangun rentang tanggal inklusif (YYYY-MM-DD) untuk grafik analitik.
 * Default: 30 hari terakhir (WIB). Maksimal 365 hari.
 */
function buildDateRange({ days = 30, startDate = null, endDate = null } = {}) {
  const today = toWibDate();
  let end = endDate && DATE_RE.test(endDate) ? endDate : today;
  let start;
  if (startDate && DATE_RE.test(startDate)) {
    start = startDate;
  } else {
    const safeDays = Math.min(Math.max(Number(days) || 30, 1), 365);
    start = addDaysIso(end, -(safeDays - 1));
  }
  if (start > end) {
    const tmp = start;
    start = end;
    end = tmp;
  }

  const dates = [];
  let cursor = start;
  let guard = 0;
  while (cursor <= end && guard < 366) {
    dates.push(cursor);
    cursor = addDaysIso(cursor, 1);
    guard += 1;
  }

  return {
    start_date: dates[0],
    end_date: dates[dates.length - 1],
    days: dates.length,
    dates,
  };
}

function normalizeStage(rawStatus) {
  const s = String(rawStatus || 'draft').toLowerCase().trim();
  if (s === 'published') return 'published';
  if (s === 'approved') return 'approved';
  if (s === 'rejected') return 'rejected';
  if (s === 'pending_review' || s === 'review' || s === 'submitted') return 'pending_review';
  return 'draft';
}

function emptyStageBucket() {
  return { draft: 0, pending_review: 0, approved: 0, published: 0, rejected: 0 };
}

function toIsoDateKey(val) {
  if (!val) return null;
  if (val instanceof Date) {
    // Gunakan UTC/local YYYY-MM-DD secara konsisten
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(val).trim();
  return DATE_RE.test(s.slice(0, 10)) ? s.slice(0, 10) : null;
}

async function getAnalytics(options = {}) {
  const range = buildDateRange(options);
  const { start_date: startDate, end_date: endDate, dates } = range;

  // 1. Tren pendaftar baru (Siswa vs Mentor) per tanggal (WIB = +07:00)
  const [regDailyRows] = await pool.query(
    `SELECT DATE(CONVERT_TZ(created_at, '+00:00', '+07:00')) AS day,
            role,
            COUNT(*) AS cnt
       FROM users
      WHERE role IN ('student', 'mentor')
        AND DATE(CONVERT_TZ(created_at, '+00:00', '+07:00')) BETWEEN ? AND ?
      GROUP BY day, role`,
    [startDate, endDate]
  );

  const [regTotalRows] = await pool.query(
    `SELECT role, COUNT(*) AS cnt
       FROM users
      WHERE role IN ('student', 'mentor')
      GROUP BY role`
  );

  const regByDate = new Map(dates.map((d) => [d, { date: d, students: 0, mentors: 0 }]));
  let studentsInPeriod = 0;
  let mentorsInPeriod = 0;
  for (const r of regDailyRows) {
    const key = toIsoDateKey(r.day);
    const cnt = Number(r.cnt || 0);
    const slot = key ? regByDate.get(key) : null;
    if (r.role === 'student') {
      studentsInPeriod += cnt;
      if (slot) slot.students += cnt;
    } else if (r.role === 'mentor') {
      mentorsInPeriod += cnt;
      if (slot) slot.mentors += cnt;
    }
  }

  let totalStudents = 0;
  let totalMentors = 0;
  for (const r of regTotalRows) {
    if (r.role === 'student') totalStudents = Number(r.cnt || 0);
    if (r.role === 'mentor') totalMentors = Number(r.cnt || 0);
  }

  // 2. Distribusi tahap kurasi konten akademik (materials, questions, tryouts)
  const [[matRows], [qRows], [toRows]] = await Promise.all([
    pool.query('SELECT status, COUNT(*) AS cnt FROM materials GROUP BY status'),
    pool.query('SELECT status, COUNT(*) AS cnt FROM questions GROUP BY status'),
    pool.query('SELECT status, COUNT(*) AS cnt FROM tryouts GROUP BY status'),
  ]);

  const byType = {
    materials: emptyStageBucket(),
    questions: emptyStageBucket(),
    tryouts: emptyStageBucket(),
  };
  const totals = emptyStageBucket();

  const fillBucket = (rows, target) => {
    for (const r of rows) {
      const stage = normalizeStage(r.status);
      const cnt = Number(r.cnt || 0);
      target[stage] += cnt;
      totals[stage] += cnt;
    }
  };
  fillBucket(matRows, byType.materials);
  fillBucket(qRows, byType.questions);
  fillBucket(toRows, byType.tryouts);

  const totalContent =
    totals.draft + totals.pending_review + totals.approved + totals.published + totals.rejected;

  const stages = [
    { key: 'draft', label: 'Draft', count: totals.draft },
    { key: 'pending_review', label: 'Menunggu Verifikasi', count: totals.pending_review },
    { key: 'approved', label: 'Disetujui', count: totals.approved },
    { key: 'published', label: 'Terbit', count: totals.published },
    { key: 'rejected', label: 'Ditolak / Perlu Revisi', count: totals.rejected },
  ];

  // 3. Aktivitas belajar siswa (total sepanjang waktu + tren harian per periode)
  const [
    [tryoutDaily],
    [materialDaily],
    [practiceDaily],
    [videoDaily],
    [activeDaily],
    [[allTryouts]],
    [[allMaterials]],
    [[allPractices]],
    [[allVideos]],
    [[allActiveUsers]],
    [[periodActiveUsers]],
  ] = await Promise.all([
    pool.query(
      `SELECT DATE(CONVERT_TZ(submitted_at, '+00:00', '+07:00')) AS day, COUNT(*) AS cnt
         FROM tryout_attempts
        WHERE DATE(CONVERT_TZ(submitted_at, '+00:00', '+07:00')) BETWEEN ? AND ?
        GROUP BY day`,
      [startDate, endDate]
    ),
    pool.query(
      `SELECT DATE(CONVERT_TZ(completed_at, '+00:00', '+07:00')) AS day, COUNT(*) AS cnt
         FROM user_material_progress
        WHERE DATE(CONVERT_TZ(completed_at, '+00:00', '+07:00')) BETWEEN ? AND ?
        GROUP BY day`,
      [startDate, endDate]
    ),
    pool.query(
      `SELECT answered_date AS day, COUNT(*) AS cnt
         FROM practice_answers
        WHERE answered_date BETWEEN ? AND ?
        GROUP BY answered_date`,
      [startDate, endDate]
    ),
    pool.query(
      `SELECT watched_date AS day, COUNT(*) AS cnt
         FROM user_video_views
        WHERE watched_date BETWEEN ? AND ?
        GROUP BY watched_date`,
      [startDate, endDate]
    ),
    pool.query(
      `SELECT activity_date AS day, COUNT(DISTINCT user_id) AS cnt
         FROM user_activity_days
        WHERE activity_date BETWEEN ? AND ?
        GROUP BY activity_date`,
      [startDate, endDate]
    ),
    pool.query('SELECT COUNT(*) AS cnt FROM tryout_attempts'),
    pool.query('SELECT COUNT(*) AS cnt FROM user_material_progress'),
    pool.query('SELECT COUNT(*) AS cnt FROM practice_answers'),
    pool.query('SELECT COUNT(*) AS cnt FROM user_video_views'),
    pool.query('SELECT COUNT(DISTINCT user_id) AS cnt FROM user_activity_days'),
    pool.query(
      'SELECT COUNT(DISTINCT user_id) AS cnt FROM user_activity_days WHERE activity_date BETWEEN ? AND ?',
      [startDate, endDate]
    ),
  ]);

  const actByDate = new Map(
    dates.map((d) => [
      d,
      {
        date: d,
        tryout_attempts: 0,
        materials_completed: 0,
        practice_answers: 0,
        videos_watched: 0,
        active_students: 0,
      },
    ])
  );

  const sumInto = (rows, field) => {
    let total = 0;
    for (const r of rows) {
      const key = toIsoDateKey(r.day);
      const cnt = Number(r.cnt || 0);
      total += cnt;
      const slot = key ? actByDate.get(key) : null;
      if (slot) slot[field] += cnt;
    }
    return total;
  };

  const inPeriod = {
    tryout_attempts: sumInto(tryoutDaily, 'tryout_attempts'),
    materials_completed: sumInto(materialDaily, 'materials_completed'),
    practice_answers: sumInto(practiceDaily, 'practice_answers'),
    videos_watched: sumInto(videoDaily, 'videos_watched'),
    active_students: Number((periodActiveUsers && periodActiveUsers.cnt) || 0),
  };

  const allTime = {
    tryout_attempts: Number((allTryouts && allTryouts.cnt) || 0),
    materials_completed: Number((allMaterials && allMaterials.cnt) || 0),
    practice_answers: Number((allPractices && allPractices.cnt) || 0),
    videos_watched: Number((allVideos && allVideos.cnt) || 0),
    active_students: Number((allActiveUsers && allActiveUsers.cnt) || 0),
  };

  // 4. Performa Mentor
  const [mentorRows] = await pool.query(
    `SELECT m.id, m.user_id, m.name, u.email, m.subjects, m.status, m.rating, m.is_active,
            (SELECT COUNT(*) FROM materials mt WHERE mt.author_id = m.user_id) AS materials_count,
            (SELECT COUNT(*) FROM questions q WHERE q.author_id = m.user_id) AS questions_count,
            (SELECT COUNT(*) FROM tryouts t WHERE t.author_id = m.user_id) AS tryouts_count,
            (
              (SELECT COUNT(*) FROM materials mt WHERE mt.author_id = m.user_id AND mt.status = 'published') +
              (SELECT COUNT(*) FROM questions q WHERE q.author_id = m.user_id AND q.status = 'published') +
              (SELECT COUNT(*) FROM tryouts t WHERE t.author_id = m.user_id AND t.status = 'published')
            ) AS published_count,
            (
              (SELECT COUNT(*) FROM materials mt WHERE mt.author_id = m.user_id AND mt.status IN ('pending_review', 'review')) +
              (SELECT COUNT(*) FROM questions q WHERE q.author_id = m.user_id AND q.status IN ('pending_review', 'review')) +
              (SELECT COUNT(*) FROM tryouts t WHERE t.author_id = m.user_id AND t.status IN ('pending_review', 'review'))
            ) AS pending_count
       FROM mentors m
       LEFT JOIN users u ON u.id = m.user_id
      ORDER BY published_count DESC, m.id ASC`
  );

  const mentorPerformance = mentorRows.map((m) => {
    const materialsCount = Number(m.materials_count || 0);
    const questionsCount = Number(m.questions_count || 0);
    const tryoutsCount = Number(m.tryouts_count || 0);
    return {
      id: Number(m.id),
      user_id: m.user_id ? Number(m.user_id) : null,
      name: m.name,
      email: m.email || null,
      subjects: m.subjects || null,
      status: m.status || (m.is_active ? 'Aktif' : 'Nonaktif'),
      rating: m.rating !== null && m.rating !== undefined ? Number(m.rating) : null,
      materials_count: materialsCount,
      questions_count: questionsCount,
      tryouts_count: tryoutsCount,
      published_count: Number(m.published_count || 0),
      pending_count: Number(m.pending_count || 0),
      total_content: materialsCount + questionsCount + tryoutsCount,
    };
  });

  return {
    period: {
      start_date: startDate,
      end_date: endDate,
      days: range.days,
    },
    registrations: {
      summary: {
        students_in_period: studentsInPeriod,
        mentors_in_period: mentorsInPeriod,
        total_students: totalStudents,
        total_mentors: totalMentors,
      },
      timeline: Array.from(regByDate.values()),
    },
    content_distribution: {
      totals: { ...totals, total: totalContent },
      stages,
      by_type: byType,
    },
    learning_activity: {
      all_time: allTime,
      in_period: inPeriod,
      timeline: Array.from(actByDate.values()),
    },
    mentor_performance: mentorPerformance,
  };
}

module.exports = {
  buildDateRange,
  normalizeStage,
  getAnalytics,
};
