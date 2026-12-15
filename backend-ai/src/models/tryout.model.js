const pool = require('../config/database');
const { recordActivity } = require('./progress.model');
const { toWibDate } = require('../utils/streak');
const { gradeAnswer } = require('../utils/grading');
const { hitungSkor } = require('../utils/utbkScore');

const FREE_MAX_ATTEMPTS = 1;
const PREMIUM_MAX_ATTEMPTS = 3;

let regTableEnsured = false;
async function ensureRegistrationTable() {
  if (regTableEnsured) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS tryout_registrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        tryout_id INT NOT NULL,
        target_program_id INT NULL,
        registered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_user_tryout (user_id, tryout_id),
        INDEX idx_tryout_reg_user (user_id),
        CONSTRAINT fk_tryout_reg_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_tryout_reg_tryout FOREIGN KEY (tryout_id) REFERENCES tryouts(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
    regTableEnsured = true;
  } catch {
    // Abaikan di mock/unit test atau jika tabel sudah dibuat manual dengan skema kompatibel
    regTableEnsured = true;
  }
}

async function countUserAttempts(userId, tryoutId) {
  const [[row]] = await pool.query(
    'SELECT COUNT(*) AS total FROM tryout_attempts WHERE user_id = ? AND tryout_id = ?',
    [userId, tryoutId]
  );
  return Number(row ? row.total : 0);
}

async function getTryouts(userId, userIsPremium = false) {
  await ensureRegistrationTable();
  const maxAttempts = userIsPremium ? PREMIUM_MAX_ATTEMPTS : FREE_MAX_ATTEMPTS;

  if (userId) {
    const [rows] = await pool.query(
      `SELECT t.id, t.title, t.description, t.duration_minutes,
              COALESCE(t.is_premium, 0) AS is_premium,
              t.start_date, t.end_date, t.ranking_cutoff_at,
              (SELECT COUNT(*) FROM questions q WHERE q.tryout_id = t.id AND q.status = 'published') AS question_count,
              (SELECT COUNT(*) FROM tryout_subtests s WHERE s.tryout_id = t.id) AS subtest_count,
              (SELECT COUNT(*) FROM tryout_attempts a WHERE a.tryout_id = t.id AND a.user_id = ?) AS attempt_count,
              (SELECT MAX(a.score) FROM tryout_attempts a WHERE a.tryout_id = t.id AND a.user_id = ?) AS best_score,
              r.registered_at
         FROM tryouts t
         LEFT JOIN tryout_registrations r ON r.tryout_id = t.id AND r.user_id = ?
        WHERE t.is_published = 1
        ORDER BY t.id`,
      [userId, userId, userId]
    );
    return rows.map((row) => {
      const isPremium = Boolean(row.is_premium);
      const attemptsUsed = Number(row.attempt_count || 0);
      const remainingAttempts = Math.max(0, maxAttempts - attemptsUsed);
      const isLocked = isPremium && !userIsPremium;
      return {
        id: Number(row.id),
        title: row.title,
        description: row.description,
        duration_minutes: Number(row.duration_minutes || 0),
        is_premium: isPremium,
        access_level: isPremium ? 'premium' : 'free',
        is_locked: isLocked,
        start_date: row.start_date || null,
        end_date: row.end_date || null,
        ranking_cutoff_at: row.ranking_cutoff_at || null,
        question_count: Number(row.question_count || 0),
        subtest_count: Number(row.subtest_count || 0),
        attempt_count: attemptsUsed,
        attempts_used: attemptsUsed,
        max_attempts: maxAttempts,
        remaining_attempts: remainingAttempts,
        can_start: !isLocked && remainingAttempts > 0,
        best_score: row.best_score === null || row.best_score === undefined ? null : Number(row.best_score),
        is_registered: Boolean(row.registered_at) || attemptsUsed > 0,
        registered_at: row.registered_at || null,
      };
    });
  }

  const [rows] = await pool.query(
    'SELECT id, title, description, duration_minutes, COALESCE(is_premium, 0) AS is_premium, start_date, end_date, ranking_cutoff_at FROM tryouts WHERE is_published = 1 ORDER BY id'
  );
  return rows.map((row) => {
    const isPremium = Boolean(row.is_premium);
    return {
      id: Number(row.id),
      title: row.title,
      description: row.description,
      duration_minutes: Number(row.duration_minutes || 0),
      is_premium: isPremium,
      access_level: isPremium ? 'premium' : 'free',
      is_locked: isPremium && !userIsPremium,
      start_date: row.start_date || null,
      end_date: row.end_date || null,
      ranking_cutoff_at: row.ranking_cutoff_at || null,
      attempts_used: 0,
      max_attempts: maxAttempts,
      remaining_attempts: maxAttempts,
      best_score: null,
      is_registered: false,
    };
  });
}

