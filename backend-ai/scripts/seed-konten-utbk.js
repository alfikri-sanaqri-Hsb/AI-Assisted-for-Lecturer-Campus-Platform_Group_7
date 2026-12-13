/**
 * SEED KONTEN UTBK: materi (16), video (2), flashcard, tryout simulasi 160 soal (7 subtes), dan bank soal latihan (16 bank x 10 soal).
 * Jalankan migrasi database/migrations/011_durasi_desimal_flashcard.sql DULU (di HeidiSQL) sebelum skrip ini.
 * HANYA MENAMBAH, tidak menghapus apa pun, dan aman dijalankan berulang (yang sudah ada dilewati).
 *
 * Cara pakai (dari folder backend-ai):
 *   node scripts/seed-konten-utbk.js        -> hanya menampilkan rencana, tidak menulis apa pun
 *   node scripts/seed-konten-utbk.js --ya   -> menulis ke database dari file .env (lokal ATAU Railway)
 *
 * Catatan:
 * - Pembuat konten (author_id) = akun admin pertama di tabel users. Pastikan ada akun admin.
 * - Posisi jawaban diacak (rotasi A-E) supaya kunci tidak selalu C. Kunci tetap benar.
 * - Bank soal disimpan di tabel questions dengan tryout_id NULL. Judul bank disimpan di kolom subject.
 */
const { materials, videos } = require('./data/materi-dan-video');
const tryoutParts = [
  require('./data/tryout-utbk-part1'),
  require('./data/tryout-utbk-part2'),
  require('./data/tryout-utbk-part3'),
];
const bankParts = [
  require('./data/bank-soal-part1'),
  require('./data/bank-soal-part2'),
  require('./data/bank-soal-part3'),
];
const flashcards = require('./data/flashcard');

const TRYOUT_TITLE = 'Tryout UTBK Simulasi #01 (160 Soal, 7 Subtes)';
const TRYOUT_DESC =
  'Simulasi UTBK-SNBT: 160 soal, 7 subtes, timer per subtes, total 195 menit. Soal latihan (bukan soal resmi UTBK).';
const TRYOUT_TOTAL_MINUTES = 195;
const TRYOUT_TOTAL_QUESTIONS = 160;
const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function rotate(opts, key, shift) {
  const out = new Array(5);
  for (let j = 0; j < 5; j++) out[(j + shift) % 5] = opts[j];
  const newKey = LETTERS[(LETTERS.indexOf(key) + shift) % 5];
  return { opts: out, key: newKey };
}

function buildRow(q, shift) {
  if (Array.isArray(q)) {
    const [text, a, b, c, d, e, key] = q;
    if (!LETTERS.includes(key)) throw new Error(`Kunci tidak valid: ${key} pada "${text}"`);
    const r = rotate([a, b, c, d, e], key, shift);
    return {
      question_type: 'multiple_choice',
      question_text: text,
      option_a: r.opts[0],
      option_b: r.opts[1],
      option_c: r.opts[2],
      option_d: r.opts[3],
      option_e: r.opts[4],
      correct_option: r.key,
      short_answers: null,
    };
  }
  return {
    question_type: 'short_answer',
    question_text: q.t,
    option_a: null,
    option_b: null,
    option_c: null,
    option_d: null,
    option_e: null,
    correct_option: null,
    short_answers: JSON.stringify(q.sa),
  };
}

async function one(pool, sql, params) {
  const [rows] = await pool.query(sql, params);
  return rows[0] || null;
}

