const pool = require('../config/database');
const { recordActivity } = require('./progress.model');
const { toWibDate } = require('../utils/streak');
const { gradeAnswer } = require('../utils/grading');
const { hitungSkor } = require('../utils/utbkScore');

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

  // question_count = soal TERBIT di subtes itu (bukan angka rencana di tabel)
  const [subtests] = await pool.query(
    `SELECT s.id, s.name, s.duration_minutes, s.sort_order,
            (SELECT COUNT(*) FROM questions q WHERE q.subtest_id = s.id AND q.status = 'published') AS question_count
       FROM tryout_subtests s WHERE s.tryout_id = ? ORDER BY s.sort_order, s.id`,
    [id]
  );

  const [[{ total_questions }]] = await pool.query(
    "SELECT COUNT(*) AS total_questions FROM questions WHERE tryout_id = ? AND status = 'published'",
    [id]
  );

  // Ada subtes -> tiap subtes punya timer sendiri; total waktu hanya keterangan (jumlah durasi subtes).
  // Tanpa subtes -> satu timer total (tryouts.duration_minutes), cara lama.
  const perSubtest = subtests.length > 0;
  return {
    ...tryout,
    question_count: Number(total_questions),
    timer_mode: perSubtest ? 'per_subtest' : 'total',
    total_duration_minutes: perSubtest
      ? subtests.reduce((sum, s) => sum + Number(s.duration_minutes || 0), 0)
      : Number(tryout.duration_minutes || 0),
    subtests: subtests.map((s) => ({ ...s, question_count: Number(s.question_count) })),
  };
}

// Soal untuk dikerjakan: TANPA kunci jawaban
// subtestId (opsional): hanya soal subtes itu. Urutan: subtes (sort_order), lalu nomor soal.
async function getQuestionsForTryout(tryoutId, subtestId) {
  const params = [tryoutId];
  let extra = '';
  if (subtestId) { extra = ' AND q.subtest_id = ?'; params.push(subtestId); }
  const [rows] = await pool.query(
    `SELECT q.id, q.subtest_id, q.subject, q.question_type, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.option_e,
            q.image_url, q.sort_order
     FROM questions q LEFT JOIN tryout_subtests s ON s.id = q.subtest_id
     WHERE q.tryout_id = ? AND q.status = 'published'${extra}
     ORDER BY COALESCE(s.sort_order, 0), s.id, q.sort_order, q.id`,
    params
  );
  return rows;
}

// Hitung nilai di database dalam satu transaksi
async function submitAttempt(userId, tryoutId, answers) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [questions] = await conn.query(
      "SELECT id, subtest_id, question_type, correct_option, short_answers FROM questions WHERE tryout_id = ? AND status = 'published'",
      [tryoutId]
    );
    if (questions.length === 0) {
      const err = new Error('Tryout tidak ditemukan');
      err.statusCode = 404;
      throw err;
    }

    const given = new Map(answers.map((a) => [Number(a && a.question_id), a]));
    const graded = questions.map((q) => {
      const g = gradeAnswer(q, given.get(q.id));
      return { question_id: q.id, subtest_id: q.subtest_id, selected_option: g.selected_option, answer_text: g.answer_text, is_correct: g.is_correct };
    });
    const correctCount = graded.reduce((acc, g) => acc + Number(g.is_correct), 0);

    // Skor UTBK skala 0-1000: nilai per subtes + rata-rata (lihat utils/utbkScore.js)
    const skor = hitungSkor(graded);

    const [attempt] = await conn.query(
      `INSERT INTO tryout_attempts (user_id, tryout_id, correct_count, total_questions, score)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, tryoutId, correctCount, questions.length, skor.total_score]
    );

    await conn.query(
      'INSERT INTO attempt_answers (attempt_id, question_id, selected_option, answer_text, is_correct) VALUES ?',
      [graded.map((g) => [attempt.insertId, g.question_id, g.selected_option, g.answer_text, g.is_correct])]
    );

    if (skor.subtests.length > 0) {
      await conn.query(
        'INSERT INTO tryout_attempt_subtests (attempt_id, subtest_id, total_questions, correct_count, score) VALUES ?',
        [skor.subtests.map((s) => [attempt.insertId, s.subtest_id, s.total_questions, s.correct_count, s.score])]
      );
    }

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
    `SELECT q.id, q.subtest_id, q.question_type, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.option_e,
            q.image_url, q.correct_option, q.short_answers, ans.selected_option, ans.answer_text, ans.is_correct
     FROM attempt_answers ans
     JOIN questions q ON q.id = ans.question_id
     LEFT JOIN tryout_subtests s ON s.id = q.subtest_id
     WHERE ans.attempt_id = ?
     ORDER BY COALESCE(s.sort_order, 0), s.id, q.sort_order, q.id`,
    [attemptId]
  );

  // Rincian nilai per subtes yang tersimpan (kosong bila tryout tanpa subtes)
  const [subtestRows] = await pool.query(
    `SELECT ts.subtest_id, s.name, s.duration_minutes, s.sort_order,
            ts.total_questions, ts.correct_count, ts.score
       FROM tryout_attempt_subtests ts
       JOIN tryout_subtests s ON s.id = ts.subtest_id
      WHERE ts.attempt_id = ?
      ORDER BY s.sort_order, s.id`,
    [attemptId]
  );

  return { attempt, rows, subtestRows };
}

module.exports = { getTryouts, getTryoutDetail, getQuestionsForTryout, submitAttempt, getAttemptResult };