// Daftar tryout yang sudah didaftarkan siswa ("Tryout Saya")
async function getMyTryouts(userId, userIsPremium = false) {
  await ensureRegistrationTable();
  const maxAttempts = userIsPremium ? PREMIUM_MAX_ATTEMPTS : FREE_MAX_ATTEMPTS;
  const [rows] = await pool.query(
    `SELECT t.id, t.title, t.description, t.duration_minutes,
            COALESCE(t.is_premium, 0) AS is_premium,
            r.registered_at,
            (SELECT COUNT(*) FROM questions q WHERE q.tryout_id = t.id AND q.status = 'published') AS question_count,
            (SELECT COUNT(*) FROM tryout_subtests s WHERE s.tryout_id = t.id) AS subtest_count,
            (SELECT COUNT(*) FROM tryout_attempts a WHERE a.tryout_id = t.id AND a.user_id = ?) AS attempt_count,
            (SELECT MAX(a.score) FROM tryout_attempts a WHERE a.tryout_id = t.id AND a.user_id = ?) AS best_score,
            (SELECT a.score FROM tryout_attempts a WHERE a.tryout_id = t.id AND a.user_id = ? ORDER BY a.submitted_at DESC LIMIT 1) AS last_score
       FROM tryout_registrations r
       JOIN tryouts t ON t.id = r.tryout_id
      WHERE r.user_id = ? AND t.is_published = 1
      ORDER BY r.registered_at DESC, t.id DESC`,
    [userId, userId, userId, userId]
  );
  return rows.map((row) => {
    const attemptsUsed = Number(row.attempt_count || 0);
    const remainingAttempts = Math.max(0, maxAttempts - attemptsUsed);
    const isPremium = Boolean(row.is_premium);
    return {
      id: Number(row.id),
      title: row.title,
      description: row.description,
      duration_minutes: Number(row.duration_minutes || 0),
      is_premium: isPremium,
      access_level: isPremium ? 'premium' : 'free',
      question_count: Number(row.question_count || 0),
      subtest_count: Number(row.subtest_count || 0),
      attempt_count: attemptsUsed,
      attempts_used: attemptsUsed,
      max_attempts: maxAttempts,
      remaining_attempts: remainingAttempts,
      can_start: !(isPremium && !userIsPremium) && remainingAttempts > 0,
      best_score: row.best_score === null || row.best_score === undefined ? null : Number(row.best_score),
      last_score: row.last_score === null || row.last_score === undefined ? null : Number(row.last_score),
      is_registered: true,
      registered_at: row.registered_at,
    };
  });
}

async function registerTryout(userId, tryoutId, targetProgramId = null) {
  await ensureRegistrationTable();
  const [[tryout]] = await pool.query(
    'SELECT id, title, description, duration_minutes FROM tryouts WHERE id = ? AND is_published = 1',
    [tryoutId]
  );
  if (!tryout) return null;

  const [res] = await pool.query(
    `INSERT INTO tryout_registrations (user_id, tryout_id, target_program_id)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE target_program_id = COALESCE(VALUES(target_program_id), target_program_id)`,
    [userId, tryoutId, targetProgramId || null]
  );
  const [[reg]] = await pool.query(
    'SELECT registered_at, target_program_id FROM tryout_registrations WHERE user_id = ? AND tryout_id = ?',
    [userId, tryoutId]
  );

  return {
    already_registered: res.affectedRows !== 1,
    tryout_id: Number(tryout.id),
    title: tryout.title,
    description: tryout.description,
    duration_minutes: Number(tryout.duration_minutes || 0),
    target_program_id: reg && reg.target_program_id ? Number(reg.target_program_id) : null,
    is_registered: true,
    registered_at: reg ? reg.registered_at : new Date(),
  };
}

async function unregisterTryout(userId, tryoutId) {
  const [res] = await pool.query(
    'DELETE FROM tryout_registrations WHERE user_id = ? AND tryout_id = ?',
    [userId, tryoutId]
  );
  return res.affectedRows > 0;
}

