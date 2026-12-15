const flashcardModel = require('../models/flashcard.model');
const handler = require('../utils/handler');
const v = require('../utils/validators');
const { OFFICIAL_SUBTESTS, resolveSubtestMeta, normalizeSubjectName } = require('../utils/utbkSubtests');

function formatCard(r) {
  const meta = resolveSubtestMeta({ subject: r.subject });
  return {
    id: Number(r.id),
    subtest_id: meta.subtest_id,
    subtest_name: meta.subtest_name,
    subject: meta.subtest_name || r.subject,
    question: r.front,
    answer: r.back,
    front: r.front,
    back: r.back,
    sort_order: Number(r.sort_order || 0),
  };
}

// GET /api/flashcards/subtests -> 7 subtes resmi + jumlah kartu terbit
async function getFlashcardSubtests(req, res, next) {
  try {
    const rows = await flashcardModel.getFlashcards(null);
    const counts = new Map();
    for (const c of rows.map(formatCard)) counts.set(c.subtest_id, (counts.get(c.subtest_id) || 0) + 1);
    return res.json({
      success: true,
      message: 'Daftar subtes flashcard',
      data: OFFICIAL_SUBTESTS.map((s) => ({
        subtest_id: s.id,
        subtest_name: s.name,
        card_count: counts.get(s.id) || 0,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/flashcards?subtest_id=1  (atau ?subject=Penalaran Umum). Tanpa filter = semua kartu terbit.
async function getFlashcards(req, res, next) {
  try {
    let cards = (await flashcardModel.getFlashcards(null)).map(formatCard);
    if (req.query.subtest_id !== undefined && req.query.subtest_id !== '') {
      const sid = Number(req.query.subtest_id);
      if (!Number.isInteger(sid) || sid < 1) {
        return res.status(400).json({ success: false, message: 'subtest_id tidak valid' });
      }
      cards = cards.filter((c) => c.subtest_id === sid);
    } else if (req.query.subject) {
      const want = resolveSubtestMeta({ subject: String(req.query.subject).trim() });
      cards = cards.filter((c) => c.subtest_id === want.subtest_id);
    }
    return res.json({ success: true, message: 'Daftar flashcard', data: cards });
  } catch (err) {
    return next(err);
  }
}

function parseFlashcardBody(body = {}, isAdmin = false) {
  return {
    subject: normalizeSubjectName(v.str(body.subject, 'subject', { max: 100, required: true })),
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
  getFlashcardSubtests,
  listAdminFlashcards,
  createAdminFlashcard,
  updateAdminFlashcard,
  deleteAdminFlashcard,
  listMentorFlashcards,
  createMentorFlashcard,
  updateMentorFlashcard,
  deleteMentorFlashcard,
};
