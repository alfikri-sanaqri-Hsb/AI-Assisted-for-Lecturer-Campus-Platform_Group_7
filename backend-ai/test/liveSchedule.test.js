const test = require('node:test');
const assert = require('node:assert/strict');

// Mock database pool supaya tidak mencoba koneksi MySQL saat unit test
const dbPath = require.resolve('../src/config/database');
require.cache[dbPath] = {
  id: dbPath,
  filename: dbPath,
  loaded: true,
  exports: { query: async () => [[]] },
};

const {
  parseWibDateTime,
  formatWibIso,
  formatSession,
  dedupeAndSortSessions,
  computeLiveStatus,
} = require('../src/controllers/mentor.controller');

test('parseWibDateTime & formatSession keeps WIB wall-clock without +7h double shift', () => {
  const row = {
    id: 12,
    type: 'Kelas Akademik',
    title: 'Kelas Intensif',
    starts_at: '2026-12-15 18:05:00',
    ends_at: '2026-12-15 19:05:00',
    platform: 'Zoom',
    meet_url: 'https://us05web.zoom.us/j/85464473912?pwd=PzA7ntEL6qp0EJmZu',
    status: 'Berlangsung',
    mentor_name: 'Ir. Fauzan ,S.Kom Phd',
  };

  // Simulasi waktu sekarang: 15 Des 2026 17:56 WIB
  const nowMs = new Date('2026-12-15T17:56:00+07:00').getTime();
  const formatted = formatSession(row, nowMs);

  assert.equal(formatted.start_at, '2026-12-15T18:05:00+07:00');
  assert.equal(formatted.starts_at, '2026-12-15T18:05:00+07:00');
  assert.equal(formatted.end_at, '2026-12-15T19:05:00+07:00');
  assert.equal(formatted.display_time_wib, 'Hari ini, 18:05 - 19:05 WIB');
  assert.equal(formatted.label, 'Hari ini, 18:05 - 19:05 WIB');
  assert.equal(formatted.status, 'live');
  assert.equal(formatted.live_status, 'live');
  assert.equal(formatted.can_join, true);
  assert.equal(formatted.platform_type, 'zoom');
  assert.equal(formatted.zoom_meeting_number, '85464473912');
  assert.equal(formatted.zoom_passcode, 'PzA7ntEL6qp0EJmZu');
  assert.ok(formatted.zoom_embed_url.includes('/embed/zoom?'));
  assert.ok(formatted.zoom_embed_url.includes('schedule_id=12'));
  assert.ok(formatted.zoom_embed_url.includes('meetingNumber=85464473912'));
  assert.ok(formatted.zoom_embed_url.includes('passcode=PzA7ntEL6qp0EJmZu'));
});

test('computeLiveStatus honors Berlangsung even before scheduled time', () => {
  const start = parseWibDateTime('2026-12-15 18:05:00');
  const end = parseWibDateTime('2026-12-15 19:05:00');
  const wayBeforeMs = new Date('2026-12-15T10:00:00+07:00').getTime();

  const res = computeLiveStatus(start, end, wayBeforeMs, {
    dbStatus: 'Berlangsung',
    meetUrl: 'https://us05web.zoom.us/j/85464473912',
  });

  assert.equal(res.status, 'live');
  assert.equal(res.live_status, 'live');
  assert.equal(res.can_join, true);
});

test('computeLiveStatus allows early join 15 min before start for Terjadwal', () => {
  const start = parseWibDateTime('2026-12-15 18:05:00');
  const end = parseWibDateTime('2026-12-15 19:05:00');
  const url = 'https://us05web.zoom.us/j/85464473912';

  // 20 menit sebelum -> belum bisa join
  const before = computeLiveStatus(start, end, new Date('2026-12-15T17:45:00+07:00').getTime(), {
    dbStatus: 'Terjadwal',
    meetUrl: url,
  });
  assert.equal(before.status, 'upcoming');
  assert.equal(before.can_join, false);

  // 10 menit sebelum -> sudah bisa join
  const earlyJoin = computeLiveStatus(start, end, new Date('2026-12-15T17:55:00+07:00').getTime(), {
    dbStatus: 'Terjadwal',
    meetUrl: url,
  });
  assert.equal(earlyJoin.status, 'live');
  assert.equal(earlyJoin.can_join, true);

  // 20 menit setelah selesai -> berakhir
  const after = computeLiveStatus(start, end, new Date('2026-12-15T19:25:00+07:00').getTime(), {
    dbStatus: 'Terjadwal',
    meetUrl: url,
  });
  assert.equal(after.status, 'ended');
  assert.equal(after.can_join, false);
});

test('formatWibIso formats Date with explicit +07:00 offset', () => {
  const dt = parseWibDateTime('2026-12-15 18:05:00');
  assert.equal(formatWibIso(dt), '2026-12-15T18:05:00+07:00');
});

test('dedupeAndSortSessions places Berlangsung first and removes duplicate schedule IDs', () => {
  const nowMs = new Date('2026-12-15T18:30:00+07:00').getTime();
  const rows = [
    {
      id: 2,
      type: 'Sesi Mentoring',
      title: 'Kelas OJAN GANTENG',
      starts_at: '2026-12-15 18:50:00',
      ends_at: '2026-12-15 19:50:00',
      platform: 'Zoom',
      meet_url: 'https://us05web.zoom.us/j/11122233344',
      status: 'Terjadwal',
      mentor_name: 'Fauzan ITB',
    },
    {
      id: 2,
      type: 'Sesi Mentoring',
      title: 'Kelas OJAN GANTENG',
      starts_at: '2026-12-15 18:50:00',
      ends_at: '2026-12-15 19:50:00',
      platform: 'Zoom',
      meet_url: 'https://us05web.zoom.us/j/11122233344',
      status: 'Terjadwal',
      mentor_name: 'Fauzan ITB',
    },
    {
      id: 1,
      type: 'Kelas Akademik',
      title: 'Kelas Intensif',
      starts_at: '2026-12-15 18:05:00',
      ends_at: '2026-12-15 19:05:00',
      platform: 'Zoom',
      meet_url: 'https://us05web.zoom.us/j/85464473912?pwd=PzA7ntEL6qp0EJmZu',
      status: 'Berlangsung',
      mentor_name: 'Ir. Fauzan ,S.Kom Phd',
    },
  ];

  const list = dedupeAndSortSessions(rows, nowMs);
  assert.equal(list.length, 2);
  assert.equal(list[0].id, 1);
  assert.equal(list[0].title, 'Kelas Intensif');
  assert.equal(list[0].live_status, 'live');
  assert.equal(list[0].can_join, true);
  assert.equal(list[1].id, 2);
  assert.equal(list[1].title, 'Kelas OJAN GANTENG');
});
