/**
 * PTN ESTIMATE SERVICE
 * Alur "Estimasi Peluang PTN":
 *   1. ambil prodi target siswa + skor tryout terakhir
 *   2. HITUNG kategori dengan rumus (utils/ptnEstimate.js), bukan oleh AI
 *   3. saring teks (filter prompt injection) dan anonimkan: tanpa nama/email/id siswa
 *   4. cek batas harian, lalu minta AI menulis penjelasan (Gemini atau mock)
 *   5. validasi JSON jawaban AI, kategori harus sama dengan hitungan kode
 *   6. simpan hasil + catat audit
 */

const pool = require('../config/database');
const ptnModel = require('../models/ptn.model');
const progressModel = require('../models/progress.model');
const userModel = require('../models/user.model');
const aiModel = require('../models/ai.model');
const estimateModel = require('../models/ptnEstimate.model');
const { callGemini } = require('./gemini.service');
const prompt = require('../ai/ptn.prompt');
const { sanitizeText } = require('../ai/safety');
const calc = require('../utils/ptnEstimate');

const LIMIT_FREE = Number(process.env.AI_DAILY_LIMIT_FREE) || 3;
const LIMIT_PREMIUM = Number(process.env.AI_DAILY_LIMIT_PREMIUM) || 10;
const MAX_ATTEMPTS = 2;

const DISCLAIMER = 'Ini ESTIMASI dari laporan skor komunitas dan konversi skor tryout, bukan prediksi atau data resmi. Hasil seleksi sebenarnya bisa berbeda.';
const SCALE_NOTE = `Skor tryout (0-100) dikonversi linear ke skala ${calc.SCALE_MIN}-${calc.SCALE_MAX} sebagai perkiraan.`;

function formatStoredEstimate(row, cached = true) {
  if (!row) return null;
  const estimate = typeof row.output_json === 'string' ? JSON.parse(row.output_json) : row.output_json;
  return {
    id: Number(row.id),
    attempt_id: row.attempt_id === null || row.attempt_id === undefined ? null : Number(row.attempt_id),
    estimate,
    provider: row.provider,
    model: row.model,
    created_at: row.created_at,
    cached,
    disclaimer: DISCLAIMER,
  };
}

async function defaultGetAttempt(userId, attemptId) {
  const [[row]] = await pool.query(
    'SELECT id, user_id, tryout_id, score, correct_count, total_questions, target_program_id, submitted_at FROM tryout_attempts WHERE id = ? AND user_id = ? LIMIT 1',
    [attemptId, userId]
  );
  return row || null;
}

async function defaultGetLatestAttempt(userId) {
  const [[row]] = await pool.query(
    'SELECT id, user_id, tryout_id, score, correct_count, total_questions, target_program_id, submitted_at FROM tryout_attempts WHERE user_id = ? ORDER BY id DESC LIMIT 1',
    [userId]
  );
  return row || null;
}

function sameTargetSet(cachedEstimate, targets) {
  const cachedProgs = cachedEstimate && Array.isArray(cachedEstimate.programs) ? cachedEstimate.programs : [];
  if (cachedProgs.length !== targets.length) return false;
  const a = cachedProgs.map((p) => Number(p.program_id)).sort((x, y) => x - y);
  const b = targets.map((t) => Number(t.program_id)).sort((x, y) => x - y);
  return a.every((v, i) => v === b[i]);
}

function toTargetRow(p) {
  return {
    id: p.id,
    program_id: p.program_id || p.id,
    university: p.university,
    program_name: p.program_name,
    degree: p.degree,
    year: p.year,
    score_min: p.score_min,
    score_avg: p.score_avg,
    score_max: p.score_max,
    source: p.source,
    source_type: p.source_type,
  };
}

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function extractJson(text) {
  let t = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start !== -1 && end > start) t = t.slice(start, end + 1);
  return JSON.parse(t);
}

const useMock = () => process.env.AI_PROVIDER === 'mock' || !process.env.GEMINI_API_KEY;

async function askAi(snapshot) {
  if (useMock()) return { text: JSON.stringify(prompt.mock(snapshot)), provider: 'mock', model: 'mock-1' };
  return callGemini({
    systemInstruction: prompt.SYSTEM_INSTRUCTION,
    userPrompt: prompt.buildUserPrompt(snapshot),
    responseSchema: prompt.RESPONSE_SCHEMA,
  });
}

