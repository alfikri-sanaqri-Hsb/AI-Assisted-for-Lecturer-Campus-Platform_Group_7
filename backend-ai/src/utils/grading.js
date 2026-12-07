/**
 * PENILAIAN JAWABAN SOAL (dipakai Latihan Soal dan Tryout).
 *  - pilihan ganda : huruf jawaban siswa dibandingkan dengan correct_option
 *  - isian singkat : teks siswa dibandingkan dengan daftar short_answers
 *                    (abaikan huruf besar/kecil dan spasi berlebih; angka dibandingkan
 *                     sebagai angka, jadi "12", "12,0" dan "12.0" dianggap sama)
 * Tidak ada AI di sini, hanya pencocokan teks.
 */
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const TYPES = ['multiple_choice', 'short_answer'];
const MAX_ANSWER_LENGTH = 255;

function normalizeText(s) {
  return String(s === undefined || s === null ? '' : s).normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
}

function asNumber(s) {
  const t = String(s).replace(/\s/g, '').replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

function sameText(a, b) {
  const x = normalizeText(a);
  const y = normalizeText(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const nx = asNumber(x);
  const ny = asNumber(y);
  return nx !== null && ny !== null && nx === ny;
}

// Kolom JSON dari MySQL bisa berupa array, string JSON, atau null
function parseShortAnswers(raw) {
  if (raw === null || raw === undefined || raw === '') return [];
  let value = raw;
  if (typeof raw === 'string') {
    try { value = JSON.parse(raw); } catch { return []; }
  }
  if (!Array.isArray(value)) return [];
  return value.map((x) => String(x)).filter((x) => x.trim() !== '');
}

// Bersihkan jawaban dari klien: huruf A-E atau null, teks maksimal 255 karakter atau null
function cleanAnswer(a = {}) {
  const letter = a.selected_option ? String(a.selected_option).trim().toUpperCase() : null;
  const text = a.answer_text === undefined || a.answer_text === null ? '' : String(a.answer_text).trim();
  return {
    selected_option: letter && LETTERS.includes(letter) ? letter : null,
    answer_text: text === '' ? null : text.slice(0, MAX_ANSWER_LENGTH),
  };
}

/**
 * question: { question_type, correct_option, short_answers }
 * answer  : { selected_option, answer_text } (boleh belum dibersihkan)
 * Mengembalikan { selected_option, answer_text, is_correct } siap disimpan.
 */
function gradeAnswer(question, answer) {
  const a = cleanAnswer(answer);
  if (question.question_type === 'short_answer') {
    const accepted = parseShortAnswers(question.short_answers);
    const ok = a.answer_text !== null && accepted.some((k) => sameText(a.answer_text, k));
    return { selected_option: null, answer_text: a.answer_text, is_correct: ok ? 1 : 0 };
  }
  const ok = a.selected_option !== null && a.selected_option === question.correct_option;
  return { selected_option: a.selected_option, answer_text: null, is_correct: ok ? 1 : 0 };
}

module.exports = { LETTERS, TYPES, normalizeText, sameText, parseShortAnswers, cleanAnswer, gradeAnswer };
