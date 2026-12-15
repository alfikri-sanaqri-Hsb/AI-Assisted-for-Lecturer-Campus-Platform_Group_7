const test = require('node:test');
const assert = require('node:assert/strict');

// ---- "database" kecil di memori: tryout, subtes, soal
const db = { tryouts: [], subtests: [], questions: [], attemptRows: [], attemptSub: [], queries: [] };
const q = (id, over = {}) => ({ id, tryout_id: null, subtest_id: null, status: 'published', sort_order: 0, ...over });
const countQ = (pred) => db.questions.filter(pred).length;

const handle = async (sql, params = []) => {
  db.queries.push({ sql, params });
  const s = sql.replace(/\s+/g, ' ');
  if (/INSERT INTO audit_logs/.test(s)) return [{}];
  // --- siswa
  if (/FROM tryouts WHERE id = \? AND is_published = 1/.test(s)) return [db.tryouts.filter((t) => t.id === params[0] && t.is_published).map((t) => ({ ...t }))];
  if (/AS attached_questions/.test(s)) {
    return [db.subtests.filter((x) => x.tryout_id === params[0]).sort((a, b) => a.sort_order - b.sort_order).map((x) => ({
      ...x, attached_questions: countQ((r) => r.subtest_id === x.id),
      published_questions: countQ((r) => r.subtest_id === x.id && r.status === 'published'),
    }))];
  }
  if (/AS question_count FROM tryout_subtests s/.test(s) || /\) AS question_count/.test(s)) {
    return [db.subtests.filter((x) => x.tryout_id === params[0]).sort((a, b) => a.sort_order - b.sort_order).map((x) => ({
      id: x.id, name: x.name, duration_minutes: x.duration_minutes, sort_order: x.sort_order,
      question_count: countQ((r) => r.subtest_id === x.id && r.status === 'published'),
    }))];
  }
  if (/SELECT COUNT\(\*\) AS total_questions FROM questions WHERE tryout_id/.test(s)) {
    return [[{ total_questions: countQ((r) => r.tryout_id === params[0] && r.status === 'published') }]];
  }
  if (/CREATE TABLE IF NOT EXISTS tryout_registrations/.test(s)) {
    return [{}];
  }
  if (/FROM tryout_registrations WHERE user_id = \? AND tryout_id = \?/.test(s)) {
    return [[]];
  }
  if (/FROM tryout_attempts WHERE user_id = \? AND tryout_id = \?/.test(s)) {
    return [[{ cnt: 0, best_score: null }]];
  }
  if (/SELECT is_premium FROM users WHERE id = \?/.test(s)) {
    return [[{ is_premium: 0 }]];
  }
  if (/FROM questions q LEFT JOIN tryout_subtests s/.test(s) && /WHERE q\.tryout_id = \?/.test(s)) {
    let rows = db.questions.filter((r) => r.tryout_id === params[0] && r.status === 'published');
    if (/AND q\.subtest_id = \?/.test(s)) rows = rows.filter((r) => r.subtest_id === params[1]);
    return [rows];
  }
  // --- hasil
  if (/FROM tryout_attempts a JOIN users u/.test(s)) return [[{ id: 7, tryout_id: 1, score: '60.00', correct_count: 3, total_questions: 5, submitted_at: 'x', is_premium: 1 }]];
  if (/FROM attempt_answers ans JOIN questions q ON q\.id = ans\.question_id LEFT JOIN tryout_subtests/.test(s)) return [db.attemptRows];
  if (/FROM tryout_attempt_subtests ts/.test(s)) return [db.attemptSub];
  // --- admin
  if (/SUM\(status = 'published'\) AS published_total/.test(s)) {
    const mine = db.questions.filter((r) => r.tryout_id === params[0]);
    return [[{
      published_total: mine.filter((r) => r.status === 'published').length || null,
      no_subtest: mine.filter((r) => r.status === 'published' && r.subtest_id === null).length || null,
    }]];
  }
  if (/FROM tryouts t LEFT JOIN users u/.test(s) && /WHERE t\.id = \?/.test(s)) {
    return [db.tryouts.filter((t) => t.id === params[0]).map((t) => ({ id: t.id, title: t.title, status: t.status || 'approved' }))];
  }
  if (/SELECT id FROM questions WHERE tryout_id = \? ORDER BY/.test(s)) return [db.questions.filter((r) => r.tryout_id === params[0]).map((r) => ({ id: r.id }))];
  if (/UPDATE tryouts SET status = \?/.test(s)) { db.tryouts.find((t) => t.id === params[3]).status = params[0]; return [{ affectedRows: 1 }]; }
  if (/FROM tryout_subtests WHERE id = \?/.test(s)) return [db.subtests.filter((x) => x.id === params[0]).map((x) => ({ ...x }))];
  throw new Error(`SQL tidak diduga: ${s.slice(0, 90)}`);
};

