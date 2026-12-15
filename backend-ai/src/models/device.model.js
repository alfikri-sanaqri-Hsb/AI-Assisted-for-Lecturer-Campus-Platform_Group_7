/**
 * MODEL TOKEN PERANGKAT (notifikasi)
 * Aturan pemilihan penerima mengikuti pengaturan notifikasi siswa (tabel user_notification_settings):
 *   jadwal tryout          -> kolom "reminder"     (bawaan: mati)
 *   jadwal kelas live      -> kolom "online_class" (bawaan: hidup)
 * Siswa yang belum pernah membuka pengaturan memakai nilai bawaan di atas.
 */
const pool = require('../config/database');

const AUDIENCE = {
  info: { column: 'info', defaultOn: 1 },
  reminder: { column: 'reminder', defaultOn: 0 },
  promo: { column: 'promo', defaultOn: 1 },
  online_class: { column: 'online_class', defaultOn: 1 },
};

// Token yang sama dipakai akun lain (ganti akun di HP yang sama) -> pindah ke akun yang login sekarang
async function registerToken(userId, token, platform) {
  await pool.query(
    `INSERT INTO device_tokens (user_id, token, platform) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE user_id = ?, platform = ?, updated_at = CURRENT_TIMESTAMP`,
    [userId, token, platform, userId, platform]
  );
}

async function removeToken(userId, token) {
  const [r] = await pool.query('DELETE FROM device_tokens WHERE user_id = ? AND token = ?', [userId, token]);
  return r.affectedRows;
}

async function removeTokens(tokens) {
  if (!tokens.length) return 0;
  const [r] = await pool.query('DELETE FROM device_tokens WHERE token IN (?)', [tokens]);
  return r.affectedRows;
}

async function getTokensForUser(userId) {
  const [rows] = await pool.query('SELECT token FROM device_tokens WHERE user_id = ?', [userId]);
  return rows.map((r) => r.token);
}

async function getTokensForAudience(category) {
  const a = AUDIENCE[category];
  if (!a) throw new Error(`Kategori notifikasi tidak dikenal: ${category}`);
  // a.column dan a.defaultOn berasal dari tabel tetap di atas (bukan input pengguna)
  const [rows] = await pool.query(
    `SELECT d.token
       FROM device_tokens d
       JOIN users u ON u.id = d.user_id AND u.role = 'student' AND u.status = 'active'
       LEFT JOIN user_notification_settings s ON s.user_id = u.id
      WHERE COALESCE(s.${a.column}, ${a.defaultOn}) = 1`
  );
  return rows.map((r) => r.token);
}

module.exports = { AUDIENCE, registerToken, removeToken, removeTokens, getTokensForUser, getTokensForAudience };
