const test = require('node:test');
const assert = require('node:assert/strict');

process.env.CLOUDINARY_CLOUD_NAME = 'democloud';

const put = (rel, exports) => { const p = require.resolve(rel); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };

// Database palsu di memori: cukup untuk alur sesi/kejadian
const db = { sessions: [], events: [], attempts: [{ id: 50, user_id: 3, tryout_id: 7 }], nextSession: 1, nextEvent: 1 };
put('../src/config/database', {
  query: async (sql, p = []) => {
    const q = sql.replace(/\s+/g, ' ').trim();
    if (q.startsWith('SELECT id FROM tryouts')) return [[p[0] === 7 ? { id: 7 } : undefined]];
    if (q.startsWith('UPDATE tryout_proctor_sessions SET ended_at = CURRENT_TIMESTAMP WHERE user_id')) {
      db.sessions.filter((s) => s.user_id === p[0] && s.tryout_id === p[1] && !s.ended_at).forEach((s) => { s.ended_at = 'x'; });
      return [{}];
    }
    if (q.startsWith('INSERT INTO tryout_proctor_sessions')) {
      db.sessions.push({ id: db.nextSession, user_id: p[0], tryout_id: p[1], biometric_verified: p[2], flag_count: 0, attempt_id: null, ended_at: null });
      return [{ insertId: db.nextSession++ }];
    }
    if (q.startsWith('SELECT id, user_id, tryout_id, attempt_id')) return [[db.sessions.find((s) => s.id === p[0])]];
    if (q.startsWith('SELECT COUNT(*) AS n FROM tryout_proctor_events')) return [[{ n: db.events.filter((e) => e.session_id === p[0]).length }]];
    if (q.startsWith('SELECT id FROM tryout_proctor_events')) {
      return [[db.events.find((e) => e.session_id === p[0] && e.event_type === p[1] && e.recent)]];
    }
    if (q.startsWith('INSERT INTO tryout_proctor_events')) {
      db.events.push({ id: db.nextEvent++, session_id: p[0], event_type: p[1], detail: p[2], image_url: p[3], recent: true });
      return [{}];
    }
    if (q.startsWith('UPDATE tryout_proctor_sessions SET flag_count')) { db.sessions.find((s) => s.id === p[0]).flag_count += 1; return [{}]; }
    if (q.startsWith('SELECT id FROM tryout_attempts')) {
      return [[db.attempts.find((a) => a.id === p[0] && a.user_id === p[1] && a.tryout_id === p[2])]];
    }
    if (q.startsWith('UPDATE tryout_proctor_sessions SET ended_at = COALESCE')) {
      const s = db.sessions.find((x) => x.id === p[1]); s.ended_at = s.ended_at || 'now'; s.attempt_id = p[0] || s.attempt_id; return [{}];
    }
    throw new Error(`SQL tidak dikenal di tes: ${q.slice(0, 60)}`);
  },
});

const c = require('../src/controllers/proctor.controller');

const run = (fn, req) => new Promise((resolve) => {
  const res = { code: 200, status(x) { this.code = x; return this; }, json(b) { resolve({ status: this.code, body: b }); } };
  fn({ params: {}, query: {}, body: {}, user: { id: 3, role: 'student' }, ...req }, res, (e) => resolve({ status: e.statusCode || 500, error: e.message }));
});

const IMG = 'https://res.cloudinary.com/democloud/image/upload/v1/sahabat-alfary/proctor/a.jpg';

test('mulai sesi: tryout tidak ada -> 404; input salah -> 400', async () => {
  assert.equal((await run(c.startSession, { body: { tryout_id: 999 } })).status, 404);
  assert.equal((await run(c.startSession, { body: {} })).status, 400);
  assert.equal((await run(c.startSession, { body: { tryout_id: 'abc' } })).status, 400);
});

test('mulai sesi berhasil; sesi lama yang belum ditutup otomatis ditutup', async () => {
  const a = await run(c.startSession, { body: { tryout_id: 7, biometric_verified: true } });
  assert.equal(a.status, 201); assert.equal(a.body.data.biometric_verified, true);
  const b = await run(c.startSession, { body: { tryout_id: 7 } });
  assert.equal(b.status, 201);
  assert.equal(db.sessions.find((s) => s.id === a.body.data.session_id).ended_at, 'x');
  assert.equal(db.sessions.find((s) => s.id === b.body.data.session_id).ended_at, null);
});

