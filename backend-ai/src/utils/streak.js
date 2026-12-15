/**
 * UTILITAS STREAK BELAJAR (WIB)
 * - Streak aktif bila aktivitas terakhir hari ini (gap 0) atau kemarin (gap 1).
 * - Bila siswa melewati 1..MAX_RESTORE_MISSED_DAYS hari tanpa progres, streak bisa
 *   dipulihkan (Restore Streak) dengan jatah maksimal 3x per bulan (ala TikTok).
 */

const MONTHLY_RESTORE_LIMIT = Number(process.env.STREAK_MONTHLY_RESTORE_LIMIT) || 3;
const MAX_RESTORE_MISSED_DAYS = Number(process.env.STREAK_MAX_RESTORE_MISSED_DAYS) || 2;
const MAX_MISSED_BEFORE_RESET = 3;
const DAY_LABELS_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

// Bangun array Sen..Min untuk minggu WIB berjalan dengan status completed | missed | pending
function buildWeeklyDays(activityDateSet, todayWib) {
  const dt = new Date(`${todayWib}T00:00:00Z`);
  // getUTCDay(): 0 = Minggu, 1 = Senin ... 6 = Sabtu -> geser agar Senin = 0 .. Minggu = 6
  const mondayOffset = (dt.getUTCDay() + 6) % 7;
  const monday = addDays(todayWib, -mondayOffset);

  return DAY_LABELS_ID.map((day, idx) => {
    const date = addDays(monday, idx);
    let status = 'pending';
    if (activityDateSet.has(date)) {
      status = 'completed';
    } else if (date < todayWib) {
      status = 'missed';
    }
    return { day, date, status };
  });
}

// Tanggal hari ini dalam WIB, format YYYY-MM-DD
function toWibDate(date = new Date()) {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

// Bulan WIB format YYYY-MM (untuk kuota restore bulanan)
function getWibMonthKey(date = new Date()) {
  return toWibDate(date).slice(0, 7);
}

// Jam WIB sekarang (0..23) dan sisa jam menuju tengah malam 00:00 WIB
function getWibClock(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === 'hour').value);
  const minute = Number(parts.find((p) => p.type === 'minute').value);
  const minutesLeft = (24 * 60) - (hour * 60 + minute);
  return {
    hour,
    minute,
    minutesLeft,
    hoursUntilReset: Math.round((minutesLeft / 60) * 10) / 10,
  };
}

