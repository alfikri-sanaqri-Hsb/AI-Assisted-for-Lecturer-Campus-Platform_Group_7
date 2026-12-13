/**
 * PARSER EMBED & THUMBNAIL VIDEO
 * Mengubah URL video (YouTube, TikTok, Instagram, Vimeo, Google Drive, atau file MP4 langsung)
 * menjadi metadata siap-putar untuk Mobile (Flutter) & Web.
 */

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

function extractYouTubeId(u) {
  const host = u.hostname.replace(/^www\./, '').toLowerCase();
  let id = null;
  if (host === 'youtu.be') {
    id = u.pathname.split('/').filter(Boolean)[0] || null;
  } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (u.pathname === '/watch') {
      id = u.searchParams.get('v');
    } else {
      const parts = u.pathname.split('/').filter(Boolean);
      if (['embed', 'shorts', 'live', 'v'].includes(parts[0]) && parts[1]) {
        id = parts[1];
      }
    }
  }
  return id && YT_ID_RE.test(id) ? id : null;
}

function parseVideoUrl(rawUrl) {
  const fallback = {
    platform: 'external',
    video_id: null,
    embed_url: null,
    thumbnail_url: null,
    can_embed: false,
    player_type: 'external',
  };
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;

  let u;
  try {
    u = new URL(rawUrl.trim());
  } catch {
    return fallback;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return fallback;

  const host = u.hostname.replace(/^www\./, '').toLowerCase();

  // 1. YouTube (watch, youtu.be, shorts, embed, live)
  if (['youtube.com', 'm.youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) {
    const id = extractYouTubeId(u);
    if (!id) {
      return { ...fallback, platform: 'youtube' };
    }
    return {
      platform: 'youtube',
      video_id: id,
      embed_url: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&mute=0`,
      thumbnail_url: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
      can_embed: true,
      player_type: 'youtube',
    };
  }

  // 2. TikTok (link penuh /@user/video/<id>)
  if (host === 'tiktok.com' || host === 'm.tiktok.com') {
    const m = /\/video\/(\d+)/.exec(u.pathname);
    if (m) {
      return {
        platform: 'tiktok',
        video_id: m[1],
        embed_url: `https://www.tiktok.com/embed/v2/${m[1]}`,
        thumbnail_url: null,
        can_embed: true,
        player_type: 'webview',
      };
    }
    return { ...fallback, platform: 'tiktok' };
  }
  if (host === 'vt.tiktok.com' || host === 'vm.tiktok.com') {
    return { ...fallback, platform: 'tiktok' };
  }

  // 3. Instagram (Reel / Post)
  if (host === 'instagram.com' || host === 'm.instagram.com') {
    const m = /^\/(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/.exec(u.pathname);
    if (m) {
      const kind = m[1] === 'reels' ? 'reel' : m[1];
      return {
        platform: 'instagram',
        video_id: m[2],
        embed_url: `https://www.instagram.com/${kind}/${m[2]}/embed`,
        thumbnail_url: null,
        can_embed: true,
        player_type: 'webview',
      };
    }
    return { ...fallback, platform: 'instagram' };
  }

  // 4. Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const m = /\/(\d+)/.exec(u.pathname);
    if (m) {
      return {
        platform: 'vimeo',
        video_id: m[1],
        embed_url: `https://player.vimeo.com/video/${m[1]}`,
        thumbnail_url: null,
        can_embed: true,
        player_type: 'webview',
      };
    }
    return { ...fallback, platform: 'vimeo' };
  }

  // 5. Google Drive preview
  if (host === 'drive.google.com') {
    const m = /\/file\/d\/([A-Za-z0-9_-]+)/.exec(u.pathname);
    if (m) {
      return {
        platform: 'google_drive',
        video_id: m[1],
        embed_url: `https://drive.google.com/file/d/${m[1]}/preview`,
        thumbnail_url: `https://drive.google.com/thumbnail?id=${m[1]}&sz=w640`,
        can_embed: true,
        player_type: 'webview',
      };
    }
  }

  // 6. File video langsung (MP4 / WebM / HLS / Cloudinary video)
  if (/\.(mp4|webm|m3u8)(\?.*)?$/i.test(u.pathname) || u.pathname.includes('/video/upload/')) {
    return {
      platform: 'direct',
      video_id: null,
      embed_url: rawUrl.trim(),
      thumbnail_url: null,
      can_embed: true,
      player_type: 'video_file',
    };
  }

  return fallback;
}

module.exports = { parseVideoUrl };