async function insertQuestion(pool, row, base) {
  const data = { ...base, ...row };
  const cols = Object.keys(data);
  await pool.query(
    `INSERT INTO questions (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
    cols.map((c) => data[c])
  );
}

function checkTryoutShape(subtests) {
  const total = subtests.reduce((n, s) => n + s.questions.length, 0);
  const minutes = subtests.reduce((n, s) => n + s.duration_minutes, 0);
  if (total !== TRYOUT_TOTAL_QUESTIONS) throw new Error(`Jumlah soal tryout ${total}, seharusnya ${TRYOUT_TOTAL_QUESTIONS}`);
  if (minutes !== TRYOUT_TOTAL_MINUTES) throw new Error(`Total menit ${minutes}, seharusnya ${TRYOUT_TOTAL_MINUTES}`);
  subtests.forEach((s) => {
    if (s.questions.length === 0) throw new Error(`Subtes ${s.name} kosong`);
  });
}

async function seed(pool, log = console.log) {
  const admin = await one(pool, "SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1", []);
  if (!admin) throw new Error('Belum ada akun admin. Jadikan satu akun admin dulu (lihat database.sql bagian akhir).');
  const authorId = admin.id;

  const subtests = tryoutParts.flat();
  checkTryoutShape(subtests);

  log('Materi');
  for (const m of materials) {
    if (await one(pool, 'SELECT id FROM materials WHERE title = ?', [m.title])) {
      log(`  lewati: ${m.title}`);
      continue;
    }
    await pool.query(
      `INSERT INTO materials (subject, title, description, content, image_url, estimated_minutes, sort_order, status, is_published, author_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'published', 1, ?)`,
      [m.subject, m.title, m.description, m.content, m.image_url || null, m.estimated_minutes, m.sort_order, authorId]
    );
    log(`  dibuat: ${m.subject} / ${m.title}`);
  }

  log('Video');
  for (const v of videos) {
    if (await one(pool, 'SELECT id FROM videos WHERE url = ?', [v.url])) {
      log(`  lewati: ${v.url}`);
      continue;
    }
    await pool.query(
      'INSERT INTO videos (subject, title, url, duration_minutes, sort_order, is_published) VALUES (?, ?, ?, ?, ?, ?)',
      [v.subject, v.title, v.url, v.duration_minutes, v.sort_order, v.is_published]
    );
    log(`  dibuat: ${v.title}`);
  }

  log('Flashcard');
  for (const f of flashcards) {
    if (await one(pool, 'SELECT id FROM flashcards WHERE front = ? AND subject = ?', [f.front, f.subject])) continue;
    await pool.query(
      `INSERT INTO flashcards (subject, front, back, sort_order, is_published, status, author_id)
       VALUES (?, ?, ?, ?, 1, 'published', ?)`,
      [f.subject, f.front, f.back, f.sort_order, authorId]
    );
  }
  log(`  ${flashcards.length} flashcard dicek (yang belum ada ditambahkan)`);

  log('Tryout');
  if (await one(pool, 'SELECT id FROM tryouts WHERE title = ?', [TRYOUT_TITLE])) {
    log(`  lewati: ${TRYOUT_TITLE}`);
  } else {
    const [t] = await pool.query(
      `INSERT INTO tryouts (title, description, duration_minutes, is_published, status, author_id)
       VALUES (?, ?, ?, 1, 'published', ?)`,
      [TRYOUT_TITLE, TRYOUT_DESC, TRYOUT_TOTAL_MINUTES, authorId]
    );
    let qNo = 0;
    for (let si = 0; si < subtests.length; si++) {
      const st = subtests[si];
      const [s] = await pool.query(
        'INSERT INTO tryout_subtests (tryout_id, name, question_count, duration_minutes, sort_order) VALUES (?, ?, ?, ?, ?)',
        [t.insertId, st.name, st.questions.length, st.duration_minutes, si + 1]
      );
      for (let qi = 0; qi < st.questions.length; qi++) {
        qNo += 1;
        const row = buildRow(st.questions[qi], qNo % 5);
        await insertQuestion(pool, row, {
          tryout_id: t.insertId,
          subtest_id: s.insertId,
          subject: st.name,
          difficulty: 'sedang',
          status: 'published',
          author_id: authorId,
          sort_order: qi + 1,
        });
      }
      log(`  subtes ${si + 1}: ${st.name} (${st.questions.length} soal, ${st.duration_minutes} menit)`);
    }
    log(`  dibuat: ${TRYOUT_TITLE} (${qNo} soal, ${TRYOUT_TOTAL_MINUTES} menit)`);
  }

  log('Bank soal latihan');
  let banksMade = 0;
  for (const bank of bankParts.flat()) {
    if (await one(pool, 'SELECT id FROM questions WHERE tryout_id IS NULL AND subject = ? LIMIT 1', [bank.judul])) {
      log(`  lewati: ${bank.judul}`);
      continue;
    }
    if (bank.items.length < 10) throw new Error(`Bank "${bank.judul}" kurang dari 10 soal`);
    for (let i = 0; i < bank.items.length; i++) {
      const row = buildRow(bank.items[i], i % 5);
      await insertQuestion(pool, row, {
        tryout_id: null,
        subtest_id: null,
        subject: bank.judul,
        difficulty: 'sedang',
        status: 'published',
        author_id: authorId,
        sort_order: i + 1,
      });
    }
    banksMade += 1;
    log(`  dibuat: ${bank.judul} (${bank.items.length} soal)`);
  }
  log(`\nSelesai. Materi, video, tryout, dan ${banksMade} bank soal baru ditambahkan.`);
}

module.exports = { seed };

if (require.main === module) {
  require('dotenv').config();
  const pool = require('../src/config/database');
  const where = `${process.env.DB_HOST}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME}`;
  (async () => {
    if (!process.argv.includes('--ya')) {
      console.log(`Akan mengisi konten UTBK ke database: ${where}`);
      console.log(`Isi: ${materials.length} materi, ${videos.length} video, ${flashcards.length} flashcard, 1 tryout (160 soal), ${bankParts.flat().length} bank soal.`);
      console.log('Jalankan lagi dengan:  node scripts/seed-konten-utbk.js --ya');
      process.exit(0);
    }
    console.log(`Mengisi konten UTBK ke: ${where}\n`);
    await seed(pool);
    process.exit(0);
  })().catch((e) => {
    console.error('Gagal:', e.message);
    process.exit(1);
  });
}
