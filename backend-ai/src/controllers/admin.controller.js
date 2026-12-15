const adminModel = require('../models/admin.model');
const { parseListQuery, buildMeta } = require('../utils/listQuery');
const v = require('../utils/validators');

async function getDashboard(req, res, next) {
  try {
    const data = await adminModel.getDashboardSummary();
    return res.json({ success: true, message: 'Ringkasan dashboard admin', data });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/students?cari=&status=active|inactive&is_premium=1|0&urut=nama&arah=asc&halaman=1&per_halaman=10
async function listStudents(req, res, next) {
  try {
    const filter = parseListQuery(req.query, adminModel.STUDENT_SORT);
    const status = req.query.status ? v.oneOf(String(req.query.status).toLowerCase(), 'status', ['active', 'inactive']) : undefined;
    const isPremium =
      req.query.is_premium !== undefined && req.query.is_premium !== ''
        ? v.bool(req.query.is_premium, 'is_premium')
        : undefined;
    const { rows, total } = await adminModel.listStudents(filter, { status, isPremium });
    return res.json({ success: true, message: 'Daftar siswa', data: rows, meta: buildMeta(filter, total) });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/mentors?cari=&urut=nama&arah=asc&halaman=1&per_halaman=10
async function listMentors(req, res, next) {
  try {
    const filter = parseListQuery(req.query, adminModel.MENTOR_SORT);
    const { rows, total } = await adminModel.listMentors(filter);
    return res.json({ success: true, message: 'Daftar mentor', data: rows, meta: buildMeta(filter, total) });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboard, listStudents, listMentors };
