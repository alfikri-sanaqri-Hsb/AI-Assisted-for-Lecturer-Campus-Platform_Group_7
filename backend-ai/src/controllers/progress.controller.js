const progressModel = require('../models/progress.model');
const { getWibMonthKey, analyzeStreak, MONTHLY_RESTORE_LIMIT } = require('../utils/streak');
const { calculateXpAndLevel } = require('../utils/level');
const { OFFICIAL_SUBTESTS, resolveSubtestMeta } = require('../utils/utbkSubtests');
const aiModel = require('../models/ai.model');

function toScorePercentage(score) {
  const n = Number(score || 0);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((n / 1000) * 100)));
}

function groupSubtestStats(rows) {
  const byId = new Map();
  for (const r of rows) {
    const meta = resolveSubtestMeta({
      subtestId: r.subtest_id,
      subtestName: r.subtest_name,
      subject: r.subject,
    });
    const key = meta.subtest_id ? `id:${meta.subtest_id}` : `name:${meta.subtest_name || 'Subtes'}`;
    if (!byId.has(key)) {
      byId.set(key, {
        subtest_id: meta.subtest_id,
        subtest_name: meta.subtest_name || r.subtest_name || r.subject || 'Subtes',
        total_questions: 0,
        correct_count: 0,
      });
    }
    const item = byId.get(key);
    item.total_questions += Number(r.total_questions || 0);
    item.correct_count += Number(r.correct_count || 0);
  }
  return Array.from(byId.values())
    .sort((a, b) => (a.subtest_id || 999) - (b.subtest_id || 999))
    .map((item) => {
      const wrong = Math.max(0, item.total_questions - item.correct_count);
      const pct = item.total_questions > 0
        ? Math.min(100, Math.round((item.correct_count / item.total_questions) * 100))
        : 0;
      const score = item.total_questions > 0
        ? Math.round((item.correct_count / item.total_questions) * 100000) / 100
        : 0;
      return {
        ...item,
        wrong_count: wrong,
        accuracy_percent: pct,
        mastery_percent: pct,
        score,
      };
    });
}

function buildFullSubtestMastery(rows) {
  const byId = new Map();
  for (const st of OFFICIAL_SUBTESTS) {
    byId.set(st.id, {
      subtest_id: st.id,
      subtest_name: st.name,
      total_questions: 0,
      correct_count: 0,
    });
  }
  for (const r of rows) {
    const meta = resolveSubtestMeta({
      subtestId: r.subtest_id,
      subtestName: r.subtest_name,
      subject: r.subject,
    });
    if (meta.subtest_id && byId.has(meta.subtest_id)) {
      const item = byId.get(meta.subtest_id);
      item.total_questions += Number(r.total_questions || 0);
      item.correct_count += Number(r.correct_count || 0);
    }
  }
  const items = Array.from(byId.values())
    .sort((a, b) => a.subtest_id - b.subtest_id)
    .map((item) => {
      const wrong = Math.max(0, item.total_questions - item.correct_count);
      const pct = item.total_questions > 0
        ? Math.min(100, Math.round((item.correct_count / item.total_questions) * 100))
        : 0;
      const score = item.total_questions > 0
        ? Math.round((item.correct_count / item.total_questions) * 100000) / 100
        : 0;
      return {
        ...item,
        wrong_count: wrong,
        accuracy_percent: pct,
        mastery_percent: pct,
        score,
        is_strongest: false,
        is_weakest: false,
      };
    });

  const attempted = items.filter((it) => it.total_questions > 0);
  let strongest = null;
  let weakest = null;
  if (attempted.length > 0) {
    const sortedDesc = attempted.slice().sort((a, b) => (b.mastery_percent - a.mastery_percent) || (b.correct_count - a.correct_count));
    const sortedAsc = attempted.slice().sort((a, b) => (a.mastery_percent - b.mastery_percent) || (b.wrong_count - a.wrong_count));
    strongest = sortedDesc[0];
    weakest = sortedAsc[0];
    strongest.is_strongest = true;
    if (weakest.subtest_id !== strongest.subtest_id) {
      weakest.is_weakest = true;
    }
  }

  return { items, strongest, weakest };
}

