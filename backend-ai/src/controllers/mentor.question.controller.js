/**
 * SOAL MILIK MENTOR (role mentor) — dipasang di /api/panel/mentor/questions.
 *  - Mentor hanya melihat & mengubah soal buatannya sendiri.
 *  - Membuat / mengubah / menghapus / mengajukan butuh izin "canCreateQuestions" (diatur admin).
 *  - Menerbitkan langsung butuh izin "canDirectPublish".
 *  - Soal berstatus review / approved / published TIDAK bisa diubah mentor (admin yang memutuskan).
 * Alur status: draft -> review (diajukan) -> approved -> published; admin bisa rejected (alasan wajib),
 * mentor memperbaiki lalu mengajukan lagi.
 */
const model = require('../models/admin.web.model');
const handler = require('../utils/handler');
const v = require('../utils/validators');
const { parseListQuery, buildMeta } = require('../utils/listQuery');
const { logAdminAction } = require('../utils/auditLog');
const { parseQuestionBody } = require('../utils/questionInput');
const { toQuestionRow } = require('./admin.web.controller');
const pool = require('../config/database');

const STATUSES = ['draft', 'review', 'approved', 'published', 'rejected'];
const EDITABLE = ['draft', 'rejected'];

// Cari profil mentor dari akun yang login + izinnya
async function mentorOf(userId) {
  const [[row]] = await pool.query('SELECT id, is_active, status, permissions FROM mentors WHERE user_id = ?', [userId]);
  if (!row) throw v.bad('Profil mentor tidak ditemukan untuk akun ini', 403);
  return { id: row.id, isActive: row.is_active === 1 || row.is_active === true, permissions: model.parsePermissions(row.permissions) };
}

async function requirePermission(userId, key, message) {
  const m = await mentorOf(userId);
  if (!m.isActive) throw v.bad('Akun mentor sedang tidak aktif', 403);
  if (!m.permissions[key]) throw v.bad(message, 403);
  return m;
}

async function ownQuestion(id, userId) {
  const q = await model.getQuestion(id);
  if (!q || q.author_id !== userId) throw v.bad('Soal tidak ditemukan', 404);
  return q;
}

// GET /api/panel/mentor/questions?status=&subject=&cari=&halaman=&per_halaman=
const list = handler(async (req, res) => {
  const f = parseListQuery(req.query, model.QUESTION_SORT);
  const filter = {
    authorId: req.user.id,
    status: v.oneOf(req.query.status, 'status', STATUSES),
    subject: v.str(req.query.subject, 'subject', { max: 100 }) || undefined,
  };
  const { rows, total } = await model.listQuestions(f, filter);
  res.json({ success: true, message: 'Soal saya', data: rows.map(toQuestionRow), meta: buildMeta(f, total) });
});

// GET /api/panel/mentor/questions/:id
const get = handler(async (req, res) => {
  const q = await ownQuestion(v.id(req.params.id), req.user.id);
  res.json({ success: true, message: 'Detail soal', data: toQuestionRow(q) });
});

// POST /api/panel/mentor/questions  -> selalu draft, masuk bank soal (tanpa tryout)
const create = handler(async (req, res) => {
  await requirePermission(req.user.id, 'canCreateQuestions', 'Anda belum diberi izin membuat soal. Hubungi admin.');
  const q = parseQuestionBody(req.body);
  q.tryout_id = null; // menyusun paket tryout dilakukan admin
  q.subtest_id = null;
  const id = await model.createQuestion(q, req.user.id, 'draft');
  await logAdminAction(req, 'Buat soal', 'QUESTION', id, q.subject);
  res.status(201).json({ success: true, message: 'Draft soal dibuat', data: toQuestionRow(await model.getQuestion(id)) });
});

// PUT /api/panel/mentor/questions/:id  (hanya draft atau rejected)
const update = handler(async (req, res) => {
  await requirePermission(req.user.id, 'canCreateQuestions', 'Anda belum diberi izin mengubah soal. Hubungi admin.');
  const id = v.id(req.params.id);
  const old = await ownQuestion(id, req.user.id);
  if (!EDITABLE.includes(old.status)) {
    throw v.bad('Soal yang sedang ditinjau atau sudah terbit tidak bisa diubah. Hubungi admin.', 409);
  }
  const q = parseQuestionBody(req.body);
  q.tryout_id = null; // COALESCE di model: tryout lama (bila ada) tidak dilepas
  q.subtest_id = null;
  await model.updateQuestion(id, q);
  await logAdminAction(req, 'Ubah soal', 'QUESTION', id, q.subject);
  res.json({ success: true, message: 'Soal diperbarui', data: toQuestionRow(await model.getQuestion(id)) });
});

// DELETE /api/panel/mentor/questions/:id  (hanya draft atau rejected)
const remove = handler(async (req, res) => {
  await requirePermission(req.user.id, 'canCreateQuestions', 'Anda belum diberi izin menghapus soal. Hubungi admin.');
  const id = v.id(req.params.id);
  const old = await ownQuestion(id, req.user.id);
  if (!EDITABLE.includes(old.status)) throw v.bad('Hanya soal draft atau ditolak yang bisa dihapus', 409);
  await model.deleteQuestion(id);
  await logAdminAction(req, 'Hapus soal', 'QUESTION', id, old.subject);
  res.json({ success: true, message: 'Soal dihapus', data: { id } });
});

// POST /api/panel/mentor/questions/:id/submit  -> draft/rejected menjadi review ("Ajukan ke Admin")
const submit = handler(async (req, res) => {
  await requirePermission(req.user.id, 'canCreateQuestions', 'Anda belum diberi izin mengajukan soal. Hubungi admin.');
  const id = v.id(req.params.id);
  const old = await ownQuestion(id, req.user.id);
  if (!EDITABLE.includes(old.status)) throw v.bad(`Soal berstatus "${old.status}" tidak bisa diajukan`, 409);
  await model.setQuestionStatus(id, 'review', null);
  await logAdminAction(req, 'Ajukan soal ke admin', 'QUESTION', id, old.subject);
  res.json({ success: true, message: 'Soal diajukan untuk ditinjau admin', data: toQuestionRow(await model.getQuestion(id)) });
});

// POST /api/panel/mentor/questions/:id/publish  -> langsung terbit, hanya bila punya izin canDirectPublish
const publish = handler(async (req, res) => {
  await requirePermission(req.user.id, 'canDirectPublish', 'Anda belum diberi izin menerbitkan langsung. Gunakan "Ajukan ke Admin".');
  const id = v.id(req.params.id);
  const old = await ownQuestion(id, req.user.id);
  if (!['draft', 'rejected', 'approved'].includes(old.status)) {
    throw v.bad(`Soal berstatus "${old.status}" tidak bisa diterbitkan dari sini`, 409);
  }
  await model.setQuestionStatus(id, 'published', null);
  await logAdminAction(req, 'Terbitkan soal langsung', 'QUESTION', id, old.subject);
  res.json({ success: true, message: 'Soal diterbitkan', data: toQuestionRow(await model.getQuestion(id)) });
});

module.exports = { list, get, create, update, remove, submit, publish };
