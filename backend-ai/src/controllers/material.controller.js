const pool = require('../config/database');
const materialModel = require('../models/material.model');
const userModel = require('../models/user.model');
const { recordActivity, getRecommendedTopics } = require('../models/progress.model');
const { toWibDate } = require('../utils/streak');
const { resolveSubtestMeta } = require('../utils/utbkSubtests');

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function toMaterialResponse(row, userIsPremium = false) {
  const isPremiumContent = Boolean(row.is_premium);
  const meta = resolveSubtestMeta({ subject: row.subject });
  const out = {
    ...row,
    subtest_id: meta.subtest_id,
    subtest_name: meta.subtest_name || row.subject,
    is_premium: isPremiumContent,
    access_level: isPremiumContent ? 'premium' : 'free',
    is_locked: isPremiumContent && !userIsPremium,
    is_completed: Boolean(row.is_completed),
  };
  if (row.has_content !== undefined) out.has_content = Boolean(row.has_content);
  return out;
}

async function isUserPremium(userId) {
  try {
    const u = await userModel.findUserById(userId);
    return Boolean(u && u.is_premium);
  } catch {
    return false;
  }
}

// GET /api/materials?subject=...
async function getMaterials(req, res, next) {
  try {
    const subject = req.query.subject ? String(req.query.subject).trim() : null;
    const [rows, premium] = await Promise.all([
      materialModel.findAllMaterials(req.user.id, subject),
      isUserPremium(req.user.id),
    ]);

    return res.json({
      success: true,
      message: 'Daftar materi',
      data: rows.map((r) => toMaterialResponse(r, premium)),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/materials/recommended?limit=6
async function getRecommendedMaterials(req, res, next) {
  try {
    const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : 6;
    const limit = Number.isInteger(rawLimit) && rawLimit >= 1 && rawLimit <= 20 ? rawLimit : 6;
    const result = await getRecommendedTopics(req.user.id, limit);
    return res.json({
      success: true,
      message: result.mode === 'beginner'
        ? 'Rekomendasi materi dasar untuk pemula'
        : 'Rekomendasi materi berdasarkan subtes yang perlu ditingkatkan',
      data: result.items,
      meta: {
        mode: result.mode,
        weak_subjects: result.weak_subjects || [],
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/materials/:id
async function getMaterialById(req, res, next) {
  try {
    const materialId = parseId(req.params.id);
    if (!materialId) {
      return res.status(400).json({ success: false, message: 'ID materi tidak valid' });
    }

    const [row, premium] = await Promise.all([
      materialModel.findMaterialById(req.user.id, materialId),
      isUserPremium(req.user.id),
    ]);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Materi tidak ditemukan' });
    }

    if (row.is_premium && !premium) {
      return res.status(403).json({
        success: false,
        code: 'PREMIUM_REQUIRED',
        message: 'Materi ini khusus pengguna Premium. Upgrade akunmu untuk membuka akses.',
      });
    }

    // Lacak materi terakhir yang dibuka untuk fitur "Lanjutkan Belajar"
    const meta = resolveSubtestMeta({ subject: row.subject });
    await materialModel.touchLastMaterial(req.user.id, materialId, meta.subtest_id);

    return res.json({
      success: true,
      message: 'Detail materi',
      data: toMaterialResponse(row, premium),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/materials/:id/complete
async function completeMaterial(req, res, next) {
  try {
    const materialId = parseId(req.params.id);
    if (!materialId) {
      return res.status(400).json({ success: false, message: 'ID materi tidak valid' });
    }

    const [row, premium] = await Promise.all([
      materialModel.findMaterialById(req.user.id, materialId),
      isUserPremium(req.user.id),
    ]);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Materi tidak ditemukan' });
    }

    if (row.is_premium && !premium) {
      return res.status(403).json({
        success: false,
        code: 'PREMIUM_REQUIRED',
        message: 'Materi ini khusus pengguna Premium. Upgrade akunmu untuk membuka akses.',
      });
    }

    await materialModel.markMaterialCompleted(req.user.id, materialId);

    const meta = resolveSubtestMeta({ subject: row.subject });
    await materialModel.touchLastMaterial(req.user.id, materialId, meta.subtest_id);

    // Selesai materi dihitung sebagai aktivitas belajar (streak & misi harian)
    await recordActivity(pool, req.user.id, toWibDate());

    return res.json({
      success: true,
      message: 'Materi ditandai selesai',
      data: { id: materialId, is_completed: true },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMaterials, getRecommendedMaterials, getMaterialById, completeMaterial };
