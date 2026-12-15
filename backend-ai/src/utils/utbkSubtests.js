/**
 * MAPPING RESMI 7 SUBTES UTBK-SNBT
 * Memastikan setiap soal & rincian subtes di response tryout punya
 * subtest_id (1..7) dan subtest_name yang konsisten untuk frontend Mobile & Web.
 */

const OFFICIAL_SUBTESTS = [
  { id: 1, name: 'Penalaran Umum', aliases: ['penalaran umum', 'pu'] },
  { id: 2, name: 'Pengetahuan dan Pemahaman Umum', aliases: ['pengetahuan dan pemahaman umum', 'pengetahuan & pemahaman umum', 'ppu'] },
  { id: 3, name: 'Pemahaman Bacaan dan Menulis', aliases: ['pemahaman bacaan dan menulis', 'pemahaman bacaan & menulis', 'pbm'] },
  { id: 4, name: 'Pengetahuan Kuantitatif', aliases: ['pengetahuan kuantitatif', 'pk'] },
  { id: 5, name: 'Literasi Bahasa Indonesia', aliases: ['literasi bahasa indonesia', 'literasi dalam bahasa indonesia', 'lbi'] },
  { id: 6, name: 'Literasi Bahasa Inggris', aliases: ['literasi bahasa inggris', 'literasi dalam bahasa inggris', 'lbe'] },
  { id: 7, name: 'Penalaran Matematika', aliases: ['penalaran matematika', 'pm'] },
];

const BY_KEY = new Map();
for (const st of OFFICIAL_SUBTESTS) {
  BY_KEY.set(st.name.toLowerCase(), st);
  for (const alias of st.aliases) {
    BY_KEY.set(alias.toLowerCase(), st);
  }
}

function normalizeKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function matchOfficialSubtest(nameOrSubject) {
  const key = normalizeKey(nameOrSubject);
  if (!key) return null;
  if (BY_KEY.has(key)) return BY_KEY.get(key);
  for (const st of OFFICIAL_SUBTESTS) {
    if (key.includes(st.name.toLowerCase())) return st;
    for (const alias of st.aliases) {
      if (alias.length > 3 && key.includes(alias)) return st;
    }
  }
  return null;
}

/**
 * Mengembalikan { subtest_id, subtest_name, raw_subtest_id } yang konsisten.
 * Jika cocok dengan salah satu dari 7 subtes UTBK resmi, subtest_id dipetakan ke 1..7
 * dan subtest_name ke nama resmi. Jika subtes non-UTBK, tetap memakai ID & nama aslinya.
 */
function resolveSubtestMeta({ subtestId, subtestName, subject } = {}) {
  const rawId = subtestId === null || subtestId === undefined ? null : Number(subtestId);
  const official = matchOfficialSubtest(subtestName) || matchOfficialSubtest(subject);
  if (official) {
    return {
      subtest_id: official.id,
      subtest_name: official.name,
      raw_subtest_id: rawId,
    };
  }
  const fallbackName = (subtestName && String(subtestName).trim())
    || (subject && String(subject).trim())
    || null;
  return {
    subtest_id: rawId,
    subtest_name: fallbackName,
    raw_subtest_id: rawId,
  };
}

function normalizeSubjectName(raw) {
  const s = String(raw || '').trim();
  if (!s) return s;
  const official = matchOfficialSubtest(s);
  return official ? official.name : s;
}

module.exports = { OFFICIAL_SUBTESTS, matchOfficialSubtest, resolveSubtestMeta, normalizeSubjectName };
