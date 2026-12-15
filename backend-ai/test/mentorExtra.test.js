const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// ---- "database" kecil di memori
const db = { mentor: null, materials: [], tryouts: [], schedules: [], phone: null, nextId: 50 };
const perm = (o) => JSON.stringify({ canCreateMaterials: false, canCreateQuestions: false, canCreateTryouts: false, canDirectPublish: false, ...o });
const pool = {
  query: async (sql, params = []) => {
    if (/FROM mentors m\s+LEFT JOIN users u ON u\.id = m\.user_id\s+LEFT JOIN user_profiles p ON p\.user_id = u\.id WHERE m\.user_id/.test(sql.replace(/\s+/g, ' ').replace(/ (LEFT JOIN)/g, '\n$1').replace(/\n/g, ' ')) || /WHERE m\.user_id = \?/.test(sql)) {
      return [db.mentor ? [{ ...db.mentor }] : []];
    }
    if (/SELECT id FROM mentors WHERE user_id/.test(sql)) return [db.mentor ? [{ id: db.mentor.id }] : []];
    if (/INSERT INTO materials/.test(sql)) { const id = db.nextId++; db.materials.push({ id, author_id: params[10], status: params[8] }); return [{ insertId: id }]; }
    if (/INSERT INTO tryouts/.test(sql)) { const id = db.nextId++; db.tryouts.push({ id, title: params[0], status: 'draft', is_premium: params[3] || 0, author_id: params[params.length - 1] }); return [{ insertId: id }]; }
    if (/UPDATE tryouts SET status/.test(sql)) { const t = db.tryouts.find((x) => x.id === params[3]); t.status = params[0]; return [{ affectedRows: 1 }]; }
    if (/FROM tryout_subtests/.test(sql) || /SELECT id FROM questions WHERE tryout_id/.test(sql)) return [[]];
    if (/FROM tryouts t/.test(sql) && /WHERE t\.id = \?/.test(sql)) return [db.tryouts.filter((x) => x.id === params[0]).map((x) => ({ ...x }))];
    if (/FROM tryouts t/.test(sql) && /WHERE t\.author_id/.test(sql)) return [db.tryouts.filter((x) => x.author_id === params[0])];
    if (/UPDATE schedules/.test(sql)) return [{ affectedRows: 0 }];
    if (/FROM schedules s/.test(sql) && /COUNT/.test(sql)) return [[{ total: db.schedules.length }]];
    if (/FROM schedules s/.test(sql)) return [db.schedules];
    if (/UPDATE mentors SET/.test(sql)) { db.mentor = { ...db.mentor, bio: params[0] }; return [{ affectedRows: 1 }]; }
    if (/INSERT INTO user_profiles/.test(sql)) { db.phone = params[1]; return [{ affectedRows: 1 }]; }
    throw new Error(`SQL tidak diduga: ${sql.replace(/\s+/g, ' ').slice(0, 80)}`);
  },
};
const put = (rel, exports) => { const p = require.resolve(rel); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };
put('../src/config/database', pool);
put('../src/utils/password', { hashPassword: async (x) => `hash:${x}` });

const panel = require('../src/controllers/mentor.panel.controller');
const extra = require('../src/controllers/mentor.panel.extra.controller');

const call = (fn, req) => new Promise((resolve) => {
  const res = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve({ status: this.code, body: b }); } };
  fn({ query: {}, body: {}, params: {}, user: { id: 5, role: 'mentor', email: 'm@x.id' }, ...req }, res, (e) => resolve({ status: e.statusCode || 500, error: e.message }));
});
const mentor = (p, extraFields = {}) => ({
  id: 1, user_id: 5, name: 'Bu Rina', is_active: 1, status: 'Aktif', permissions: perm(p),
  mentor_email: 'm@x.id', mentor_phone: '0812', major: 'Fisika', subjects: 'Fisika', bio: 'bio lama', availability_notes: '', rating: '4.50', ...extraFields,
});
const reset = (p) => { db.mentor = mentor(p); db.materials = []; db.tryouts = []; db.schedules = []; db.phone = null; };
const MATERI = { subject: 'Fisika', title: 'Gerak Lurus', content: 'Isi materi' };

test('materi: mentor tanpa izin canCreateMaterials -> 403 (buat, ubah, ajukan, hapus)', async () => {
  reset({});
  for (const fn of [panel.create, panel.update, panel.submit, panel.remove]) {
    const r = await call(fn, { body: MATERI, params: { id: '1' } });
    assert.equal(r.status, 403, fn.name);
    assert.match(r.error, /izin/);
  }
});

