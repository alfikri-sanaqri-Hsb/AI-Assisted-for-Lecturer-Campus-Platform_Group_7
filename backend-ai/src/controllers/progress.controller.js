const progressModel = require('../models/progress.model');
const { toWibDate, getWibMonthKey, analyzeStreak, MONTHLY_RESTORE_LIMIT } = require('../utils/streak');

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

    const [totalPoints, activityDates, restoresUsed] = await Promise.all([
      progressModel.getTotalPoints(userId),
      progressModel.getActivityDates(userId),
      progressModel.countMonthlyRestores(userId, monthKey),
    ]);

    const streak = analyzeStreak(activityDates, { now, restoresUsedThisMonth: restoresUsed });

    return res.json({
      success: true,
      message: 'Ringkasan progres',
      data: {
        total_points: totalPoints,
        streak_days: streak.streak_days,
        last_activity_date: streak.last_activity_date,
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

    const [totalPoints, activityDates, restoresUsed, subjectProgress, subjectAccuracy, tryouts] =
      await Promise.all([
        progressModel.getTotalPoints(userId),
        progressModel.getActivityDates(userId),
        progressModel.countMonthlyRestores(userId, monthKey),
        progressModel.getSubjectProgress(userId),
        progressModel.getSubjectAccuracy(userId),
        progressModel.getTryoutHistory(userId),
      ]);

    const streak = analyzeStreak(activityDates, { now, restoresUsedThisMonth: restoresUsed });
    const subjects = buildSubjects(subjectProgress, subjectAccuracy);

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
          total_points: totalPoints,
          streak_days: streak.streak_days,
          last_activity_date: streak.last_activity_date,
          streak,
        },
        tryouts: tryouts.map((t) => ({
          attempt_id: t.attempt_id,
          tryout_id: t.tryout_id,
          title: t.title,
          score: Number(t.score),
          correct_count: t.correct_count,
          total_questions: t.total_questions,
          submitted_at: t.submitted_at,
        })),
        subjects,
        strengths,
        improvements,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getSummary, getOverview, getStreak, restoreStreak, buildSubjects };