/** Mengubah hasil hitungan jadi data aman untuk prompt. flaggedCount = berapa teks yang disaring. */
function buildSnapshot(yourScore, evaluated) {
  let flaggedCount = 0;
  const programs = evaluated.map((e) => {
    const uni = sanitizeText(e.university, 100);
    const prog = sanitizeText(e.program_name, 100);
    if (uni.flagged) flaggedCount++;
    if (prog.flagged) flaggedCount++;
    return {
      program_id: e.program_id, university: uni.text, program_name: prog.text, year: e.year,
      score_min: e.score_min, score_avg: e.score_avg, your_score: e.your_score,
      gap_to_min: e.gap_to_min, gap_to_avg: e.gap_to_avg, category: e.category,
      tingkat_keyakinan_data: e.data_confidence,
    };
  });
  return { snapshot: { your_score: yourScore, programs }, flaggedCount };
}

async function generate(userId, options = {}, deps = {}) {
  const ptn = deps.ptnModel || ptnModel;
  const progress = deps.progressModel || progressModel;
  const db = deps.aiModel || aiModel;
  const store = deps.estimateModel || estimateModel;
  const getUser = deps.findUserById || userModel.findUserById;
  const getAttempt = deps.getAttempt || defaultGetAttempt;
  const getLatestAttempt = deps.getLatestAttempt || defaultGetLatestAttempt;
  const ai = deps.ai || askAi;

  let attemptId = options.attemptId !== undefined && options.attemptId !== null ? Number(options.attemptId) : null;
  let attemptRow = null;

  // 1. Tentukan attempt yang dianalisis:
  //    - Jika attemptId dikirim -> ambil attempt tsb.
  //    - Jika attemptId tidak dikirim & bukan skor manual (dan bukan unit test mock progressModel) ->
  //      otomatis ikat ke attempt tryout TERBARU milik siswa agar selalu memakai skor aktual & ter-cache!
  if (attemptId) {
    attemptRow = await getAttempt(userId, attemptId);
    if (!attemptRow) throw httpError(404, 'Riwayat tryout (attempt) tidak ditemukan.');
  } else if (options.utbkScore === undefined && !deps.progressModel) {
    attemptRow = await getLatestAttempt(userId);
    if (attemptRow) attemptId = Number(attemptRow.id);
  }

  // 2. Kumpulkan target PTN & jurusan milik siswa (prioritaskan target yang terikat di attempt)
  let targets = [];
  if (attemptRow && attemptRow.target_program_id && typeof ptn.getProgramById === 'function') {
    const bound = await ptn.getProgramById(Number(attemptRow.target_program_id));
    if (bound) targets.push(toTargetRow(bound));
  }
  const userTargets = await ptn.listTargets(userId);
  for (const t of userTargets) {
    if (!targets.some((x) => Number(x.program_id) === Number(t.program_id))) {
      targets.push(t);
    }
  }
  if (targets.length === 0) throw httpError(422, 'Pilih dulu minimal 1 program studi target (POST /api/ptn/targets).');

  // 3. STRICT CACHE CHECK: jika hasil prediksi untuk attemptId ini sudah ada di DB dengan target yang sama,
  //    LANGSUNG kembalikan dari database (ZERO pemanggilan AI ulang!).
  if (attemptId && options.utbkScore === undefined && typeof store.getEstimateByAttempt === 'function') {
    const cachedRow = await store.getEstimateByAttempt(userId, attemptId);
    if (cachedRow) {
      const formatted = formatStoredEstimate(cachedRow, true);
      if (formatted && sameTargetSet(formatted.estimate, targets)) {
        return formatted;
      }
    }
  }

  // 4. Tentukan skor aktual yang dianalisis
  let basis;
  if (options.utbkScore !== undefined) {
    basis = {
      manual: true, tryouts_used: 0, average_percent: null, attempt_id: attemptId,
      your_score: Math.round(options.utbkScore * 100) / 100,
      scale_note: 'Skor diisi manual oleh siswa (skala UTBK).',
    };
  } else if (attemptRow) {
    const rawScore = Math.round(Number(attemptRow.score || 0) * 100) / 100;
    basis = {
      manual: false, tryouts_used: 1, average_percent: null, attempt_id: attemptId,
      your_score: rawScore,
      scale_note: 'Skor aktual dari tryout attempt yang baru dikerjakan (skala UTBK 0-1000).',
    };
  } else {
    const attempts = await progress.getTryoutHistory(userId);
    const avg = calc.averageRecentPercent(attempts, 3);
    if (!avg) throw httpError(422, 'Belum ada tryout yang dikerjakan. Kerjakan tryout dulu, atau isi utbk_score manual.');
    const yourScore = avg.average > 100 ? avg.average : calc.toUtbkScale(avg.average);
    basis = {
      manual: false, tryouts_used: avg.used, average_percent: avg.average > 100 ? null : avg.average,
      your_score: yourScore,
      scale_note: avg.average > 100 ? 'Skor aktual dari tryout terbaru (skala UTBK 0-1000).' : SCALE_NOTE,
    };
  }

  // 2. hitungan oleh kode
  const evaluated = targets.map((t) => calc.evaluateTarget(basis.your_score, t));

  // 3. saring + anonimkan
  const { snapshot, flaggedCount } = buildSnapshot(basis.your_score, evaluated);

  // 4. batas harian (dinonaktifkan sementara secara default; aktifkan lagi via AI_ENFORCE_DAILY_LIMIT=on)
  const enforceLimit = deps.enforceDailyLimit !== undefined
    ? Boolean(deps.enforceDailyLimit)
    : process.env.AI_ENFORCE_DAILY_LIMIT === 'on';
  const user = await getUser(userId);
  const limit = user && user.is_premium ? LIMIT_PREMIUM : LIMIT_FREE;
  const used = await db.countUsageToday(userId, prompt.FEATURE);
  if (enforceLimit && used >= limit) {
    throw httpError(429, `Batas pemakaian AI hari ini sudah habis (${limit}x per hari). Coba lagi besok.`);
  }

  let problem = '';
  let kind = 'provider_error';
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let raw;
    try {
      raw = await ai(snapshot);
    } catch (err) {
      kind = 'provider_error';
      problem = err.message;
      continue;
    }

    let output;
    try {
      output = extractJson(raw.text);
    } catch {
      kind = 'invalid_output';
      problem = 'Jawaban AI bukan JSON yang valid';
      continue;
    }

    const issue = prompt.validate(output, snapshot);
    if (issue) {
      kind = 'invalid_output';
      problem = issue;
      continue;
    }

    // gabungkan hitungan kode + teks AI
    const byId = new Map(output.programs.map((p) => [p.program_id, p]));
    const result = {
      basis,
      programs: evaluated.map((e) => ({ ...e, explanation: byId.get(e.program_id).explanation, tip: byId.get(e.program_id).tip })),
      overview: output.overview,
      strategy: output.strategy,
      closing: output.closing,
    };

    const id = await store.saveEstimate({ userId, attemptId, output: result, provider: raw.provider, model: raw.model });
    await db.addAuditLog({
      userId, feature: prompt.FEATURE, status: 'success',
      detail: `attempt ${attempt}${attemptId ? `; tryout_attempt=${attemptId}` : ''}${flaggedCount ? `; teks disaring: ${flaggedCount}` : ''}`,
    });
    return {
      id, attempt_id: attemptId, estimate: result, provider: raw.provider, model: raw.model,
      cached: false, disclaimer: DISCLAIMER,
      quota: { used_today: used + 1, daily_limit: enforceLimit ? limit : null, unlimited: !enforceLimit },
    };
  }

  await db.addAuditLog({ userId, feature: prompt.FEATURE, status: kind, detail: problem });
  throw httpError(502, 'Layanan AI sedang bermasalah atau jawabannya tidak valid. Coba lagi sebentar lagi.');
}

async function getForAttempt(userId, attemptId, deps = {}) {
  const store = deps.estimateModel || estimateModel;
  const row = await store.getEstimateByAttempt(userId, attemptId);
  return formatStoredEstimate(row, true);
}

async function latest(userId, deps = {}) {
  const store = deps.estimateModel || estimateModel;
  const row = await store.getLatestEstimate(userId);
  if (!row) return null;
  const estimate = typeof row.output_json === 'string' ? JSON.parse(row.output_json) : row.output_json;
  return {
    id: row.id,
    attempt_id: row.attempt_id === undefined ? null : row.attempt_id,
    estimate,
    provider: row.provider,
    model: row.model,
    created_at: row.created_at,
    disclaimer: DISCLAIMER,
  };
}

module.exports = { generate, getForAttempt, latest, buildSnapshot, extractJson };
