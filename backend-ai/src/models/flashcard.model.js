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

module.exports = { getFlashcards };
