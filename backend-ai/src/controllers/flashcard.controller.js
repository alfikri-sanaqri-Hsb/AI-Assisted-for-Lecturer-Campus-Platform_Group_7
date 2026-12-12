const flashcardModel = require('../models/flashcard.model');
const handler = require('../utils/handler');
const v = require('../utils/validators');

// GET /api/flashcards?subject=Penalaran Umum (siswa: hanya yang terbit)
async function getFlashcards(req, res, next) {
  try {
    const subject = req.query.subject ? String(req.query.subject).trim() : null;
    const rows = await flashcardModel.getFlashcards(subject);
    return res.json({
      success: true,
      message: 'Daftar flashcard',
      data: rows,
    });
  } catch (err) {
    return next(err);
  }
}

function parseFlashcardBody(body = {}, isAdmin = false) {
  return {
    subject: v.str(body.subject, 'subject', { max: 100, required: true }),
    front: v.str(body.front, 'front', { max: 5000, required: true }),
    back: v.str(body.back, 'back', { max: 5000, required: true }),
    sort_order: v.int(body.sort_order, 'sort_order', { min: 0, max: 100000 }),
    status: isAdmin
      ? (v.oneOf(String(body.status || 'published').toLowerCase(), 'status', ['draft', 'published']) || 'published')
      : 'draft',
  };
}

const listAdminFlashcards = handler(async (req, res) => {
  const subject = req.query.subject ? String(req.query.subject).trim() : undefined;
  const rows = await flashcardModel.listAllFlashcards({ subject });
  res.json({ success: true, message: 'Daftar flashcard admin', data: rows });
});

const createAdminFlashcard = handler(async (req, res) => {
  const d = parseFlashcardBody(req.body, true);
  const id = await flashcardModel.createFlashcard({ ...d, author_id: req.user.id });
  const row = await flashcardModel.getFlashcardById(id);
  res.status(201).json({ success: true, message: 'Flashcard dibuat', data: row });
});

const updateAdminFlashcard = handler(async (req, res) => {
  const id = v.id(req.params.id);
  const existing = await flashcardModel.getFlashcardById(id);
  if (!existing) throw v.bad('Flashcard tidak ditemukan', 404);
  const d = parseFlashcardBody(req.body, true);
  await flashcardModel.updateFlashcard(id, d);
  const row = await flashcardModel.getFlashcardById(id);
  res.json({ success: true, message: 'Flashcard diperbarui', data: row });
});

const deleteAdminFlashcard = handler(async (req, res) => {
  const id = v.id(req.params.id);
  const changed = await flashcardModel.deleteFlashcard(id);
  if (!changed) throw v.bad('Flashcard tidak ditemukan', 404);
  res.json({ success: true, message: 'Flashcard dihapus', data: { id } });
});

const listMentorFlashcards = handler(async (req, res) => {
  const subject = req.query.subject ? String(req.query.subject).trim() : undefined;
  const rows = await flashcardModel.listAllFlashcards({ subject, authorId: req.user.id });
  res.json({ success: true, message: 'Daftar flashcard saya', data: rows });
});

const createMentorFlashcard = handler(async (req, res) => {
  const d = parseFlashcardBody(req.body, false);
  const id = await flashcardModel.createFlashcard({ ...d, author_id: req.user.id });
  const row = await flashcardModel.getFlashcardById(id);
  res.status(201).json({ success: true, message: 'Flashcard draft dibuat', data: row });
});

const updateMentorFlashcard = handler(async (req, res) => {
  const id = v.id(req.params.id);
  const existing = await flashcardModel.getFlashcardById(id);
  if (!existing || existing.author_id !== req.user.id) throw v.bad('Flashcard tidak ditemukan', 404);
  const d = parseFlashcardBody(req.body, false);
  await flashcardModel.updateFlashcard(id, d);
  const row = await flashcardModel.getFlashcardById(id);
  res.json({ success: true, message: 'Flashcard diperbarui', data: row });
});

const deleteMentorFlashcard = handler(async (req, res) => {
  const id = v.id(req.params.id);
  const existing = await flashcardModel.getFlashcardById(id);
  if (!existing || existing.author_id !== req.user.id) throw v.bad('Flashcard tidak ditemukan', 404);
  await flashcardModel.deleteFlashcard(id);
  res.json({ success: true, message: 'Flashcard dihapus', data: { id } });
});

module.exports = {
  getFlashcards,
  listAdminFlashcards,
  createAdminFlashcard,
  updateAdminFlashcard,
  deleteAdminFlashcard,
  listMentorFlashcards,
  createMentorFlashcard,
  updateMentorFlashcard,
  deleteMentorFlashcard,
};
