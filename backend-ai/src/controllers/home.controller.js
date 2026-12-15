const homeModel = require('../models/home.model');
const progressModel = require('../models/progress.model');
const practiceModel = require('../models/practice.model');
const videoModel = require('../models/video.model');
const mobileConfig = require('../models/mobileConfig.model');
const { toWibDate, getWibMonthKey, analyzeStreak } = require('../utils/streak');
const { calculateXpAndLevel } = require('../utils/level');
const { parseVideoUrl } = require('../utils/videoEmbed');
const { parseLiveMeetingUrl } = require('../utils/livePlatform');
const { computeLiveStatus } = require('./mentor.controller');
const { resolveSubtestMeta } = require('../utils/utbkSubtests');

const DAILY_QUESTION_TARGET = 10;
const DAILY_VIDEO_TARGET = 3;
const DAILY_MATERIAL_TARGET = 1;

// Mengubah jadwal menjadi label seperti di desain: "Besok, 10:00 WIB" atau "Sisa 3 Hari Lagi"
function formatSchedule(row, today) {
  const startsAt = new Date(row.starts_at);
  const startDate = toWibDate(startsAt);
  const daysLeft = Math.round(
    (new Date(startDate + 'T00:00:00Z') - new Date(today + 'T00:00:00Z')) / 86400000
  );
  const time = startsAt
    .toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })
    .replace('.', ':');

  let label;
  if (daysLeft <= 0) label = `Hari ini, ${time} WIB`;
  else if (daysLeft === 1) label = `Besok, ${time} WIB`;
  else label = `Sisa ${daysLeft} Hari Lagi`;

  const rec = row.recording_url ? parseVideoUrl(row.recording_url) : null;
  const platformMeta = parseLiveMeetingUrl(row.meet_url);
  const liveInfo = computeLiveStatus(startsAt, row.ends_at);
  return {
    id: Number(row.id),
    type: row.type,
    title: row.title,
    starts_at: startsAt.toISOString(),
    ends_at: row.ends_at ? new Date(row.ends_at).toISOString() : null,
    platform: row.platform || null,
    platform_type: platformMeta.platform_type,
    meeting_number: platformMeta.meeting_number,
    passcode: platformMeta.passcode,
    video_id: platformMeta.video_id,
    embed_url: platformMeta.embed_url,
    meet_url: row.meet_url || null,
    meeting_url: row.meet_url || null,
    recording_url: row.recording_url || null,
    recording_embed: rec,
    status: row.status || 'Terjadwal',
    mentor_name: row.mentor_name || null,
    notes: row.notes || null,
    label,
    ...liveInfo,
  };
}

