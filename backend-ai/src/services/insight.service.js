/**
 * INSIGHT SERVICE
 * Alur "Buat Insight Belajar":
 *   1. ambil data progres siswa -> jadikan ringkasan ANGKA saja (anonim)
 *   2. cek batas pemakaian harian
 *   3. panggil Gemini (atau mock kalau belum ada API key)
 *   4. validasi JSON jawabannya (salah bentuk = ditolak, tidak disimpan)
 *   5. simpan hasil + catat audit
 */

const progressModel = require('../models/progress.model');
const userModel = require('../models/user.model');
const aiModel = require('../models/ai.model');
const { buildSubjects, buildFullSubtestMastery } = require('../controllers/progress.controller');
const { toWibDate, calculateStreak, analyzeStreak, getWibMonthKey } = require('../utils/streak');
const { callGemini } = require('./gemini.service');
const prompt = require('../ai/insight.prompt');

const LIMIT_FREE = Number(process.env.AI_DAILY_LIMIT_FREE) || 3;
const LIMIT_PREMIUM = Number(process.env.AI_DAILY_LIMIT_PREMIUM) || 10;
const MAX_ATTEMPTS = 2; // percobaan pertama + 1 ulangan

const DISCLAIMER = 'Saran ini dibuat oleh AI dari data belajarmu dan bersifat panduan, bukan prediksi kelulusan.';

// Ubah objek insight terstruktur menjadi teks bahasa Indonesia yang rapi (anti JSON mentah bocor ke UI)
function formatInsightToText(output) {
  if (!output || typeof output !== 'object') return '';
  const parts = [];
  if (output.summary) parts.push(String(output.summary).trim());

  if (Array.isArray(output.strengths) && output.strengths.length > 0) {
    const items = output.strengths
      .map((s) => (typeof s === 'string' ? `- ${s}` : `- ${s.subject}: ${s.note}`))
      .join('\n');
    parts.push(`Keunggulanmu:\n${items}`);
  }

  const weakList = Array.isArray(output.weaknesses)
    ? output.weaknesses
    : Array.isArray(output.improvements)
      ? output.improvements
      : [];
  if (weakList.length > 0) {
    const items = weakList
      .map((w) => (typeof w === 'string' ? `- ${w}` : `- ${w.subject}: ${w.note}`))
      .join('\n');
    parts.push(`Area yang Perlu Ditingkatkan:\n${items}`);
  }

  const steps = Array.isArray(output.next_steps)
    ? output.next_steps
    : Array.isArray(output.action_plan)
      ? output.action_plan
      : [];
  if (steps.length > 0) {
    const items = steps.map((st, idx) => `${idx + 1}. ${typeof st === 'string' ? st : st.action || st.note || ''}`).join('\n');
    parts.push(`Rencana Belajar Berikutnya:\n${items}`);
  }

  return parts.join('\n\n').trim();
}

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode; // dibaca oleh error.middleware.js
  return err;
}

// Membersihkan teks sebelum masuk prompt: buang < > (supaya tidak bisa menutup <data>), potong panjang
const clean = (text) => String(text).replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);

/**
 * ANONIMISASI: hanya angka dan nama subtes/tryout.
 * Nama, email, universitas, dan id siswa TIDAK ikut dikirim ke AI.
 */
async function buildSnapshot(userId) {
  const now = new Date();
  const monthKey = getWibMonthKey(now);
  const [totalPoints, activityDates, restoresUsed, subjectProgress, subjectAccuracy, tryouts, masteryRows] = await Promise.all([
    progressModel.getTotalPoints(userId),
    progressModel.getActivityDates(userId),
    progressModel.countMonthlyRestores(userId, monthKey),
    progressModel.getSubjectProgress(userId),
    progressModel.getSubjectAccuracy(userId),
    progressModel.getTryoutHistory(userId),
    progressModel.getOverallTryoutSubtestMastery(userId),
  ]);

  const streak = analyzeStreak(activityDates, { now, restoresUsedThisMonth: restoresUsed });
  const { items: subtestMastery, strongest, weakest } = buildFullSubtestMastery(masteryRows);
  const averageTryoutScore = tryouts.length > 0
    ? Math.round((tryouts.reduce((acc, t) => acc + Number(t.score || 0), 0) / tryouts.length) * 100) / 100
    : 0;

  // Gabungkan penguasaan 7 subtes resmi dengan progress materi agar narasi AI 100% cocok dengan bar chart
  const baseSubjects = buildSubjects(subjectProgress, subjectAccuracy);
  const progressBySubject = new Map(baseSubjects.map((s) => [s.subject.toLowerCase(), s]));
  const subjects = subtestMastery.map((sm) => {
    const p = progressBySubject.get(sm.subtest_name.toLowerCase());
    return {
      subject: clean(sm.subtest_name),
      subtest_id: sm.subtest_id,
      progress_percent: p ? p.progress_percent : 0,
      questions_answered: sm.total_questions,
      accuracy_percent: sm.total_questions > 0 ? sm.mastery_percent : null,
      mastery_percent: sm.mastery_percent,
    };
  });

  const ranked = subtestMastery
    .filter((s) => s.total_questions > 0)
    .sort((a, b) => b.mastery_percent - a.mastery_percent);
  const strengths = ranked.slice(0, 2).map((s) => clean(s.subtest_name));
  const improvements = ranked
    .slice()
    .reverse()
    .filter((s) => !strengths.includes(clean(s.subtest_name)))
    .slice(0, 2)
    .map((s) => clean(s.subtest_name));

  return {
    total_points: totalPoints,
    streak_days: streak.streak_days,
    consistency_days: streak.streak_days,
    average_tryout_score: averageTryoutScore,
    total_tryouts: tryouts.length,
    tryouts: tryouts.slice(0, 5).map((t) => ({
      title: clean(t.title), score: Number(t.score), correct_count: t.correct_count, total_questions: t.total_questions,
    })),
    subtest_mastery: subtestMastery.map((sm) => ({
      subtest_id: sm.subtest_id,
      subtest_name: clean(sm.subtest_name),
      mastery_percent: sm.mastery_percent,
      correct_count: sm.correct_count,
      total_questions: sm.total_questions,
    })),
    strongest_subtest: strongest ? clean(strongest.subtest_name) : null,
    weakest_subtest: weakest ? clean(weakest.subtest_name) : null,
    subjects,
    strengths,
    improvements,
  };
}

