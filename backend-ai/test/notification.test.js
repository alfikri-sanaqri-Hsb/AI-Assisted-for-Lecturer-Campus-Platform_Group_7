const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
process.env.FCM_PROJECT_ID = 'demo-project';
process.env.FCM_CLIENT_EMAIL = 'svc@demo-project.iam.gserviceaccount.com';
process.env.FCM_PRIVATE_KEY = privateKey.replace(/\n/g, '\\n'); // seperti isi di file .env

const put = (rel, exports) => { const p = require.resolve(rel); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };
const log = { sql: [], removed: [], registered: [], claims: new Set() };
const dueRows = [
  { id: 1, type: 'tryout', title: 'Tryout Nasional 1', clock: '19:00' },
  { id: 2, type: 'live_mentoring', title: 'Live Kimia', clock: '19:10' },
  { id: 3, type: 'tryout', title: 'Sudah diklaim server lain', clock: '19:15' },
];
put('../src/config/database', {
  query: async (sql, p = []) => {
    const q = sql.replace(/\s+/g, ' ').trim();
    log.sql.push({ q, p });
    if (q.startsWith('SELECT id, type, title, DATE_FORMAT')) return [dueRows];
    if (q.startsWith('INSERT IGNORE INTO schedule_reminders')) {
      if (p[0] === 3 || log.claims.has(p[0])) return [{ affectedRows: 0 }];
      log.claims.add(p[0]); return [{ affectedRows: 1 }];
    }
    return [{}];
  },
});
const audiences = { reminder: ['tok-reminder-aaaaaaaaaaaa'], online_class: ['tok-live-1-aaaaaaaaaaaaa', 'tok-mati-aaaaaaaaaaaaaaaa'] };
put('../src/models/device.model', {
  getTokensForAudience: async (cat) => audiences[cat],
  removeTokens: async (t) => { log.removed.push(...t); return t.length; },
  getTokensForUser: async (uid) => (uid === 5 ? ['tok-user5-aaaaaaaaaaaaaaaa'] : []),
  removeToken: async () => 1,
  registerToken: async (...a) => { log.registered.push(a); },
});

const sent = [];
globalThis.fetch = async (url, opt) => {
  if (String(url).startsWith('https://oauth2.googleapis.com/token')) {
    sent.push({ kind: 'oauth', body: String(opt.body) });
    return { ok: true, status: 200, json: async () => ({ access_token: 'at-123', expires_in: 3600 }) };
  }
  const body = JSON.parse(opt.body);
  sent.push({ kind: 'fcm', url: String(url), auth: opt.headers.Authorization, body });
  if (body.message.token === 'tok-mati-aaaaaaaaaaaaaaaa') {
    return { ok: false, status: 404, json: async () => ({ error: { details: [{ errorCode: 'UNREGISTERED' }] } }) };
  }
  return { ok: true, status: 200, json: async () => ({ name: 'x' }) };
};

const notifier = require('../src/services/notification.service');
const reminder = require('../src/services/reminder.service');
const ctrl = require('../src/controllers/notification.controller');
const { toWibDateTime } = require('../src/utils/wibTime');

const run = (fn, req) => new Promise((resolve) => {
  const res = { code: 200, status(x) { this.code = x; return this; }, json(b) { resolve({ status: this.code, body: b }); } };
  fn({ params: {}, query: {}, body: {}, user: { id: 5, role: 'student' }, ...req }, res, (e) => resolve({ status: e.statusCode || 500, error: e.message }));
});

test('JWT FCM: tanda tangan RS256 valid, isi benar, kunci dari .env dengan \\n terbaca', () => {
  const jwt = notifier.signJwt(1700000000);
  const [h, p, s] = jwt.split('.');
  assert.deepEqual(JSON.parse(Buffer.from(h, 'base64url')), { alg: 'RS256', typ: 'JWT' });
  const payload = JSON.parse(Buffer.from(p, 'base64url'));
  assert.equal(payload.iss, process.env.FCM_CLIENT_EMAIL);
  assert.equal(payload.scope, 'https://www.googleapis.com/auth/firebase.messaging');
  assert.equal(payload.exp - payload.iat, 3600);
  assert.equal(crypto.verify('RSA-SHA256', Buffer.from(`${h}.${p}`), publicKey, Buffer.from(s, 'base64url')), true);
});

test('WIB: teks waktu berformat YYYY-MM-DD HH:mm:ss dan bergeser +7 jam dari UTC', () => {
  assert.equal(toWibDateTime(new Date('2026-11-24T00:00:00Z')), '2026-11-24 07:00:00');
  assert.equal(toWibDateTime(new Date('2026-11-24T18:30:05Z')), '2026-11-25 01:30:05');
});

test('sendMany: kirim ke semua, token mati dilaporkan, akses token disimpan (cache)', async () => {
  sent.length = 0; notifier.resetCache();
  const r = await notifier.sendMany(['tok-a-aaaaaaaaaaaaaaaaaaa', 'tok-mati-aaaaaaaaaaaaaaaa'], { title: 'T', body: 'B', data: { schedule_id: 9 } });
  assert.deepEqual({ sent: r.sent, failed: r.failed, invalid: r.invalid }, { sent: 1, failed: 1, invalid: ['tok-mati-aaaaaaaaaaaaaaaa'] });
  const fcm = sent.filter((x) => x.kind === 'fcm');
  assert.equal(fcm[0].url, 'https://fcm.googleapis.com/v1/projects/demo-project/messages:send');
  assert.equal(fcm[0].auth, 'Bearer at-123');
  assert.equal(fcm[0].body.message.data.schedule_id, '9'); // data harus berupa teks
  await notifier.sendMany(['tok-b-aaaaaaaaaaaaaaaaaaa'], { title: 'T', body: 'B' });
  assert.equal(sent.filter((x) => x.kind === 'oauth').length, 1); // tidak minta akses baru lagi
});

