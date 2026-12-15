const pool = require('../config/database');
const { normalizeSubjectName } = require('../utils/utbkSubtests');

// Soal acak untuk latihan. Kunci jawaban tidak diambil di sini.
// Latihan HANYA memakai bank soal (tryout_id NULL). Soal milik tryout tidak muncul di latihan.
// Latihan tidak punya timer: hanya tryout yang memakai waktu per subtes.
async function getPracticeQuestions(subject, limit, isPremiumUser = true) {
  const params = [];
  // Hanya soal yang sudah diterbitkan (published) dan bukan milik tryout yang boleh dilihat siswa
  let where = "WHERE q.status = 'published' AND q.tryout_id IS NULL";
  if (!isPremiumUser) {
    where += ' AND COALESCE(q.is_premium, 0) = 0';
  }
  if (subject) {
    const normalized = normalizeSubjectName(subject);
    if (normalized !== subject) {
      where += ' AND (q.subject = ? OR q.subject = ?)';
      params.push(subject, normalized);
    } else {
      where += ' AND q.subject = ?';
      params.push(subject);
    }
  }
  params.push(limit);

  const [rows] = await pool.query(
    `SELECT q.id, q.subject, q.question_type, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d,
            q.option_e, q.image_url, COALESCE(q.is_premium, 0) AS is_premium
     FROM questions q
     ${where}
     ORDER BY RAND()
     LIMIT ?`,
    params
  );
  return rows;
}

// Kunci untuk penilaian (hanya soal terbit)
async function getCorrectOptions(questionIds) {
  const [rows] = await pool.query(
    "SELECT id, question_type, correct_option, short_answers FROM questions WHERE id IN (?) AND status = 'published'",
    [questionIds]
  );
  return rows;
}

async function insertPracticeAnswers(userId, rows, dateWib) {
  await pool.query(
    `INSERT INTO practice_answers (user_id, question_id, selected_option, answer_text, is_correct, answered_date)
     VALUES ?`,
    [rows.map((r) => [userId, r.question_id, r.selected_option, r.answer_text, r.is_correct, dateWib])]
  );
}

async function countPracticeOn(userId, dateWib) {
  const [rows] = await pool.query(
    'SELECT COUNT(*) AS total FROM practice_answers WHERE user_id = ? AND answered_date = ?',
    [userId, dateWib]
  );
  return Number(rows[0].total);
}

module.exports = {
  getPracticeQuestions,
  getCorrectOptions,
  insertPracticeAnswers,
  countPracticeOn,
};
