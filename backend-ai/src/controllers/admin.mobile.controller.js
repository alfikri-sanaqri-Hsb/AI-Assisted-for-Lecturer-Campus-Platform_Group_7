/**
 * ADMIN MOBILE CONTROLLER
 * Mengelola konten & notifikasi yang tampil di aplikasi Mobile:
 *  - Promo / Iklan Home        : GET/PUT /api/admin/promo
 *  - Paket Langganan Premium   : GET/PUT /api/admin/subscription-plans
 *  - Testimoni Alumni          : GET/POST/PUT/DELETE /api/admin/testimonials
 *  - Broadcast Notifikasi FCM  : POST /api/admin/notifications/broadcast
 */
const mobileConfig = require('../models/mobileConfig.model');
const device = require('../models/device.model');
const notifier = require('../services/notification.service');
const handler = require('../utils/handler');
const v = require('../utils/validators');
const { logAdminAction } = require('../utils/auditLog');

const CATEGORIES = ['info', 'reminder', 'promo', 'online_class'];

async function sendCategoryNotification(category, { title, body, data = {} }) {
  if (!notifier.isConfigured()) {
    return { skipped: 'FCM belum dikonfigurasi', sent: 0, failed: 0 };
  }
  const tokens = await device.getTokensForAudience(category);
  if (tokens.length === 0) return { sent: 0, failed: 0, total_devices: 0 };
  const result = await notifier.sendMany(tokens, {
    title,
    body,
    data: { ...data, category },
  });
  await device.removeTokens(result.invalid || []);
  return { sent: result.sent, failed: result.failed, total_devices: tokens.length };
}

/* ---------- PROMO / IKLAN HOME ---------- */
const getPromo = handler(async (req, res) => {
  const data = await mobileConfig.getHomePromo();
  res.json({ success: true, message: 'Pengaturan promo home', data });
});

const updatePromo = handler(async (req, res) => {
  const b = req.body || {};
  const title = v.str(b.title, 'title', { max: 120, required: true });
  const headline = v.str(b.headline, 'headline', { max: 255, required: true });
  const price = v.int(b.price, 'price', { min: 0, max: 100000000, required: true });
  const discountCode = v.str(b.discount_code, 'discount_code', { max: 50 });
  const isActive = b.is_active === undefined ? true : Boolean(v.bool(b.is_active, 'is_active', 1));
  let features = [];
  if (Array.isArray(b.features)) {
    features = b.features.map((f) => String(f || '').trim()).filter(Boolean).slice(0, 10);
  }
  const saved = await mobileConfig.saveHomePromo({
    title,
    headline,
    price,
    discount_code: discountCode || null,
    is_active: isActive,
    features,
  });
  await logAdminAction(req, 'Ubah promo/iklan mobile', 'SETTINGS', 'promo', title);

  let notification = null;
  if (b.send_notification) {
    notification = await sendCategoryNotification('promo', {
      title,
      body: headline,
      data: { type: 'promo', discount_code: discountCode || '' },
    });
  }
  res.json({ success: true, message: 'Promo berhasil diperbarui', data: saved, notification });
});

/* ---------- PAKET LANGGANAN / SUBSCRIBER ---------- */
const getSubscriptionPlans = handler(async (req, res) => {
  const data = await mobileConfig.getSubscriptionPlans();
  res.json({ success: true, message: 'Daftar paket langganan', data });
});

const updateSubscriptionPlans = handler(async (req, res) => {
  const raw = req.body && req.body.plans;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 10) {
    throw v.bad('plans harus berupa array berisi 1-10 paket');
  }
  const seen = new Set();
  const plans = raw.map((item, idx) => {
    const months = v.int(item && item.duration_months, `plans[${idx}].duration_months`, { min: 1, max: 36, required: true });
    if (seen.has(months)) throw v.bad(`duration_months ${months} tidak boleh duplikat`);
    seen.add(months);
    const planName = v.str(item && item.plan_name, `plans[${idx}].plan_name`, { max: 100, required: true });
    const amount = v.int(item && item.amount, `plans[${idx}].amount`, { min: 1000, max: 100000000, required: true });
    const description = v.str(item && item.description, `plans[${idx}].description`, { max: 255 }) || '';
    return { duration_months: months, plan_name: planName, amount, description };
  }).sort((a, b) => a.duration_months - b.duration_months);

  const saved = await mobileConfig.saveSubscriptionPlans(plans);
  await logAdminAction(req, 'Ubah paket langganan siswa', 'SETTINGS', 'subscription_plans', `${plans.length} paket`);
  res.json({ success: true, message: 'Paket langganan diperbarui', data: saved });
});

