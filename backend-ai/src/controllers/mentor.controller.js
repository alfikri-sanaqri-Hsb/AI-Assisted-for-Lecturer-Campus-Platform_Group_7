const mentorModel = require('../models/mentor.model');
const { parseVideoUrl } = require('../utils/videoEmbed');
const { parseLiveMeetingUrl } = require('../utils/livePlatform');

const TZ = 'Asia/Jakarta';
const WIB_OFFSET = '+07:00';
const EARLY_JOIN_MS = 15 * 60 * 1000; // Boleh masuk 15 menit sebelum mulai
const TOLERANCE_MS = 15 * 60 * 1000; // Toleransi 15 menit setelah jam selesai

const ID_MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Parse DATETIME dari MySQL (yang menyimpan wall-clock WIB 'YYYY-MM-DD HH:mm:ss')
 * menjadi Date UTC instant yang akurat baik di server UTC (Railway) maupun lokal WIB.
 */
function parseWibDateTime(raw) {
  if (!raw) return null;
  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) return null;
    const y = raw.getFullYear();
    const mo = pad2(raw.getMonth() + 1);
    const d = pad2(raw.getDate());
    const h = pad2(raw.getHours());
    const mi = pad2(raw.getMinutes());
    const s = pad2(raw.getSeconds());
    return new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}${WIB_OFFSET}`);
  }
  if (typeof raw === 'number') {
    const dt = new Date(raw);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const str = String(raw).trim();
  if (!str) return null;
  // Jika sudah menyertakan timezone eksplisit (Z atau +07:00 / -05:00), langsung parse
  if (/([zZ]|[+-]\d{2}:?\d{2})$/.test(str)) {
    const dt = new Date(str);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  // Format 'YYYY-MM-DD HH:mm:ss' atau 'YYYY-MM-DDTHH:mm:ss' -> perlakukan sebagai WIB (+07:00)
  const normalized = str.replace(' ', 'T');
  const withSeconds = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)
    ? `${normalized}:00`
    : normalized;
  const dt = new Date(`${withSeconds}${WIB_OFFSET}`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function getWibParts(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  // Beberapa runtime mengembalikan hour '24' saat tengah malam
  const hour = map.hour === '24' ? '00' : map.hour;
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour,
    minute: map.minute,
    second: map.second,
  };
}

function toWibDate(date) {
  const p = getWibParts(date);
  return `${p.year}-${p.month}-${p.day}`;
}

function toWibTime(date) {
  const p = getWibParts(date);
  return `${p.hour}:${p.minute}`;
}

function formatWibIso(date) {
  if (!date || Number.isNaN(date.getTime())) return null;
  const p = getWibParts(date);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${WIB_OFFSET}`;
}

function buildDisplayTimeWib(start, end, nowMs = Date.now()) {
  const today = toWibDate(new Date(nowMs));
  const startDay = toWibDate(start);
  const diffDays = Math.round(
    (new Date(`${startDay}T00:00:00Z`) - new Date(`${today}T00:00:00Z`)) / 86400000
  );
  const startTime = toWibTime(start);
  const endTime = toWibTime(end);
  const timeRange = `${startTime} - ${endTime} WIB`;

  if (diffDays === 0) return `Hari ini, ${timeRange}`;
  if (diffDays === 1) return `Besok, ${timeRange}`;
  if (diffDays === -1) return `Kemarin, ${timeRange}`;

  const p = getWibParts(start);
  const monthLabel = ID_MONTHS_SHORT[Number(p.month) - 1] || p.month;
  return `${Number(p.day)} ${monthLabel} ${p.year}, ${timeRange}`;
}

function getWebAppBaseUrl() {
  const raw = process.env.WEB_APP_URL || process.env.FRONTEND_URL || 'http://localhost:3000';
  const candidates = String(raw)
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  // Prioritaskan URL https (production) jika ada, jika tidak ambil yang pertama
  const httpsUrl = candidates.find((u) => u.startsWith('https://'));
  return httpsUrl || candidates[0] || 'http://localhost:3000';
}

function buildZoomEmbedUrl(scheduleId, meetingNumber, passcode, extra = {}) {
  if (!meetingNumber) return null;
  const base = getWebAppBaseUrl();
  const params = new URLSearchParams();
  if (scheduleId != null) params.set('schedule_id', String(scheduleId));
  params.set('meetingNumber', String(meetingNumber));
  if (passcode) params.set('passcode', String(passcode));
  if (extra.title) params.set('title', String(extra.title));
  if (extra.mentorName) params.set('mentor', String(extra.mentorName));
  if (extra.meetingUrl) params.set('meetingUrl', String(extra.meetingUrl));
  if (extra.isLive !== undefined) params.set('live', extra.isLive ? '1' : '0');
  return `${base}/embed/zoom?${params.toString()}`;
}