// Menggabungkan progres materi dan akurasi per subtes
function buildSubjects(progressRows, accuracyRows) {
  const accuracyMap = new Map(accuracyRows.map((r) => [r.subject, r]));

  return progressRows.map((r) => {
    const total = Number(r.materials_total);
    const completed = Number(r.materials_completed);
    const acc = accuracyMap.get(r.subject);
    const answered = acc ? Number(acc.answered) : 0;
    const correct = acc ? Number(acc.correct) : 0;

    return {
      subject: r.subject,
      materials_total: total,
      materials_completed: completed,
      progress_percent: total > 0 ? Math.round((completed / total) * 100) : 0,
      questions_answered: answered,
      questions_correct: correct,
      accuracy_percent: answered > 0 ? Math.round((correct / answered) * 100) : null,
    };
  });
}

// GET /api/progress/summary
async function getSummary(req, res, next) {
  try {
    const userId = req.user.id;
    const now = new Date();
    const monthKey = getWibMonthKey(now);

    const [xpStats, activityDates, restoresUsed] = await Promise.all([
      progressModel.getXpStats(userId),
      progressModel.getActivityDates(userId),
      progressModel.countMonthlyRestores(userId, monthKey),
    ]);

    const streak = analyzeStreak(activityDates, { now, restoresUsedThisMonth: restoresUsed });
    const levelInfo = calculateXpAndLevel({ ...xpStats, streakDays: streak.streak_days });

    return res.json({
      success: true,
      message: 'Ringkasan progres',
      data: {
        total_points: levelInfo.xp,
        streak_days: streak.streak_days,
        last_activity_date: streak.last_activity_date,
        level_info: levelInfo,
        streak,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/progress/streak
async function getStreak(req, res, next) {
  try {
    const userId = req.user.id;
    const now = new Date();
    const monthKey = getWibMonthKey(now);
    const [activityDates, restoresUsed] = await Promise.all([
      progressModel.getActivityDates(userId),
      progressModel.countMonthlyRestores(userId, monthKey),
    ]);
    const streak = analyzeStreak(activityDates, { now, restoresUsedThisMonth: restoresUsed });
    return res.json({
      success: true,
      message: 'Status streak belajar',
      data: streak,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/progress/streak/restore
async function restoreStreak(req, res, next) {
  try {
    const userId = req.user.id;
    const now = new Date();
    const monthKey = getWibMonthKey(now);

    const [activityDates, restoresUsed] = await Promise.all([
      progressModel.getActivityDates(userId),
      progressModel.countMonthlyRestores(userId, monthKey),
    ]);
    const current = analyzeStreak(activityDates, { now, restoresUsedThisMonth: restoresUsed });

    if (current.status === 'safe' || current.status === 'at_risk') {
      return res.status(400).json({
        success: false,
        message: 'Streak kamu masih aktif, tidak perlu di-restore.',
        data: current,
      });
    }
    if (current.restore_quota.remaining <= 0) {
      return res.status(422).json({
        success: false,
        message: `Jatah restore streak bulan ini sudah habis (maksimal ${MONTHLY_RESTORE_LIMIT}x per bulan).`,
        data: current,
      });
    }
    if (!current.can_restore || current.missed_dates.length === 0) {
      return res.status(422).json({
        success: false,
        message: 'Streak sudah terlewat terlalu lama sehingga tidak dapat di-restore.',
        data: current,
      });
    }

    await progressModel.applyStreakRestore(userId, {
      monthKey,
      missedDates: current.missed_dates,
      restoredStreakDays: current.restorable_streak,
    });

    const updatedDates = await progressModel.getActivityDates(userId);
    const updated = analyzeStreak(updatedDates, { now, restoresUsedThisMonth: restoresUsed + 1 });

    return res.status(200).json({
      success: true,
      message: `Streak ${updated.streak_days} hari berhasil dipulihkan! Sisa jatah restore bulan ini: ${updated.restore_quota.remaining}x.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/progress/overview
async function getOverview(req, res, next) {
  try {
    const userId = req.user.id;
    const now = new Date();
    const monthKey = getWibMonthKey(now);

    const [xpStats, activityDates, restoresUsed, subjectProgress, subjectAccuracy, tryouts, masteryRows] =
      await Promise.all([
        progressModel.getXpStats(userId),
        progressModel.getActivityDates(userId),
        progressModel.countMonthlyRestores(userId, monthKey),
        progressModel.getSubjectProgress(userId),
        progressModel.getSubjectAccuracy(userId),
        progressModel.getTryoutHistory(userId),
        progressModel.getOverallTryoutSubtestMastery(userId),
      ]);

    const streak = analyzeStreak(activityDates, { now, restoresUsedThisMonth: restoresUsed });
    const levelInfo = calculateXpAndLevel({ ...xpStats, streakDays: streak.streak_days });
    const subjects = buildSubjects(subjectProgress, subjectAccuracy);
    const masteryResult = buildFullSubtestMastery(masteryRows);
    const subtestMastery = masteryResult.items;

    const overallTryoutAvgScore = tryouts.length > 0
      ? Math.round((tryouts.reduce((acc, t) => acc + Number(t.score || 0), 0) / tryouts.length) * 100) / 100
      : 0;

    // Kekuatan: 2 subtes dengan akurasi tertinggi
    // Perlu ditingkatkan: 2 subtes dengan akurasi terendah (tidak boleh sama dengan kekuatan)
    const ranked = subjects
      .filter((s) => s.accuracy_percent !== null)
      .sort((a, b) => b.accuracy_percent - a.accuracy_percent);
    const strengths = ranked.slice(0, 2).map((s) => s.subject);
    const improvements = ranked
      .slice()
      .reverse()
      .filter((s) => !strengths.includes(s.subject))
      .slice(0, 2)
      .map((s) => s.subject);

    return res.json({
      success: true,
      message: 'Ringkasan halaman progres',
      data: {
        summary: {
          total_points: levelInfo.xp,
          streak_days: streak.streak_days,
          current_streak: streak.streak_days,
          consistency_days: streak.streak_days,
          last_activity_date: streak.last_activity_date,
          average_tryout_score: overallTryoutAvgScore,
          overall_tryout_avg_score: overallTryoutAvgScore,
          total_tryouts: tryouts.length,
          level_info: levelInfo,
          streak,
        },
        average_tryout_score: overallTryoutAvgScore,
        consistency_days: streak.streak_days,
        current_streak: streak.streak_days,
        strongest_subtest: masteryResult.strongest,
        weakest_subtest: masteryResult.weakest,
        tryouts: tryouts.map((t) => {
          const score = Number(t.score || 0);
          return {
            attempt_id: t.attempt_id,
            tryout_id: t.tryout_id,
            title: t.title,
            score,
            score_percentage: toScorePercentage(score),
            correct_count: t.correct_count,
            total_questions: t.total_questions,
            violation_count: Number(t.violation_count || 0),
            submitted_at: t.submitted_at,
          };
        }),
        subtest_mastery: subtestMastery,
        subjects,
        strengths,
        improvements,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/progress/tryout-stats?attempt_id=...
// Statistik per subtes khusus 1 attempt tryout yang dipilih (default: attempt terbaru)
async function getTryoutStats(req, res, next) {
  try {
    const userId = req.user.id;
    const attempts = await progressModel.getTryoutHistory(userId);
    if (attempts.length === 0) {
      return res.json({
        success: true,
        message: 'Belum ada riwayat tryout',
        data: { selected_attempt: null, attempts: [], subtests: [] },
      });
    }

    let targetAttemptId = Number(attempts[0].attempt_id);
    if (req.query.attempt_id !== undefined && req.query.attempt_id !== '') {
      const parsed = Number(req.query.attempt_id);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        return res.status(400).json({ success: false, message: 'Parameter attempt_id tidak valid' });
      }
      targetAttemptId = parsed;
    }

    const detail = await progressModel.getTryoutAttemptSubtestStats(userId, targetAttemptId);
    if (!detail) {
      return res.status(404).json({ success: false, message: 'Riwayat tryout tidak ditemukan' });
    }

    const subtests = groupSubtestStats(detail.rows);
    const score = Number(detail.attempt.score || 0);

    return res.json({
      success: true,
      message: 'Statistik tryout per subtes',
      data: {
        selected_attempt: {
          attempt_id: Number(detail.attempt.attempt_id),
          tryout_id: Number(detail.attempt.tryout_id),
          title: detail.attempt.title,
          score,
          score_percentage: toScorePercentage(score),
          correct_count: Number(detail.attempt.correct_count || 0),
          total_questions: Number(detail.attempt.total_questions || 0),
          is_ranked: Boolean(detail.attempt.is_ranked),
          violation_count: Number(detail.attempt.violation_count || 0),
          submitted_at: detail.attempt.submitted_at,
        },
        attempts: attempts.map((a) => ({
          attempt_id: Number(a.attempt_id),
          tryout_id: Number(a.tryout_id),
          title: a.title,
          score: Number(a.score || 0),
          score_percentage: toScorePercentage(a.score),
          submitted_at: a.submitted_at,
        })),
        subtests,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/progress/statistics (alias: /api/progress/study-stats)
// Data 100% real dari database: rata-rata skor tryout, konsistensi streak aktif, 7 subtes UTBK, & AI insight terakhir
async function getStudyStatistics(req, res, next) {
  try {
    const userId = req.user.id;
    const now = new Date();
    const monthKey = getWibMonthKey(now);

    const [activityDates, restoresUsed, tryouts, masteryRows, latestInsightRow] = await Promise.all([
      progressModel.getActivityDates(userId),
      progressModel.countMonthlyRestores(userId, monthKey),
      progressModel.getTryoutHistory(userId),
      progressModel.getOverallTryoutSubtestMastery(userId),
      aiModel.getLatestInsight(userId).catch(() => null),
    ]);

    const streak = analyzeStreak(activityDates, { now, restoresUsedThisMonth: restoresUsed });
    const averageTryoutScore = tryouts.length > 0
      ? Math.round((tryouts.reduce((acc, t) => acc + Number(t.score || 0), 0) / tryouts.length) * 100) / 100
      : 0;
    const { items: subtestMastery, strongest, weakest } = buildFullSubtestMastery(masteryRows);

    let latestInsight = null;
    if (latestInsightRow && latestInsightRow.output_json) {
      try {
        const parsed = typeof latestInsightRow.output_json === 'string'
          ? JSON.parse(latestInsightRow.output_json)
          : latestInsightRow.output_json;
        latestInsight = {
          id: latestInsightRow.id,
          summary: parsed.summary || '',
          strengths: parsed.strengths || [],
          weaknesses: parsed.weaknesses || [],
          recommendations: parsed.recommendations || [],
          motivation: parsed.motivation || '',
          created_at: latestInsightRow.created_at,
        };
      } catch {
        latestInsight = null;
      }
    }

    return res.json({
      success: true,
      message: 'Statistik belajar',
      data: {
        average_tryout_score: averageTryoutScore,
        consistency_days: streak.streak_days,
        current_streak: streak.streak_days,
        total_tryouts: tryouts.length,
        subtest_mastery: subtestMastery,
        strongest_subtest: strongest,
        weakest_subtest: weakest,
        ai_insight: latestInsight,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSummary,
  getOverview,
  getTryoutStats,
  getStudyStatistics,
  getStreak,
  restoreStreak,
  buildSubjects,
  buildFullSubtestMastery,
};