/* ---------- TESTIMONI ALUMNI ---------- */
const listTestimonials = handler(async (req, res) => {
  const data = await mobileConfig.listTestimonials({ activeOnly: false });
  res.json({ success: true, message: 'Daftar testimoni', data });
});

const listPublicTestimonials = handler(async (req, res) => {
  const data = await mobileConfig.listTestimonials({ activeOnly: true });
  res.json({ success: true, message: 'Daftar testimoni aktif', data });
});

function parseTestimonialPayload(b = {}) {
  const rawMessage = b.message !== undefined ? b.message : b.quote;
  const rawPub = b.is_published !== undefined ? b.is_published : b.is_active;
  const rawAvatar = b.avatar_url !== undefined ? b.avatar_url : (b.avatarUrl !== undefined ? b.avatarUrl : b.photo_url);
  const rawGradYear = b.graduation_year !== undefined ? b.graduation_year : b.graduationYear;
  const rawSort = b.sort_order !== undefined ? b.sort_order : b.sortOrder;
  return {
    name: v.str(b.name, 'name', { max: 100, required: true }),
    university: v.str(b.university, 'university', { max: 150 }),
    major: v.str(b.major, 'major', { max: 150 }),
    graduation_year:
      rawGradYear !== undefined && rawGradYear !== null && rawGradYear !== ''
        ? v.int(rawGradYear, 'graduation_year', { min: 2000, max: 2100 })
        : null,
    message: v.str(rawMessage, 'message', { max: 1000, required: true }),
    avatar_url: rawAvatar && String(rawAvatar).trim() ? v.url(String(rawAvatar).trim(), 'avatar_url') : null,
    is_published: rawPub === undefined ? true : Boolean(v.bool(rawPub, 'is_published', 1)),
    sort_order: rawSort !== undefined && rawSort !== '' ? v.int(rawSort, 'sort_order', { min: 0, max: 10000 }) : 0,
  };
}

const createTestimonial = handler(async (req, res) => {
  const payload = parseTestimonialPayload(req.body || {});
  const id = await mobileConfig.createTestimonial(payload);
  const row = await mobileConfig.getTestimonial(id);
  await logAdminAction(req, 'Tambah testimoni', 'SETTINGS', id, payload.name);
  res.status(201).json({ success: true, message: 'Testimoni ditambahkan', data: row });
});

const updateTestimonial = handler(async (req, res) => {
  const id = v.id(req.params.id);
  const payload = parseTestimonialPayload(req.body || {});
  if (!(await mobileConfig.updateTestimonial(id, payload))) throw v.bad('Testimoni tidak ditemukan', 404);
  const row = await mobileConfig.getTestimonial(id);
  await logAdminAction(req, 'Ubah testimoni', 'SETTINGS', id, payload.name);
  res.json({ success: true, message: 'Testimoni diperbarui', data: row });
});

const deleteTestimonial = handler(async (req, res) => {
  const id = v.id(req.params.id);
  const existing = await mobileConfig.getTestimonial(id);
  if (!existing) throw v.bad('Testimoni tidak ditemukan', 404);
  await mobileConfig.deleteTestimonial(id);
  await logAdminAction(req, 'Hapus testimoni', 'SETTINGS', id, existing.name);
  res.json({ success: true, message: 'Testimoni dihapus', data: { id } });
});

