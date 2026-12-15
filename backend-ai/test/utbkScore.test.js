const test = require('node:test');
const assert = require('node:assert/strict');
const { hitungSkor } = require('../src/utils/utbkScore');

test('skor per subtes = benar / jumlah soal x 1000', () => {
  const r = hitungSkor([
    { subtest_id: 1, is_correct: 1 }, { subtest_id: 1, is_correct: 0 }, { subtest_id: 1, is_correct: 1 },
    { subtest_id: 2, is_correct: 1 }, { subtest_id: 2, is_correct: 1 }, { subtest_id: 2, is_correct: 1 },
    { subtest_id: 2, is_correct: 0 },
  ]);
  assert.deepEqual(r.subtests.map((s) => [s.subtest_id, s.total_questions, s.correct_count, s.score]), [[1, 3, 2, 666.67], [2, 4, 3, 750]]);
});

test('skor total = rata-rata nilai subtes, bukan rata-rata seluruh soal', () => {
  const r = hitungSkor([
    { subtest_id: 1, is_correct: 1 }, // subtes 1: 1/1 = 1000
    { subtest_id: 2, is_correct: 0 }, { subtest_id: 2, is_correct: 0 }, { subtest_id: 2, is_correct: 0 }, // subtes 2: 0
  ]);
  assert.equal(r.total_score, 500);
});

test('skor maksimal 1000 bila semua benar', () => {
  const r = hitungSkor([{ subtest_id: 1, is_correct: 1 }, { subtest_id: 2, is_correct: true }]);
  assert.equal(r.total_score, 1000);
  assert.equal(r.skor_maksimal, 1000);
});

test('tryout tanpa subtes: skor langsung dari semua soal', () => {
  const r = hitungSkor([{ subtest_id: null, is_correct: 1 }, { subtest_id: null, is_correct: 0 }]);
  assert.deepEqual(r.subtests, []);
  assert.equal(r.total_score, 500);
});

test('tidak ada jawaban: skor 0', () => {
  assert.equal(hitungSkor([]).total_score, 0);
});
