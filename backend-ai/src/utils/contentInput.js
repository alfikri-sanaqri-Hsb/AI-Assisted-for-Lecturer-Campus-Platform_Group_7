/** Membaca dan memvalidasi body untuk materi dan video (berbasis LINK). */
const v = require('./validators');

function parseAccessLevel(body = {}) {
  if (body.access_level !== undefined && body.access_level !== null && body.access_level !== '') {
    const lvl = String(body.access_level).trim().toLowerCase();
    if (lvl === 'premium') return 1;
    if (lvl === 'free' || lvl === 'gratis') return 0;
  }
  if (body.is_premium !== undefined && body.is_premium !== null && body.is_premium !== '') {
    return v.bool(body.is_premium, 'is_premium', 0);
  }
  return 0;
}

// Materi: isi ditulis langsung (content) dan/atau link pendukung (content_url). Minimal salah satu terisi.
function parseMaterialBody(body = {}) {
  // content tidak dikirim sama sekali = undefined (saat ubah, isi lama dipertahankan); dikirim kosong = dihapus
  const content = body.content === undefined ? undefined : v.str(body.content, 'content', { max: 100000 });
  const contentUrl = v.url(body.content_url, 'content_url');
  if (!content && !contentUrl) {
    throw v.bad('Isi materi (content) atau link pendukung (content_url) wajib diisi salah satunya');
  }
  const hasPremium = body.is_premium !== undefined || body.access_level !== undefined;
  return {
    subject: v.str(body.subject, 'subject', { max: 100, required: true }),
    title: v.str(body.title, 'title', { max: 255, required: true }),
    description: v.str(body.description, 'description', { max: 5000 }),
    content,
    content_url: contentUrl,
    image_url: v.url(body.image_url, 'image_url'),
    estimated_minutes: v.int(body.estimated_minutes, 'estimated_minutes', { min: 0, max: 1000 }),
    sort_order: v.int(body.sort_order, 'sort_order', { min: 0, max: 100000 }),
    ...(hasPremium ? { is_premium: parseAccessLevel(body) } : {}),
  };
}

function parseVideoBody(body = {}) {
  let isPublished = v.bool(body.is_published, 'is_published', 0);
  let status = isPublished ? 'published' : 'draft';
  if (body.status !== undefined && body.status !== null && String(body.status).trim() !== '') {
    const rawSt = String(body.status).trim().toLowerCase();
    if (rawSt === 'published' || rawSt === 'active' || rawSt === 'aktif' || rawSt === 'terbit') {
      status = 'published';
      isPublished = 1;
    } else if (rawSt === 'draft' || rawSt === 'inactive' || rawSt === 'nonaktif') {
      status = 'draft';
      isPublished = 0;
    } else {
      throw v.bad('status video harus active/published atau draft');
    }
  }
  const out = {
    subject: v.str(body.subject, 'subject', { max: 100, required: true }),
    title: v.str(body.title, 'title', { max: 255, required: true }),
    url: v.url(body.url, 'url', { required: true }),
    duration_minutes: v.int(body.duration_minutes, 'duration_minutes', { min: 0, max: 1000 }),
    sort_order: v.int(body.sort_order, 'sort_order', { min: 0, max: 100000 }),
    is_published: isPublished,
  };
  if (body.description !== undefined) {
    out.description = v.str(body.description, 'description', { max: 5000 });
  }
  if (body.is_premium !== undefined || body.access_level !== undefined) {
    out.is_premium = parseAccessLevel(body);
  }
  if (body.status !== undefined) {
    out.status = status;
  }
  return out;
}

function parseMentorBody(body = {}) {
  return {
    name: v.str(body.name, 'name', { max: 100, required: true }),
    photo_url: v.url(body.photo_url, 'photo_url'),
    university: v.str(body.university, 'university', { max: 100 }),
    major: v.str(body.major, 'major', { max: 100 }),
    bio: v.str(body.bio, 'bio', { max: 5000 }),
    subjects: v.str(body.subjects, 'subjects', { max: 255 }),
    group_url: v.url(body.group_url, 'group_url'),
    is_featured: v.bool(body.is_featured, 'is_featured', 0),
    is_active: v.bool(body.is_active, 'is_active', 1),
    user_id: body.user_id === undefined || body.user_id === null || body.user_id === ''
      ? null : v.int(body.user_id, 'user_id', { min: 1, required: true }),
  };
}

function parseSessionBody(body = {}) {
  return {
    mentor_id: v.int(body.mentor_id, 'mentor_id', { min: 1, required: true }),
    title: v.str(body.title, 'title', { max: 150, required: true }),
    starts_at: v.dateTime(body.starts_at, 'starts_at'),
    duration_minutes: v.int(body.duration_minutes, 'duration_minutes', { min: 1, max: 600, fallback: 60 }),
    meeting_url: v.url(body.meeting_url, 'meeting_url'),
    is_active: v.bool(body.is_active, 'is_active', 1),
  };
}

module.exports = { parseMaterialBody, parseVideoBody, parseMentorBody, parseSessionBody, parseAccessLevel };
