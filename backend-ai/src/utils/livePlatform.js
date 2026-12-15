const { parseVideoUrl } = require('./videoEmbed');

/**
 * Deteksi platform live class dari URL (`zoom`, `youtube`, `google_meet`, `other`)
 * serta ekstrak `meeting_number` & `passcode` (Zoom) atau `video_id` (YouTube / YouTube Live).
 */
function parseLiveMeetingUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return {
      platform_type: 'other',
      meeting_number: null,
      passcode: null,
      video_id: null,
      embed_url: null,
    };
  }
  const urlStr = rawUrl.trim();
  let parsed;
  try {
    parsed = new URL(urlStr);
  } catch {
    return {
      platform_type: 'other',
      meeting_number: null,
      passcode: null,
      video_id: null,
      embed_url: null,
    };
  }

  const host = parsed.hostname.toLowerCase();

  // 1. Zoom (zoom.us / zoom.com / us05web.zoom.us/j/123456789?pwd=xxx atau /wc/join/...)
  if (host.includes('zoom.us') || host.includes('zoom.com')) {
    const match = parsed.pathname.match(/\/(?:j|wc\/join|s|w)\/([0-9\-\s]+)/i);
    const meetingNumber = match ? match[1].replace(/[^0-9]/g, '') : null;
    const passcode = parsed.searchParams.get('pwd') || parsed.searchParams.get('passcode') || null;
    return {
      platform_type: 'zoom',
      meeting_number: meetingNumber || null,
      passcode,
      video_id: null,
      embed_url: null,
    };
  }

  // 2. YouTube / YouTube Live (youtube.com/live/ID, watch?v=ID, youtu.be/ID)
  if (host.includes('youtube.com') || host.includes('youtu.be') || host.includes('youtube-nocookie.com')) {
    const liveMatch = parsed.pathname.match(/\/live\/([A-Za-z0-9_-]{11})/);
    const vidInfo = parseVideoUrl(urlStr);
    const videoId = (liveMatch && liveMatch[1]) || vidInfo.video_id || null;
    return {
      platform_type: 'youtube',
      meeting_number: null,
      passcode: null,
      video_id: videoId,
      embed_url: videoId ? `https://www.youtube.com/embed/${videoId}` : vidInfo.embed_url,
    };
  }

  // 3. Google Meet
  if (host.includes('meet.google.com')) {
    return {
      platform_type: 'google_meet',
      meeting_number: null,
      passcode: null,
      video_id: null,
      embed_url: null,
    };
  }

  return {
    platform_type: 'other',
    meeting_number: null,
    passcode: null,
    video_id: null,
    embed_url: null,
  };
}

module.exports = { parseLiveMeetingUrl };