const hasNoActivity = (s) =>
  s.total_points === 0 && s.streak_days === 0 && s.tryouts.length === 0 &&
  s.subjects.every((x) => x.questions_answered === 0 && x.progress_percent === 0);

// Mengambil objek JSON dari teks (kadang Gemini membungkusnya dengan ```json)
function extractJson(text) {
  let t = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start !== -1 && end > start) t = t.slice(start, end + 1);
  return JSON.parse(t);
}

// Tanpa API key (atau AI_PROVIDER=mock) pakai jawaban palsu, gratis dan cukup untuk develop mobile
const useMock = () => process.env.AI_PROVIDER === 'mock' || !process.env.GEMINI_API_KEY;

async function askAi(snapshot) {
  if (useMock()) return { text: JSON.stringify(prompt.mockInsight(snapshot)), provider: 'mock', model: 'mock-1' };
  return callGemini({
    systemInstruction: prompt.SYSTEM_INSTRUCTION,
    userPrompt: prompt.buildUserPrompt(snapshot),
    responseSchema: prompt.RESPONSE_SCHEMA,
  });
}

async function generate(userId, deps = {}) {
  const ai = deps.ai || askAi;
  const progress = deps.buildSnapshot || buildSnapshot;
  const db = deps.aiModel || aiModel;
  const getUser = deps.findUserById || userModel.findUserById;

  const snapshot = await progress(userId);
  if (hasNoActivity(snapshot)) {
    throw httpError(422, 'Belum ada aktivitas belajar. Kerjakan latihan soal atau tryout dulu.');
  }

  // Batas harian: gratis 3x, premium 10x
  const user = await getUser(userId);
  const limit = user && user.is_premium ? LIMIT_PREMIUM : LIMIT_FREE;
  const used = await db.countUsageToday(userId, prompt.FEATURE);
  if (used >= limit) throw httpError(429, `Batas pemakaian AI hari ini sudah habis (${limit}x per hari). Coba lagi besok.`);

  let problem = '';
  let kind = 'provider_error';
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let raw;
    try {
      raw = await ai(snapshot);
    } catch (err) {
      kind = 'provider_error';
      problem = err.message;
      continue; // coba lagi sekali
    }

    let output;
    try {
      output = extractJson(raw.text);
    } catch {
      kind = 'invalid_output';
      problem = 'Jawaban AI bukan JSON yang valid';
      continue;
    }

    const issue = prompt.validateInsight(output, snapshot);
    if (issue) {
      kind = 'invalid_output';
      problem = issue;
      continue;
    }

    // Lolos validasi: simpan dan catat audit
    const id = await db.saveInsight({ userId, output, provider: raw.provider, model: raw.model });
    await db.addAuditLog({ userId, feature: prompt.FEATURE, status: 'success', detail: `attempt ${attempt}` });
    const formattedText = formatInsightToText(output);
    return {
      id,
      summary: output.summary || '',
      strengths: output.strengths || [],
      weaknesses: output.weaknesses || output.improvements || [],
      next_steps: output.next_steps || output.action_plan || [],
      formatted_text: formattedText,
      text: formattedText,
      insight: output,
      provider: raw.provider,
      model: raw.model,
      disclaimer: DISCLAIMER,
      quota: { used_today: used + 1, daily_limit: limit },
    };
  }

  await db.addAuditLog({ userId, feature: prompt.FEATURE, status: kind, detail: problem });
  throw httpError(502, 'Layanan AI sedang bermasalah atau jawabannya tidak valid. Coba lagi sebentar lagi.');
}

async function latest(userId, deps = {}) {
  const db = deps.aiModel || aiModel;
  const row = await db.getLatestInsight(userId);
  if (!row) return null;
  // MariaDB mengembalikan kolom JSON sebagai teks, MySQL sebagai objek
  const insight = typeof row.output_json === 'string' ? JSON.parse(row.output_json) : row.output_json;
  const formattedText = formatInsightToText(insight);
  return {
    id: row.id,
    summary: insight && insight.summary ? insight.summary : '',
    strengths: (insight && insight.strengths) || [],
    weaknesses: (insight && (insight.weaknesses || insight.improvements)) || [],
    next_steps: (insight && (insight.next_steps || insight.action_plan)) || [],
    formatted_text: formattedText,
    text: formattedText,
    insight,
    provider: row.provider,
    model: row.model,
    created_at: row.created_at,
    disclaimer: DISCLAIMER,
  };
}

module.exports = { generate, latest, hasNoActivity, extractJson, formatInsightToText };
