const pool = require('../config/database');
const { recordActivity } = require('./progress.model');
const { toWibDate } = require('../utils/streak');
const { gradeAnswer } = require('../utils/grading');

async function getTryouts() {
  const [rows] = await pool.query(
    'SELECT id, title, description, duration_minutes FROM tryouts WHERE is_published = 1 ORDER BY id'
  );
  return rows;
}

// Detail 1 tryout untuk siswa (termasuk daftar subtes dan jumlah soal terbit)
async function getTryoutDetail(id) {
  const [[tryout]] = await pool.query(
    'SELECT id, title, description, duration_minutes, is_published, created_at FROM tryouts WHERE id = ? AND is_published = 1',
    [id]
  );
  if (!tryout) return null;

  const [subtests] = await pool.query(
    'SELECT id, name, question_count, duration_minutes, sort_order FROM tryout_subtests WHERE tryout_id = ? ORDER BY sort_order, id',
    [id]
  );

  const [[{ total_questions }]] = await pool.query(
    "SELECT COUNT(*) AS total_questions FROM questions WHERE tryout_id = ? AND status = 'published'",
    [id]
  );

  return {
    ...tryout,
    question_count: Number(total_questions),
    subtests,
  };
}

// Soal untuk dikerjakan: TANPA kunci jawaban
async function getQuestionsForTryout(tryoutId) {
  const [rows] = await pool.query(
    `SELECT id, subject, question_type, question_text, option_a, option_b, option_c, option_d, option_e,
            image_url, sort_order
     FROM questions WHERE tryout_id = ? AND status = 'published' ORDER BY sort_order, id`,
    [tryoutId]
  );
  return rows;
}

// Hitung nilai di database dalam satu transaksi
async function submitAttempt(userId, tryoutId, answers) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [questions] = await conn.query(
      "SELECT id, question_type, correct_option, short_answers FROM questions WHERE tryout_id = ? AND status = 'published'",
      [tryoutId]
    );
    if (questions.length === 0) {
      const err = new Error('Tryout tidak ditemukan');
      err.statusCode = 404;
      throw err;
    }

    const given = new Map(answers.map((a) => [Number(a && a.question_id), a]));
    let correctCount = 0;
    const rows = questions.map((q) => {
      const g = gradeAnswer(q, given.get(q.id));
      correctCount += g.is_correct;
      return [q.id, g.selected_option, g.answer_text, g.is_correct];
    });

    const score = Math.round((correctCount / questions.length) * 10000) / 100;

    const [attempt] = await conn.query(
      `INSERT INTO tryout_attempts (user_id, tryout_id, correct_count, total_questions, score)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, tryoutId, correctCount, questions.length, score]
    );

    await conn.query(
      'INSERT INTO attempt_answers (attempt_id, question_id, selected_option, answer_text, is_correct) VALUES ?',
      [rows.map((r) => [attempt.insertId, ...r])]
    );

    // Catat aktivitas belajar hari ini (untuk streak)
    await recordActivity(conn, userId, toWibDate());

    await conn.commit();
    return { attemptId: attempt.insertId };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Ambil hasil. Hanya milik user yang login (user_id dicek).
async function getAttemptResult(userId, attemptId) {
  const [[attempt]] = await pool.query(
    `SELECT a.id, a.tryout_id, a.score, a.correct_count, a.total_questions,
            a.submitted_at, u.is_premium
     FROM tryout_attempts a
     JOIN users u ON u.id = a.user_id
     WHERE a.id = ? AND a.user_id = ?`,
    [attemptId, userId]
  );
  if (!attempt) return null;

  const [rows] = await pool.query(
    `SELECT q.id, q.question_type, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.option_e,
            q.image_url, q.correct_option, q.short_answers, ans.selected_option, ans.answer_text, ans.is_correct
     FROM attempt_answers ans
     JOIN questions q ON q.id = ans.question_id
     WHERE ans.attempt_id = ?
     ORDER BY q.sort_order, q.id`,
    [attemptId]
  );

  return { attempt, rows };
}

module.exports = { getTryouts, getTryoutDetail, getQuestionsForTryout, submitAttempt, getAttemptResult };