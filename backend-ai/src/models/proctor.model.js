/**
 * MODEL PENGAWASAN TRYOUT
 * Mencatat kejadian selama siswa mengerjakan tryout. Tidak memberi vonis "curang":
 * hanya data (jumlah kejadian + foto bukti) untuk ditinjau admin.
 */
const pool = require('../config/database');
const { searchClause } = require('../utils/listQuery');

const EVENT_TYPES = [
  'face_missing', 'multiple_faces', 'face_turned_away', 'app_background',
  'biometric_failed', 'camera_denied', 'snapshot', 'other',
];
const NOT_A_FLAG = ['snapshot']; // foto bukti rutin tidak dihitung sebagai kejadian mencurigakan
const NO_DEDUPE = ['snapshot', 'other'];

const MAX_EVENTS = Number(process.env.PROCTOR_MAX_EVENTS) || 300;
const DEDUPE_SECONDS = Number(process.env.PROCTOR_DEDUPE_SECONDS) || 5;

const SESSION_SORT = { terbaru: 's.id', curiga: 's.flag_count', nama: 'student_name' };

function err(message, statusCode) {
  const e = new Error(message);
  e.statusCode = statusCode;
  return e;
}

async function createSession(userId, tryoutId, biometricVerified) {
  const [[tryout]] = await pool.query('SELECT id FROM tryouts WHERE id = ? AND is_published = 1', [tryoutId]);
  if (!tryout) throw err('Tryout tidak ditemukan', 404);

  // Sesi lama yang belum ditutup (misalnya aplikasi tertutup paksa) ditutup dulu
  await pool.query(
    'UPDATE tryout_proctor_sessions SET ended_at = CURRENT_TIMESTAMP WHERE user_id = ? AND tryout_id = ? AND ended_at IS NULL',
    [userId, tryoutId]
  );
  const [r] = await pool.query(
    'INSERT INTO tryout_proctor_sessions (user_id, tryout_id, biometric_verified) VALUES (?, ?, ?)',
    [userId, tryoutId, biometricVerified ? 1 : 0]
  );
  return r.insertId;
}

async function getSession(sessionId) {
  const [[row]] = await pool.query(
    'SELECT id, user_id, tryout_id, attempt_id, biometric_verified, flag_count, started_at, ended_at FROM tryout_proctor_sessions WHERE id = ?',
    [sessionId]
  );
  return row || null;
}

// Kembalikan { recorded: true/false }. false = diabaikan karena kejadian sama baru saja tercatat.
async function addEvent(session, { type, detail, imageUrl }) {
  const [[c]] = await pool.query('SELECT COUNT(*) AS n FROM tryout_proctor_events WHERE session_id = ?', [session.id]);
  if (Number(c.n) >= MAX_EVENTS) throw err('Batas jumlah kejadian per sesi tercapai', 429);

  if (!NO_DEDUPE.includes(type)) {
    const [[dup]] = await pool.query(
      `SELECT id FROM tryout_proctor_events
        WHERE session_id = ? AND event_type = ? AND occurred_at > NOW() - INTERVAL ? SECOND LIMIT 1`,
      [session.id, type, DEDUPE_SECONDS]
    );
    if (dup) return { recorded: false };
  }

  await pool.query(
    'INSERT INTO tryout_proctor_events (session_id, event_type, detail, image_url) VALUES (?, ?, ?, ?)',
    [session.id, type, detail, imageUrl]
  );
  if (!NOT_A_FLAG.includes(type)) {
    await pool.query('UPDATE tryout_proctor_sessions SET flag_count = flag_count + 1 WHERE id = ?', [session.id]);
  }
  return { recorded: true };
}

// Tutup sesi, dan (opsional) kaitkan dengan hasil tryout milik siswa itu sendiri
async function finishSession(session, attemptId) {
  if (attemptId) {
    const [[a]] = await pool.query(
      'SELECT id FROM tryout_attempts WHERE id = ? AND user_id = ? AND tryout_id = ?',
      [attemptId, session.user_id, session.tryout_id]
    );
    if (!a) throw err('attempt_id tidak ditemukan untuk tryout ini', 404);
  }
  await pool.query(
    'UPDATE tryout_proctor_sessions SET ended_at = COALESCE(ended_at, CURRENT_TIMESTAMP), attempt_id = COALESCE(?, attempt_id) WHERE id = ?',
    [attemptId || null, session.id]
  );
  return getSession(session.id);
}

// ---- Untuk admin ----
async function listSessions(f, { tryoutId, flaggedOnly }) {
  const s = searchClause(f.cari, ['p.full_name', 'u.email', 't.title']);
  const where = [...s.where];
  const params = [...s.params];
  if (tryoutId) { where.push('s.tryout_id = ?'); params.push(tryoutId); }
  if (flaggedOnly) where.push('s.flag_count > 0');
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const from = `FROM tryout_proctor_sessions s
                JOIN users u ON u.id = s.user_id
                LEFT JOIN user_profiles p ON p.user_id = u.id
                JOIN tryouts t ON t.id = s.tryout_id
                LEFT JOIN tryout_attempts a ON a.id = s.attempt_id ${whereSql}`;
  const offset = (f.halaman - 1) * f.perHalaman;

  const [rows] = await pool.query(
    `SELECT s.id, s.user_id, COALESCE(p.full_name, u.email) AS student_name, u.email,
            s.tryout_id, t.title AS tryout_title, s.attempt_id, a.score,
            s.biometric_verified, s.flag_count, s.started_at, s.ended_at,
            (SELECT COUNT(*) FROM tryout_proctor_events e WHERE e.session_id = s.id AND e.image_url IS NOT NULL) AS photo_count
       ${from}
      ORDER BY ${f.orderColumn} ${f.arah === 'asc' ? 'ASC' : 'DESC'}, s.id DESC
      LIMIT ? OFFSET ?`,
    [...params, f.perHalaman, offset]
  );
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${from}`, params);
  return { rows, total: Number(total) };
}

async function getSessionDetail(sessionId) {
  const [[session]] = await pool.query(
    `SELECT s.id, s.user_id, COALESCE(p.full_name, u.email) AS student_name, u.email,
            s.tryout_id, t.title AS tryout_title, s.attempt_id, a.score,
            s.biometric_verified, s.flag_count, s.started_at, s.ended_at
       FROM tryout_proctor_sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       JOIN tryouts t ON t.id = s.tryout_id
       LEFT JOIN tryout_attempts a ON a.id = s.attempt_id
      WHERE s.id = ?`,
    [sessionId]
  );
  if (!session) return null;
  const [events] = await pool.query(
    `SELECT id, event_type, detail, image_url, occurred_at
       FROM tryout_proctor_events WHERE session_id = ? ORDER BY occurred_at ASC, id ASC LIMIT 500`,
    [sessionId]
  );
  return { ...session, events };
}

module.exports = {
  EVENT_TYPES, SESSION_SORT,
  createSession, getSession, addEvent, finishSession, listSessions, getSessionDetail,
};
