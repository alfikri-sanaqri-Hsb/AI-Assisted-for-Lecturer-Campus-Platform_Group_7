const tryoutModel = require('../models/tryout.model');
const userModel = require('../models/user.model');
const ptnEstimateService = require('../services/ptnEstimate.service');

async function isUserPremium(userId) {
  if (!userId) return false;
  try {
    const u = await userModel.findUserById(userId);
    return Boolean(u && u.is_premium);
  } catch {
    return false;
  }
}
const { parseShortAnswers } = require('../utils/grading');
const { resolveSubtestMeta } = require('../utils/utbkSubtests');

const FREE_KEY_LIMIT = Number(process.env.FREE_ANSWER_KEY_LIMIT) || 3;

// Aturan kunci jawaban: premium lihat semua, gratis hanya N soal pertama
function buildReview(rows, isPremium) {
  return rows.map((r, index) => {
    const unlocked = Boolean(isPremium) || index < FREE_KEY_LIMIT;
    const isShort = r.question_type === 'short_answer';
    const options = isShort ? null : { A: r.option_a, B: r.option_b, C: r.option_c, D: r.option_d };
    if (options && r.option_e) options.E = r.option_e;
    const shortAns = isShort ? parseShortAnswers(r.short_answers) : [];
    const shortAnswerText = shortAns.length > 0 ? shortAns.join(' / ') : null;
    const correctOptionText = !isShort && options && r.correct_option ? options[r.correct_option] || null : null;
    const meta = resolveSubtestMeta({
      subtestId: r.subtest_id,
      subtestName: r.subtest_name,
      subject: r.subject,
    });
    return {
      question_id: Number(r.id),
      subtest_id: meta.subtest_id,
      subtest_name: meta.subtest_name,
      question_type: r.question_type || 'multiple_choice',
      question_text: r.question_text,
      image_url: r.image_url || null,
      options,
      selected_option: r.selected_option,
      answer_text: r.answer_text || null,
      is_correct: Boolean(r.is_correct),
      answer_key_locked: !unlocked,
      correct_option: unlocked ? (isShort ? shortAnswerText : r.correct_option) : null,
      correct_answer: unlocked ? (isShort ? shortAnswerText : r.correct_option) : null,
      correct_answer_text: unlocked ? (isShort ? shortAnswerText : correctOptionText) : null,
      correct_answers: unlocked && isShort ? shortAns : null,
      short_answers: unlocked && isShort ? shortAns : null,
    };
  });
}

