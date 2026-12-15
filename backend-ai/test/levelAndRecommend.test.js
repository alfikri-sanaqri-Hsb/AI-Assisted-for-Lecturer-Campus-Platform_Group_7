const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateXpAndLevel, XP_RULES } = require('../src/utils/level');

test('level: user baru 0 XP -> level 1, butuh 200 XP ke level 2', () => {
  const r = calculateXpAndLevel({});
  assert.equal(r.xp, 0);
  assert.equal(r.level, 1);
  assert.equal(r.xp_per_level, 200);
  assert.equal(r.current_level_xp, 0);
  assert.equal(r.xp_to_next_level, 200);
  assert.equal(r.progress_percent, 0);
});

test('level: progres harian normal langsung naik ke level 2', () => {
  const r = calculateXpAndLevel({
    correctQuestions: 10,   // 100 XP
    completedMaterials: 2,  // 50 XP
    watchedVideos: 1,       // 15 XP
    completedTryouts: 1,    // 50 XP
    streakDays: 2,          // 20 XP
  });
  assert.equal(r.xp, 10 * XP_RULES.correct_question + 2 * XP_RULES.completed_material + 1 * XP_RULES.watched_video + 1 * XP_RULES.completed_tryout + 2 * XP_RULES.streak_day);
  assert.equal(r.xp, 235);
  assert.equal(r.level, 2);
  assert.equal(r.current_level_xp, 35);
  assert.equal(r.xp_to_next_level, 165);
});