test('kejadian: tipe salah -> 400; sesi milik orang lain -> 404', async () => {
  const sid = db.sessions[db.sessions.length - 1].id;
  assert.equal((await run(c.recordEvent, { params: { id: String(sid) }, body: { event_type: 'ngawur' } })).status, 400);
  assert.equal((await run(c.recordEvent, { params: { id: String(sid) }, body: { event_type: 'face_missing' }, user: { id: 99, role: 'student' } })).status, 404);
  assert.equal((await run(c.recordEvent, { params: { id: '12345' }, body: { event_type: 'face_missing' } })).status, 404);
});

test('kejadian dicatat, dihitung sebagai flag; kejadian sama berturut-turut diabaikan', async () => {
  const s = db.sessions[db.sessions.length - 1];
  const r1 = await run(c.recordEvent, { params: { id: String(s.id) }, body: { event_type: 'face_missing', detail: 'wajah tidak terlihat 8 detik' } });
  assert.equal(r1.status, 201); assert.equal(r1.body.data.recorded, true);
  const r2 = await run(c.recordEvent, { params: { id: String(s.id) }, body: { event_type: 'face_missing' } });
  assert.equal(r2.status, 200); assert.equal(r2.body.data.recorded, false);
  assert.equal(s.flag_count, 1);
});

test('foto bukti: wajib image_url, harus dari Cloudinary milik kita, tidak menambah flag', async () => {
  const s = db.sessions[db.sessions.length - 1];
  const id = String(s.id);
  assert.equal((await run(c.recordEvent, { params: { id }, body: { event_type: 'snapshot' } })).status, 400);
  assert.equal((await run(c.recordEvent, { params: { id }, body: { event_type: 'snapshot', image_url: 'https://evil.example/x.jpg' } })).status, 400);
  assert.equal((await run(c.recordEvent, { params: { id }, body: { event_type: 'snapshot', image_url: 'https://res.cloudinary.com/orang-lain/image/upload/a.jpg' } })).status, 400);
  assert.equal((await run(c.recordEvent, { params: { id }, body: { event_type: 'snapshot', image_url: 'javascript:alert(1)' } })).status, 400);
  const before = s.flag_count;
  const ok = await run(c.recordEvent, { params: { id }, body: { event_type: 'snapshot', image_url: IMG } });
  assert.equal(ok.status, 201);
  assert.equal(s.flag_count, before);
});

test('tanpa CLOUDINARY_CLOUD_NAME semua image_url ditolak', async () => {
  const keep = process.env.CLOUDINARY_CLOUD_NAME; delete process.env.CLOUDINARY_CLOUD_NAME;
  const s = db.sessions[db.sessions.length - 1];
  assert.equal((await run(c.recordEvent, { params: { id: String(s.id) }, body: { event_type: 'snapshot', image_url: IMG } })).status, 400);
  process.env.CLOUDINARY_CLOUD_NAME = keep;
});

test('tutup sesi: attempt milik orang lain/tryout lain ditolak; benar -> terkait, lalu sesi tertutup', async () => {
  const s = db.sessions[db.sessions.length - 1];
  const id = String(s.id);
  assert.equal((await run(c.finishSession, { params: { id }, body: { attempt_id: 777 } })).status, 404);
  const ok = await run(c.finishSession, { params: { id }, body: { attempt_id: 50 } });
  assert.equal(ok.status, 200); assert.equal(ok.body.data.attempt_id, 50);
  // setelah ditutup tidak bisa menambah kejadian
  assert.equal((await run(c.recordEvent, { params: { id }, body: { event_type: 'app_background' } })).status, 409);
});

test('batas jumlah kejadian per sesi -> 429', async () => {
  const a = await run(c.startSession, { body: { tryout_id: 7 } });
  const sid = a.body.data.session_id;
  for (let i = 0; i < 300; i++) db.events.push({ id: 9000 + i, session_id: sid, event_type: 'other', recent: false });
  const r = await run(c.recordEvent, { params: { id: String(sid) }, body: { event_type: 'other' } });
  assert.equal(r.status, 429);
});

test('route: siswa tidak bisa membuka tinjauan admin', () => {
  const requireRole = require('../src/middleware/role.middleware');
  let code = 0;
  requireRole('admin')({ user: { role: 'student' } }, { status(c2) { code = c2; return { json() {} }; } }, () => { code = 200; });
  assert.equal(code, 403);
});
