// Skor UTBK, opsi A (dibagi rata). Skala 0-1000.
// Nilai subtes = (benar / jumlah soal subtes) x 1000.
// Skor total    = rata-rata nilai semua subtes.
// Nanti (mode IRT) cukup mengganti fungsi ini; controller & tabel tidak berubah.

const SKOR_MAKSIMAL = 1000;

function bulatkan2(angka) {
  return Math.round(angka * 100) / 100;
}

// jawaban: [{ subtest_id, is_correct }] (is_correct 1/0 atau true/false)
function hitungSkor(jawaban) {
  const per = new Map();
  for (const j of jawaban) {
    if (j.subtest_id === null || j.subtest_id === undefined) continue;
    const id = Number(j.subtest_id);
    const cur = per.get(id) || { subtest_id: id, total_questions: 0, correct_count: 0 };
    cur.total_questions += 1;
    if (Number(j.is_correct) === 1) cur.correct_count += 1;
    per.set(id, cur);
  }

  const subtests = [...per.values()].map((s) => ({
    ...s,
    score: s.total_questions ? bulatkan2((s.correct_count / s.total_questions) * SKOR_MAKSIMAL) : 0,
  }));

  let total_score;
  if (subtests.length > 0) {
    const jumlah = subtests.reduce((acc, s) => acc + s.score, 0);
    total_score = bulatkan2(jumlah / subtests.length);
  } else {
    // Tryout tanpa subtes: hitung langsung dari semua soal
    const total = jawaban.length;
    const benar = jawaban.filter((j) => Number(j.is_correct) === 1).length;
    total_score = total ? bulatkan2((benar / total) * SKOR_MAKSIMAL) : 0;
  }

  return { subtests, total_score, skor_maksimal: SKOR_MAKSIMAL };
}

module.exports = { hitungSkor, SKOR_MAKSIMAL };