// Selisih hari antara dua tanggal YYYY-MM-DD (b - a)
function diffDays(a, b) {
  const ms = new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

// Tambah N hari ke tanggal YYYY-MM-DD
function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Hitung panjang run berurutan berakhir di elemen terakhir array dates (sudah terurut & unik)
function trailingConsecutiveCount(sortedUniqueDates) {
  if (sortedUniqueDates.length === 0) return 0;
  let run = 1;
  for (let i = sortedUniqueDates.length - 1; i > 0; i--) {
    if (diffDays(sortedUniqueDates[i - 1], sortedUniqueDates[i]) === 1) {
      run++;
    } else {
      break;
    }
  }
  return run;
}

// Menghitung streak aktif saat ini (tetap kompatibel dengan pemanggil lama)
function calculateStreak(dates, today = toWibDate()) {
  const unique = Array.from(new Set(dates || [])).sort();
  if (unique.length === 0) return 0;
  const last = unique[unique.length - 1];
  const gap = diffDays(last, today);
  if (gap < 0 || gap > 1) return 0;
  return trailingConsecutiveCount(unique);
}

/**
 * Analisis lengkap status streak + kelayakan Restore Streak (3x/bulan).
 * status:
 *  - 'safe'       : sudah ada aktivitas hari ini
 *  - 'at_risk'    : aktivitas terakhir kemarin (harus belajar hari ini sebelum 00:00 WIB)
 *  - 'restorable' : baru terlewat 1..MAX_RESTORE_MISSED_DAYS hari dan masih bisa di-restore
 *  - 'broken'     : terlewat terlalu lama atau kuota restore habis
 *  - 'inactive'   : belum pernah punya aktivitas sama sekali
 */
function analyzeStreak(dates, { now = new Date(), restoresUsedThisMonth = 0 } = {}) {
  const today = toWibDate(now);
  const month = today.slice(0, 7);
  const clock = getWibClock(now);
  const unique = Array.from(new Set(dates || [])).sort();
  const dateSet = new Set(unique);
  const weeklyDays = buildWeeklyDays(dateSet, today);
  const used = Number(restoresUsedThisMonth || 0);
  const remaining = Math.max(0, MONTHLY_RESTORE_LIMIT - used);
  const restoreQuota = {
    month,
    used,
    limit: MONTHLY_RESTORE_LIMIT,
    remaining,
  };

  if (unique.length === 0) {
    return {
      streak_days: 0,
      current_streak: 0,
      missed_days_count: 0,
      max_missed_before_reset: MAX_MISSED_BEFORE_RESET,
      is_broken: false,
      streak_broken: false,
      weekly_days: weeklyDays,
      weekly_logs: weeklyDays,
      is_active_today: false,
      last_activity_date: null,
      status: 'inactive',
      hours_until_reset: clock.hoursUntilReset,
      can_restore: false,
      restorable_streak: 0,
      missed_dates: [],
      restore_quota: restoreQuota,
    };
  }

  const last = unique[unique.length - 1];
  const gap = diffDays(last, today);
  const runBeforeToday = trailingConsecutiveCount(unique);

  if (gap <= 0) {
    return {
      streak_days: runBeforeToday,
      current_streak: runBeforeToday,
      missed_days_count: 0,
      max_missed_before_reset: MAX_MISSED_BEFORE_RESET,
      is_broken: false,
      streak_broken: false,
      weekly_days: weeklyDays,
      weekly_logs: weeklyDays,
      is_active_today: true,
      last_activity_date: last,
      status: 'safe',
      hours_until_reset: clock.hoursUntilReset,
      can_restore: false,
      restorable_streak: 0,
      missed_dates: [],
      restore_quota: restoreQuota,
    };
  }

  if (gap === 1) {
    return {
      streak_days: runBeforeToday,
      current_streak: runBeforeToday,
      missed_days_count: 0,
      max_missed_before_reset: MAX_MISSED_BEFORE_RESET,
      is_broken: false,
      streak_broken: false,
      weekly_days: weeklyDays,
      weekly_logs: weeklyDays,
      is_active_today: false,
      last_activity_date: last,
      status: 'at_risk',
      hours_until_reset: clock.hoursUntilReset,
      can_restore: false,
      restorable_streak: 0,
      missed_dates: [],
      restore_quota: restoreQuota,
    };
  }

  // gap >= 2 -> ada minimal 1 hari bolong (missed) sebelum hari ini
  const missedCount = gap - 1; // contoh: last 10 Des, today 12 Des -> gap 2 -> bolong 1 hari (11 Des)
  if (missedCount < MAX_MISSED_BEFORE_RESET && missedCount <= MAX_RESTORE_MISSED_DAYS) {
    const missedDates = [];
    for (let d = 1; d <= missedCount; d++) {
      missedDates.push(addDays(last, d));
    }
    const canRestore = remaining > 0;
    return {
      streak_days: 0,
      current_streak: runBeforeToday,
      missed_days_count: missedCount,
      max_missed_before_reset: MAX_MISSED_BEFORE_RESET,
      is_broken: false,
      streak_broken: false,
      weekly_days: weeklyDays,
      weekly_logs: weeklyDays,
      is_active_today: false,
      last_activity_date: last,
      status: canRestore ? 'restorable' : 'broken',
      hours_until_reset: clock.hoursUntilReset,
      can_restore: canRestore,
      restorable_streak: runBeforeToday + missedCount,
      missed_dates: missedDates,
      restore_quota: restoreQuota,
    };
  }

  // >= 3x merah (missed_days_count >= 3) -> streak hancur & reset ke 0
  return {
    streak_days: 0,
    current_streak: 0,
    missed_days_count: missedCount,
    max_missed_before_reset: MAX_MISSED_BEFORE_RESET,
    is_broken: true,
    streak_broken: true,
    weekly_days: weeklyDays,
    weekly_logs: weeklyDays,
    is_active_today: false,
    last_activity_date: last,
    status: 'broken',
    hours_until_reset: clock.hoursUntilReset,
    can_restore: false,
    restorable_streak: 0,
    missed_dates: [],
    restore_quota: restoreQuota,
  };
}

module.exports = {
  MONTHLY_RESTORE_LIMIT,
  MAX_RESTORE_MISSED_DAYS,
  MAX_MISSED_BEFORE_RESET,
  toWibDate,
  getWibMonthKey,
  getWibClock,
  diffDays,
  addDays,
  buildWeeklyDays,
  calculateStreak,
  analyzeStreak,
};
