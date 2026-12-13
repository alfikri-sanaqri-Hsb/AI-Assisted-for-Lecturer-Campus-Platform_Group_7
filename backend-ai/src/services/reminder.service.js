/**
 * PENGINGAT JADWAL
 * Tiap menit mengecek jadwal (tryout / kelas live) yang mulai dalam REMINDER_LEAD_MINUTES ke depan,
 * lalu mengirim notifikasi ke siswa yang pengaturannya mengizinkan.
 *
 * PENTING: aktifkan hanya di SATU backend (yang di-deploy). Isi REMINDER_JOB=on di .env backend itu saja.
 * Database dipakai bersama, jadi kalau teman ikut menyalakan, pengingat tetap terkirim sekali
 * (ditandai di tabel schedule_reminders), tetapi bisa "dimenangkan" backend yang belum punya kunci FCM.
 */
const pool = require('../config/database');
const device = require('../models/device.model');
const notifier = require('./notification.service');
const streakReminder = require('./streakReminder.service');
const { toWibDateTime } = require('../utils/wibTime');

const LEAD_MINUTES = Number(process.env.REMINDER_LEAD_MINUTES) || 30;
const CHECK_SECONDS = Number(process.env.REMINDER_CHECK_SECONDS) || 60;

const TRYOUT = { category: 'reminder', title: 'Tryout segera dimulai' };
const LIVE = { category: 'online_class', title: 'Kelas live segera dimulai' };
// Kolom schedules.type berisi nilai lama ('tryout', 'live_mentoring') ATAU label dari web admin.
// 'Briefing Mentor' sengaja tidak ada: itu rapat internal mentor, bukan untuk siswa.
const COPY = {
  tryout: TRYOUT,
  'Simulasi Tryout': TRYOUT,
  live_mentoring: LIVE,
  'Sesi Mentoring': LIVE,
  'Kelas Akademik': LIVE,
};

async function runOnce(now = new Date()) {
  if (!notifier.isConfigured()) return { skipped: 'FCM belum dikonfigurasi', sent: 0 };

  const from = toWibDateTime(now);
  const to = toWibDateTime(new Date(now.getTime() + LEAD_MINUTES * 60000));
  const [due] = await pool.query(
    `SELECT id, type, title, DATE_FORMAT(starts_at, '%H:%i') AS clock
       FROM schedules
      WHERE is_active = 1 AND starts_at > ? AND starts_at <= ?
        AND (status IS NULL OR status NOT IN ('Dibatalkan', 'Selesai'))
        AND id NOT IN (SELECT schedule_id FROM schedule_reminders)`,
    [from, to]
  );

  let total = 0;
  for (const s of due) {
    const copy = COPY[s.type];
    if (!copy) continue;
    // "Klaim" dulu: kalau baris sudah ada (backend lain menang), lewati
    // eslint-disable-next-line no-await-in-loop
    const [claim] = await pool.query('INSERT IGNORE INTO schedule_reminders (schedule_id) VALUES (?)', [s.id]);
    if (!claim.affectedRows) continue;

    // eslint-disable-next-line no-await-in-loop
    const tokens = await device.getTokensForAudience(copy.category);
    // eslint-disable-next-line no-await-in-loop
    const result = await notifier.sendMany(tokens, {
      title: copy.title,
      body: `${s.title} dimulai pukul ${s.clock} WIB.`,
      data: { type: 'schedule_reminder', schedule_id: s.id, schedule_type: s.type },
    });
    // eslint-disable-next-line no-await-in-loop
    await device.removeTokens(result.invalid);
    // eslint-disable-next-line no-await-in-loop
    await pool.query('UPDATE schedule_reminders SET recipients = ? WHERE schedule_id = ?', [result.sent, s.id]);
    total += result.sent;
  }
  return { due: due.length, sent: total };
}

function start() {
  if (process.env.REMINDER_JOB !== 'on') {
    console.log('ℹ️  Pengingat jadwal nonaktif (isi REMINDER_JOB=on di .env untuk menyalakan)');
    return null;
  }
  if (!notifier.isConfigured()) {
    console.warn('⚠️  REMINDER_JOB=on tetapi FCM_PROJECT_ID / FCM_CLIENT_EMAIL / FCM_PRIVATE_KEY belum diisi. Pengingat tidak dijalankan.');
    return null;
  }
  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const r = await runOnce();
      if (r.sent) console.log(`🔔 Pengingat jadwal terkirim ke ${r.sent} perangkat`);
      const sr = await streakReminder.runOnce();
      if (sr.sent) console.log(`🔥 Pengingat streak (${sr.window}) terkirim ke ${sr.sent} perangkat`);
    } catch (e) {
      console.error('❌ Pengingat jadwal gagal:', e.message);
    } finally {
      running = false;
    }
  }, CHECK_SECONDS * 1000);
  timer.unref();
  console.log(`🔔 Pengingat jadwal aktif (${LEAD_MINUTES} menit sebelum mulai, cek tiap ${CHECK_SECONDS} detik)`);
  return timer;
}

module.exports = { runOnce, start };
