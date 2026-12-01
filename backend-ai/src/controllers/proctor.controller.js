/**
 * PENGAWASAN TRYOUT
 * Siswa : buka sesi -> kirim kejadian -> tutup sesi
 * Admin : tinjau daftar sesi dan foto bukti
 * Pencocokan wajah/sidik jari dilakukan di HP (tidak ada data biometrik yang dikirim ke server).
 */
const model = require('../models/proctor.model');
const handler = require('../utils/handler');
const v = require('../utils/validators');
const { parseListQuery, buildMeta } = require('../utils/listQuery');

// Foto bukti hanya boleh dari hasil unggahan kita sendiri (Cloudinary milik kita),
// supaya admin tidak membuka tautan acak yang ditanam siswa.
function proofUrl(value) {
  const s = v.url(value, 'image_url');
  if (s === null) return null;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloud || !s.startsWith(`https://res.cloudinary.com/${cloud}/`)) {
    throw v.bad('image_url harus dari hasil unggahan POST /api/uploads?purpose=proctor');
  }
  return s;
}

async function ownSession(req) {
  const session = await model.getSession(v.id(req.params.id, 'ID sesi'));
  // Sesi orang lain pura-pura "tidak ada" agar ID tidak bisa ditebak
  if (!session || session.user_id !== req.user.id) throw v.bad('Sesi tidak ditemukan', 404);
  return session;
}

const startSession = handler(async (req, res) => {
  const tryoutId = v.int(req.body.tryout_id, 'tryout_id', { min: 1, required: true });
  const verified = v.bool(req.body.biometric_verified, 'biometric_verified', 0);
  const id = await model.createSession(req.user.id, tryoutId, verified);
  res.status(201).json({
    success: true,
    message: 'Sesi pengawasan dimulai',
    data: { session_id: id, tryout_id: tryoutId, biometric_verified: Boolean(verified), event_types: model.EVENT_TYPES },
  });
});

const recordEvent = handler(async (req, res) => {
  const session = await ownSession(req);
  if (session.ended_at) throw v.bad('Sesi sudah ditutup', 409);

  const type = v.oneOf(req.body.event_type, 'event_type', model.EVENT_TYPES, { required: true });
  const detail = v.str(req.body.detail, 'detail', { max: 255 });
  const imageUrl = proofUrl(req.body.image_url);
  if (type === 'snapshot' && !imageUrl) throw v.bad('image_url wajib untuk event_type snapshot');

  const { recorded } = await model.addEvent(session, { type, detail, imageUrl });
  res.status(recorded ? 201 : 200).json({
    success: true,
    message: recorded ? 'Kejadian dicatat' : 'Kejadian yang sama baru saja dicatat, diabaikan',
    data: { recorded },
  });
});

const finishSession = handler(async (req, res) => {
  const session = await ownSession(req);
  const attemptId = v.int(req.body.attempt_id, 'attempt_id', { min: 1, fallback: null });
  const done = await model.finishSession(session, attemptId);
  res.json({
    success: true,
    message: 'Sesi pengawasan ditutup',
    data: { session_id: done.id, attempt_id: done.attempt_id, flag_count: done.flag_count, ended_at: done.ended_at },
  });
});

// ---- Admin ----
const reviewList = handler(async (req, res) => {
  const f = parseListQuery(req.query, model.SESSION_SORT, { urut: 'terbaru', arah: 'desc' });
  const tryoutId = v.int(req.query.tryout_id, 'tryout_id', { min: 1, fallback: null });
  const flaggedOnly = req.query.dicurigai === '1';
  const { rows, total } = await model.listSessions(f, { tryoutId, flaggedOnly });
  res.json({ success: true, message: 'Sesi pengawasan tryout', data: rows, meta: buildMeta(f, total) });
});

const reviewDetail = handler(async (req, res) => {
  const data = await model.getSessionDetail(v.id(req.params.id, 'ID sesi'));
  if (!data) throw v.bad('Sesi tidak ditemukan', 404);
  res.json({ success: true, message: 'Detail sesi pengawasan', data });
});

module.exports = { startSession, recordEvent, finishSession, reviewList, reviewDetail };