// GET /api/home
async function getHome(req, res, next) {
  try {
    const userId = req.user.id;
    const now = new Date();
    const today = toWibDate(now);
    const monthKey = getWibMonthKey(now);

    const [
      user,
      xpStats,
      activityDates,
      restoresUsed,
      subjectProgress,
      lastMaterial,
      recentAttempts,
      schedules,
      testimonials,
      practiceToday,
      videosToday,
      materialsToday,
      promoConfig,
      banners,
      recommended,
    ] = await Promise.all([
      homeModel.getUserSummary(userId),
      progressModel.getXpStats(userId),
      progressModel.getActivityDates(userId),
      progressModel.countMonthlyRestores(userId, monthKey),
      progressModel.getSubjectProgress(userId),
      homeModel.getLastAccessedOrCompletedMaterial(userId),
      homeModel.getRecentAttempts(userId),
      homeModel.getUpcomingSchedules(),
      homeModel.getTestimonials(),
      practiceModel.countPracticeOn(userId, today),
      videoModel.countWatchedOn(userId, today),
      homeModel.countMaterialsCompletedOn(userId, today),
      mobileConfig.getHomePromo(),
      mobileConfig.listBanners({ activeOnly: true }),
      progressModel.getRecommendedTopics(userId, 5),
    ]);

    const streak = analyzeStreak(activityDates, { now, restoresUsedThisMonth: restoresUsed });
    const streakDays = streak.streak_days;
    const levelInfo = calculateXpAndLevel({ ...xpStats, streakDays });
    const totalPoints = levelInfo.xp;

    // Lanjutkan Belajar (Dynamic Progress): subtes & materi terakhir yang diakses/diselesaikan
    let continueLearning = null;
    if (lastMaterial) {
      const subject = subjectProgress.find((s) => s.subject === lastMaterial.subject);
      const total = subject ? Number(subject.materials_total) : 0;
      const completed = subject ? Number(subject.materials_completed) : 0;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      const meta = resolveSubtestMeta({
        subtestId: lastMaterial.last_subtest_id,
        subject: lastMaterial.subject,
      });
      continueLearning = {
        subtest_id: meta.subtest_id,
        subtest_name: meta.subtest_name || lastMaterial.subject,
        subject: lastMaterial.subject,
        material_id: Number(lastMaterial.material_id),
        material_title: lastMaterial.title,
        last_material_title: lastMaterial.title,
        materials_completed: completed,
        materials_total: total,
        progress_percentage: pct,
        progress_percent: pct,
        last_accessed_at: lastMaterial.accessed_at ? new Date(lastMaterial.accessed_at).toISOString() : null,
      };
    }

    // Misi Harian: otomatis reset tiap 00:00 WIB & auto-checklist saat aktivitas hari ini terpenuhi
    const todayAttempts = recentAttempts.filter((a) => toWibDate(new Date(a.submitted_at)) === today);
    const tryoutAnsweredToday = todayAttempts.reduce((sum, a) => sum + Number(a.answered), 0);
    const questionsToday = tryoutAnsweredToday + practiceToday;
    const nowIso = now.toISOString();

    const qDone = questionsToday >= DAILY_QUESTION_TARGET;
    const vDone = videosToday >= DAILY_VIDEO_TARGET;
    const mDone = materialsToday.total >= DAILY_MATERIAL_TARGET;

    const dailyMissions = [
      {
        id: 'latihan_soal',
        title: 'Kerjakan 10 Soal Latihan',
        progress: Math.min(questionsToday, DAILY_QUESTION_TARGET),
        target: DAILY_QUESTION_TARGET,
        is_completed: qDone,
        is_done: qDone,
        completed_at: qDone ? (todayAttempts[0] ? new Date(todayAttempts[0].submitted_at).toISOString() : nowIso) : null,
      },
      {
        id: 'tonton_video',
        title: 'Tonton 3 Video Materi',
        progress: Math.min(videosToday, DAILY_VIDEO_TARGET),
        target: DAILY_VIDEO_TARGET,
        is_completed: vDone,
        is_done: vDone,
        completed_at: vDone ? nowIso : null,
      },
      {
        id: 'baca_materi',
        title: 'Selesaikan 1 Materi Belajar',
        progress: Math.min(materialsToday.total, DAILY_MATERIAL_TARGET),
        target: DAILY_MATERIAL_TARGET,
        is_completed: mDone,
        is_done: mDone,
        completed_at: mDone && materialsToday.last_at ? new Date(materialsToday.last_at).toISOString() : (mDone ? nowIso : null),
      },
    ];

    return res.json({
      success: true,
      message: 'Data halaman home',
      data: {
        user: {
          full_name: user ? user.full_name : null,
          email: user ? user.email : null,
          major: user ? user.major : null,
          university: user ? user.university : null,
          profile_picture: user ? user.profile_picture : null,
          avatar_url: user ? user.profile_picture : null,
          is_premium: user ? Boolean(user.is_premium) : false,
        },
        points: totalPoints,
        level_info: levelInfo,
        streak_days: streakDays,
        streak,
        continue_learning: continueLearning,
        recommended_topics: recommended.items,
        recommended_mode: recommended.mode,
        daily_missions_date: today,
        daily_missions: dailyMissions,
        banners,
        promo: promoConfig && promoConfig.is_active !== false ? promoConfig : null,
        schedules: schedules.map((s) => formatSchedule(s, today)),
        testimonials: testimonials.map((t) => ({
          id: t.id,
          name: t.name,
          university: t.university,
          message: t.message,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getHome };
