/**
 * PANEL MENTOR (role mentor): kelola materi MILIK SENDIRI.
 * Mentor hanya bisa membuat draft, mengubah draft, dan mengajukan (submit). Admin yang menyetujui/menerbitkan.
 * (Catatan: fitur siswa binaan dihapus sesuai keputusan tim 28 November 2026.)
 */
const model = require('../models/admin.content.model');
const webModel = require('../models/admin.web.model');
const pool = require('../config/database');
const handler = require('../utils/handler');
const v = require('../utils/validators');
const { parseListQuery, buildMeta } = require('../utils/listQuery');
const { parseMaterialBody } = require('../utils/contentInput');
const { STATUSES } = require('../utils/contentStatus');
const { applyAction } = require('./admin.content.controller');

const notFound = () => v.bad('Materi tidak ditemukan', 404);

// Mentor harus punya profil aktif dan izin "canCreateMaterials" (diatur admin)
async function requireMaterialPermission(userId, aksi) {
  const m = await webModel.getMentorByUserId(userId);
  if (!m) throw v.bad('Profil mentor tidak ditemukan untuk akun ini', 403);
  if (!(m.is_active === 1 || m.is_active === true)) throw v.bad('Akun mentor sedang tidak aktif', 403);
  if (!m.permissions.canCreateMaterials) throw v.bad(`Anda belum diberi izin ${aksi} materi. Hubungi admin.`, 403);
}

async function ownDraft(id, userId) {
  const m = await model.getMaterial(id);
  if (!m || m.author_id !== userId) throw notFound();
  if (m.status !== 'draft') throw v.bad('Hanya materi berstatus draft yang bisa diubah atau dihapus', 409);
  return m;
}

const summary = handler(async (req, res) => {
  const data = await model.ownSummary(req.user.id);
  const [[{ ownQuestions, questionsRejected }]] = await pool.query(
    `SELECT COUNT(*) AS ownQuestions,
            SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS questionsRejected
       FROM questions WHERE author_id = ?`,
    [req.user.id]
  );
  const [[{ ownTryouts }]] = await pool.query(
    'SELECT COUNT(*) AS ownTryouts FROM tryouts WHERE author_id = ?',
    [req.user.id]
  );
  data.own_questions = Number(ownQuestions || 0);
  data.questions_rejected = Number(questionsRejected || 0);
  data.own_tryouts = Number(ownTryouts || 0);
  res.json({ success: true, message: 'Ringkasan mentor saya', data });
});

const listOwn = handler(async (req, res) => {
  const f = parseListQuery(req.query, model.MATERIAL_SORT, { urut: 'diperbarui', arah: 'desc' });
  const status = v.oneOf(req.query.status, 'status', STATUSES);
  const { rows, total } = await model.listMaterials(f, { status, authorId: req.user.id });
  res.json({ success: true, message: 'Materi saya', data: rows, meta: buildMeta(f, total) });
});

const create = handler(async (req, res) => {
  await requireMaterialPermission(req.user.id, 'membuat');
  const id = await model.createMaterial(parseMaterialBody(req.body), { status: 'draft', isPublished: 0, authorId: req.user.id });
  res.status(201).json({ success: true, message: 'Draft materi dibuat', data: { id, status: 'draft' } });
});

const update = handler(async (req, res) => {
  await requireMaterialPermission(req.user.id, 'mengubah');
  const id = v.id(req.params.id);
  await ownDraft(id, req.user.id);
  await model.updateMaterial(id, parseMaterialBody(req.body), req.user.id);
  res.json({ success: true, message: 'Draft materi diperbarui', data: { id } });
});

const submit = handler(async (req, res) => {
  await requireMaterialPermission(req.user.id, 'mengajukan');
  const m = await applyAction(v.id(req.params.id), 'submit', undefined, req.user.id);
  res.json({ success: true, message: 'Materi diajukan untuk ditinjau admin', data: m });
});

const remove = handler(async (req, res) => {
  await requireMaterialPermission(req.user.id, 'menghapus');
  const id = v.id(req.params.id);
  await ownDraft(id, req.user.id);
  await model.deleteMaterial(id, req.user.id);
  res.json({ success: true, message: 'Draft materi dihapus', data: { id } });
});

module.exports = { summary, listOwn, create, update, submit, remove };
