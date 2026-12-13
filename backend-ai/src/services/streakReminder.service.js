/**
 * PENGINGAT STREAK BELAJAR (FCM)
 * Mengirim notifikasi peringatan ke siswa yang punya streak aktif dari kemarin
 * tetapi belum menyelesaikan progres hari ini, pada 3 jendela waktu sebelum
 * pergantian hari (00:00 WIB):
 *   - 6h : mulai 18:00 WIB (6 jam sebelum ganti hari)
 *   - 3h : mulai 21:00 WIB (3 jam sebelum ganti hari)
 *   - 1h : mulai 23:00 WIB (1 jam sebelum ganti hari)
 *
 * Anti-duplikat: tiap (user_id, tanggal_wib, window_key) diklaim dulu lewat
 * tabel streak_reminder_logs (INSERT IGNORE).
 */
const pool = require('../config/database');
const device = require('../models/device.model');
const progressModel = require('../models/progress.model');
const notifier = require('./notification.service');
const { toWibDate, addDays, getWibClock, calculateStreak } = require('../utils/streak');

const WINDOWS = {
  '6h': {
    hoursLeft: 6,
    title: (days) => `Jaga streak ${days} harimu hari ini!`,
    body: (days) => `Sisa 6 jam sebelum ganti hari. Selesaikan 1 materi, video, atau latihan agar streak ${days} harimu tetap aman!`,
  },
  '3h': {
    hoursLeft: 3,
    title: (days) => `Streak ${days} harimu terancam putus!`,
    body: (days) => `Tinggal 3 jam lagi sebelum tengah malam WIB. Yuk kerjakan 1 progres belajar sekarang!`,
  },
  '1h': {
    hoursLeft: 1,
    title: (days) => `Peringatan terakhir! 1 jam lagi streak hangus`,
    body: (days) => `Kurang dari 1 jam sebelum ganti hari! Selesaikan 1 aktivitas belajar sekarang agar streak ${days} harimu tidak putus.`,
  },
};

// Menentukan jendela peringatan aktif berdasarkan jam WIB (0..23)
function getReminderWindow(now = new Date()) {
  const { hour } = getWibClock(now);
  if (hour >= 23) return '1h';
  if (hour >= 21) return '3h';
  if (hour >= 18) return '6h';
  return null;
}

async function runOnce(now = new Date(), deps = {}) {
  const fcm = deps.notifier || notifier;
  const db = deps.pool || pool;
  const dev = deps.device || device;
  const prog = deps.progressModel || progressModel;

  if (!fcm.isConfigured()) return { skipped: 'FCM belum dikonfigurasi', sent: 0 };

  const windowKey = getReminderWindow(now);
  if (!windowKey) return { skipped: 'Di luar jam pengingat streak (18:00-23:59 WIB)', sent: 0 };

  const today = toWibDate(now);
  const yesterday = addDays(today, -1);
  const copy = WINDOWS[windowKey];

  // Cari siswa aktif yang punya aktivitas kemarin, belum punya aktivitas hari ini,
  // punya token FCM, dan belum dikirimi pengingat untuk (today, windowKey)
  const [candidates] = await db.query(
    `SELECT DISTINCT u.id AS user_id
       FROM users u
       JOIN device_tokens d ON d.user_id = u.id
       JOIN user_activity_days y ON y.user_id = u.id AND y.activity_date = ?
       LEFT JOIN user_activity_days t ON t.user_id = u.id AND t.activity_date = ?
       LEFT JOIN user_notification_settings s ON s.user_id = u.id
       LEFT JOIN streak_reminder_logs l
              ON l.user_id = u.id AND l.reminder_date = ? AND l.window_key = ?
      WHERE u.role = 'student' AND u.status = 'active'
        AND t.user_id IS NULL
        AND l.user_id IS NULL
        AND COALESCE(s.reminder, 1) = 1`,
    [yesterday, today, today, windowKey]
  );

  let totalSent = 0;
  for (const row of candidates) {
    const userId = Number(row.user_id);
    // Klaim dulu agar tidak terkirim ganda jika ada dua instance
    // eslint-disable-next-line no-await-in-loop
    const [claim] = await db.query(
      'INSERT IGNORE INTO streak_reminder_logs (user_id, reminder_date, window_key) VALUES (?, ?, ?)',
      [userId, today, windowKey]
    );
    if (!claim.affectedRows) continue;

    // eslint-disable-next-line no-await-in-loop
    const dates = await prog.getActivityDates(userId);
    const streakDays = calculateStreak(dates, today);
    if (streakDays <= 0) continue;

    // eslint-disable-next-line no-await-in-loop
    const tokens = await dev.getTokensForUser(userId);
    if (!tokens.length) continue;

    // eslint-disable-next-line no-await-in-loop
    const result = await fcm.sendMany(tokens, {
      title: copy.title(streakDays),
      body: copy.body(streakDays),
      data: {
        type: 'streak_reminder',
        window: windowKey,
        hours_left: String(copy.hoursLeft),
        streak_days: String(streakDays),
      },
    });
    // eslint-disable-next-line no-await-in-loop
    await dev.removeTokens(result.invalid || []);
    totalSent += result.sent || 0;
  }

  return { window: windowKey, candidates: candidates.length, sent: totalSent };
}

module.exports = { WINDOWS, getReminderWindow, runOnce };