/* ---------- BROADCAST NOTIFIKASI (INFO / PROMO / REMINDER / ONLINE_CLASS) ---------- */
const broadcastNotification = handler(async (req, res) => {
  const b = req.body || {};
  const category = v.oneOf(String(b.category || 'info').toLowerCase(), 'category', CATEGORIES, { required: true });
  const title = v.str(b.title, 'title', { max: 120, required: true });
  const body = v.str(b.body, 'body', { max: 500, required: true });

  if (!notifier.isConfigured()) {
    throw v.bad('Layanan notifikasi (FCM) belum dikonfigurasi di server', 503);
  }
  const result = await sendCategoryNotification(category, {
    title,
    body,
    data: { type: `broadcast_${category}` },
  });
  await logAdminAction(req, `Kirim notifikasi ${category}`, 'SETTINGS', category, title);
  res.json({
    success: true,
    message: `Notifikasi ${category} dikirim ke ${result.sent} perangkat`,
    data: { category, title, body, ...result },
  });
});

/* ---------- BANNER PROMO HOME MOBILE ---------- */
const listBanners = handler(async (req, res) => {
  const data = await mobileConfig.listBanners({ activeOnly: false });
  res.json({ success: true, message: 'Daftar banner promo', data });
});

const listPublicBanners = handler(async (req, res) => {
  const data = await mobileConfig.listBanners({ activeOnly: true });
  res.json({ success: true, message: 'Daftar banner aktif', data });
});

const createBanner = handler(async (req, res) => {
  const b = req.body || {};
  const title = v.str(b.title, 'title', { max: 150, required: true });
  const imageUrl = v.url(b.image_url, 'image_url');
  if (!imageUrl) throw v.bad('image_url wajib berupa URL http/https yang valid');
  const linkUrl = b.link_url ? v.url(b.link_url, 'link_url') : null;
  const sortOrder = b.sort_order !== undefined && b.sort_order !== '' ? v.int(b.sort_order, 'sort_order', { min: 0, max: 10000 }) : 1;
  const isActive = b.is_active === undefined ? true : Boolean(v.bool(b.is_active, 'is_active', 1));
  const item = await mobileConfig.createBanner({
    title,
    image_url: imageUrl,
    link_url: linkUrl,
    sort_order: sortOrder,
    is_active: isActive,
  });
  await logAdminAction(req, 'Tambah banner promo', 'SETTINGS', item.id, title);
  res.status(201).json({ success: true, message: 'Banner promo dibuat', data: item });
});

const updateBanner = handler(async (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!id) throw v.bad('ID banner tidak valid');
  const b = req.body || {};
  const patch = {};
  if (b.title !== undefined) patch.title = v.str(b.title, 'title', { max: 150, required: true });
  if (b.image_url !== undefined) {
    const u = v.url(b.image_url, 'image_url');
    if (!u) throw v.bad('image_url wajib berupa URL http/https yang valid');
    patch.image_url = u;
  }
  if (b.link_url !== undefined) patch.link_url = b.link_url ? v.url(b.link_url, 'link_url') : null;
  if (b.sort_order !== undefined && b.sort_order !== '') patch.sort_order = v.int(b.sort_order, 'sort_order', { min: 0, max: 10000 });
  if (b.is_active !== undefined) patch.is_active = Boolean(v.bool(b.is_active, 'is_active', 1));
  const updated = await mobileConfig.updateBanner(id, patch);
  if (!updated) throw v.bad('Banner tidak ditemukan', 404);
  await logAdminAction(req, 'Ubah banner promo', 'SETTINGS', id, updated.title);
  res.json({ success: true, message: 'Banner promo diperbarui', data: updated });
});

const deleteBanner = handler(async (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!id) throw v.bad('ID banner tidak valid');
  const removed = await mobileConfig.deleteBanner(id);
  if (!removed) throw v.bad('Banner tidak ditemukan', 404);
  await logAdminAction(req, 'Hapus banner promo', 'SETTINGS', id, id);
  res.json({ success: true, message: 'Banner promo dihapus', data: { id } });
});

module.exports = {
  sendCategoryNotification,
  getPromo,
  updatePromo,
  getSubscriptionPlans,
  updateSubscriptionPlans,
  listTestimonials,
  listPublicTestimonials,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
  broadcastNotification,
  listBanners,
  listPublicBanners,
  createBanner,
  updateBanner,
  deleteBanner,
};
