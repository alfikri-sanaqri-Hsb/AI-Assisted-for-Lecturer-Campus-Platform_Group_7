/**
 * CONTROLLER CATATAN BELAJAR SISWA
 * Mendukung GET/POST/PUT/DELETE di /api/notes dan alias /api/progress/notes
 */
const noteModel = require('../models/note.model');
const handler = require('../utils/handler');
const v = require('../utils/validators');

function extractNoteContent(body = {}) {
  const raw =
    body.content !== undefined
      ? body.content
      : body.note !== undefined
        ? body.note
        : body.text !== undefined
          ? body.text
          : body.body;
  const content = v.str(raw, 'content', { max: 5000, required: true });
  const title = body.title !== undefined && body.title !== null && String(body.title).trim()
    ? v.str(body.title, 'title', { max: 150 })
    : null;
  return { title, content };
}

// GET /api/notes (atau GET /api/progress/notes)
const getNotes = handler(async (req, res) => {
  const userId = req.user.id;
  const notes = await noteModel.listNotesByUser(userId);
  const latest = notes[0] || null;

  res.json({
    success: true,
    message: 'Catatan belajar',
    data: {
      id: latest ? latest.id : null,
      user_id: userId,
      title: latest ? latest.title : null,
      content: latest ? latest.content : '',
      note: latest ? latest.content : '',
      text: latest ? latest.content : '',
      created_at: latest ? latest.created_at : null,
      updated_at: latest ? latest.updated_at : null,
      notes,
    },
  });
});

// POST /api/notes (simpan/perbarui catatan belajar terbaru, langsung kembalikan datanya)
const saveNote = handler(async (req, res) => {
  const userId = req.user.id;
  const { title, content } = extractNoteContent(req.body || {});
  const isNewEntry = req.body && req.body.create_new === true;

  const saved = isNewEntry
    ? await noteModel.createNote(userId, { title, content })
    : await noteModel.upsertLatestNote(userId, { title, content });

  const notes = await noteModel.listNotesByUser(userId);

  res.status(200).json({
    success: true,
    message: 'Catatan belajar berhasil disimpan',
    data: {
      ...saved,
      notes,
    },
  });
});

// PUT /api/notes/:id
const updateNote = handler(async (req, res) => {
  const userId = req.user.id;
  const noteId = v.id(req.params.id);
  const { title, content } = extractNoteContent(req.body || {});

  const updated = await noteModel.updateNoteById(userId, noteId, { title, content });
  if (!updated) throw v.bad('Catatan tidak ditemukan', 404);

  res.json({
    success: true,
    message: 'Catatan belajar diperbarui',
    data: updated,
  });
});

// DELETE /api/notes/:id
const deleteNote = handler(async (req, res) => {
  const userId = req.user.id;
  const noteId = v.id(req.params.id);
  const ok = await noteModel.deleteNoteById(userId, noteId);
  if (!ok) throw v.bad('Catatan tidak ditemukan', 404);

  res.json({
    success: true,
    message: 'Catatan belajar dihapus',
    data: { id: noteId },
  });
});

module.exports = { getNotes, saveNote, updateNote, deleteNote };