test('pengingat: mengirim sesuai kategori, klaim dobel dilewati, token mati dihapus', async () => {
  sent.length = 0; notifier.resetCache(); log.removed.length = 0;
  const r = await reminder.runOnce(new Date('2026-11-24T12:00:00Z'));
  assert.equal(r.due, 3);
  const fcm = sent.filter((x) => x.kind === 'fcm');
  // jadwal 1 (tryout) -> 1 token; jadwal 2 (live) -> 2 token; jadwal 3 diklaim server lain -> tidak dikirim
  assert.equal(fcm.length, 3);
  assert.match(fcm[0].body.message.notification.body, /Tryout Nasional 1 dimulai pukul 19:00 WIB/);
  assert.equal(fcm[0].body.message.data.schedule_type, 'tryout');
  assert.deepEqual(log.removed, ['tok-mati-aaaaaaaaaaaaaaaa']);
  assert.equal(r.sent, 2);
  // jendela waktu memakai teks WIB (bukan NOW() milik MySQL): 12:00 UTC = 19:00 WIB
  const q = log.sql.find((x) => x.q.startsWith('SELECT id, type, title, DATE_FORMAT'));
  assert.deepEqual(q.p, ['2026-11-24 19:00:00', '2026-11-24 19:30:00']);
});

test('pengingat: tanpa kunci FCM tidak mengklaim jadwal (agar tidak hilang)', async () => {
  const keep = process.env.FCM_PRIVATE_KEY; delete process.env.FCM_PRIVATE_KEY;
  log.sql.length = 0;
  const r = await reminder.runOnce(new Date());
  assert.match(r.skipped, /FCM belum/);
  assert.equal(log.sql.length, 0);
  process.env.FCM_PRIVATE_KEY = keep;
});

test('pengingat nonaktif bila REMINDER_JOB bukan on', () => {
  delete process.env.REMINDER_JOB;
  assert.equal(reminder.start(), null);
});

test('daftar perangkat: token pendek/berspasi ditolak, platform salah ditolak, benar -> 201', async () => {
  assert.equal((await run(ctrl.registerDevice, { body: { token: 'pendek' } })).status, 400);
  assert.equal((await run(ctrl.registerDevice, { body: { token: 'ada spasi di dalam token ini ya' } })).status, 400);
  assert.equal((await run(ctrl.registerDevice, { body: { token: 'x'.repeat(40), platform: 'windows' } })).status, 400);
  const ok = await run(ctrl.registerDevice, { body: { token: 'x'.repeat(40), platform: 'ios' } });
  assert.equal(ok.status, 201);
  assert.deepEqual(log.registered.at(-1), [5, 'x'.repeat(40), 'ios']);
});

test('notifikasi uji: tanpa perangkat 404; berhasil 200; terlalu sering 429', async () => {
  const none = await run(ctrl.sendTest, { user: { id: 77, role: 'student' } });
  assert.equal(none.status, 404);
  const ok = await run(ctrl.sendTest, { user: { id: 5, role: 'student' } });
  assert.equal(ok.status, 200); assert.equal(ok.body.data.sent, 1);
  assert.equal((await run(ctrl.sendTest, { user: { id: 5, role: 'student' } })).status, 429);
});

test('notifikasi uji: FCM belum dikonfigurasi -> 503', async () => {
  const keep = process.env.FCM_PROJECT_ID; delete process.env.FCM_PROJECT_ID;
  assert.equal((await run(ctrl.sendTest, { user: { id: 5, role: 'student' } })).status, 503);
  process.env.FCM_PROJECT_ID = keep;
});

test('pengingat: label jadwal dari web admin dikenali; Briefing Mentor dilewati tanpa diklaim', async () => {
  sent.length = 0; notifier.resetCache();
  dueRows.splice(0, dueRows.length,
    { id: 10, type: 'Sesi Mentoring', title: 'Sesi Fisika', clock: '20:00' },
    { id: 11, type: 'Briefing Mentor', title: 'Rapat mentor', clock: '20:10' },
    { id: 12, type: 'Simulasi Tryout', title: 'Simulasi UTBK', clock: '20:20' });
  const r = await reminder.runOnce(new Date('2026-11-24T12:00:00Z'));
  assert.equal(r.due, 3);
  assert.equal(log.claims.has(10), true);
  assert.equal(log.claims.has(11), false); // tidak diklaim, tidak dikirim
  assert.equal(log.claims.has(12), true);
  const types = sent.filter((x2) => x2.kind === 'fcm').map((x2) => x2.body.message.data.schedule_type);
  assert.equal(types.includes('Briefing Mentor'), false);
  assert.equal(types.filter((t2) => t2 === 'Simulasi Tryout').length, 1); // 1 token kategori reminder
  assert.equal(types.filter((t2) => t2 === 'Sesi Mentoring').length, 2);  // 2 token kategori online_class
  const q = log.sql.filter((x2) => x2.q.startsWith('SELECT id, type, title, DATE_FORMAT')).at(-1);
  assert.match(q.q, /status NOT IN \('Dibatalkan', 'Selesai'\)/);
});
