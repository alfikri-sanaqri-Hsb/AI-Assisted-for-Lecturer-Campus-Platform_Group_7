const test = require('node:test');
const assert = require('node:assert/strict');

// ---- pool palsu: mencatat query, jawaban diatur per test
const state = { queries: [], answer: () => [[]] };
const pool = {
  query: async (sql, params) => { state.queries.push({ sql, params }); return state.answer(sql, params); },
  getConnection: async () => ({
    beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {}, release: () => {},
    query: async (sql, params) => { state.queries.push({ sql, params }); return state.answer(sql, params); },
  }),
};
const put = (rel, exports) => { const p = require.resolve(rel); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };
put('../src/config/database', pool);
put('../src/models/progress.model', { recordActivity: async () => {} });

const { gradeAnswer, sameText, cleanAnswer } = require('../src/utils/grading');
const { parseQuestionBody } = require('../src/utils/questionInput');

const MC = { question_type: 'multiple_choice', correct_option: 'B', short_answers: null };
const SA = { question_type: 'short_answer', correct_option: null, short_answers: ['12', 'dua belas'] };

test('pilihan ganda: benar, salah, kosong, huruf kecil, huruf tidak dikenal', () => {
  assert.equal(gradeAnswer(MC, { selected_option: 'B' }).is_correct, 1);
  assert.equal(gradeAnswer(MC, { selected_option: 'b' }).is_correct, 1);
  assert.equal(gradeAnswer(MC, { selected_option: 'A' }).is_correct, 0);
  assert.equal(gradeAnswer(MC, {}).is_correct, 0);
  assert.equal(gradeAnswer(MC, undefined).is_correct, 0);
  assert.equal(gradeAnswer(MC, { selected_option: 'Z' }).selected_option, null);
  assert.equal(gradeAnswer(MC, { selected_option: 'B', answer_text: 'x' }).answer_text, null);
});

test('isian singkat: abaikan huruf besar/spasi, angka dibandingkan sebagai angka', () => {
  assert.equal(gradeAnswer(SA, { answer_text: '12' }).is_correct, 1);
  assert.equal(gradeAnswer(SA, { answer_text: ' 12,0 ' }).is_correct, 1);
  assert.equal(gradeAnswer(SA, { answer_text: '12.00' }).is_correct, 1);
  assert.equal(gradeAnswer(SA, { answer_text: '  DUA   Belas ' }).is_correct, 1);
  assert.equal(gradeAnswer(SA, { answer_text: '13' }).is_correct, 0);
  assert.equal(gradeAnswer(SA, { answer_text: '' }).is_correct, 0);
  assert.equal(gradeAnswer(SA, {}).is_correct, 0);
  assert.equal(gradeAnswer(SA, { selected_option: 'A' }).is_correct, 0);
  assert.equal(gradeAnswer(SA, { answer_text: '12' }).selected_option, null);
});

test('isian singkat: short_answers dari MySQL bisa string JSON atau null', () => {
  assert.equal(gradeAnswer({ ...SA, short_answers: '["7"]' }, { answer_text: '7' }).is_correct, 1);
  assert.equal(gradeAnswer({ ...SA, short_answers: null }, { answer_text: '7' }).is_correct, 0);
  assert.equal(gradeAnswer({ ...SA, short_answers: 'bukan json' }, { answer_text: '7' }).is_correct, 0);
});

test('jawaban teks dipotong 255 karakter; sameText tidak menyamakan teks kosong', () => {
  assert.equal(cleanAnswer({ answer_text: 'a'.repeat(400) }).answer_text.length, 255);
  assert.equal(sameText('', ''), false);
  assert.equal(sameText('1,5', '1.5'), true);
  assert.equal(sameText('abc', 'abd'), false);
});

test('parseQuestionBody: pilihan ganda bentuk backend dan bentuk options array', () => {
  const a = parseQuestionBody({ subject: 'PU', question_text: 'Q', option_a: '1', option_b: '2', option_c: '3', option_d: '4', correct_option: 'c' });
  assert.equal(a.question_type, 'multiple_choice');
  assert.equal(a.correct_option, 'C');
  const b = parseQuestionBody({
    subject: 'PU', question_text: 'Q', correct_option: 'E',
    options: [{ key: 'A', text: '1' }, { key: 'B', text: '2' }, { key: 'C', text: '3' }, { key: 'D', text: '4' }, { key: 'E', text: '5' }],
  });
  assert.equal(b.option_e, '5');
  assert.equal(b.correct_option, 'E');
});

