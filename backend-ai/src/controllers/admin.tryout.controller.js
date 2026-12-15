const model = require('../models/admin.tryout.model');
const webModel = require('../models/admin.web.model');
const { parseQuestionBody } = require('../utils/questionInput');
const { parseShortAnswers } = require('../utils/grading');

function badId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ success: false, message: 'ID tidak valid' });
    return null;
  }
  return id;
}

async function listTryouts(req, res, next) {
  try {
    const data = await model.listTryouts();
    return res.json({ success: true, message: 'Daftar tryout', data });
  } catch (err) { next(err); }
}

async function createTryout(req, res, next) {
  try {
    const { title } = req.body;
    const dur = req.body.duration_minutes !== undefined ? Number(req.body.duration_minutes) : undefined;
    if (!title || !String(title).trim()) return res.status(400).json({ success: false, message: 'title wajib diisi' });
    if (dur !== undefined && (!Number.isInteger(dur) || dur < 0)) {
      return res.status(400).json({ success: false, message: 'duration_minutes harus bilangan bulat >= 0' });
    }
    if (req.body.is_published) {
      return res.status(409).json({ success: false, message: 'Tryout baru belum punya soal. Buat dulu sebagai draft, isi soal, lalu terbitkan.' });
    }
    const id = await model.createTryout({ ...req.body, title: String(title).trim(), duration_minutes: dur });
    const detail = await webModel.getTryoutDetail(id);
    return res.status(201).json({ success: true, message: 'Tryout dibuat', data: detail || { id } });
  } catch (err) { next(err); }
}

async function updateTryout(req, res, next) {
  try {
    const id = badId(req, res);
    if (id === null) return;
    const existing = await webModel.getTryoutDetail(id);
    if (!existing) return res.status(404).json({ success: false, message: 'Tryout tidak ditemukan' });

    const title = req.body.title !== undefined ? String(req.body.title).trim() : existing.title;
    if (!title) return res.status(400).json({ success: false, message: 'title wajib diisi' });
    const dur = req.body.duration_minutes !== undefined ? Number(req.body.duration_minutes) : Number(existing.duration_minutes || 0);
    if (!Number.isInteger(dur) || dur < 0) {
      return res.status(400).json({ success: false, message: 'duration_minutes harus bilangan bulat >= 0' });
    }
    const description = req.body.description !== undefined ? req.body.description : existing.description;

    if (req.body.is_published) {
      const problems = await webModel.publishProblems(id);
      if (problems.length) {
        return res.status(409).json({ success: false, message: `Tryout belum bisa diterbitkan: ${problems.join('; ')}` });
      }
    }
    const isPremium =
      req.body.access_level !== undefined
        ? String(req.body.access_level).toLowerCase() === 'premium'
        : req.body.is_premium !== undefined
          ? Boolean(req.body.is_premium)
          : undefined;
    await model.updateTryout(id, {
      title,
      description,
      duration_minutes: dur,
      is_published: req.body.is_published,
      is_premium: isPremium,
      start_date: req.body.start_date,
      end_date: req.body.end_date,
      ranking_cutoff_at: req.body.ranking_cutoff_at,
    });
    const detail = await webModel.getTryoutDetail(id);
    return res.json({ success: true, message: 'Tryout diperbarui', data: detail || { id } });
  } catch (err) { next(err); }
}

async function deleteTryout(req, res, next) {
  try {
    const id = badId(req, res);
    if (id === null) return;
    const changed = await model.deleteTryout(id);
    if (!changed) return res.status(404).json({ success: false, message: 'Tryout tidak ditemukan' });
    return res.json({ success: true, message: 'Tryout dihapus', data: { id } });
  } catch (err) { next(err); }
}

async function listQuestions(req, res, next) {
  try {
    const id = badId(req, res);
    if (id === null) return;
    const rows = await model.listQuestions(id);
    const data = rows.map((q) => {
      const isShort = q.question_type === 'short_answer';
      const correctAnswers = isShort ? parseShortAnswers(q.short_answers) : [];
      return {
        ...q,
        short_answers: isShort ? correctAnswers : null,
        correct_answers: correctAnswers,
      };
    });
    return res.json({ success: true, message: 'Soal tryout', data });
  } catch (err) { next(err); }
}

async function createQuestion(req, res, next) {
  try {
    const id = badId(req, res);
    if (id === null) return;
    const parsed = parseQuestionBody({ ...req.body, tryout_id: id });
    const qid = await model.createQuestion(id, parsed, req.user && req.user.id);
    return res.status(201).json({ success: true, message: 'Soal ditambahkan', data: { id: qid } });
  } catch (err) { next(err); }
}

async function updateQuestion(req, res, next) {
  try {
    const id = badId(req, res);
    if (id === null) return;
    const parsed = parseQuestionBody(req.body);
    const changed = await model.updateQuestion(id, parsed);
    if (!changed) return res.status(404).json({ success: false, message: 'Soal tidak ditemukan' });
    return res.json({ success: true, message: 'Soal diperbarui', data: { id } });
  } catch (err) { next(err); }
}

async function deleteQuestion(req, res, next) {
  try {
    const id = badId(req, res);
    if (id === null) return;
    const changed = await model.deleteQuestion(id);
    if (!changed) return res.status(404).json({ success: false, message: 'Soal tidak ditemukan' });
    return res.json({ success: true, message: 'Soal dihapus', data: { id } });
  } catch (err) { next(err); }
}

module.exports = {
  listTryouts, createTryout, updateTryout, deleteTryout,
  listQuestions, createQuestion, updateQuestion, deleteQuestion,
};