test('materi: mentor nonaktif atau tanpa profil -> 403', async () => {
  reset({ canCreateMaterials: true });
  db.mentor.is_active = 0;
  assert.equal((await call(panel.create, { body: MATERI })).status, 403);
  db.mentor = null;
  assert.equal((await call(panel.create, { body: MATERI })).status, 403);
});

test('materi: mentor berizin bisa membuat draft', async () => {
  reset({ canCreateMaterials: true });
  const r = await call(panel.create, { body: MATERI });
  assert.equal(r.status, 201);
  assert.equal(r.body.data.status, 'draft');
  assert.equal(db.materials[0].author_id, 5);
});

test('tryout: tanpa izin canCreateTryouts -> 403; berizin -> draft milik sendiri', async () => {
  reset({});
  assert.equal((await call(extra.createTryout, { body: { title: 'TO 1' } })).status, 403);
  reset({ canCreateTryouts: true });
  const r = await call(extra.createTryout, { body: { title: 'TO 1', duration_minutes: 90 } });
  assert.equal(r.status, 201);
  assert.equal(r.body.data.status, 'draft');
  assert.equal(db.tryouts[0].author_id, 5);
});

test('tryout: akun tanpa profil mentor -> 403', async () => {
  reset({ canCreateTryouts: true });
  db.mentor = null;
  assert.equal((await call(extra.createTryout, { body: { title: 'TO 1' } })).status, 403);
});

test('tryout: judul wajib; paket orang lain -> 404; diajukan hanya dari draft/rejected', async () => {
  reset({ canCreateTryouts: true });
  assert.equal((await call(extra.createTryout, { body: {} })).status, 400);
  db.tryouts.push({ id: 90, title: 'Milik lain', status: 'draft', author_id: 99 });
  assert.equal((await call(extra.getTryout, { params: { id: '90' } })).status, 404);
  assert.equal((await call(extra.submitTryout, { params: { id: '90' } })).status, 404);
  db.tryouts.push({ id: 91, title: 'Saya', status: 'review', author_id: 5 });
  assert.equal((await call(extra.submitTryout, { params: { id: '91' } })).status, 409);
  db.tryouts.push({ id: 92, title: 'Saya 2', status: 'draft', author_id: 5 });
  const ok = await call(extra.submitTryout, { params: { id: '92' } });
  assert.equal(ok.status, 200);
  assert.equal(db.tryouts.find((t) => t.id === 92).status, 'review');
});

test('jadwal saya: tanpa profil mentor -> daftar kosong, bukan error', async () => {
  reset({});
  db.mentor = null;
  const r = await call(extra.listSchedules, {});
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.data, []);
});

test('jadwal saya: student_ids teks JSON diubah jadi array', async () => {
  reset({});
  db.schedules = [{ id: 1, title: 'Sesi', student_ids: '[3,4]' }, { id: 2, title: 'Sesi 2', student_ids: null }];
  const r = await call(extra.listSchedules, {});
  assert.deepEqual(r.body.data[0].student_ids, [3, 4]);
  assert.deepEqual(r.body.data[1].student_ids, []);
});

test('profil saya: baca, ubah bio dan telepon', async () => {
  reset({});
  const g = await call(extra.getProfile, {});
  assert.equal(g.status, 200);
  assert.equal(g.body.data.email, 'm@x.id');
  assert.equal(g.body.data.rating, 4.5);
  const u = await call(extra.updateProfile, { body: { bio: 'bio baru', phone: '0899' } });
  assert.equal(u.status, 200);
  assert.equal(u.body.data.bio, 'bio baru');
  assert.equal(db.phone, '0899');
});

test('profil saya: akun tanpa profil mentor -> 403', async () => {
  reset({});
  db.mentor = null;
  assert.equal((await call(extra.getProfile, {})).status, 403);
});

test('konsep: admin tidak punya lagi PUT /mentors/:id/profile maupun rute siswa binaan', () => {
  const routes = fs.readFileSync(path.join(__dirname, '../src/routes/admin.routes.js'), 'utf8');
  assert.doesNotMatch(routes, /put\('\/mentors\/:id\/profile'/);
  assert.doesNotMatch(routes, /mentors\/:id\/students/);
  assert.match(routes, /get\('\/mentors\/:id\/profile'/);
});
