/**
 * MODEL CATATAN BELAJAR SISWA (user_study_notes)
 */
const pool = require('../config/database');

async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_study_notes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      title VARCHAR(150) NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_user_study_notes_user (user_id, updated_at),
      CONSTRAINT fk_user_study_notes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}

let tableReady = false;
async function ready() {
  if (!tableReady) {
    await ensureTable();
    tableReady = true;
  }
}

function formatNote(row) {
  if (!row) return null;
  const content = String(row.content || '');
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    title: row.title || null,
    content,
    note: content,
    text: content,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function listNotesByUser(userId, limit = 50) {
  await ready();
  const [rows] = await pool.query(
    `SELECT id, user_id, title, content, created_at, updated_at
       FROM user_study_notes
      WHERE user_id = ?
      ORDER BY updated_at DESC, id DESC
      LIMIT ?`,
    [userId, Number(limit) || 50]
  );
  return rows.map(formatNote);
}

async function getLatestNote(userId) {
  await ready();
  const [[row]] = await pool.query(
    `SELECT id, user_id, title, content, created_at, updated_at
       FROM user_study_notes
      WHERE user_id = ?
      ORDER BY updated_at DESC, id DESC
      LIMIT 1`,
    [userId]
  );
  return formatNote(row);
}

async function getNoteById(userId, noteId) {
  await ready();
  const [[row]] = await pool.query(
    `SELECT id, user_id, title, content, created_at, updated_at
       FROM user_study_notes
      WHERE id = ? AND user_id = ?
      LIMIT 1`,
    [noteId, userId]
  );
  return formatNote(row);
}

async function createNote(userId, { title = null, content }) {
  await ready();
  const [res] = await pool.query(
    'INSERT INTO user_study_notes (user_id, title, content) VALUES (?, ?, ?)',
    [userId, title || null, content]
  );
  return getNoteById(userId, res.insertId);
}

async function upsertLatestNote(userId, { title = null, content }) {
  await ready();
  const latest = await getLatestNote(userId);
  if (!latest) {
    return createNote(userId, { title, content });
  }
  await pool.query(
    'UPDATE user_study_notes SET title = COALESCE(?, title), content = ?, updated_at = NOW() WHERE id = ? AND user_id = ?',
    [title, content, latest.id, userId]
  );
  return getNoteById(userId, latest.id);
}

async function updateNoteById(userId, noteId, { title = null, content }) {
  await ready();
  const [res] = await pool.query(
    'UPDATE user_study_notes SET title = COALESCE(?, title), content = ?, updated_at = NOW() WHERE id = ? AND user_id = ?',
    [title, content, noteId, userId]
  );
  if (res.affectedRows === 0) return null;
  return getNoteById(userId, noteId);
}

async function deleteNoteById(userId, noteId) {
  await ready();
  const [res] = await pool.query(
    'DELETE FROM user_study_notes WHERE id = ? AND user_id = ?',
    [noteId, userId]
  );
  return res.affectedRows > 0;
}

module.exports = {
  ensureTable,
  listNotesByUser,
  getLatestNote,
  getNoteById,
  createNote,
  upsertLatestNote,
  updateNoteById,
  deleteNoteById,
};