test('parseQuestionBody: kesalahan pilihan ganda', () => {
  const base = { subject: 'PU', question_text: 'Q', option_a: '1', option_b: '2', option_c: '3', option_d: '4' };
  assert.throws(() => parseQuestionBody({ ...base }), /correct_option wajib/);
  assert.throws(() => parseQuestionBody({ ...base, correct_option: 'E' }), /option_e wajib/);
  assert.throws(() => parseQuestionBody({ ...base, option_d: '', correct_option: 'A' }), /option_d wajib/);
  assert.throws(() => parseQuestionBody({ ...base, correct_option: 'A', question_type: 'esai' }), /question_type/);
  assert.throws(() => parseQuestionBody({ ...base, correct_option: 'A', image_url: 'javascript:alert(1)' }), /http/);
});

test('parseQuestionBody: isian singkat', () => {
  const q = parseQuestionBody({ question_type: 'short_answer', subject: 'Mat', question_text: '6+6?', short_answers: ['12', '12,0', 'dua belas'], image_url: 'https://res.cloudinary.com/x/a.png', sort_order: 5 });
  assert.equal(q.question_type, 'short_answer');
  assert.deepEqual(q.short_answers, ['12', 'dua belas']); // 12,0 sama dengan 12
  assert.equal(q.correct_option, null);
  assert.equal(q.option_a, null);
  assert.equal(q.sort_order, 5);
  assert.equal(parseQuestionBody({ question_type: 'isian_singkat', subject: 'M', question_text: 'x', short_answers: '7' }).short_answers[0], '7');
  assert.throws(() => parseQuestionBody({ question_type: 'short_answer', subject: 'M', question_text: 'x' }), /short_answers/);
  assert.throws(() => parseQuestionBody({ question_type: 'short_answer', subject: 'M', question_text: 'x', short_answers: ['', ' '] }), /minimal/);
  assert.throws(() => parseQuestionBody({ question_type: 'short_answer', subject: 'M', question_text: 'x', short_answers: Array.from({ length: 11 }, (_, i) => `j${i}`) }), /maksimal 10/);
});

// ---------- Latihan soal ----------
const practiceCtl = require('../src/controllers/practice.controller');
const call = (fn, req) => new Promise((resolve) => {
  const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve({ status: this.code, body: b }); } };
  fn({ query: {}, body: {}, params: {}, user: { id: 9, role: 'student' }, ...req }, res, (e) => resolve({ status: 500, error: e.message }));
});

test('latihan: soal yang ditampilkan hanya yang published, ada tipe & gambar', async () => {
  state.queries = [];
  state.answer = () => [[{ id: 1, question_type: 'short_answer' }]];
  const r = await call(practiceCtl.getQuestions, { query: { subject: 'Matematika', limit: '5' } });
  assert.equal(r.status, 200);
  const q = state.queries[0];
  assert.match(q.sql, /q\.status = 'published'/);
  assert.match(q.sql, /q\.image_url/);
  assert.match(q.sql, /q\.question_type/);
  assert.deepEqual(q.params, ['Matematika', 5]);
});

test('latihan: kirim jawaban campuran (pilihan ganda + isian singkat), kunci hanya soal published', async () => {
  state.queries = [];
  state.answer = (sql) => {
    if (/FROM questions/.test(sql)) {
      return [[
        { id: 1, question_type: 'multiple_choice', correct_option: 'B', short_answers: null },
        { id: 2, question_type: 'short_answer', correct_option: null, short_answers: ['12'] },
      ]];
    }
    return [[]];
  };
  const r = await call(practiceCtl.submitPractice, {
    body: { answers: [
      { question_id: 1, selected_option: 'b' },
      { question_id: 2, answer_text: ' 12,0 ' },
      { question_id: 3, selected_option: 'A' }, // soal draft / tidak ada -> diabaikan
    ] },
  });
  assert.equal(r.status, 201);
  assert.equal(r.body.data.total, 2);
  assert.equal(r.body.data.correct, 2);
  assert.equal(r.body.data.wrong, 0);
  assert.equal(r.body.data.review.length, 2);
  assert.equal(r.body.data.review[0].correct_option, 'B');
  assert.equal(r.body.data.review[1].correct_option, '12');
  assert.equal(r.body.data.review[1].correct_answer, '12');
  assert.deepEqual(r.body.data.review[1].correct_answers, ['12']);
  assert.deepEqual(r.body.data.review[1].short_answers, ['12']);
  assert.match(state.queries[0].sql, /status = 'published'/);
  const ins = state.queries.find((x) => /INSERT INTO practice_answers/.test(x.sql));
  assert.match(ins.sql, /answer_text/);
  assert.deepEqual(ins.params[0].map((row) => row.slice(1, 5)), [[1, 'B', null, 1], [2, null, '12,0', 1]]);
});

test('latihan: semua soal tidak terbit -> 404; body kosong -> 400', async () => {
  state.answer = () => [[]];
  assert.equal((await call(practiceCtl.submitPractice, { body: { answers: [{ question_id: 9, selected_option: 'A' }] } })).status, 404);
  assert.equal((await call(practiceCtl.submitPractice, { body: { answers: [] } })).status, 400);
});

