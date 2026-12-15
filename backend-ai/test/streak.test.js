const Module = require('module');
const originalLoad = Module._load;
Module._load = function (request, ...rest) {
  if (request.endsWith('config/database')) {
    return { query: async () => [[]], getConnection: async () => ({}) };
  }
  return originalLoad.call(this, request, ...rest);
};

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateStreak, analyzeStreak } = require('../src/utils/streak');
const { getReminderWindow, runOnce } = require('../src/services/streakReminder.service');

// Helper buat Date pada jam WIB tertentu (UTC+7 -> dikurangi 7 jam)
const wib = (dateStr, hhmm) => new Date(`${dateStr}T${hhmm}:00+07:00`);

test('streak: safe bila hari ini aktif, at_risk bila terakhir kemarin', () => {
  const safe = analyzeStreak(['2026-12-11', '2026-12-12', '2026-12-13'], { now: wib('2026-12-13', '15:00') });
  assert.equal(safe.status, 'safe');
  assert.equal(safe.streak_days, 3);
  assert.equal(safe.is_active_today, true);
  assert.equal(safe.can_restore, false);

  const atRisk = analyzeStreak(['2026-12-11', '2026-12-12'], { now: wib('2026-12-13', '21:00') });
  assert.equal(atRisk.status, 'at_risk');
  assert.equal(atRisk.streak_days, 2);
  assert.equal(atRisk.is_active_today, false);
  assert.equal(atRisk.can_restore, false);
  assert.equal(atRisk.hours_until_reset, 3);
});

test('streak: bolong 1-2 hari bisa di-restore bila kuota bulanan < 3, habis 3x -> broken', () => {
  const r = analyzeStreak(['2026-12-09', '2026-12-10', '2026-12-11'], {
    now: wib('2026-12-13', '10:00'),
    restoresUsedThisMonth: 1,
  });
  assert.equal(r.status, 'restorable');
  assert.equal(r.streak_days, 0);
  assert.equal(r.can_restore, true);
  assert.deepEqual(r.missed_dates, ['2026-12-12']);
  assert.equal(r.restorable_streak, 4);
  assert.deepEqual(r.restore_quota, { month: '2026-12', used: 1, limit: 3, remaining: 2 });

  const habis = analyzeStreak(['2026-12-09', '2026-12-10', '2026-12-11'], {
    now: wib('2026-12-13', '10:00'),
    restoresUsedThisMonth: 3,
  });
  assert.equal(habis.status, 'broken');
  assert.equal(habis.can_restore, false);
  assert.equal(habis.restore_quota.remaining, 0);
});

test('streak: bolong > 2 hari tidak bisa di-restore (broken)', () => {
  const old = analyzeStreak(['2026-12-08', '2026-12-09'], {
    now: wib('2026-12-13', '10:00'),
    restoresUsedThisMonth: 0,
  });
  assert.equal(old.status, 'broken');
  assert.equal(old.can_restore, false);
  assert.equal(calculateStreak(['2026-12-08', '2026-12-09'], '2026-12-13'), 0);
});

test('pengingat streak: deteksi jendela 6h (18:00), 3h (21:00), 1h (23:00) WIB', () => {
  assert.equal(getReminderWindow(wib('2026-12-13', '17:59')), null);
  assert.equal(getReminderWindow(wib('2026-12-13', '18:00')), '6h');
  assert.equal(getReminderWindow(wib('2026-12-13', '20:59')), '6h');
  assert.equal(getReminderWindow(wib('2026-12-13', '21:00')), '3h');
  assert.equal(getReminderWindow(wib('2026-12-13', '22:59')), '3h');
  assert.equal(getReminderWindow(wib('2026-12-13', '23:00')), '1h');
  assert.equal(getReminderWindow(wib('2026-12-13', '23:59')), '1h');
});

test('pengingat streak: kirim FCM pada jam 21:00 (3h) dan klaim anti-duplikat', async () => {
  const sentMessages = [];
  const claimed = new Set();
  const fakePool = {
    async query(sql, params) {
      if (/FROM users u/.test(sql)) return [[{ user_id: 10 }]];
      if (/INSERT IGNORE INTO streak_reminder_logs/.test(sql)) {
        const key = params.join('|');
        if (claimed.has(key)) return [{ affectedRows: 0 }];
        claimed.add(key);
        return [{ affectedRows: 1 }];
      }
      throw new Error(`SQL tak terduga: ${sql}`);
    },
  };
  const deps = {
    pool: fakePool,
    notifier: {
      isConfigured: () => true,
      sendMany: async (tokens, msg) => {
        sentMessages.push({ tokens, msg });
        return { sent: tokens.length, invalid: [] };
      },
    },
    device: { getTokensForUser: async () => ['tok-1'], removeTokens: async () => 0 },
    progressModel: { getActivityDates: async () => ['2026-12-10', '2026-12-11', '2026-12-12'] },
  };

  const r1 = await runOnce(wib('2026-12-13', '21:05'), deps);
  assert.equal(r1.window, '3h');
  assert.equal(r1.sent, 1);
  assert.equal(sentMessages.length, 1);
  assert.equal(sentMessages[0].msg.data.type, 'streak_reminder');
  assert.equal(sentMessages[0].msg.data.window, '3h');
  assert.equal(sentMessages[0].msg.data.streak_days, '3');

  // Panggil kedua kali di jendela yang sama -> terlewati karena sudah diklaim
  const r2 = await runOnce(wib('2026-12-13', '21:10'), deps);
  assert.equal(r2.sent, 0);
  assert.equal(sentMessages.length, 1);
});


test('streak: weekly_days (Sen-Min), 1-2x merah belum reset current_streak, 3x merah reset ke 0', () => {
  // 2026-12-16 adalah Rabu; aktif Senin 14 Des, bolong Selasa 15 Des (1x merah)
  const oneMiss = analyzeStreak(['2026-12-13', '2026-12-14'], { now: wib('2026-12-16', '10:00') });
  assert.equal(oneMiss.current_streak, 2);
  assert.equal(oneMiss.missed_days_count, 1);
  assert.equal(oneMiss.max_missed_before_reset, 3);
  assert.equal(oneMiss.is_broken, false);
  assert.equal(oneMiss.weekly_days.length, 7);
  assert.deepEqual(oneMiss.weekly_days.slice(0, 3), [
    { day: 'Sen', date: '2026-12-14', status: 'completed' },
    { day: 'Sel', date: '2026-12-15', status: 'missed' },
    { day: 'Rab', date: '2026-12-16', status: 'pending' },
  ]);

  // 2026-12-18 adalah Jumat; terakhir aktif Senin 14 Des -> bolong Sel, Rab, Kam (3x merah) -> reset ke 0
  const threeMiss = analyzeStreak(['2026-12-13', '2026-12-14'], { now: wib('2026-12-18', '10:00') });
  assert.equal(threeMiss.current_streak, 0);
  assert.equal(threeMiss.missed_days_count, 3);
  assert.equal(threeMiss.is_broken, true);
  assert.equal(threeMiss.status, 'broken');
});
