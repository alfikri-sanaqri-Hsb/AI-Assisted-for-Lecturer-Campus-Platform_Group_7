/**
 * PEMBACA BODY SOAL (dipakai admin dan mentor, supaya aturannya sama).
 * Memakai snake_case (mendukung options: [{key,text}] atau option_a..e).
 *
 * Jenis soal:
 *   multiple_choice : option_a..d wajib, option_e opsional, correct_option A-E wajib
 *   short_answer    : short_answers wajib (1-10 jawaban yang diterima), tanpa pilihan & kunci huruf
 */
const v = require('./validators');
const { sameText } = require('./grading');

const TYPE_ALIASES = {
  multiple_choice: 'multiple_choice', mcq: 'multiple_choice', pilihan_ganda: 'multiple_choice', abcd: 'multiple_choice',
  short_answer: 'short_answer', isian_singkat: 'short_answer', isian: 'short_answer',
};

function readType(body) {
  const raw = body.question_type || body.type || 'multiple_choice';
  const type = TYPE_ALIASES[String(raw).trim().toLowerCase()];
  if (!type) throw v.bad('question_type harus multiple_choice atau short_answer');
  return type;
}

function readShortAnswers(body) {
  let list = body.short_answers;
  if (typeof list === 'string') list = [list];
  if (!Array.isArray(list)) throw v.bad('short_answers wajib berupa daftar jawaban untuk soal isian singkat');
  const out = [];
  for (const item of list) {
    const s = v.str(item, 'short_answers', { max: 255 });
    if (s && !out.some((x) => sameText(x, s))) out.push(s);
  }
  if (out.length === 0) throw v.bad('short_answers minimal berisi 1 jawaban');
  if (out.length > 10) throw v.bad('short_answers maksimal 10 jawaban');
  return out;
}

function readOptions(body) {
  const options = body.options;
  if (Array.isArray(options)) {
    const byKey = {};
    for (const o of options) {
      if (o && o.key) byKey[String(o.key).toUpperCase()] = o.text;
    }
    return [byKey.A, byKey.B, byKey.C, byKey.D, byKey.E];
  }
  return [body.option_a, body.option_b, body.option_c, body.option_d, body.option_e];
}

function parseQuestionBody(body = {}) {
  const type = readType(body);
  const q = {
    question_type: type,
    tryout_id: (body.tryout_id === undefined || body.tryout_id === null || body.tryout_id === '')
      ? null : v.int(body.tryout_id, 'tryout_id', { min: 1 }),
    subtest_id: (body.subtest_id === undefined || body.subtest_id === null || body.subtest_id === '')
      ? null : v.int(body.subtest_id, 'subtest_id', { min: 1 }),
    subject: v.str(body.subject || body.topic || body.subtest, 'subject', { max: 100, required: true }),
    question_text: v.str(body.question_text, 'question_text', { max: 5000, required: true }),
    option_a: null, option_b: null, option_c: null, option_d: null, option_e: null,
    correct_option: null,
    short_answers: null,
    difficulty: v.oneOf(
      String(body.difficulty || 'sedang').toLowerCase(),
      'difficulty', ['mudah', 'sedang', 'sulit']
    ) || 'sedang',
    explanation: v.str(body.explanation, 'explanation', { max: 5000 }),
    image_url: v.url(body.image_url, 'image_url'),
    // nomor soal; 0 / kosong = otomatis (nomor berikutnya di tryout yang sama)
    sort_order: v.int(body.sort_order !== undefined ? body.sort_order : body.number, 'sort_order', { min: 0, max: 100000 }),
  };
  if (body.access_level !== undefined && body.access_level !== '') {
    q.is_premium = String(body.access_level).trim().toLowerCase() === 'premium' ? 1 : 0;
  } else if (body.is_premium !== undefined && body.is_premium !== null && body.is_premium !== '') {
    q.is_premium = v.bool(body.is_premium, 'is_premium', 0);
  }

  if (type === 'short_answer') {
    q.short_answers = readShortAnswers(body);
    return q;
  }

  const [a, b, c, d, e] = readOptions(body);
  q.option_a = v.str(a, 'option_a', { max: 5000, required: true });
  q.option_b = v.str(b, 'option_b', { max: 5000, required: true });
  q.option_c = v.str(c, 'option_c', { max: 5000, required: true });
  q.option_d = v.str(d, 'option_d', { max: 5000, required: true });
  q.option_e = v.str(e, 'option_e', { max: 5000 });
  q.correct_option = v.oneOf(
    String(body.correct_option || '').toUpperCase(),
    'correct_option', ['A', 'B', 'C', 'D', 'E'], { required: true }
  );
  if (q.correct_option === 'E' && !q.option_e) throw v.bad('option_e wajib diisi bila correct_option = E');
  return q;
}

module.exports = { parseQuestionBody };
