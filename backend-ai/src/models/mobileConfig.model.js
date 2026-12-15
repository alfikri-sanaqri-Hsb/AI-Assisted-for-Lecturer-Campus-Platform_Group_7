/**
 * MODEL KONFIGURASI MOBILE YANG DIKELOLA ADMIN
 * - Promo/Iklan Home (admin_settings.key = 'mobile_home_promo')
 * - Paket Langganan Premium (admin_settings.key = 'subscription_plans')
 * - Testimoni Alumni (tabel testimonials)
 */
const pool = require('../config/database');

const DEFAULT_PROMO = {
  title: 'SNBT 2026 Terbaru',
  headline: 'Kuasai Materi dengan Mentoring Live Interaktif',
  price: 65000,
  discount_code: null,
  is_active: true,
  features: [
    'Mentoring live 2x per minggu',
    'Pembahasan soal dan review materi',
    'Strategi dan tips tembus kampus impian',
  ],
};

const DEFAULT_PLANS = [
  { duration_months: 1, plan_name: 'Sahabat Premium 1 Bulan', amount: 65000, description: 'Akses penuh 1 bulan' },
  { duration_months: 3, plan_name: 'Sahabat Premium 3 Bulan', amount: 175000, description: 'Paling populer, lebih hemat' },
  { duration_months: 6, plan_name: 'Sahabat Premium 6 Bulan', amount: 299000, description: 'Hemat maksimal sampai UTBK' },
];

async function readSettingJson(key, fallback) {
  try {
    const [[row]] = await pool.query('SELECT `value` FROM admin_settings WHERE `key` = ? LIMIT 1', [key]);
    if (!row || !row.value) return fallback;
    const parsed = JSON.parse(row.value);
    return parsed || fallback;
  } catch {
    return fallback;
  }
}

async function writeSettingJson(key, value) {
  const serialized = JSON.stringify(value);
  await pool.query(
    'INSERT INTO admin_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
    [key, serialized]
  );
  return value;
}

async function getHomePromo() {
  const data = await readSettingJson('mobile_home_promo', DEFAULT_PROMO);
  return { ...DEFAULT_PROMO, ...data };
}

async function saveHomePromo(promo) {
  return writeSettingJson('mobile_home_promo', promo);
}

async function getSubscriptionPlans() {
  const rows = await readSettingJson('subscription_plans', DEFAULT_PLANS);
  if (!Array.isArray(rows) || rows.length === 0) return DEFAULT_PLANS;
  return rows.map((p) => ({
    duration_months: Number(p.duration_months),
    plan_name: String(p.plan_name),
    amount: Number(p.amount),
    description: p.description ? String(p.description) : '',
  }));
}

async function saveSubscriptionPlans(plans) {
  return writeSettingJson('subscription_plans', plans);
}

// ---- Testimoni ----
function mapTestimonialRow(r) {
  const pub = Boolean(r.is_published);
  return {
    id: Number(r.id),
    name: r.name,
    university: r.university || null,
    major: r.major || null,
    graduation_year: r.graduation_year ? Number(r.graduation_year) : null,
    message: r.message || '',
    quote: r.message || '',
    avatar_url: r.avatar_url || null,
    photo_url: r.avatar_url || null,
    is_published: pub,
    is_active: pub,
    sort_order: Number(r.sort_order || 0),
  };
}

async function listTestimonials({ activeOnly = false } = {}) {
  const where = activeOnly ? 'WHERE is_published = 1' : '';
  const [rows] = await pool.query(
    `SELECT id, name, university, major, graduation_year, message, avatar_url, is_published, sort_order
       FROM testimonials ${where}
      ORDER BY sort_order ASC, id DESC`
  );
  return rows.map(mapTestimonialRow);
}

async function getTestimonial(id) {
  const [[row]] = await pool.query(
    'SELECT id, name, university, major, graduation_year, message, avatar_url, is_published, sort_order FROM testimonials WHERE id = ?',
    [id]
  );
  return row ? mapTestimonialRow(row) : null;
}