// koneksi transaksi untuk setSubtestQuestions
const conn = {
  async beginTransaction() {}, async commit() {}, async rollback() { conn.rolled = true; }, release() {},
  async query(sql, params = []) {
    const s = sql.replace(/\s+/g, ' ');
    if (/FOR UPDATE/.test(s)) return [db.questions.filter((r) => params.includes(r.id)).map((r) => ({ id: r.id, tryout_id: r.tryout_id }))];
    if (/SET tryout_id = NULL, subtest_id = NULL WHERE subtest_id = \? AND id NOT IN/.test(s)) {
      const keep = params.slice(1);
      db.questions.filter((r) => r.subtest_id === params[0] && !keep.includes(r.id)).forEach((r) => { r.tryout_id = null; r.subtest_id = null; });
      return [{}];
    }
    if (/SET tryout_id = NULL, subtest_id = NULL WHERE subtest_id = \?/.test(s)) {
      db.questions.filter((r) => r.subtest_id === params[0]).forEach((r) => { r.tryout_id = null; r.subtest_id = null; });
      return [{}];
    }
    if (/SET tryout_id = \?, subtest_id = \?, sort_order = \? WHERE id = \?/.test(s)) {
      const r = db.questions.find((x) => x.id === params[3]);
      r.tryout_id = params[0]; r.subtest_id = params[1]; r.sort_order = params[2];
      return [{}];
    }
    throw new Error(`SQL transaksi tidak diduga: ${s.slice(0, 90)}`);
  },
};
const pool = { query: handle, getConnection: async () => conn };
const put = (rel, exports) => { const p = require.resolve(rel); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };
put('../src/config/database', pool);
put('../src/utils/password', { hashPassword: async (x) => `hash:${x}` });

const studentCtl = require('../src/controllers/tryout.controller');
const adminCtl = require('../src/controllers/admin.web.controller');
const model = require('../src/models/admin.web.model');

const call = (fn, req) => new Promise((resolve) => {
  const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve({ status: this.code, body: b }); } };
  fn({ query: {}, body: {}, params: {}, user: { id: 5, role: 'student', email: 's@x.id' }, ...req }, res, (e) => resolve({ status: e.statusCode || 500, error: e.message }));
});
const seed = () => {
  conn.rolled = false;
  db.queries = [];
  db.tryouts = [{ id: 1, title: 'TO 1', description: null, duration_minutes: 30, is_published: 1 }];
  db.subtests = [
    { id: 10, tryout_id: 1, name: 'Penalaran Umum', duration_minutes: 30, sort_order: 1 },
    { id: 11, tryout_id: 1, name: 'Matematika', duration_minutes: 45, sort_order: 2 },
  ];
  db.questions = [
    q(1, { tryout_id: 1, subtest_id: 10, sort_order: 1 }), q(2, { tryout_id: 1, subtest_id: 10, sort_order: 2 }),
    q(3, { tryout_id: 1, subtest_id: 11, sort_order: 1 }), q(4, { tryout_id: 1, subtest_id: 11, status: 'draft' }),
    q(20), q(21), q(22, { tryout_id: 2 }),
  ];
  db.attemptRows = []; db.attemptSub = [];
};

test('siswa: detail tryout punya timer per subtes, total waktu = jumlah durasi, hitung hanya soal terbit', async () => {
  seed();
  const r = await call(studentCtl.getTryoutDetail, { params: { id: '1' } });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.timer_mode, 'per_subtest');
  assert.equal(r.body.data.total_duration_minutes, 75);
  assert.deepEqual(r.body.data.subtests.map((s) => [s.name, s.duration_minutes, s.question_count]), [['Penalaran Umum', 30, 2], ['Matematika', 45, 1]]);
});

test('siswa: tryout tanpa subtes memakai satu timer total (cara lama)', async () => {
  seed();
  db.subtests = [];
  const r = await call(studentCtl.getTryoutDetail, { params: { id: '1' } });
  assert.equal(r.body.data.timer_mode, 'total');
  assert.equal(r.body.data.total_duration_minutes, 30);
  assert.deepEqual(r.body.data.subtests, []);
});

test('siswa: soal bisa difilter per subtes, tanpa kunci jawaban', async () => {
  seed();
  const all = await call(studentCtl.getTryoutQuestions, { params: { id: '1' } });
  assert.equal(all.body.data.length, 3);
  assert.ok(all.body.data.every((x) => x.subtest_id !== undefined));
  const one = await call(studentCtl.getTryoutQuestions, { params: { id: '1' }, query: { subtest_id: '11' } });
  assert.deepEqual(one.body.data.map((x) => x.id), [3]);
  assert.equal((await call(studentCtl.getTryoutQuestions, { params: { id: '1' }, query: { subtest_id: 'abc' } })).status, 400);
  assert.ok(!db.queries.some((x) => /correct_option/.test(x.sql) && /FROM questions q LEFT JOIN/.test(x.sql) && /subtest_id = \?/.test(x.sql)));
});

