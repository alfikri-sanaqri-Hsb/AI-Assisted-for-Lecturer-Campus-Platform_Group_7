/**
 * DATA DEMO (untuk presentasi) — hanya MENAMBAH, tidak menghapus apa pun, dan aman dijalankan berulang
 * (yang sudah ada dilewati).
 *
 * Cara pakai (dari folder backend-ai):
 *   node scripts/seed-demo.js --ya
 * Skrip memakai database dari file .env (lokal ATAU Railway). Tanpa "--ya" hanya menampilkan
 * database mana yang akan diisi.
 *
 * Isi: 1 mentor (semua izin menyala), 2 siswa, 2 materi terbit, 1 tryout terbit dengan 2 subtes
 * (timer sendiri-sendiri) berisi 8 soal terbit, 1 jadwal simulasi tryout besok.
 * Password semua akun demo: Demo12345  (GANTI atau hapus akun demo setelah presentasi).
 */
const DEMO_PASSWORD = 'Demo12345';
const ALL_PERMISSIONS = JSON.stringify({ canCreateMaterials: true, canCreateQuestions: true, canCreateTryouts: true, canDirectPublish: false });

const MATERIALS = [
  { subject: 'Matematika', title: 'Demo: Persamaan Linear Satu Variabel', description: 'Konsep dasar PLSV dan cara menyelesaikannya.',
    content: 'Persamaan linear satu variabel adalah persamaan yang pangkat tertinggi variabelnya 1.\n\nContoh: 2x + 3 = 11\nLangkah: kurangi kedua ruas dengan 3 -> 2x = 8, lalu bagi dengan 2 -> x = 4.', estimated_minutes: 10 },
  { subject: 'Penalaran Umum', title: 'Demo: Pola Bilangan', description: 'Mengenali pola barisan bilangan.',
    content: 'Pola bilangan adalah aturan yang menghubungkan satu bilangan dengan bilangan berikutnya.\n\nContoh: 2, 4, 6, 8, ... (ditambah 2 setiap langkah) sehingga bilangan berikutnya 10.', estimated_minutes: 8 },
];

const TRYOUT = {
  title: 'Demo: Tryout UTBK Mini',
  description: 'Tryout contoh dengan dua subtes. Tiap subtes punya waktu sendiri.',
  subtests: [
    { name: 'Penalaran Umum', duration_minutes: 10, subject: 'Penalaran Umum', questions: [
      { text: 'Lanjutkan pola: 2, 4, 6, 8, ...', opts: ['9', '10', '12', '14'], key: 'B' },
      { text: 'Semua kucing adalah hewan. Tom adalah kucing. Maka...', opts: ['Tom bukan hewan', 'Tom adalah hewan', 'Tom adalah anjing', 'Tidak dapat disimpulkan'], key: 'B' },
      { text: 'Bilangan berikutnya: 1, 3, 9, 27, ...', opts: ['54', '81', '36', '45'], key: 'B' },
      { text: 'Pola: 5, 10, 15, ... Bilangan ke-5 adalah? (tulis angkanya)', short: ['25'] },
    ] },
    { name: 'Matematika', duration_minutes: 15, subject: 'Matematika', questions: [
      { text: 'Jika 2x + 3 = 11, maka x = ...', opts: ['3', '4', '5', '6'], key: 'B' },
      { text: 'Hasil dari 12 x 5 adalah...', opts: ['50', '55', '60', '65'], key: 'C' },
      { text: 'Luas persegi dengan sisi 7 adalah...', opts: ['14', '28', '42', '49'], key: 'D' },
      { text: 'Berapakah 6 + 6? (tulis angkanya)', short: ['12', 'dua belas'] },
    ] },
  ],
};

async function one(pool, sql, params) {
  const [rows] = await pool.query(sql, params);
  return rows[0] || null;
}

async function ensureUser(pool, hash, log, { email, role, fullName, extra }) {
  const found = await one(pool, 'SELECT id FROM users WHERE email = ?', [email]);
  if (found) { log(`  lewati akun (sudah ada): ${email}`); return { id: found.id, created: false }; }
  const [u] = await pool.query("INSERT INTO users (email, password_hash, role, status) VALUES (?, ?, ?, 'active')", [email, hash, role]);
  await pool.query('INSERT INTO user_profiles (user_id, full_name, university, major) VALUES (?, ?, ?, ?)',
    [u.insertId, fullName, (extra && extra.university) || null, (extra && extra.major) || null]);
  log(`  akun dibuat: ${email} (${role})`);
  return { id: u.insertId, created: true };
}