// ---------- Tryout ----------
const tryoutModel = require('../src/models/tryout.model');
const tryoutCtl = require('../src/controllers/tryout.controller');

test('tryout: soal untuk dikerjakan hanya yang published dan tanpa kunci', async () => {
  state.queries = [];
  state.answer = () => [[{ id: 1 }]];
  await tryoutModel.getQuestionsForTryout(4);
  const { sql } = state.queries[0];
  assert.match(sql, /status = 'published'/);
  assert.doesNotMatch(sql, /correct_option|short_answers/);
});

test('tryout: submit menilai pilihan ganda + isian singkat dan menyimpan answer_text', async () => {
  state.queries = [];
  state.answer = (sql) => {
    if (/FROM questions/.test(sql)) {
      return [[
        { id: 1, question_type: 'multiple_choice', correct_option: 'A', short_answers: null },
        { id: 2, question_type: 'short_answer', correct_option: null, short_answers: ['kota malang'] },
        { id: 3, question_type: 'multiple_choice', correct_option: 'C', short_answers: null },
        { id: 4, question_type: 'short_answer', correct_option: null, short_answers: ['5'] },
      ]];
    }
    if (/INSERT INTO tryout_attempts/.test(sql)) return [{ insertId: 77 }];
    return [{}];
  };
  const { attemptId } = await tryoutModel.submitAttempt(9, 4, [
    { question_id: 1, selected_option: 'A' },
    { question_id: 2, answer_text: 'Kota  Malang' },
    { question_id: 3, selected_option: 'D' },
    // soal 4 tidak dijawab
  ]);
  assert.equal(attemptId, 77);
  const att = state.queries.find((x) => /INSERT INTO tryout_attempts/.test(x.sql));
  assert.deepEqual(att.params.slice(2), [null, 2, 4, 500, 1]); // target_program_id=null, 2 benar dari 4 = 500 (skala 0-1000), is_ranked=1
  const ans = state.queries.find((x) => /INSERT INTO attempt_answers/.test(x.sql));
  assert.match(ans.sql, /answer_text/);
  assert.deepEqual(ans.params[0], [[77, 1, 'A', null, 1], [77, 2, null, 'Kota  Malang', 1], [77, 3, 'D', null, 0], [77, 4, null, null, 0]]);
});

test('tryout: tidak ada soal terbit -> 404', async () => {
  state.answer = () => [[]];
  await assert.rejects(() => tryoutModel.submitAttempt(9, 4, [{ question_id: 1, selected_option: 'A' }]), (e) => e.statusCode === 404);
});

test('tryout: review menyembunyikan kunci soal terkunci, mendukung isian singkat', async () => {
  state.answer = (sql) => {
    if (/FROM tryout_attempts/.test(sql)) return [[{ id: 1, tryout_id: 4, score: 50, correct_count: 2, total_questions: 4, submitted_at: 'x', is_premium: 0 }]];
    return [[
      { id: 1, question_type: 'multiple_choice', question_text: 'a', option_a: '1', option_b: '2', option_c: '3', option_d: '4', option_e: null, image_url: 'https://res.cloudinary.com/x/q.png', correct_option: 'A', selected_option: 'A', answer_text: null, is_correct: 1 },
      { id: 2, question_type: 'short_answer', question_text: 'b', correct_option: null, short_answers: ['5'], selected_option: null, answer_text: '5', is_correct: 1 },
      { id: 3, question_type: 'short_answer', question_text: 'c', correct_option: null, short_answers: ['9'], selected_option: null, answer_text: '1', is_correct: 0 },
      { id: 4, question_type: 'multiple_choice', question_text: 'd', option_a: '1', option_b: '2', option_c: '3', option_d: '4', option_e: '5', correct_option: 'E', selected_option: 'A', answer_text: null, is_correct: 0 },
    ]];
  };
  const r = await call(tryoutCtl.getAttemptResult, { params: { attemptId: '1' } });
  const rv = r.body.data.review;
  assert.equal(rv[0].correct_option, 'A');
  assert.equal(rv[0].image_url, 'https://res.cloudinary.com/x/q.png');
  assert.equal(rv[0].options.E, undefined);
  assert.equal(rv[1].options, null);
  assert.equal(rv[1].correct_option, '5');
  assert.equal(rv[1].correct_answer, '5');
  assert.deepEqual(rv[1].correct_answers, ['5']);
  assert.deepEqual(rv[1].short_answers, ['5']);
  assert.equal(rv[1].answer_text, '5');
  assert.equal(rv[2].answer_key_locked, false);
  assert.equal(rv[3].answer_key_locked, true);        // soal ke-4 > batas gratis (3)
  assert.equal(rv[3].correct_option, null);
  assert.equal(rv[3].options.E, '5');
});
