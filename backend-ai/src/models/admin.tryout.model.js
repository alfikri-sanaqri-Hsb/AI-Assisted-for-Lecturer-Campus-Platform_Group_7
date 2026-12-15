const pool = require('../config/database');

async function listTryouts() {
  const [rows] = await pool.query(
    `SELECT t.id, t.title, t.description, t.duration_minutes, t.is_published,
            COALESCE(t.is_premium, 0) AS is_premium,
            t.start_date, t.end_date, t.ranking_cutoff_at,
            t.status, t.review_note, t.author_id, t.withdrawal_requested, t.withdrawal_reason,
            t.created_at, t.updated_at,
            COALESCE(p.full_name, u.email, 'Admin') AS author_name,
            COUNT(q.id) AS question_count
     FROM tryouts t
     LEFT JOIN questions q ON q.tryout_id = t.id
     LEFT JOIN users u ON u.id = t.author_id
     LEFT JOIN user_profiles p ON p.user_id = u.id
     GROUP BY t.id
     ORDER BY t.id DESC`
  );
  return rows;
}

async function createTryout({ title, description, duration_minutes, is_published, is_premium, start_date, end_date, ranking_cutoff_at }) {
  const dur = Number(duration_minutes || 0);
  const [r] = await pool.query(
    'INSERT INTO tryouts (title, description, duration_minutes, is_published, is_premium, start_date, end_date, ranking_cutoff_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      title, description || null, Number.isFinite(dur) ? dur : 0,
      is_published ? 1 : 0, is_premium ? 1 : 0,
      start_date || null, end_date || null, ranking_cutoff_at || null,
    ]
  );
  return r.insertId;
}

async function updateTryout(id, { title, description, duration_minutes, is_published, is_premium, start_date, end_date, ranking_cutoff_at }) {
  const dur = Number(duration_minutes || 0);
  const safeDur = Number.isFinite(dur) ? dur : 0;
  const sets = ['title = ?', 'description = ?', 'duration_minutes = ?'];
  const params = [title, description || null, safeDur];
  if (is_published !== undefined) { sets.push('is_published = ?'); params.push(is_published ? 1 : 0); }
  if (is_premium !== undefined) { sets.push('is_premium = ?'); params.push(is_premium ? 1 : 0); }
  if (start_date !== undefined) { sets.push('start_date = ?'); params.push(start_date || null); }
  if (end_date !== undefined) { sets.push('end_date = ?'); params.push(end_date || null); }
  if (ranking_cutoff_at !== undefined) { sets.push('ranking_cutoff_at = ?'); params.push(ranking_cutoff_at || null); }
  params.push(id);
  const [r] = await pool.query(`UPDATE tryouts SET ${sets.join(', ')} WHERE id = ?`, params);
  return r.affectedRows;
}

async function deleteTryout(id) {
  const [r] = await pool.query('DELETE FROM tryouts WHERE id = ?', [id]);
  return r.affectedRows;
}

async function listQuestions(tryoutId) {
  const [rows] = await pool.query(
    `SELECT id, subject, question_text, option_a, option_b, option_c, option_d,
            correct_option, sort_order FROM questions
     WHERE tryout_id = ? ORDER BY sort_order, id`,
    [tryoutId]
  );
  return rows;
}

async function createQuestion(tryoutId, q) {
  const [r] = await pool.query(
    `INSERT INTO questions (tryout_id, subject, question_text, option_a, option_b,
       option_c, option_d, correct_option, sort_order, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
    [tryoutId, q.subject, q.question_text, q.option_a, q.option_b,
     q.option_c, q.option_d, q.correct_option, q.sort_order || 0]
  );
  return r.insertId;
}

async function updateQuestion(id, q) {
  const [r] = await pool.query(
    `UPDATE questions SET subject = ?, question_text = ?, option_a = ?, option_b = ?,
       option_c = ?, option_d = ?, correct_option = ?, sort_order = ? WHERE id = ?`,
    [q.subject, q.question_text, q.option_a, q.option_b, q.option_c,
     q.option_d, q.correct_option, q.sort_order || 0, id]
  );
  return r.affectedRows;
}

async function deleteQuestion(id) {
  const [r] = await pool.query('DELETE FROM questions WHERE id = ?', [id]);
  return r.affectedRows;
}

module.exports = {
  listTryouts, createTryout, updateTryout, deleteTryout,
  listQuestions, createQuestion, updateQuestion, deleteQuestion,
};
