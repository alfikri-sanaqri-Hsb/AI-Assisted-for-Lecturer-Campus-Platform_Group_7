/**
 * PANEL MENTOR (lanjutan): paket tryout milik sendiri, jadwal (read-only), dan profil mentor sendiri.
 */
const model = require('../models/admin.web.model');
const pool = require('../config/database');
const handler = require('../utils/handler');
const v = require('../utils/validators');
const { parseListQuery, buildMeta } = require('../utils/listQuery');

const notFound = (what) => v.bad(`${what} tidak ditemukan`, 404);

async function requireMentorProfile(userId) {
  const m = await model.getMentorByUserId(userId);
  if (!m) throw v.bad('Profil mentor belum terhubung dengan akun ini', 403);
  return m;
}

function toMentorProfile(m) {
  return {
    id: m.id,
    name: m.name,
    email: m.mentor_email || '',
    phone: m.mentor_phone || '',
    photo_url: m.profile_picture || m.photo_url || '',
    title: m.major || '',
    subject: m.subjects || '',
    bio: m.bio || '',
    availability_notes: m.availability_notes || '',
    rating: Number(m.rating) || 0,
    total_students_assisted: 0,
    permissions: m.permissions || {
      canCreateMaterials: false,
      canCreateQuestions: false,
      canCreateTryouts: false,
      canManageVideos: false,
      canDirectPublish: false,
    },
  };
}

function toScheduleRow(s) {
  let studentIds = s.student_ids;
  if (typeof studentIds === 'string') {
    try { studentIds = JSON.parse(studentIds); } catch { studentIds = []; }
  }
  if (!Array.isArray(studentIds)) studentIds = [];
  return { ...s, student_ids: studentIds, student_names: s.student_names || [] };
}

async function ownTryout(id, userId, { editable = false } = {}) {
  const t = await model.getTryoutDetail(id);
  if (!t || t.author_id !== userId) throw notFound('Tryout');
  if (editable && !['draft', 'rejected'].includes(t.status)) {
    throw v.bad('Hanya paket tryout berstatus draft atau rejected yang bisa diubah atau dihapus', 409);
  }
  return t;
}

/* ================= TRYOUT MILIK MENTOR ================= */

const listTryouts = handler(async (req, res) => {
  const rows = await model.listTryoutsByAuthor(req.user.id);
  res.json({ success: true, message: 'Daftar paket tryout saya', data: rows });
});

const getTryout = handler(async (req, res) => {
  const t = await ownTryout(v.id(req.params.id), req.user.id);
  res.json({ success: true, message: 'Detail paket tryout', data: t });
});

const createTryout = handler(async (req, res) => {
  const mentor = await requireMentorProfile(req.user.id);
  if (!mentor.permissions.canCreateTryouts) {
    throw v.bad('Anda tidak memiliki kewenangan untuk membuat paket tryout', 403);
  }
  const title = v.str(req.body.title, 'title', { max: 150, required: true });
  const description = v.str(req.body.description, 'description', { max: 5000 });
  const durationMinutes = v.int(req.body.duration_minutes, 'duration_minutes', { min: 0, max: 1000 });
  const isPremium =
    req.body.is_premium !== undefined
      ? Boolean(req.body.is_premium)
      : String(req.body.access_level || '').toLowerCase() === 'premium';
  const id = await model.createMentorTryout(
    { title, description, duration_minutes: durationMinutes, is_premium: isPremium },
    req.user.id
  );
  const t = await model.getTryoutDetail(id);
  res.status(201).json({ success: true, message: 'Draft paket tryout dibuat', data: t });
});

const updateTryout = handler(async (req, res) => {
  const id = v.id(req.params.id);
  await ownTryout(id, req.user.id, { editable: true });
  const title = v.str(req.body.title, 'title', { max: 150, required: true });
  const description = v.str(req.body.description, 'description', { max: 5000 });
  const durationMinutes = v.int(req.body.duration_minutes, 'duration_minutes', { min: 0, max: 1000 });
  const isPremium =
    req.body.is_premium !== undefined
      ? Boolean(req.body.is_premium)
      : req.body.access_level !== undefined
        ? String(req.body.access_level).toLowerCase() === 'premium'
        : undefined;
  await model.updateMentorTryout(id, {
    title,
    description,
    duration_minutes: durationMinutes,
    ...(isPremium !== undefined ? { is_premium: isPremium } : {}),
  });
  const t = await model.getTryoutDetail(id);
  res.json({ success: true, message: 'Paket tryout diperbarui', data: t });
});

const submitTryout = handler(async (req, res) => {
  const id = v.id(req.params.id);
  await ownTryout(id, req.user.id, { editable: true });
  await model.setTryoutStatus(id, 'review', null);
  const t = await model.getTryoutDetail(id);
  res.json({ success: true, message: 'Paket tryout diajukan ke admin', data: t });
});

const deleteTryout = handler(async (req, res) => {
  const id = v.id(req.params.id);
  await ownTryout(id, req.user.id, { editable: true });
  await model.deleteMentorTryout(id);
  res.json({ success: true, message: 'Draft paket tryout dihapus', data: { id } });
});

/* ================= JADWAL SAYA (READ-ONLY) ================= */

const listSchedules = handler(async (req, res) => {
  const [[mentor]] = await pool.query('SELECT id FROM mentors WHERE user_id = ?', [req.user.id]);
  if (!mentor) {
    return res.json({ success: true, message: 'Jadwal mentor saya', data: [], meta: { total: 0, halaman: 1, per_halaman: 10, total_halaman: 0 } });
  }
  const f = parseListQuery(req.query, model.SCHEDULE_SORT, { urut: 'mulai', arah: 'asc' });
  const { rows, total } = await model.listSchedules(f, { mentorId: mentor.id });
  return res.json({
    success: true,
    message: 'Jadwal mentor saya',
    data: rows.map(toScheduleRow),
    meta: buildMeta(f, total),
  });
});

/* ================= PROFIL MENTOR SAYA ================= */

const getProfile = handler(async (req, res) => {
  const m = await requireMentorProfile(req.user.id);
  res.json({ success: true, message: 'Profil mentor saya', data: toMentorProfile(m) });
});

const updateProfile = handler(async (req, res) => {
  const m = await requireMentorProfile(req.user.id);
  const d = {
    name: req.body.name !== undefined ? v.str(req.body.name, 'name', { max: 100 }) : undefined,
    major: req.body.title !== undefined ? v.str(req.body.title, 'title', { max: 100 }) : undefined,
    subjects: req.body.subject !== undefined ? v.str(req.body.subject, 'subject', { max: 255 }) : undefined,
    bio: req.body.bio !== undefined ? v.str(req.body.bio, 'bio', { max: 5000 }) : undefined,
    availability_notes: req.body.availability_notes !== undefined
      ? v.str(req.body.availability_notes, 'availability_notes', { max: 5000 }) : undefined,
  };
  await model.updateMentorProfile(m.id, d);
  if (req.body.phone !== undefined) {
    await model.updateMentorPhone(req.user.id, v.str(req.body.phone, 'phone', { max: 20 }));
  }
  const updated = await model.getMentorByUserId(req.user.id);
  res.json({ success: true, message: 'Profil mentor diperbarui', data: toMentorProfile(updated) });
});

module.exports = {
  listTryouts, getTryout, createTryout, updateTryout, submitTryout, deleteTryout,
  listSchedules,
  getProfile, updateProfile,
};
