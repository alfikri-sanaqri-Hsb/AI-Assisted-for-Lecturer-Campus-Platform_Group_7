const test = require('node:test');
const assert = require('node:assert/strict');

// ---- "database" kecil di memori untuk tabel questions + mentors
const db = { questions: [], mentor: null, nextId: 100, audit: [], queries: [] };
const rowOf = (q) => ({ ...q });
const pool = {
  query: async (sql, params = []) => {
    db.queries.push({ sql, params });
    if (/FROM mentors WHERE user_id/.test(sql)) return [db.mentor ? [db.mentor] : []];
    if (/INSERT INTO audit_logs/.test(sql)) { db.audit.push(params[2]); return [{}]; }
    if (/COALESCE\(MAX\(sort_order\)/.test(sql)) return [[{ next: 7 }]];
    if (/INSERT INTO questions/.test(sql)) {
      const id = db.nextId++;
      db.questions.push({
        id, tryout_id: params[0], subject: params[1], question_type: params[2], question_text: params[3],
        option_a: params[4], option_b: params[5], option_c: params[6], option_d: params[7], option_e: params[8],
        correct_option: params[9], short_answers: params[10] ? JSON.parse(params[10]) : null,
        sort_order: params[14], status: params[15], author_id: params[16], review_note: null,
      });
      return [{ insertId: id }];
    }
    if (/UPDATE questions SET status/.test(sql)) {
      const q = db.questions.find((x) => x.id === params[2]);
      q.status = params[0]; q.review_note = params[1]; return [{ affectedRows: 1 }];
    }
    if (/UPDATE questions SET tryout_id/.test(sql)) {
      const q = db.questions.find((x) => x.id === params[params.length - 1]);
      q.subject = params[1]; q.question_text = params[3]; return [{ affectedRows: 1 }];
    }
    if (/DELETE FROM questions/.test(sql)) {
      db.questions = db.questions.filter((x) => x.id !== params[0]); return [{ affectedRows: 1 }];
    }
    if (/SELECT COUNT\(\*\) AS total FROM questions/.test(sql)) return [[{ total: db.questions.length }]];
    if (/FROM questions q/.test(sql) && /WHERE q\.id = \?/.test(sql)) return [db.questions.filter((x) => x.id === params[0]).map(rowOf)];
    if (/FROM questions q/.test(sql)) return [db.questions.map(rowOf)];
    throw new Error(`SQL tidak diduga: ${sql.slice(0, 60)}`);
  },
};
const put = (rel, exports) => { const p = require.resolve(rel); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };
put('../src/config/database', pool);
put('../src/utils/password', { hashPassword: async (x) => `hash:${x}` }); // bcrypt tidak ada di sandbox

const ctl = require('../src/controllers/mentor.question.controller');
const adminCtl = require('../src/controllers/admin.web.controller');

const call = (fn, req) => new Promise((resolve) => {
  const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve({ status: this.code, body: b }); } };
  fn({ query: {}, body: {}, params: {}, user: { id: 5, role: 'mentor', email: 'm@x.id' }, ...req }, res, (e) => resolve({ status: e.statusCode || 500, error: e.message }));
});
const perm = (o) => JSON.stringify({ canCreateMaterials: false, canCreateQuestions: false, canCreateTryouts: false, canDirectPublish: false, ...o });
const MC = { subject: 'Matematika', question_text: '2+2?', option_a: '3', option_b: '4', option_c: '5', option_d: '6', correct_option: 'B' };
const SA = { question_type: 'short_answer', subject: 'Matematika', question_text: '6+6?', short_answers: ['12'], image_url: 'https://res.cloudinary.com/x/q.png' };
const reset = (p) => { db.questions = []; db.mentor = { id: 1, is_active: 1, status: 'Aktif', permissions: perm(p) }; db.audit = []; };

test('mentor tanpa izin canCreateQuestions -> 403 membuat soal', async () => {
  reset({});
  const r = await call(ctl.create, { body: MC });
  assert.equal(r.status, 403);
  assert.match(r.error, /izin/);
});

test('akun tanpa profil mentor -> 403; mentor nonaktif -> 403', async () => {
  reset({ canCreateQuestions: true });
  db.mentor = null;
  assert.equal((await call(ctl.create, { body: MC })).status, 403);
  db.mentor = { id: 1, is_active: 0, permissions: perm({ canCreateQuestions: true }) };
  assert.equal((await call(ctl.create, { body: MC })).status, 403);
});

test('mentor berizin: buat pilihan ganda dan isian singkat -> draft, penulis = mentor, tanpa tryout', async () => {
  reset({ canCreateQuestions: true });
  const a = await call(ctl.create, { body: { ...MC, tryout_id: 3 } });
  assert.equal(a.status, 201);
  assert.equal(a.body.data.status, 'draft');
  assert.equal(a.body.data.author_id, 5);
  assert.equal(a.body.data.tryout_id, null);
  assert.equal(a.body.data.correct_answer, 'B');
  assert.equal(a.body.data.options.length, 4);
  const b = await call(ctl.create, { body: SA });
  assert.equal(b.status, 201);
  assert.equal(b.body.data.question_type, 'short_answer');
  assert.deepEqual(b.body.data.correct_answers, ['12']);
  assert.deepEqual(b.body.data.options, []);
  assert.equal(b.body.data.correct_answer, null);
});

