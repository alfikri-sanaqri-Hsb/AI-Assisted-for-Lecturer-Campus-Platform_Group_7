const mentorModel = require('../models/mentor.model');
const { parseVideoUrl } = require('../utils/videoEmbed');
const { parseLiveMeetingUrl } = require('../utils/livePlatform');

const TZ = 'Asia/Jakarta';
const TOLERANCE_MS = 15 * 60 * 1000; // Toleransi 15 menit setelah jam selesai

function toWibDate(date) {
  return date.toLocaleDateString('en-CA', { timeZone: TZ });
}

function toWibTime(date) {
  return date.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
}

function computeLiveStatus(startsAt, endsAt, nowMs = Date.now()) {
  const startMs = new Date(startsAt).getTime();
  const endMs = endsAt ? new Date(endsAt).getTime() : startMs + 60 * 60 * 1000;
  const closeMs = endMs + TOLERANCE_MS;

  if (nowMs < startMs) {
    return {
      live_status: 'upcoming',
      can_join: false,
      status_message: 'Live belum dimulai',
      closes_at: new Date(closeMs).toISOString(),
    };
  }
  if (nowMs <= closeMs) {
    return {
      live_status: 'live',
      can_join: true,
      status_message: 'Sesi sedang berlangsung — klik untuk bergabung',
      closes_at: new Date(closeMs).toISOString(),
    };
  }
  return {
    live_status: 'ended',
    can_join: false,
    status_message: 'Sesi live telah berakhir',
    closes_at: new Date(closeMs).toISOString(),
  };
}

function formatSession(row, nowMs = Date.now()) {
  const start = new Date(row.starts_at);
  const end = row.ends_at ? new Date(row.ends_at) : new Date(start.getTime() + 60 * 60 * 1000);
  const durationMinutes = Math.max(1, Math.round((end.getTime() - start.getTime()) / 60000));
  const today = toWibDate(new Date(nowMs));
  const startDay = toWibDate(start);
  const diffDays = Math.round((new Date(startDay) - new Date(today)) / 86400000);

  let label;
  if (diffDays <= 0) label = `Hari ini, ${toWibTime(start)} WIB`;
  else if (diffDays === 1) label = `Besok, ${toWibTime(start)} WIB`;
  else label = `Sisa ${diffDays} Hari Lagi`;

  const liveInfo = computeLiveStatus(start, end, nowMs);
  const rec = row.recording_url ? parseVideoUrl(row.recording_url) : null;
  const platformMeta = parseLiveMeetingUrl(row.meet_url);

  return {
    id: Number(row.id),
    type: row.type || 'Kelas Akademik',
    title: row.title,
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
    duration_minutes: durationMinutes,
    label,
    platform: row.platform || 'Zoom',
    platform_type: platformMeta.platform_type,
    meeting_number: platformMeta.meeting_number,
    passcode: platformMeta.passcode,
    video_id: platformMeta.video_id,
    embed_url: platformMeta.embed_url,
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

// GET /api/mentors/sessions (alias: /api/mentors/live-classes & /api/live-classes)
async function getLiveSessions(req, res, next) {
  try {
    const days = Math.min(Math.max(Number(req.query.days) || 7, 1), 30);
    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
    const rows = await mentorModel.getUpcomingSessions(limit, null, days);
    const nowMs = Date.now();
    const safeRows = Array.isArray(rows)
      ? rows.filter((r) => r && typeof r === 'object' && !Array.isArray(r))
      : [];
    const data = safeRows.map((r) => formatSession(r, nowMs));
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
    const safeSessions = Array.isArray(sessions)
      ? sessions.filter((s) => s && typeof s === 'object' && !Array.isArray(s))
      : [];
    return res.status(200).json({
      success: true,
      message: 'Detail mentor berhasil diambil',
      data: { ...formatMentor(mentor), upcoming_sessions: safeSessions.map((s) => formatSession(s, nowMs)) },
    });
  } catch (err) {
    next(err);
  }
}

async function getNextSession(req, res, next) {
  try {
    const rows = await mentorModel.getUpcomingSessions(1, null, 14);
    return res.status(200).json({
      success: true,
      message: 'Sesi berikutnya berhasil diambil',
      data: rows.length ? formatSession(rows[0]) : null,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMentors, getLiveSessions, getMentorById, getNextSession, computeLiveStatus };