function computeLiveStatus(startsAt, endsAt, nowMs = Date.now(), options = {}) {
  const start = startsAt instanceof Date ? startsAt : parseWibDateTime(startsAt);
  const startMs = start ? start.getTime() : nowMs;
  const end = endsAt
    ? (endsAt instanceof Date ? endsAt : parseWibDateTime(endsAt))
    : new Date(startMs + 60 * 60 * 1000);
  const endMs = end ? end.getTime() : startMs + 60 * 60 * 1000;
  const openMs = startMs - EARLY_JOIN_MS;
  const closeMs = endMs + TOLERANCE_MS;
  const closesAtIso = formatWibIso(new Date(closeMs));

  const dbStatus = String(options.dbStatus || '').trim().toLowerCase();
  const hasMeetUrl = options.meetUrl === undefined ? true : Boolean(options.meetUrl);

  if (dbStatus === 'dibatalkan' || dbStatus === 'cancelled' || dbStatus === 'canceled') {
    return {
      status: 'cancelled',
      live_status: 'cancelled',
      can_join: false,
      status_message: 'Sesi dibatalkan',
      closes_at: closesAtIso,
    };
  }

  if (dbStatus === 'selesai' || dbStatus === 'ended' || dbStatus === 'completed') {
    return {
      status: 'ended',
      live_status: 'ended',
      can_join: false,
      status_message: 'Sesi live telah berakhir',
      closes_at: closesAtIso,
    };
  }

  // Status manual dari Admin/Mentor: "Berlangsung" -> SELALU live & boleh bergabung jika ada URL
  if (dbStatus === 'berlangsung' || dbStatus === 'live' || dbStatus === 'ongoing') {
    return {
      status: 'live',
      live_status: 'live',
      can_join: hasMeetUrl,
      status_message: hasMeetUrl
        ? 'Sesi sedang berlangsung — klik untuk bergabung'
        : 'Sesi sedang berlangsung (tautan belum tersedia)',
      closes_at: closesAtIso,
    };
  }

  if (nowMs < openMs) {
    return {
      status: 'upcoming',
      live_status: 'upcoming',
      can_join: false,
      status_message: 'Live belum dimulai',
      closes_at: closesAtIso,
    };
  }

  if (nowMs <= closeMs) {
    return {
      status: 'live',
      live_status: 'live',
      can_join: hasMeetUrl,
      status_message:
        nowMs < startMs
          ? 'Ruang kelas sudah dibuka — klik untuk bergabung'
          : 'Sesi sedang berlangsung — klik untuk bergabung',
      closes_at: closesAtIso,
    };
  }

  return {
    status: 'ended',
    live_status: 'ended',
    can_join: false,
    status_message: 'Sesi live telah berakhir',
    closes_at: closesAtIso,
  };
}

function formatSession(row, nowMs = Date.now()) {
  const start = parseWibDateTime(row.starts_at) || new Date(nowMs);
  const end = parseWibDateTime(row.ends_at) || new Date(start.getTime() + 60 * 60 * 1000);
  const durationMinutes = Math.max(1, Math.round((end.getTime() - start.getTime()) / 60000));

  const displayTimeWib = buildDisplayTimeWib(start, end, nowMs);
  const startIsoWib = formatWibIso(start);
  const endIsoWib = formatWibIso(end);

  const liveInfo = computeLiveStatus(start, end, nowMs, {
    dbStatus: row.status,
    meetUrl: row.meet_url,
  });
  const rec = row.recording_url ? parseVideoUrl(row.recording_url) : null;
  const platformMeta = parseLiveMeetingUrl(row.meet_url);
  const zoomEmbedUrl =
    platformMeta.platform_type === 'zoom' && platformMeta.meeting_number
      ? buildZoomEmbedUrl(row.id, platformMeta.meeting_number, platformMeta.passcode, {
          title: row.title,
          mentorName: row.mentor_name || 'Tim Mentor Sahabat AlFaRy',
          meetingUrl: row.meet_url || null,
          isLive: liveInfo.live_status === 'live',
        })
      : null;

  return {
    id: Number(row.id),
    type: row.type || 'Kelas Akademik',
    title: row.title,
    start_at: startIsoWib,
    starts_at: startIsoWib,
    end_at: endIsoWib,
    ends_at: endIsoWib,
    duration_minutes: durationMinutes,
    display_time_wib: displayTimeWib,
    label: displayTimeWib,
    schedule_status: row.status || 'Terjadwal',
    platform: row.platform || 'Zoom',
    platform_type: platformMeta.platform_type,
    meeting_number: platformMeta.meeting_number,
    zoom_meeting_number: platformMeta.meeting_number,
    passcode: platformMeta.passcode,
    zoom_passcode: platformMeta.passcode,
    zoom_embed_url: zoomEmbedUrl,
    video_id: platformMeta.video_id,
    embed_url: platformMeta.embed_url || zoomEmbedUrl,
    meet_url: row.meet_url || null,
    meeting_url: row.meet_url || null,
    recording_url: row.recording_url || null,
    recording_embed: rec,
    notes: row.notes || null,
    mentor_id: row.mentor_id ? Number(row.mentor_id) : null,
    mentor_name: row.mentor_name || 'Tim Mentor Sahabat AlFaRy',
    mentor_photo: row.mentor_photo || null,
    group_url: row.group_url || null,
    ...liveInfo,
  };
}

