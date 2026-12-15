/** Model materi (berbasis link) dan video untuk admin dan mentor. Semua nilai lewat placeholder ?. */
const pool = require('../config/database');
const { searchClause } = require('../utils/listQuery');

const MATERIAL_SORT = { terbaru: 'm.id', judul: 'm.title', mapel: 'm.subject', diperbarui: 'm.updated_at' };
const VIDEO_SORT = { terbaru: 'id', judul: 'title', mapel: 'subject', urutan: 'sort_order' };

const MATERIAL_SELECT = `
  SELECT m.id, m.subject, m.title, m.description, m.content_url, m.image_url,
         (m.content IS NOT NULL AND m.content <> '') AS has_content,
         m.estimated_minutes, m.sort_order, m.status, m.is_published,
         COALESCE(m.is_premium, 0) AS is_premium,
         m.review_note, m.reviewed_at, m.author_id,
         COALESCE(p.full_name, u.email) AS author_name,
         m.created_at, m.updated_at,
         (SELECT COUNT(*) FROM user_material_progress x WHERE x.material_id = m.id) AS total_access
    FROM materials m
    LEFT JOIN users u ON u.id = m.author_id
    LEFT JOIN user_profiles p ON p.user_id = u.id`;

// filter: { status, subject, authorId, mentorOnly }
async function listMaterials(f, filter = {}) {
  const s = searchClause(f.cari, ['m.title', 'm.subject']);
  const where = [...s.where];
  const params = [...s.params];
  if (filter.status) { where.push('m.status = ?'); params.push(filter.status); }
  if (filter.subject) { where.push('m.subject = ?'); params.push(filter.subject); }
  if (filter.authorId) { where.push('m.author_id = ?'); params.push(filter.authorId); }
  if (filter.mentorOnly) { where.push("u.role = 'mentor'"); }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const offset = (f.halaman - 1) * f.perHalaman;

  const [rows] = await pool.query(
    `${MATERIAL_SELECT} ${whereSql}
      ORDER BY ${f.orderColumn} ${f.arah === 'asc' ? 'ASC' : 'DESC'}, m.id ASC
      LIMIT ? OFFSET ?`,
    [...params, f.perHalaman, offset]
  );
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM materials m LEFT JOIN users u ON u.id = m.author_id ${whereSql}`,
    params
  );
  return { rows, total: Number(total) };
}

async function getMaterial(id) {
  // detail membawa isi materi lengkap (content); daftar tidak, supaya ringan
  const [rows] = await pool.query(`${MATERIAL_SELECT.replace('m.content_url,', 'm.content_url, m.content,')} WHERE m.id = ?`, [id]);
  return rows[0] || null;
}

async function createMaterial(d, { status, isPublished, authorId }) {
  const [r] = await pool.query(
    `INSERT INTO materials
       (subject, title, description, content, content_url, image_url, estimated_minutes, sort_order, status, is_published, author_id, is_premium)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [d.subject, d.title, d.description, d.content === undefined ? null : d.content, d.content_url, d.image_url, d.estimated_minutes, d.sort_order,
     status, isPublished, authorId || null, d.is_premium ? 1 : 0]
  );
  return r.insertId;
}

// authorId diisi => hanya baris milik penulis itu (dipakai panel mentor)
async function updateMaterial(id, d, authorId) {
  const sets = ['subject = ?', 'title = ?', 'description = ?'];
  const params = [d.subject, d.title, d.description];
  // content tidak dikirim (undefined) => isi lama dipertahankan
  if (d.content !== undefined) { sets.push('content = ?'); params.push(d.content); }
  if (d.is_premium !== undefined) { sets.push('is_premium = ?'); params.push(d.is_premium ? 1 : 0); }
  sets.push('content_url = ?', 'image_url = ?', 'estimated_minutes = ?', 'sort_order = ?');
  params.push(d.content_url, d.image_url, d.estimated_minutes, d.sort_order, id);
  let sql = `UPDATE materials SET ${sets.join(', ')} WHERE id = ?`;
  if (authorId) { sql += ' AND author_id = ?'; params.push(authorId); }
  const [r] = await pool.query(sql, params);
  return r.affectedRows;
}

async function deleteMaterial(id, authorId) {
  const params = [id];
  let sql = 'DELETE FROM materials WHERE id = ?';
  if (authorId) { sql += ' AND author_id = ?'; params.push(authorId); }
  const [r] = await pool.query(sql, params);
  return r.affectedRows;
}

