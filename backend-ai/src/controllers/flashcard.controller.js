const flashcardModel = require('../models/flashcard.model');

// GET /api/flashcards?subject=Penalaran Umum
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
    next(err);
  }
}

module.exports = { getFlashcards };
