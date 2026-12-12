/**
 * HITUNGAN ESTIMASI PTN (tanpa AI, murni rumus)
 * Kategori ditentukan di sini oleh KODE, bukan oleh AI. AI hanya menulis penjelasan.
 * Dengan begitu angka dan kategori tidak bisa "dikarang" oleh AI.
 *
 * Skala: skor tryout di aplikasi 0-100 (persen benar) diubah ke skala UTBK dengan
 * rumus linear: 0% -> 400, 100% -> 800. Ini ESTIMASI konversi (bukan rumus resmi IRT UTBK).
 * Ubah konstanta di bawah kalau mau menyesuaikan.
 */

const SCALE_MIN = 400;
const SCALE_MAX = 800;
const MARGIN = 30; // konstanta lama (dipertahankan untuk kompatibilitas export)

const CATEGORIES = [
  'Berpeluang Lulus Tinggi',
  'Berpeluang Lulus',
  'Kurang Aman',
  'Tidak Lulus / Kurang Aman',
];

const round2 = (n) => Math.round(n * 100) / 100;

/** 0-100 persen -> skala UTBK (400-800) */
function toUtbkScale(percent) {
  const p = Math.min(100, Math.max(0, Number(percent)));
  return round2(SCALE_MIN + (p / 100) * (SCALE_MAX - SCALE_MIN));
}

/**
 * Klasifikasi deterministik berdasarkan selisih skor siswa terhadap rata-rata skor target (scoreAvg):
 * - Di atas rata-rata > 10 poin (diff > 10)                -> Berpeluang Lulus Tinggi
 * - Berdekatan ±10 poin (-10 <= diff <= 10)                -> Berpeluang Lulus
 * - Di bawah rata-rata 11..49 poin (-50 < diff < -10)      -> Kurang Aman
 * - Di bawah rata-rata >= 50 poin (diff <= -50)            -> Tidak Lulus / Kurang Aman
 */
function classify(userScore, scoreMin, scoreAvg) {
  const diff = round2(Number(userScore) - Number(scoreAvg));
  if (diff > 10) return 'Berpeluang Lulus Tinggi';
  if (diff >= -10) return 'Berpeluang Lulus';
  if (diff > -50) return 'Kurang Aman';
  return 'Tidak Lulus / Kurang Aman';
}

/** Jumlah laporan dibaca dari teks source, contoh "...3 laporan..." */
function parseReportCount(source) {
  const m = /(\d+)\s*laporan/i.exec(String(source || ''));
  return m ? Number(m[1]) : null;
}

/** Seberapa bisa dipercaya data prodi ini (makin banyak laporan makin baik) */
function dataConfidence(reportCount) {
  if (reportCount === null) return 'rendah';
  if (reportCount >= 5) return 'tinggi';
  if (reportCount >= 3) return 'sedang';
  return 'rendah';
}

/** Rata-rata maksimal 3 tryout terbaru (persen) */
function averageRecentPercent(attempts, take = 3) {
  const scores = attempts.slice(0, take).map((a) => Number(a.score)).filter((n) => Number.isFinite(n));
  if (scores.length === 0) return null;
  return { average: round2(scores.reduce((a, b) => a + b, 0) / scores.length), used: scores.length };
}

/** Satu target -> hasil hitungan lengkap */
function evaluateTarget(userScore, target) {
  const min = Number(target.score_min);
  const avg = Number(target.score_avg);
  const reports = parseReportCount(target.source);
  const category = classify(userScore, min, avg);
  return {
    program_id: target.program_id,
    university: target.university,
    program_name: target.program_name,
    year: target.year,
    score_min: min,
    score_avg: avg,
    your_score: userScore,
    gap_to_min: round2(userScore - min),
    gap_to_avg: round2(userScore - avg),
    category,
    status_label: category,
    data_confidence: dataConfidence(reports),
    report_count: reports,
  };
}

module.exports = {
  SCALE_MIN, SCALE_MAX, MARGIN, CATEGORIES,
  toUtbkScale, classify, parseReportCount, dataConfidence, averageRecentPercent, evaluateTarget,
};