// Pindah status. "expected" = status yang dibaca tadi; kalau sudah berubah (balapan), 0 baris terubah.
async function setMaterialStatus(id, expected, next) {
  const sets = ['status = ?', 'is_published = ?'];
  const params = [next.status, next.isPublished];
  if (next.reviewNote !== undefined) { sets.push('review_note = ?'); params.push(next.reviewNote); }
  if (next.markReviewed) sets.push('reviewed_at = NOW()');
  params.push(id, expected);
  const [r] = await pool.query(`UPDATE materials SET ${sets.join(', ')} WHERE id = ? AND status = ?`, params);
  return r.affectedRows;
}

// Ringkasan milik satu mentor (untuk dashboard mentor)
async function ownSummary(authorId) {
  const [rows] = await pool.query(
    'SELECT status, COUNT(*) AS total FROM materials WHERE author_id = ? GROUP BY status',
    [authorId]
  );
  const [[rev]] = await pool.query(
    "SELECT COUNT(*) AS total FROM materials WHERE author_id = ? AND status = 'draft' AND review_note IS NOT NULL",
    [authorId]
  );
  const by = { draft: 0, pending_review: 0, approved: 0, published: 0 };
  for (const r of rows) by[r.status] = Number(r.total);
  return { total_materials: Object.values(by).reduce((a, b) => a + b, 0), by_status: by, needs_revision: Number(rev.total) };
}

/* ---------- VIDEO (cukup link) ---------- */

async function listVideos(f, filter = {}) {
  const s = searchClause(f.cari, ['v.title', 'v.subject', 'v.description']);
  const where = [...s.where];
  const params = [...s.params];
  if (filter.subject) { where.push('v.subject = ?'); params.push(filter.subject); }
  if (filter.published !== undefined) { where.push('v.is_published = ?'); params.push(filter.published); }
  if (filter.authorId) { where.push('v.author_id = ?'); params.push(filter.authorId); }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const offset = (f.halaman - 1) * f.perHalaman;

  const [rows] = await pool.query(
    `SELECT v.id, v.subject, v.title, v.description, v.url, v.duration_minutes, v.sort_order,
            v.is_published, COALESCE(v.is_premium, 0) AS is_premium,
            COALESCE(v.status, IF(v.is_published = 1, 'published', 'draft')) AS status,
            v.author_id, COALESCE(p.full_name, u.email, 'Admin') AS author_name,
            v.created_at, v.updated_at
       FROM videos v
       LEFT JOIN users u ON u.id = v.author_id
       LEFT JOIN user_profiles p ON p.user_id = v.author_id
       ${whereSql}
      ORDER BY v.${f.orderColumn} ${f.arah === 'asc' ? 'ASC' : 'DESC'}, v.id ASC
      LIMIT ? OFFSET ?`,
    [...params, f.perHalaman, offset]
  );
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM videos v ${whereSql}`, params);
  return { rows, total: Number(total) };
}

async function createVideo(d, authorId = null) {
  const status = d.status || (d.is_published ? 'published' : 'draft');
  const [r] = await pool.query(
    `INSERT INTO videos (subject, title, description, url, duration_minutes, sort_order, is_published, is_premium, status, author_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      d.subject, d.title, d.description || null, d.url,
      d.duration_minutes, d.sort_order, d.is_published,
      d.is_premium ? 1 : 0, status, authorId || null,
    ]
  );
  return r.insertId;
}

async function updateVideo(id, d, authorId = null) {
  const status = d.status || (d.is_published ? 'published' : 'draft');
  const params = [
    d.subject, d.title, d.description !== undefined ? d.description : null, d.url,
    d.duration_minutes, d.sort_order, d.is_published,
    d.is_premium ? 1 : 0, status, id,
  ];
  let sql = `UPDATE videos
                SET subject = ?, title = ?, description = ?, url = ?, duration_minutes = ?,
                    sort_order = ?, is_published = ?, is_premium = ?, status = ?
              WHERE id = ?`;
  if (authorId) {
    sql += ' AND author_id = ?';
    params.push(authorId);
  }
  const [r] = await pool.query(sql, params);
  return r.affectedRows;
}

async function deleteVideo(id, authorId = null) {
  const params = [id];
  let sql = 'DELETE FROM videos WHERE id = ?';
  if (authorId) {
    sql += ' AND author_id = ?';
    params.push(authorId);
  }
  const [r] = await pool.query(sql, params);
  return r.affectedRows;
}

async function submitVideo(id, authorId) {
  const [r] = await pool.query(
    `UPDATE videos
        SET status = 'pending_review', is_published = 0
      WHERE id = ? AND author_id = ?`,
    [id, authorId]
  );
  return r.affectedRows;
}

module.exports = {
  MATERIAL_SORT, VIDEO_SORT,
  listMaterials, getMaterial, createMaterial, updateMaterial, deleteMaterial, setMaterialStatus, ownSummary,
  listVideos, createVideo, updateVideo, deleteVideo, submitVideo,
};