// Detail 1 tryout untuk siswa (termasuk daftar subtes dan jumlah soal terbit)
async function getTryoutDetail(id, userId, userIsPremium = false) {
  const [[tryout]] = await pool.query(
    'SELECT id, title, description, duration_minutes, COALESCE(is_premium, 0) AS is_premium, start_date, end_date, ranking_cutoff_at, is_published, created_at FROM tryouts WHERE id = ? AND is_published = 1',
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

  let reg = null;
  let attemptsUsed = 0;
  let bestScore = null;
  if (userId) {
    const [regRows] = await pool.query(
      'SELECT registered_at FROM tryout_registrations WHERE user_id = ? AND tryout_id = ?',
      [userId, id]
    );
    reg = regRows[0] || null;
    const [[attRow]] = await pool.query(
      'SELECT COUNT(*) AS cnt, MAX(score) AS best_score FROM tryout_attempts WHERE user_id = ? AND tryout_id = ?',
      [userId, id]
    );
    attemptsUsed = Number(attRow ? attRow.cnt : 0);
    bestScore = attRow && attRow.best_score !== null && attRow.best_score !== undefined ? Number(attRow.best_score) : null;
  }

  const maxAttempts = userIsPremium ? PREMIUM_MAX_ATTEMPTS : FREE_MAX_ATTEMPTS;
  const remainingAttempts = Math.max(0, maxAttempts - attemptsUsed);
  const isPremiumTryout = Boolean(tryout.is_premium);
  const isLocked = isPremiumTryout && !userIsPremium;

  // Ada subtes -> tiap subtes punya timer sendiri; total waktu hanya keterangan (jumlah durasi subtes).
  // Tanpa subtes -> satu timer total (tryouts.duration_minutes), cara lama.
  const perSubtest = subtests.length > 0;
  return {
    ...tryout,
    id: Number(tryout.id),
    duration_minutes: Number(tryout.duration_minutes || 0),
    is_published: Number(tryout.is_published || 0),
    is_premium: isPremiumTryout,
    access_level: isPremiumTryout ? 'premium' : 'free',
    is_locked: isLocked,
    is_registered: Boolean(reg) || attemptsUsed > 0,
    registered_at: reg ? reg.registered_at : null,
    attempt_count: attemptsUsed,
    attempts_used: attemptsUsed,
    max_attempts: maxAttempts,
    remaining_attempts: remainingAttempts,
    can_start: !isLocked && remainingAttempts > 0,
    best_score: bestScore,
    question_count: Number(total_questions || 0),
    timer_mode: perSubtest ? 'per_subtest' : 'total',
    total_duration_minutes: perSubtest
      ? subtests.reduce((sum, s) => sum + Number(s.duration_minutes || 0), 0)
      : Number(tryout.duration_minutes || 0),
    subtests: subtests.map((s) => ({
      id: Number(s.id),
      name: s.name,
      duration_minutes: Number(s.duration_minutes || 0),
      sort_order: Number(s.sort_order || 0),
      question_count: Number(s.question_count || 0),
    })),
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
  return rows.map((r) => ({
    ...r,
    id: Number(r.id),
    subtest_id: r.subtest_id === null || r.subtest_id === undefined ? null : Number(r.subtest_id),
    sort_order: Number(r.sort_order || 0),
  }));
}

// Hitung nilai di database dalam satu transaksi
async function submitAttempt(userId, tryoutId, answers, targetProgramId = null) {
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

    // Tentukan target_program_id yang terikat pada attempt ini:
    // prioritas: input saat submit -> target saat daftar tryout -> target terbaru di user_targets
    let boundTargetId = targetProgramId ? Number(targetProgramId) : null;
    if (!boundTargetId) {
      try {
        const [regRows] = await conn.query(
          'SELECT target_program_id FROM tryout_registrations WHERE user_id = ? AND tryout_id = ? LIMIT 1',
          [userId, tryoutId]
        );
        if (regRows && regRows[0] && regRows[0].target_program_id) {
          boundTargetId = Number(regRows[0].target_program_id);
        }
      } catch {
        // Abaikan pada unit test dengan mock terbatas
      }
    }
    if (!boundTargetId) {
      try {
        const [tRows] = await conn.query(
          'SELECT program_id FROM user_targets WHERE user_id = ? ORDER BY id DESC LIMIT 1',
          [userId]
        );
        if (tRows && tRows[0] && tRows[0].program_id) {
          boundTargetId = Number(tRows[0].program_id);
        }
      } catch {
        // Abaikan pada unit test dengan mock terbatas
      }
    }

    const given = new Map(answers.map((a) => [Number(a && a.question_id), a]));
    const graded = questions.map((q) => {
      const g = gradeAnswer(q, given.get(q.id));
      return { question_id: q.id, subtest_id: q.subtest_id, selected_option: g.selected_option, answer_text: g.answer_text, is_correct: g.is_correct };
    });
    const correctCount = graded.reduce((acc, g) => acc + Number(g.is_correct), 0);

    // Skor UTBK skala 0-1000: nilai per subtes + rata-rata (lihat utils/utbkScore.js)
    const skor = hitungSkor(graded);

    // Tentukan is_ranked berdasarkan ranking_cutoff_at (default 1 hari sebelum end_date)
    let isRanked = 1;
    try {
      const [toRows] = await conn.query(
        'SELECT end_date, ranking_cutoff_at FROM tryouts WHERE id = ? LIMIT 1',
        [tryoutId]
      );
      const meta = toRows && toRows[0];
      if (meta) {
        let cutoffMs = null;
        if (meta.ranking_cutoff_at) {
          cutoffMs = new Date(meta.ranking_cutoff_at).getTime();
        } else if (meta.end_date) {
          cutoffMs = new Date(meta.end_date).getTime() - 24 * 60 * 60 * 1000;
        }
        if (cutoffMs && Number.isFinite(cutoffMs) && Date.now() > cutoffMs) {
          isRanked = 0;
        }
      }
    } catch {
      isRanked = 1;
    }

    const [attempt] = await conn.query(
      `INSERT INTO tryout_attempts (user_id, tryout_id, target_program_id, correct_count, total_questions, score, is_ranked)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, tryoutId, boundTargetId, correctCount, questions.length, skor.total_score, isRanked]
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
    `SELECT a.id, a.tryout_id, a.target_program_id, a.score, a.correct_count, a.total_questions,
            a.submitted_at, COALESCE(a.is_ranked, 1) AS is_ranked, COALESCE(a.violation_count, 0) AS violation_count, u.is_premium,
            tp.university AS target_university, tp.program_name AS target_program_name
     FROM tryout_attempts a
     JOIN users u ON u.id = a.user_id
     LEFT JOIN ptn_programs tp ON tp.id = a.target_program_id
     WHERE a.id = ? AND a.user_id = ?`,
    [attemptId, userId]
  );
  if (!attempt) return null;

  const [rows] = await pool.query(
    `SELECT q.id, q.subtest_id, q.subject, s.name AS subtest_name,
            q.question_type, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.option_e,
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

async function isTryoutPremium(tryoutId) {
  try {
    const [[row]] = await pool.query('SELECT COALESCE(is_premium, 0) AS is_premium FROM tryouts WHERE id = ? LIMIT 1', [tryoutId]);
    return Boolean(row && row.is_premium);
  } catch {
    return false;
  }
}

// Catat pelanggaran AI Face Proctoring untuk suatu attempt & increment violation_count
async function recordViolation(userId, attemptId, { violation_type, face_count, timestamp }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[attempt]] = await conn.query(
      'SELECT id, tryout_id, COALESCE(violation_count, 0) AS violation_count FROM tryout_attempts WHERE id = ? AND user_id = ? FOR UPDATE',
      [attemptId, userId]
    );
    if (!attempt) {
      await conn.rollback();
      return null;
    }

    const occurredAt = timestamp ? new Date(timestamp) : new Date();
    const safeDate = Number.isNaN(occurredAt.getTime()) ? new Date() : occurredAt;

    const [ins] = await conn.query(
      `INSERT INTO tryout_violations (attempt_id, tryout_id, user_id, violation_type, face_count, occurred_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [attemptId, attempt.tryout_id, userId, violation_type, Number(face_count || 0), safeDate]
    );

    const nextCount = Number(attempt.violation_count || 0) + 1;
    await conn.query(
      'UPDATE tryout_attempts SET violation_count = ? WHERE id = ?',
      [nextCount, attemptId]
    );

    await conn.commit();
    return {
      id: ins.insertId,
      attempt_id: Number(attemptId),
      tryout_id: Number(attempt.tryout_id),
      violation_type,
      face_count: Number(face_count || 0),
      timestamp: safeDate.toISOString(),
      violation_count: nextCount,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = {
  getTryouts,
  getMyTryouts,
  registerTryout,
  unregisterTryout,
  getTryoutDetail,
  getQuestionsForTryout,
  submitAttempt,
  getAttemptResult,
  isTryoutPremium,
  recordViolation,
  countUserAttempts,
  ensureRegistrationTable,
};