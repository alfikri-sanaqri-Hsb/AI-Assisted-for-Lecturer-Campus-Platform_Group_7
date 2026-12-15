const pool = require('../config/database');
const videoModel = require('../models/video.model');
const userModel = require('../models/user.model');
const { recordActivity } = require('../models/progress.model');
const { toWibDate } = require('../utils/streak');
const { parseVideoUrl } = require('../utils/videoEmbed');

async function isUserPremium(userId) {
  try {
    const u = await userModel.findUserById(userId);
    return Boolean(u && u.is_premium);
  } catch {
    return false;
  }
}

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

function getPublicOrigin(req) {
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const host = req.get('host');
  return host ? `${proto}://${host}` : null;
}

function formatVideo(v, req, userIsPremium = false) {
  const parsed = parseVideoUrl(v.url);
  const origin = req ? getPublicOrigin(req) : null;
  const playerUrl = parsed.platform === 'youtube' && parsed.video_id && origin
    ? `${origin}/api/videos/embed/${parsed.video_id}`
    : parsed.embed_url;
  const isPremiumContent = Boolean(v.is_premium);
  return {
    id: Number(v.id),
    subject: v.subject,
    title: v.title,
    description: v.description || null,
    url: v.url,
    duration_minutes: Number(v.duration_minutes || 0),
    is_premium: isPremiumContent,
    access_level: isPremiumContent ? 'premium' : 'free',
    is_locked: isPremiumContent && !userIsPremium,
    watched_today: Boolean(v.watched_today),
    ...parsed,
    player_url: playerUrl,
  };
}

// GET /api/videos/embed/:videoId — Halaman player ringan agar WebView mengirim Referer HTTPS asli (anti Error 152/153)
function renderYouTubeEmbed(req, res) {
  const videoId = String(req.params.videoId || '').trim();
  if (!YT_ID_RE.test(videoId)) {
    return res.status(400).send('Invalid video ID');
  }
  const origin = getPublicOrigin(req) || 'https://sahabatalfary.app';
  const iframeSrc = `https://www.youtube.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1&origin=${encodeURIComponent(origin)}`;

  res.set('Content-Type', 'text/html; charset=utf-8');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.removeHeader('X-Frame-Options');

  return res.send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
  <meta name="referrer" content="strict-origin-when-cross-origin" />
  <title>Video Materi</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #000; overflow: hidden; }
    iframe { width: 100%; height: 100%; border: 0; display: block; }
  </style>
</head>
<body>
  <iframe
    src="${iframeSrc}"
    title="Video Materi"
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    referrerpolicy="strict-origin-when-cross-origin"
    allowfullscreen
  ></iframe>
</body>
</html>`);
}

// GET /api/videos?subject=Penalaran Umum
async function getVideos(req, res, next) {
  try {
    const subject = req.query.subject ? String(req.query.subject).trim() : null;
    const [rows, premium] = await Promise.all([
      videoModel.getVideos(req.user.id, subject, toWibDate()),
      isUserPremium(req.user.id),
    ]);

    return res.json({
      success: true,
      message: 'Daftar video',
      data: rows.map((v) => formatVideo(v, req, premium)),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/videos/:id
async function getVideoDetail(req, res, next) {
  try {
    const videoId = Number(req.params.id);
    if (!Number.isInteger(videoId) || videoId <= 0) {
      return res.status(400).json({ success: false, message: 'ID video tidak valid' });
    }
    const [video, premium] = await Promise.all([
      videoModel.findPublishedVideo(videoId),
      isUserPremium(req.user.id),
    ]);
    if (!video) {
      return res.status(404).json({ success: false, message: 'Video tidak ditemukan' });
    }
    if (video.is_premium && !premium) {
      return res.status(403).json({
        success: false,
        code: 'PREMIUM_REQUIRED',
        message: 'Video ini khusus pengguna Premium. Upgrade akunmu untuk membuka akses.',
      });
    }
    return res.json({
      success: true,
      message: 'Detail video',
      data: formatVideo(video, req, premium),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/videos/:id/watch
async function watchVideo(req, res, next) {
  try {
    const videoId = Number(req.params.id);
    if (!Number.isInteger(videoId) || videoId <= 0) {
      return res.status(400).json({ success: false, message: 'ID video tidak valid' });
    }

    const [video, premium] = await Promise.all([
      videoModel.findPublishedVideo(videoId),
      isUserPremium(req.user.id),
    ]);
    if (!video) {
      return res.status(404).json({ success: false, message: 'Video tidak ditemukan' });
    }
    if (video.is_premium && !premium) {
      return res.status(403).json({
        success: false,
        code: 'PREMIUM_REQUIRED',
        message: 'Video ini khusus pengguna Premium. Upgrade akunmu untuk membuka akses.',
      });
    }

    const today = toWibDate();
    await videoModel.markWatched(req.user.id, videoId, today);
    await recordActivity(pool, req.user.id, today);

    const totalToday = await videoModel.countWatchedOn(req.user.id, today);

    return res.json({
      success: true,
      message: 'Video dicatat sudah ditonton',
      data: { video_id: videoId, watched_today: true, total_watched_today: totalToday },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getVideos, getVideoDetail, watchVideo, renderYouTubeEmbed };