function formatMentor(row) {
  return {
    id: Number(row.id),
    name: row.name,
    photo_url: row.photo_url,
    university: row.university,
    major: row.major,
    bio: row.bio,
    subjects: row.subjects ? row.subjects.split(',').map((s) => s.trim()) : [],
    group_url: row.group_url,
    is_featured: Boolean(row.is_featured),
  };
}

async function getMentors(req, res, next) {
  try {
    const featuredOnly = req.query.featured === '1' || req.query.featured === 'true';
    const [rows, sessions] = await Promise.all([
      mentorModel.getMentors(featuredOnly),
      mentorModel.getUpcomingSessions(30, null, 7),
    ]);
    return res.status(200).json({
      success: true,
      message: 'Daftar mentor & jadwal sesi live',
      data: rows.map(formatMentor),
      meta: {
        upcoming_sessions_count: sessions.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

function dedupeAndSortSessions(rows, nowMs = Date.now()) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const seen = new Set();
  const formatted = [];
  for (const r of rows) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) continue;
    const id = Number(r.id);
    if (Number.isFinite(id) && id > 0) {
      if (seen.has(id)) continue;
      seen.add(id);
    }
    formatted.push(formatSession(r, nowMs));
  }
  const rank = (s) => {
    if (s.live_status === 'live') return 0;
    if (s.live_status === 'upcoming') return 1;
    return 2;
  };
  formatted.sort((a, b) => {
    const rDiff = rank(a) - rank(b);
    if (rDiff !== 0) return rDiff;
    const ta = a.start_at ? new Date(a.start_at).getTime() : 0;
    const tb = b.start_at ? new Date(b.start_at).getTime() : 0;
    return ta - tb;
  });
  return formatted;
}

// GET /api/mentors/sessions (alias: /api/mentors/live-classes & /api/live-classes)
async function getLiveSessions(req, res, next) {
  try {
    const days = Math.min(Math.max(Number(req.query.days) || 7, 1), 30);
    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
    const rows = await mentorModel.getUpcomingSessions(limit, null, days);
    const nowMs = Date.now();
    const data = dedupeAndSortSessions(rows, nowMs);
    return res.status(200).json({
      success: true,
      message: 'Daftar jadwal sesi live mendatang',
      data,
      meta: {
        days_ahead: days,
        tolerance_minutes: 15,
        total: data.length,
        server_time_wib: `${toWibDate(new Date(nowMs))} ${toWibTime(new Date(nowMs))} WIB`,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getMentorById(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'ID mentor tidak valid' });
    }

    const mentor = await mentorModel.findMentorById(id);
    if (!mentor) {
      return res.status(404).json({ success: false, message: 'Mentor tidak ditemukan' });
    }

    const sessions = await mentorModel.getUpcomingSessions(20, id, 14);
    const nowMs = Date.now();
    return res.status(200).json({
      success: true,
      message: 'Detail mentor berhasil diambil',
      data: { ...formatMentor(mentor), upcoming_sessions: dedupeAndSortSessions(sessions, nowMs) },
    });
  } catch (err) {
    next(err);
  }
}

async function getNextSession(req, res, next) {
  try {
    const rows = await mentorModel.getUpcomingSessions(5, null, 14);
    const sorted = dedupeAndSortSessions(rows, Date.now());
    return res.status(200).json({
      success: true,
      message: 'Sesi berikutnya berhasil diambil',
      data: sorted.length ? sorted[0] : null,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMentors,
  getLiveSessions,
  getMentorById,
  getNextSession,
  computeLiveStatus,
  formatSession,
  dedupeAndSortSessions,
  parseWibDateTime,
  formatWibIso,
  buildDisplayTimeWib,
  buildZoomEmbedUrl,
};
