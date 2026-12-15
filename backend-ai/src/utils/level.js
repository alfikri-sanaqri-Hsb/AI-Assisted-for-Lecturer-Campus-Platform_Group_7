/**
 * SISTEM XP & LEVEL SISWA
 * Mengubah progres belajar menjadi XP yang terasa progresif (tidak terlalu sulit naik level):
 *  - 1 soal dijawab benar (tryout / latihan) : +10 XP
 *  - 1 materi diselesaikan                   : +25 XP
 *  - 1 video ditonton                        : +15 XP
 *  - 1 tryout diselesaikan                   : +50 XP
 *  - Bonus streak aktif                      : +10 XP / hari streak
 * Ambang naik level default: 200 XP per level (bisa diubah via XP_PER_LEVEL).
 */

const XP_RULES = {
  correct_question: 10,
  completed_material: 25,
  watched_video: 15,
  completed_tryout: 50,
  streak_day: 10,
};

const DEFAULT_XP_PER_LEVEL = Number(process.env.XP_PER_LEVEL) || 200;

const LEVEL_TITLES = [
  'Pemula UTBK',
  'Pejuang UTBK',
  'Penjelajah Materi',
  'Ahli Latihan',
  'Master Tryout',
  'Calon Mahasiswa PTN',
];

function getLevelTitle(level) {
  const idx = Math.min(Math.max(1, Number(level)) - 1, LEVEL_TITLES.length - 1);
  return LEVEL_TITLES[idx];
}

function calculateXpAndLevel({
  correctQuestions = 0,
  completedMaterials = 0,
  watchedVideos = 0,
  completedTryouts = 0,
  streakDays = 0,
  xpPerLevel = DEFAULT_XP_PER_LEVEL,
} = {}) {
  const step = Math.max(50, Number(xpPerLevel) || DEFAULT_XP_PER_LEVEL);
  const breakdown = {
    questions_xp: Number(correctQuestions || 0) * XP_RULES.correct_question,
    materials_xp: Number(completedMaterials || 0) * XP_RULES.completed_material,
    videos_xp: Number(watchedVideos || 0) * XP_RULES.watched_video,
    tryouts_xp: Number(completedTryouts || 0) * XP_RULES.completed_tryout,
    streak_xp: Number(streakDays || 0) * XP_RULES.streak_day,
  };
  const xp = Object.values(breakdown).reduce((sum, v) => sum + v, 0);
  const level = Math.floor(xp / step) + 1;
  const currentLevelXp = xp % step;
  const xpToNextLevel = step - currentLevelXp;
  const progressPercent = Math.round((currentLevelXp / step) * 100);

  return {
    xp,
    level,
    title: getLevelTitle(level),
    xp_per_level: step,
    current_level_xp: currentLevelXp,
    xp_to_next_level: xpToNextLevel,
    progress_percent: progressPercent,
    breakdown,
  };
}

module.exports = { XP_RULES, DEFAULT_XP_PER_LEVEL, getLevelTitle, calculateXpAndLevel };