// Rincian per subtes (nilai tersimpan di tryout_attempt_subtests, skala 0-1000)
function buildSubtests(subtestRows = [], reviewRows = []) {
  if (subtestRows.length > 0) {
    return subtestRows.map((s) => {
      const meta = resolveSubtestMeta({ subtestId: s.subtest_id, subtestName: s.name });
      const total = Number(s.total_questions || 0);
      const correct = Number(s.correct_count || 0);
      return {
        subtest_id: meta.subtest_id,
        name: meta.subtest_name || s.name,
        subtest_name: meta.subtest_name || s.name,
        duration_minutes: Number(s.duration_minutes || 0),
        total_questions: total,
        correct_count: correct,
        wrong_count: Math.max(0, total - correct),
        score: Number(s.score || 0),
      };
    });
  }

  // Fallback untuk attempt lama yang belum punya baris di tryout_attempt_subtests
  const byKey = new Map();
  for (const r of reviewRows) {
    const meta = resolveSubtestMeta({
      subtestId: r.subtest_id,
      subtestName: r.subtest_name,
      subject: r.subject,
    });
    if (meta.subtest_id === null && !meta.subtest_name) continue;
    const key = `${meta.subtest_id ?? ''}|${meta.subtest_name ?? ''}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        subtest_id: meta.subtest_id,
        name: meta.subtest_name || 'Subtes',
        subtest_name: meta.subtest_name || 'Subtes',
        duration_minutes: 0,
        total_questions: 0,
        correct_count: 0,
      });
    }
    const item = byKey.get(key);
    item.total_questions += 1;
    if (r.is_correct) item.correct_count += 1;
  }
  return Array.from(byKey.values())
    .sort((a, b) => (a.subtest_id || 999) - (b.subtest_id || 999))
    .map((item) => ({
      ...item,
      wrong_count: Math.max(0, item.total_questions - item.correct_count),
      score: item.total_questions > 0
        ? Math.round((item.correct_count / item.total_questions) * 100000) / 100
        : 0,
    }));
}

function formatResult(result, ptnEstimate = null) {
  const { attempt, rows, subtestRows } = result;
  const targetProgram = attempt.target_program_id
    ? {
        program_id: Number(attempt.target_program_id),
        university: attempt.target_university || null,
        program_name: attempt.target_program_name || null,
      }
    : null;
  return {
    attempt_id: Number(attempt.id),
    tryout_id: Number(attempt.tryout_id),
    target_program_id: attempt.target_program_id ? Number(attempt.target_program_id) : null,
    target_program: targetProgram,
    score: Number(attempt.score),
    correct_count: Number(attempt.correct_count || 0),
    total_questions: Number(attempt.total_questions || 0),
    submitted_at: attempt.submitted_at,
    is_ranked: attempt.is_ranked === undefined ? true : Boolean(attempt.is_ranked),
    violation_count: Number(attempt.violation_count || 0),
    free_answer_key_limit: FREE_KEY_LIMIT,
    is_premium: Boolean(attempt.is_premium),
    subtests: buildSubtests(subtestRows, rows),
    review: buildReview(rows, attempt.is_premium),
    ptn_estimate: ptnEstimate,
  };
}

async function getTryouts(req, res, next) {
  try {
    const premium = await isUserPremium(req.user && req.user.id);
    const data = await tryoutModel.getTryouts(req.user && req.user.id, premium);
    return res.json({ success: true, message: 'Daftar tryout', data });
  } catch (err) {
    next(err);
  }
}

async function getMyTryouts(req, res, next) {
  try {
    const premium = await isUserPremium(req.user && req.user.id);
    const data = await tryoutModel.getMyTryouts(req.user.id, premium);
    return res.json({ success: true, message: 'Daftar tryout saya', data });
  } catch (err) {
    next(err);
  }
}

async function registerTryout(req, res, next) {
  try {
    const tryoutId = Number(req.params.id);
    if (!Number.isInteger(tryoutId) || tryoutId <= 0) {
      return res.status(400).json({ success: false, message: 'ID tryout tidak valid' });
    }
    const rawTarget = req.body && (req.body.target_program_id ?? req.body.program_id);
    let targetProgramId = null;
    if (rawTarget !== undefined && rawTarget !== null && rawTarget !== '') {
      const tid = Number(rawTarget);
      if (!Number.isInteger(tid) || tid <= 0) {
        return res.status(400).json({ success: false, message: 'target_program_id tidak valid' });
      }
      targetProgramId = tid;
    }
    if (await tryoutModel.isTryoutPremium(tryoutId)) {
      const premium = await isUserPremium(req.user && req.user.id);
      if (!premium) {
        return res.status(403).json({
          success: false,
          code: 'PREMIUM_REQUIRED',
          message: 'Tryout ini khusus pengguna Premium. Upgrade akunmu untuk mendaftar.',
        });
      }
    }
    const data = await tryoutModel.registerTryout(req.user.id, tryoutId, targetProgramId);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Tryout tidak ditemukan' });
    }
    const status = data.already_registered ? 200 : 201;
    const message = data.already_registered
      ? 'Kamu sudah terdaftar di tryout ini'
      : 'Berhasil mendaftar tryout';
    return res.status(status).json({ success: true, message, data });
  } catch (err) {
    next(err);
  }
}

async function unregisterTryout(req, res, next) {
  try {
    const tryoutId = Number(req.params.id);
    if (!Number.isInteger(tryoutId) || tryoutId <= 0) {
      return res.status(400).json({ success: false, message: 'ID tryout tidak valid' });
    }
    const removed = await tryoutModel.unregisterTryout(req.user.id, tryoutId);
    if (!removed) {
      return res.status(404).json({ success: false, message: 'Pendaftaran tryout tidak ditemukan' });
    }
    return res.json({ success: true, message: 'Pendaftaran tryout dibatalkan' });
  } catch (err) {
    next(err);
  }
}

async function getTryoutDetail(req, res, next) {
  try {
    const tryoutId = Number(req.params.id);
    if (!Number.isInteger(tryoutId) || tryoutId <= 0) {
      return res.status(400).json({ success: false, message: 'ID tryout tidak valid' });
    }
    const premium = await isUserPremium(req.user && req.user.id);
    const data = await tryoutModel.getTryoutDetail(tryoutId, req.user && req.user.id, premium);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Tryout tidak ditemukan' });
    }
    return res.json({ success: true, message: 'Detail tryout', data });
  } catch (err) {
    next(err);
  }
}

async function getTryoutQuestions(req, res, next) {
  try {
    const tryoutId = Number(req.params.id);
    if (!Number.isInteger(tryoutId) || tryoutId <= 0) {
      return res.status(400).json({ success: false, message: 'ID tryout tidak valid' });
    }
    let subtestId;
    if (req.query.subtest_id !== undefined) {
      subtestId = Number(req.query.subtest_id);
      if (!Number.isInteger(subtestId) || subtestId <= 0) {
        return res.status(400).json({ success: false, message: 'subtest_id tidak valid' });
      }
    }
    const premium = await isUserPremium(req.user && req.user.id);
    if (await tryoutModel.isTryoutPremium(tryoutId)) {
      if (!premium) {
        return res.status(403).json({
          success: false,
          code: 'PREMIUM_REQUIRED',
          message: 'Tryout ini khusus pengguna Premium. Upgrade akunmu untuk mengerjakan.',
        });
      }
    }
    if (req.user && req.user.id && typeof tryoutModel.countUserAttempts === 'function') {
      const maxAttempts = premium ? 3 : 1;
      const attemptsUsed = await tryoutModel.countUserAttempts(req.user.id, tryoutId);
      if (attemptsUsed >= maxAttempts) {
        return res.status(403).json({
          success: false,
          code: 'ATTEMPT_LIMIT_REACHED',
          message: premium
            ? 'Batas maksimal 3x percobaan pada paket tryout ini sudah tercapai.'
            : 'Batas percobaan tryout untuk akun Gratis (1x) sudah habis. Upgrade ke Premium untuk 3x kesempatan.',
          data: { attempts_used: attemptsUsed, max_attempts: maxAttempts, remaining_attempts: 0 },
        });
      }
    }
    const data = await tryoutModel.getQuestionsForTryout(tryoutId, subtestId);
    if (data.length === 0) {
      return res.status(404).json({ success: false, message: 'Tryout tidak ditemukan' });
    }
    return res.json({ success: true, message: 'Soal tryout', data });
  } catch (err) {
    next(err);
  }
}

async function submitTryout(req, res, next) {
  try {
    const tryoutId = Number(req.params.id);
    const { answers } = req.body;

    if (!Number.isInteger(tryoutId) || tryoutId <= 0) {
      return res.status(400).json({ success: false, message: 'ID tryout tidak valid' });
    }
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success: false, message: 'answers wajib berupa array' });
    }

    const premium = await isUserPremium(req.user && req.user.id);
    if (req.user && req.user.id && typeof tryoutModel.countUserAttempts === 'function') {
      const maxAttempts = premium ? 3 : 1;
      const attemptsUsed = await tryoutModel.countUserAttempts(req.user.id, tryoutId);
      if (attemptsUsed >= maxAttempts) {
        return res.status(403).json({
          success: false,
          code: 'ATTEMPT_LIMIT_REACHED',
          message: premium
            ? 'Batas maksimal 3x percobaan pada paket tryout ini sudah tercapai.'
            : 'Batas percobaan tryout untuk akun Gratis (1x) sudah habis. Upgrade ke Premium untuk 3x kesempatan.',
          data: { attempts_used: attemptsUsed, max_attempts: maxAttempts, remaining_attempts: 0 },
        });
      }
    }

    const rawTarget = req.body && (req.body.target_program_id ?? req.body.program_id);
    let targetProgramId = null;
    if (rawTarget !== undefined && rawTarget !== null && rawTarget !== '') {
      const tid = Number(rawTarget);
      if (!Number.isInteger(tid) || tid <= 0) {
        return res.status(400).json({ success: false, message: 'target_program_id tidak valid' });
      }
      targetProgramId = tid;
    }

    const { attemptId } = await tryoutModel.submitAttempt(req.user.id, tryoutId, answers, targetProgramId);
    const result = await tryoutModel.getAttemptResult(req.user.id, attemptId);

    // Hitung & simpan prediksi PTN untuk attempt ini sekali saja (non-blocking bila siswa belum pilih target / AI gangguan)
    let ptnEstimate = null;
    try {
      ptnEstimate = await ptnEstimateService.generate(req.user.id, { attemptId });
    } catch {
      ptnEstimate = null;
    }

    return res.status(201).json({ success: true, message: 'Tryout selesai', data: formatResult(result, ptnEstimate) });
  } catch (err) {
    next(err);
  }
}

async function getAttemptResult(req, res, next) {
  try {
    const attemptId = Number(req.params.attemptId);
    if (!Number.isInteger(attemptId) || attemptId <= 0) {
      return res.status(400).json({ success: false, message: 'ID attempt tidak valid' });
    }
    const result = await tryoutModel.getAttemptResult(req.user.id, attemptId);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Hasil tidak ditemukan' });
    }
    // HANYA baca cache dari database, JANGAN pernah memanggil ulang AI saat buka detail/riwayat
    let ptnEstimate = null;
    try {
      ptnEstimate = await ptnEstimateService.getForAttempt(req.user.id, attemptId);
    } catch {
      ptnEstimate = null;
    }
    return res.json({ success: true, message: 'Hasil tryout', data: formatResult(result, ptnEstimate) });
  } catch (err) {
    next(err);
  }
}

const VIOLATION_TYPES = ['NO_FACE', 'MULTIPLE_FACES', 'LOOKING_AWAY'];

// POST /api/tryouts/attempts/:attemptId/violations
async function recordAttemptViolation(req, res, next) {
  try {
    const attemptId = Number(req.params.attemptId);
    if (!Number.isInteger(attemptId) || attemptId <= 0) {
      return res.status(400).json({ success: false, message: 'ID attempt tidak valid' });
    }
    const rawType = String((req.body && req.body.violation_type) || '').trim().toUpperCase();
    if (!VIOLATION_TYPES.includes(rawType)) {
      return res.status(400).json({
        success: false,
        message: `violation_type harus salah satu dari: ${VIOLATION_TYPES.join(', ')}`,
      });
    }
    const faceCount = req.body && req.body.face_count !== undefined ? Number(req.body.face_count) : 0;
    if (!Number.isInteger(faceCount) || faceCount < 0 || faceCount > 50) {
      return res.status(400).json({ success: false, message: 'face_count harus bilangan bulat >= 0' });
    }
    const timestamp = req.body && req.body.timestamp ? String(req.body.timestamp) : null;

    const saved = await tryoutModel.recordViolation(req.user.id, attemptId, {
      violation_type: rawType,
      face_count: faceCount,
      timestamp,
    });
    if (!saved) {
      return res.status(404).json({ success: false, message: 'Attempt tryout tidak ditemukan' });
    }
    return res.status(201).json({
      success: true,
      message: 'Pelanggaran proctoring dicatat',
      data: saved,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTryouts,
  getMyTryouts,
  registerTryout,
  unregisterTryout,
  getTryoutDetail,
  getTryoutQuestions,
  submitTryout,
  getAttemptResult,
  recordAttemptViolation,
};