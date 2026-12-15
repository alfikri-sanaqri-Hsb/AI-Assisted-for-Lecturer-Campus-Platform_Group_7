/** SQL untuk tabel ptn_estimates (hasil estimasi PTN dari AI) */
const pool = require('../config/database');

const saveEstimate = async ({ userId, attemptId = null, output, provider, model }) => {
  if (attemptId) {
    const [result] = await pool.query(
      `INSERT INTO ptn_estimates (user_id, attempt_id, output_json, provider, model)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE output_json = VALUES(output_json), provider = VALUES(provider), model = VALUES(model)`,
      [userId, attemptId, JSON.stringify(output), provider, model]
    );
    if (result.insertId) return result.insertId;
    const existing = await getEstimateByAttempt(userId, attemptId);
    return existing ? existing.id : null;
  }
  const [result] = await pool.query(
    'INSERT INTO ptn_estimates (user_id, attempt_id, output_json, provider, model) VALUES (?, NULL, ?, ?, ?)',
    [userId, JSON.stringify(output), provider, model]
  );
  return result.insertId;
};

const getLatestEstimate = async (userId) => {
  const [rows] = await pool.query(
    'SELECT id, attempt_id, output_json, provider, model, created_at FROM ptn_estimates WHERE user_id = ? ORDER BY id DESC LIMIT 1',
    [userId]
  );
  return rows[0];
};

const getEstimateByAttempt = async (userId, attemptId) => {
  const [rows] = await pool.query(
    'SELECT id, attempt_id, output_json, provider, model, created_at FROM ptn_estimates WHERE user_id = ? AND attempt_id = ? LIMIT 1',
    [userId, attemptId]
  );
  return rows[0] || null;
};

module.exports = { saveEstimate, getLatestEstimate, getEstimateByAttempt };