test('siswa: hasil membawa rincian nilai per subtes', async () => {
  seed();
  db.attemptRows = [{ id: 1, subtest_id: 10, question_type: 'multiple_choice', question_text: 'a', option_a: '1', option_b: '2', option_c: '3', option_d: '4', correct_option: 'A', selected_option: 'A', is_correct: 1 }];
  db.attemptSub = [
    { subtest_id: 10, name: 'Penalaran Umum', duration_minutes: 30, total_questions: 2, correct_count: '2', score: '100.00' },
    { subtest_id: 11, name: 'Matematika', duration_minutes: 45, total_questions: 3, correct_count: '1', score: '333.33' },
  ];
  const r = await call(studentCtl.getAttemptResult, { params: { attemptId: '7' } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.data.subtests.map((s) => [s.name, s.correct_count, s.total_questions, s.score]), [['Penalaran Umum', 2, 2, 100], ['Matematika', 1, 3, 333.33]]);
  assert.equal(r.body.data.review[0].subtest_id, 10);
});

test('terbit: tanpa subtes butuh minimal 1 soal terbit', async () => {
  seed();
  db.subtests = [];
  db.questions = [q(1, { tryout_id: 1, status: 'draft' })];
  assert.deepEqual(await model.publishProblems(1), ['belum ada soal berstatus terbit']);
  db.questions = [q(1, { tryout_id: 1 })];
  assert.deepEqual(await model.publishProblems(1), []);
});

test('terbit: dengan subtes, tiap subtes butuh durasi dan soal terbit, dan semua soal sudah masuk subtes', async () => {
  seed();
  assert.deepEqual(await model.publishProblems(1), []);
  db.subtests.push({ id: 12, tryout_id: 1, name: 'Bahasa', duration_minutes: 0, sort_order: 3 });
  db.questions.push(q(5, { tryout_id: 1 })); // terbit tapi belum masuk subtes
  const p = await model.publishProblems(1);
  assert.ok(p.includes('subtes "Bahasa" belum punya durasi'));
  assert.ok(p.includes('subtes "Bahasa" belum punya soal terbit'));
  assert.ok(p.includes('1 soal terbit belum dimasukkan ke subtes'));
});

test('admin: tryout belum lengkap ditolak 409 saat diterbitkan; setelah lengkap boleh', async () => {
  seed();
  db.questions = db.questions.filter((r) => r.subtest_id !== 11);
  db.questions.push(q(9, { tryout_id: 1, subtest_id: 11, status: 'draft' }));
  const admin = { user: { id: 1, role: 'admin', email: 'a@x.id' }, params: { id: '1' } };
  const tolak = await call(adminCtl.setTryoutStatus, { ...admin, body: { status: 'published' } });
  assert.equal(tolak.status, 409);
  assert.match(tolak.error, /Matematika/);
  assert.notEqual(db.tryouts[0].status, 'published');
  db.questions.find((r) => r.id === 9).status = 'published';
  const ok = await call(adminCtl.setTryoutStatus, { ...admin, body: { status: 'published' } });
  assert.equal(ok.status, 200);
  assert.equal(db.tryouts[0].status, 'published');
});

test('admin: susun soal subtes — urutan jadi nomor, soal yang dibuang kembali ke bank', async () => {
  seed();
  const r = await call(adminCtl.setSubtestQuestions, { params: { id: '1', subtestId: '10' }, body: { question_ids: [20, 1] }, user: { id: 1, role: 'admin', email: 'a@x.id' } });
  assert.equal(r.status, 200);
  const byId = (id) => db.questions.find((x) => x.id === id);
  assert.deepEqual([byId(20).tryout_id, byId(20).subtest_id, byId(20).sort_order], [1, 10, 1]);
  assert.deepEqual([byId(1).subtest_id, byId(1).sort_order], [10, 2]);
  assert.deepEqual([byId(2).tryout_id, byId(2).subtest_id], [null, null]); // dibuang -> kembali ke bank
  assert.equal(byId(3).subtest_id, 11); // subtes lain tidak tersentuh
});

test('admin: susun soal ditolak — soal milik tryout lain (409), id tidak ada (400), duplikat, bukan array', async () => {
  seed();
  const base = { params: { id: '1', subtestId: '10' }, user: { id: 1, role: 'admin', email: 'a@x.id' } };
  const other = await call(adminCtl.setSubtestQuestions, { ...base, body: { question_ids: [22] } });
  assert.equal(other.status, 409);
  assert.ok(conn.rolled);
  assert.equal((await call(adminCtl.setSubtestQuestions, { ...base, body: { question_ids: [999] } })).status, 400);
  assert.equal((await call(adminCtl.setSubtestQuestions, { ...base, body: { question_ids: [20, 20] } })).status, 400);
  assert.equal((await call(adminCtl.setSubtestQuestions, { ...base, body: { question_ids: 'x' } })).status, 400);
  assert.equal((await call(adminCtl.setSubtestQuestions, { ...base, params: { id: '2', subtestId: '10' }, body: { question_ids: [20] } })).status, 404);
  assert.equal(db.questions.find((x) => x.id === 22).tryout_id, 2); // tidak berubah
});

test('admin: daftar kosong mengosongkan subtes', async () => {
  seed();
  const r = await call(adminCtl.setSubtestQuestions, { params: { id: '1', subtestId: '10' }, body: { question_ids: [] }, user: { id: 1, role: 'admin', email: 'a@x.id' } });
  assert.equal(r.status, 200);
  assert.equal(db.questions.filter((x) => x.subtest_id === 10).length, 0);
});