async function seed(pool, hashPassword, log = console.log) {
  const hash = await hashPassword(DEMO_PASSWORD);

  log('Akun');
  const mentor = await ensureUser(pool, hash, log, { email: 'mentor.demo@sahabat.id', role: 'mentor', fullName: 'Kak Rina (Mentor Demo)', extra: { university: 'Universitas Brawijaya', major: 'Pendidikan Matematika' } });
  await ensureUser(pool, hash, log, { email: 'siswa.demo1@sahabat.id', role: 'student', fullName: 'Siswa Demo Satu' });
  await ensureUser(pool, hash, log, { email: 'siswa.demo2@sahabat.id', role: 'student', fullName: 'Siswa Demo Dua' });
  if (!(await one(pool, 'SELECT id FROM mentors WHERE user_id = ?', [mentor.id]))) {
    await pool.query(
      `INSERT INTO mentors (user_id, name, university, major, subjects, bio, is_active, status, permissions)
       VALUES (?, 'Kak Rina (Mentor Demo)', 'Universitas Brawijaya', 'Pendidikan Matematika', 'Matematika, Penalaran Umum', 'Mentor demo.', 1, 'Aktif', ?)`,
      [mentor.id, ALL_PERMISSIONS]
    );
    log('  profil mentor dibuat (semua izin menyala)');
  }

  log('Materi');
  for (const m of MATERIALS) {
    if (await one(pool, 'SELECT id FROM materials WHERE title = ?', [m.title])) { log(`  lewati: ${m.title}`); continue; }
    await pool.query(
      `INSERT INTO materials (subject, title, description, content, estimated_minutes, sort_order, status, is_published, author_id)
       VALUES (?, ?, ?, ?, ?, 0, 'published', 1, ?)`,
      [m.subject, m.title, m.description, m.content, m.estimated_minutes, mentor.id]
    );
    log(`  dibuat: ${m.title}`);
  }

  log('Tryout');
  if (await one(pool, 'SELECT id FROM tryouts WHERE title = ?', [TRYOUT.title])) {
    log(`  lewati: ${TRYOUT.title}`);
  } else {
    const total = TRYOUT.subtests.reduce((n, s) => n + s.duration_minutes, 0);
    const [t] = await pool.query(
      "INSERT INTO tryouts (title, description, duration_minutes, is_published, status, author_id) VALUES (?, ?, ?, 1, 'published', ?)",
      [TRYOUT.title, TRYOUT.description, total, mentor.id]
    );
    let order = 0;
    for (const st of TRYOUT.subtests) {
      order += 1;
      const [s] = await pool.query(
        'INSERT INTO tryout_subtests (tryout_id, name, question_count, duration_minutes, sort_order) VALUES (?, ?, ?, ?, ?)',
        [t.insertId, st.name, st.questions.length, st.duration_minutes, order]
      );
      let no = 0;
      for (const q of st.questions) {
        no += 1;
        const isShort = Boolean(q.short);
        await pool.query(
          `INSERT INTO questions (tryout_id, subtest_id, subject, question_type, question_text, option_a, option_b, option_c, option_d,
             correct_option, short_answers, difficulty, sort_order, status, author_id)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sedang', ?, 'published', ?)`,
          [t.insertId, s.insertId, st.subject, isShort ? 'short_answer' : 'multiple_choice', q.text,
            isShort ? null : q.opts[0], isShort ? null : q.opts[1], isShort ? null : q.opts[2], isShort ? null : q.opts[3],
            isShort ? null : q.key, isShort ? JSON.stringify(q.short) : null, no, mentor.id]
        );
      }
    }
    log(`  dibuat: ${TRYOUT.title} (2 subtes, 8 soal terbit)`);
  }

  log('Jadwal');
  const title = 'Demo: Simulasi Tryout UTBK Mini';
  if (await one(pool, 'SELECT id FROM schedules WHERE title = ?', [title])) {
    log(`  lewati: ${title}`);
  } else {
    await pool.query(
      `INSERT INTO schedules (type, title, starts_at, ends_at, platform, status, student_ids, managed_by_admin, is_active)
       VALUES ('Simulasi Tryout', ?, DATE_ADD(NOW(), INTERVAL 1 DAY), DATE_ADD(NOW(), INTERVAL 25 HOUR), 'Aplikasi Internal', 'Terjadwal', '[]', 1, 1)`,
      [title]
    );
    log(`  dibuat: ${title} (besok)`);
  }
  log(`\nSelesai. Password akun demo: ${DEMO_PASSWORD}`);
}

module.exports = { seed, DEMO_PASSWORD };

if (require.main === module) {
  require('dotenv').config();
  const pool = require('../src/config/database');
  const { hashPassword } = require('../src/utils/password');
  const where = `${process.env.DB_HOST}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME}`;
  (async () => {
    if (!process.argv.includes('--ya')) {
      console.log(`Akan mengisi data demo ke database: ${where}\nJalankan lagi dengan:  node scripts/seed-demo.js --ya`);
      process.exit(0);
    }
    console.log(`Mengisi data demo ke: ${where}\n`);
    await seed(pool, hashPassword);
    process.exit(0);
  })().catch((e) => { console.error('Gagal:', e.message); process.exit(1); });
}