test('isian singkat tanpa jawaban / pilihan ganda tanpa kunci -> 400', async () => {
  reset({ canCreateQuestions: true });
  assert.equal((await call(ctl.create, { body: { ...SA, short_answers: [] } })).status, 400);
  assert.equal((await call(ctl.create, { body: { ...MC, correct_option: undefined } })).status, 400);
});

test('alur: ubah draft -> ajukan -> tidak bisa diubah lagi', async () => {
  reset({ canCreateQuestions: true });
  const id = (await call(ctl.create, { body: MC })).body.data.id;
  const up = await call(ctl.update, { params: { id: String(id) }, body: { ...MC, question_text: '3+3?' } });
  assert.equal(up.status, 200);
  assert.equal(up.body.data.question_text, '3+3?');
  const sb = await call(ctl.submit, { params: { id: String(id) } });
  assert.equal(sb.status, 200);
  assert.equal(sb.body.data.status, 'review');
  assert.equal((await call(ctl.update, { params: { id: String(id) }, body: MC })).status, 409);
  assert.equal((await call(ctl.remove, { params: { id: String(id) } })).status, 409);
  assert.equal((await call(ctl.submit, { params: { id: String(id) } })).status, 409);
});

test('soal ditolak admin: mentor melihat alasan, memperbaiki, mengajukan lagi', async () => {
  reset({ canCreateQuestions: true });
  const id = (await call(ctl.create, { body: MC })).body.data.id;
  await call(ctl.submit, { params: { id: String(id) } });
  // admin menolak lewat endpoint admin
  const rej = await call(adminCtl.setQuestionStatus, { user: { id: 1, role: 'admin' }, params: { id: String(id) }, body: { status: 'REJECTED', reason: 'Kunci salah' } });
  assert.equal(rej.status, 200);
  const seen = await call(ctl.get, { params: { id: String(id) } });
  assert.equal(seen.body.data.status, 'rejected');
  assert.equal(db.questions[0].review_note, 'Kunci salah');
  assert.equal((await call(ctl.update, { params: { id: String(id) }, body: { ...MC, option_b: '4,0' } })).status, 200);
  const again = await call(ctl.submit, { params: { id: String(id) } });
  assert.equal(again.body.data.status, 'review');
  assert.equal(db.questions[0].review_note, null);
});

test('mentor tidak bisa membaca / mengubah soal milik orang lain', async () => {
  reset({ canCreateQuestions: true });
  const id = (await call(ctl.create, { body: MC })).body.data.id;
  const other = { user: { id: 6, role: 'mentor' } };
  db.mentor = { id: 2, is_active: 1, permissions: perm({ canCreateQuestions: true }) };
  assert.equal((await call(ctl.get, { ...other, params: { id: String(id) } })).status, 404);
  assert.equal((await call(ctl.update, { ...other, params: { id: String(id) }, body: MC })).status, 404);
  assert.equal((await call(ctl.submit, { ...other, params: { id: String(id) } })).status, 404);
});

test('terbit langsung hanya untuk mentor dengan izin canDirectPublish', async () => {
  reset({ canCreateQuestions: true });
  const id = (await call(ctl.create, { body: MC })).body.data.id;
  assert.equal((await call(ctl.publish, { params: { id: String(id) } })).status, 403);
  db.mentor.permissions = perm({ canCreateQuestions: true, canDirectPublish: true });
  const ok = await call(ctl.publish, { params: { id: String(id) } });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.status, 'published');
  assert.equal((await call(ctl.update, { params: { id: String(id) }, body: MC })).status, 409);
});

test('daftar soal mentor memakai filter author_id = mentor yang login', async () => {
  reset({ canCreateQuestions: true });
  db.queries = [];
  const r = await call(ctl.list, { query: { status: 'draft' } });
  assert.equal(r.status, 200);
  const q = db.queries.find((x) => /FROM questions q/.test(x.sql) && /LIMIT/.test(x.sql));
  assert.match(q.sql, /q\.author_id = \?/);
  assert.ok(q.params.includes(5));
  assert.equal((await call(ctl.list, { query: { status: 'aneh' } })).status, 400);
});

test('admin: buat soal langsung (draft atau published), nomor otomatis di tryout', async () => {
  reset({});
  put('../src/models/admin.web.model', require('../src/models/admin.web.model')); // model asli, pool palsu
  const orig = pool.query;
  pool.query = async (sql, params) => (/SELECT id FROM tryouts/.test(sql) ? [[{ id: 3 }]] : orig(sql, params));
  const adm = { user: { id: 1, role: 'admin' } };
  const a = await call(adminCtl.createQuestion, { ...adm, body: { ...MC, status: 'PUBLISHED', tryout_id: 3 } });
  assert.equal(a.status, 201);
  assert.equal(a.body.data.status, 'published');
  assert.equal(a.body.data.sort_order, 7);           // nomor otomatis
  const b = await call(adminCtl.createQuestion, { ...adm, body: { ...SA } });
  assert.equal(b.body.data.status, 'draft');
  assert.equal((await call(adminCtl.createQuestion, { ...adm, body: { ...MC, status: 'rejected' } })).status, 400);
  pool.query = orig;
});
