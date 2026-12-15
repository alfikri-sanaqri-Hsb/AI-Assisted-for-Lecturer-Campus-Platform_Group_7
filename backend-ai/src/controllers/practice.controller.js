const pool = require('../config/database');
const practiceModel = require('../models/practice.model');
const { recordActivity } = require('../models/progress.model');
const { toWibDate } = require('../utils/streak');

const { cleanAnswer, gradeAnswer, parseShortAnswers } = require('../utils/grading');

// GET /api/practice/questions?subject=Penalaran Umum&limit=10
async function getQuestions(req, res, next) {
  try {
    const subject = req.query.subject ? String(req.query.subject).trim() : null;
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const data = await practiceModel.getPracticeQuestions(subject, limit);
    return res.json({ success: true, message: 'Soal latihan', data });
  } catch (err) {
    next(err);
  }
}

// POST /api/practice/submit
// Body: { "answers": [{ "question_id": 1, "selected_option": "B" }, { "question_id": 2, "answer_text": "12" }] }
// Pilihan ganda: selected_option (A-E). Isian singkat: answer_text.
async function submitPractice(req, res, next) {
  try {
    const userId = req.user.id;
    const answers = req.body.answers;

    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success: false, message: 'answers wajib berupa array' });
    }

    const cleaned = answers
      .map((a) => ({ question_id: Number(a && a.question_id), ...cleanAnswer(a) }))
      .filter((a) => Number.isInteger(a.question_id) && a.question_id > 0);

    if (cleaned.length === 0) {
      return res.status(400).json({ success: false, message: 'Format jawaban tidak valid' });
    }

    const keys = await practiceModel.getCorrectOptions(cleaned.map((a) => a.question_id));
    const keyMap = new Map(keys.map((k) => [k.id, k]));

    const rows = cleaned
      .filter((a) => keyMap.has(a.question_id))
      .map((a) => ({ question_id: a.question_id, ...gradeAnswer(keyMap.get(a.question_id), a) }));

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Soal tidak ditemukan' });
    }

    const today = toWibDate();
    await practiceModel.insertPracticeAnswers(userId, rows, today);
    await recordActivity(pool, userId, today);

    const correct = rows.filter((r) => r.is_correct === 1).length;
    const review = rows.map((r) => {
      const key = keyMap.get(r.question_id);
      const isShort = key && key.question_type === 'short_answer';
      const shortAns = isShort ? parseShortAnswers(key.short_answers) : [];
      const shortAnswerText = shortAns.length > 0 ? shortAns.join(' / ') : null;
      return {
        question_id: r.question_id,
        question_type: (key && key.question_type) || 'multiple_choice',
        selected_option: r.selected_option,
        answer_text: r.answer_text || null,
        is_correct: Boolean(r.is_correct),
        correct_option: isShort ? shortAnswerText : (key ? key.correct_option : null),
        correct_answer: isShort ? shortAnswerText : (key ? key.correct_option : null),
        correct_answers: isShort ? shortAns : null,
        short_answers: isShort ? shortAns : null,
      };
    });

    return res.status(201).json({
      success: true,
      message: 'Latihan tersimpan',
      data: { total: rows.length, correct, wrong: rows.length - correct, review },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getQuestions, submitPractice };