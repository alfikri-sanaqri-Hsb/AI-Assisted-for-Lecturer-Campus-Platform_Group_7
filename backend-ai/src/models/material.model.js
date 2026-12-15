const pool = require('../config/database');
const { normalizeSubjectName } = require('../utils/utbkSubtests');

// Siswa hanya melihat materi yang sudah TERBIT (is_published = 1)
async function findAllMaterials(userId, subject) {
  const params = [userId];
  let where = 'WHERE m.is_published = 1';
  if (subject) {
    const normalized = normalizeSubjectName(subject);
    if (normalized !== subject) {
      where += ' AND (m.subject = ? OR m.subject = ?)';
      params.push(subject, normalized);
    } else {
      where += ' AND m.subject = ?';
      params.push(subject);
    }
  }

  const [rows] = await pool.query(
    `SELECT m.id, m.subject, m.title, m.description, m.content_url, m.image_url,
            (m.content IS NOT NULL AND m.content <> '') AS has_content,
            m.estimated_minutes, m.sort_order,
            COALESCE(m.is_premium, 0) AS is_premium,
            (p.id IS NOT NULL) AS is_completed
     FROM materials m
     LEFT JOIN user_material_progress p
       ON p.material_id = m.id AND p.user_id = ?
     ${where}
     ORDER BY m.subject, m.sort_order, m.id`,
    params
  );
  return rows;
}

async function findMaterialById(userId, materialId) {
  const [rows] = await pool.query(
    `SELECT m.id, m.subject, m.title, m.description, m.content, m.content_url, m.image_url,
            m.estimated_minutes, m.sort_order,
            COALESCE(m.is_premium, 0) AS is_premium,
            (p.id IS NOT NULL) AS is_completed
     FROM materials m
     LEFT JOIN user_material_progress p
       ON p.material_id = m.id AND p.user_id = ?
     WHERE m.id = ? AND m.is_published = 1`,
    [userId, materialId]
  );
  return rows[0] || null;
}

async function markMaterialCompleted(userId, materialId) {
  await pool.query(
    `INSERT INTO user_material_progress (user_id, material_id)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE completed_at = CURRENT_TIMESTAMP`,
    [userId, materialId]
  );
}

// Catat materi & subtes terakhir yang diakses/diselesaikan user untuk "Lanjutkan Belajar"
async function touchLastMaterial(userId, materialId, subtestId = null) {
  try {
    await pool.query(
      `UPDATE user_profiles
          SET last_material_id = ?, last_subtest_id = ?, last_accessed_at = CURRENT_TIMESTAMP
        WHERE user_id = ?`,
      [materialId, subtestId, userId]
    );
  } catch {
    // Non-blocking bila profil belum dibuat atau dalam unit test
  }
}

module.exports = { findAllMaterials, findMaterialById, markMaterialCompleted, touchLastMaterial };
