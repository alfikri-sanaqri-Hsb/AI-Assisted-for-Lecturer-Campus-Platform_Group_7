const test = require('node:test');
const assert = require('node:assert/strict');

// Mock database pool sebelum model dimuat
const dbPath = require.resolve('../src/config/database');
const state = { answer: () => [[]] };
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: {
    query: async (sql, params) => state.answer(sql, params),
  },
};

const { buildDateRange, normalizeStage } = require('../src/models/admin.analytics.model');
const analyticsController = require('../src/controllers/admin.analytics.controller');

function call(fn, req = {}) {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      status(c) { this.statusCode = c; return this; },
      json(body) { resolve({ status: this.statusCode, body }); },
    };
    fn({ query: {}, params: {}, body: {}, user: { id: 1, role: 'admin' }, ...req }, res, (err) => {
      if (err) resolve({ status: err.statusCode || 500, body: { success: false, message: err.message } });
      else reject(new Error('next tanpa error'));
    });
  });
}

test('analytics: buildDateRange menghasilkan rentang inklusif dan menukar bila terbalik', () => {
  const r = buildDateRange({ startDate: '2026-12-10', endDate: '2026-12-12' });
  assert.equal(r.days, 3);
  assert.deepEqual(r.dates, ['2026-12-10', '2026-12-11', '2026-12-12']);

  const swapped = buildDateRange({ startDate: '2026-12-12', endDate: '2026-12-10' });
  assert.deepEqual(swapped.dates, ['2026-12-10', '2026-12-11', '2026-12-12']);
});

test('analytics: normalizeStage memetakan review/submitted ke pending_review', () => {
  assert.equal(normalizeStage('review'), 'pending_review');
  assert.equal(normalizeStage('pending_review'), 'pending_review');
  assert.equal(normalizeStage('SUBMITTED'), 'pending_review');
  assert.equal(normalizeStage('published'), 'published');
  assert.equal(normalizeStage('rejected'), 'rejected');
  assert.equal(normalizeStage('approved'), 'approved');
  assert.equal(normalizeStage('draft'), 'draft');
});

test('analytics: GET /api/admin/analytics mengembalikan 4 blok utama + timeline latihan soal', async () => {
  state.answer = (sql) => {
    if (/FROM users/.test(sql) && /BETWEEN/.test(sql)) {
      return [[
        { day: '2026-12-10', role: 'student', cnt: 2 },
        { day: '2026-12-11', role: 'mentor', cnt: 1 },
      ]];
    }
    if (/FROM users/.test(sql)) {
      return [[
        { role: 'student', cnt: 8 },
        { role: 'mentor', cnt: 3 },
      ]];
    }
    if (/FROM materials GROUP BY status/.test(sql)) {
      return [[{ status: 'published', cnt: 10 }, { status: 'pending_review', cnt: 1 }]];
    }
    if (/FROM questions GROUP BY status/.test(sql)) {
      return [[{ status: 'published', cnt: 300 }, { status: 'draft', cnt: 5 }, { status: 'rejected', cnt: 2 }]];
    }
    if (/FROM tryouts GROUP BY status/.test(sql)) {
      return [[{ status: 'published', cnt: 2 }, { status: 'approved', cnt: 1 }]];
    }
    if (/FROM tryout_attempts/.test(sql) && /BETWEEN/.test(sql)) {
      return [[{ day: '2026-12-10', cnt: 3 }]];
    }
    if (/FROM user_material_progress/.test(sql) && /BETWEEN/.test(sql)) {
      return [[{ day: '2026-12-10', cnt: 4 }]];
    }
    if (/FROM practice_answers/.test(sql) && /BETWEEN/.test(sql)) {
      return [[{ day: '2026-12-11', cnt: 25 }]];
    }
    if (/FROM user_video_views/.test(sql) && /BETWEEN/.test(sql)) {
      return [[{ day: '2026-12-11', cnt: 2 }]];
    }
    if (/FROM user_activity_days/.test(sql) && /GROUP BY/.test(sql)) {
      return [[{ day: '2026-12-10', cnt: 5 }]];
    }
    if (/FROM mentors m/.test(sql)) {
      return [[{
        id: 1, user_id: 20, name: 'Mentor A', email: 'a@test.com',
        subjects: 'PU', status: 'Aktif', rating: 4.8, is_active: 1,
        materials_count: 5, questions_count: 20, tryouts_count: 1,
        published_count: 24, pending_count: 2,
      }]];
    }
    return [[{ cnt: 10 }]];
  };

  const r = await call(analyticsController.getAnalytics, {
    query: { start_date: '2026-12-10', end_date: '2026-12-11' },
  });

  assert.equal(r.status, 200);
  const d = r.body.data;
  assert.equal(d.period.days, 2);
  assert.equal(d.registrations.summary.students_in_period, 2);
  assert.equal(d.registrations.summary.mentors_in_period, 1);
  assert.equal(d.registrations.summary.total_students, 8);
  assert.equal(d.content_distribution.totals.published, 312);
  assert.equal(d.content_distribution.totals.pending_review, 1);
  assert.equal(d.learning_activity.in_period.tryout_attempts, 3);
  assert.equal(d.learning_activity.in_period.materials_completed, 4);
  assert.equal(d.learning_activity.in_period.practice_answers, 25);
  assert.equal(d.learning_activity.in_period.videos_watched, 2);
  assert.equal(d.learning_activity.timeline.length, 2);
  assert.equal(d.learning_activity.timeline[1].practice_answers, 25);
  assert.equal(d.mentor_performance.length, 1);
  assert.equal(d.mentor_performance[0].total_content, 26);
});

test('analytics: format tanggal salah ditolak 400', async () => {
  const r = await call(analyticsController.getAnalytics, { query: { start_date: '14-12-2026' } });
  assert.equal(r.status, 400);
});