async function createTestimonial({ name, university, major, graduation_year, message, avatar_url, is_published, sort_order }) {
  const [r] = await pool.query(
    `INSERT INTO testimonials (name, university, major, graduation_year, message, avatar_url, is_published, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      name,
      university || null,
      major || null,
      graduation_year ? Number(graduation_year) : null,
      message || null,
      avatar_url || null,
      is_published ? 1 : 0,
      Number(sort_order || 0),
    ]
  );
  return r.insertId;
}

async function updateTestimonial(id, { name, university, major, graduation_year, message, avatar_url, is_published, sort_order }) {
  const [r] = await pool.query(
    `UPDATE testimonials
        SET name = ?, university = ?, major = ?, graduation_year = ?, message = ?, avatar_url = ?, is_published = ?, sort_order = ?
      WHERE id = ?`,
    [
      name,
      university || null,
      major || null,
      graduation_year ? Number(graduation_year) : null,
      message || null,
      avatar_url || null,
      is_published ? 1 : 0,
      Number(sort_order || 0),
      id,
    ]
  );
  return r.affectedRows > 0;
}

async function deleteTestimonial(id) {
  const [r] = await pool.query('DELETE FROM testimonials WHERE id = ?', [id]);
  return r.affectedRows > 0;
}

// ---- Banner Promo Home Mobile (disimpan di admin_settings.key = 'mobile_banners') ----
const DEFAULT_BANNERS = [];

async function listBanners({ activeOnly = false } = {}) {
  const rows = await readSettingJson('mobile_banners', DEFAULT_BANNERS);
  const list = Array.isArray(rows) ? rows : [];
  const normalized = list
    .map((b, idx) => ({
      id: String(b.id || `banner-${idx + 1}`),
      title: String(b.title || ''),
      image_url: String(b.image_url || ''),
      link_url: b.link_url ? String(b.link_url) : null,
      sort_order: Number(b.sort_order || 0),
      is_active: b.is_active !== false,
      created_at: b.created_at || new Date().toISOString(),
    }))
    .sort((a, b) => a.sort_order - b.sort_order);
  return activeOnly ? normalized.filter((b) => b.is_active) : normalized;
}

async function createBanner({ title, image_url, link_url, sort_order, is_active }) {
  const list = await listBanners();
  const item = {
    id: `bnr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title,
    image_url,
    link_url: link_url || null,
    sort_order: Number(sort_order || list.length + 1),
    is_active: is_active !== false,
    created_at: new Date().toISOString(),
  };
  list.push(item);
  await writeSettingJson('mobile_banners', list);
  return item;
}

async function updateBanner(id, patch) {
  const list = await listBanners();
  const idx = list.findIndex((b) => String(b.id) === String(id));
  if (idx === -1) return null;
  list[idx] = {
    ...list[idx],
    ...(patch.title !== undefined ? { title: patch.title } : {}),
    ...(patch.image_url !== undefined ? { image_url: patch.image_url } : {}),
    ...(patch.link_url !== undefined ? { link_url: patch.link_url || null } : {}),
    ...(patch.sort_order !== undefined ? { sort_order: Number(patch.sort_order) } : {}),
    ...(patch.is_active !== undefined ? { is_active: Boolean(patch.is_active) } : {}),
  };
  await writeSettingJson('mobile_banners', list);
  return list[idx];
}

async function deleteBanner(id) {
  const list = await listBanners();
  const next = list.filter((b) => String(b.id) !== String(id));
  if (next.length === list.length) return false;
  await writeSettingJson('mobile_banners', next);
  return true;
}

module.exports = {
  DEFAULT_PROMO,
  DEFAULT_PLANS,
  getHomePromo,
  saveHomePromo,
  getSubscriptionPlans,
  saveSubscriptionPlans,
  listTestimonials,
  getTestimonial,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
  listBanners,
  createBanner,
  updateBanner,
  deleteBanner,
};
