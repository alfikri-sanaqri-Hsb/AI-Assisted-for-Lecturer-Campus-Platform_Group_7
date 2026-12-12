const pool = require('../config/database');

// Hanya flashcard yang sudah terbit (is_published = 1) yang dikirim ke siswa.
async function getFlashcards(subject) {
  const params = [];
  let where = 'WHERE f.is_published = 1';
  if (subject) {
    where += ' AND f.subject = ?';
    params.push(subject);
  }
  const [rows] = await pool.query(
    `SELECT f.id, f.subject, f.front, f.back, f.sort_order
     FROM flashcards f
     ${where}
     ORDER BY f.subject, f.sort_order, f.id`,
    params
  );
  return rows;
}

async function listAllFlashcards({ subject, authorId } = {}) {
  const conds = [];
  const params = [];
  if (subject) {
    conds.push('f.subject = ?');
    params.push(subject);
  }
  if (authorId) {
    conds.push('f.author_id = ?');
    params.push(authorId);
  }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT f.id, f.subject, f.front, f.back, f.sort_order, f.is_published, f.status,
            f.author_id, COALESCE(p.full_name, u.email, 'Admin') AS author_name,
            f.created_at, f.updated_at
       FROM flashcards f
       LEFT JOIN users u ON u.id = f.author_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
       ${where}
      ORDER BY f.updated_at DESC, f.id DESC`,
    params
  );
  return rows;
}

async function getFlashcardById(id) {
  const [[row]] = await pool.query(
    `SELECT f.id, f.subject, f.front, f.back, f.sort_order, f.is_published, f.status,
            f.author_id, COALESCE(p.full_name, u.email, 'Admin') AS author_name,
            f.created_at, f.updated_at
       FROM flashcards f
       LEFT JOIN users u ON u.id = f.author_id
       LEFT JOIN user_profiles p ON p.user_id = u.id
      WHERE f.id = ?`,
    [id]
  );
  return row || null;
}

async function createFlashcard({ subject, front, back, sort_order, status, author_id }) {
  const st = status === 'draft' ? 'draft' : 'published';
  const isPublished = st === 'published' ? 1 : 0;
  const [r] = await pool.query(
    `INSERT INTO flashcards (subject, front, back, sort_order, is_published, status, author_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [subject, front, back, sort_order || 0, isPublished, st, author_id || null]
  );
  return r.insertId;
}

async function updateFlashcard(id, { subject, front, back, sort_order, status }) {
  const st = status === 'draft' ? 'draft' : 'published';
  const isPublished = st === 'published' ? 1 : 0;
  const [r] = await pool.query(
    `UPDATE flashcards
        SET subject = ?, front = ?, back = ?, sort_order = ?, is_published = ?, status = ?
      WHERE id = ?`,
    [subject, front, back, sort_order || 0, isPublished, st, id]
  );
  return r.affectedRows;
}

async function deleteFlashcard(id) {
  const [r] = await pool.query('DELETE FROM flashcards WHERE id = ?', [id]);
  return r.affectedRows;
}

module.exports = {
  getFlashcards,
  listAllFlashcards,
  getFlashcardById,
  createFlashcard,
  updateFlashcard,
  deleteFlashcard,
};
