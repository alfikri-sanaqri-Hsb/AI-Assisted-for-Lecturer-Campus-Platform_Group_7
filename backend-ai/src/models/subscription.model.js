const crypto = require('crypto');
const pool = require('../config/database');

// Harga 3 bulan dari Figma. Harga 1 dan 6 bulan = perkiraan (makin lama makin hemat per bulan),
// ganti kalau desain Figma punya angka resmi.
const PLANS = {
  1: { name: 'Sahabat Premium 1 Bulan', amount: 65000 },
  3: { name: 'Sahabat Premium 3 Bulan', amount: 175000 },
  6: { name: 'Sahabat Premium 6 Bulan', amount: 299000 },
};

const PAYMENT_METHODS = [
  'qris',
  'kartu_debit_kredit',
  'virtual_account',
  'bank_transfer',
  'va',
  'bca_va',
  'bni_va',
  'bri_va',
  'mandiri_va',
  'permata_va',
  'cimb_va',
];

function getPlans() {
  return Object.entries(PLANS).map(([months, p]) => ({
    duration_months: Number(months),
    plan_name: p.name,
    amount: p.amount,
  }));
}

function getPlan(months) {
  return PLANS[months] || null;
}

function buildRequestHash(months, paymentMethod) {
  return crypto.createHash('sha256').update(`${months}|${paymentMethod}`).digest('hex');
}

async function findByIdempotencyKey(userId, key) {
  const [[row]] = await pool.query(
    'SELECT * FROM subscription_orders WHERE user_id = ? AND idempotency_key = ?',
    [userId, key]
  );
  return row || null;
}

async function findActivePendingOrder(userId, months, paymentMethod) {
  const [[row]] = await pool.query(
    `SELECT * FROM subscription_orders
      WHERE user_id = ? AND duration_months = ? AND payment_method = ?
        AND status = 'pending'
        AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
      ORDER BY id DESC LIMIT 1`,
    [userId, months, paymentMethod]
  );
  return row || null;
}

async function findOrderById(orderId, userId) {
  const [[row]] = await pool.query(
    'SELECT * FROM subscription_orders WHERE id = ? AND user_id = ?',
    [orderId, userId]
  );
  return row || null;
}

async function createOrder({ userId, plan, months, paymentMethod, idempotencyKey, requestHash }) {
  const [result] = await pool.query(
    `INSERT INTO subscription_orders
      (user_id, plan_name, duration_months, amount, payment_method, status, idempotency_key, request_hash)
     VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`,
    [userId, plan.name, months, plan.amount, paymentMethod, idempotencyKey, requestHash]
  );
  return result.insertId;
}

// Dipakai simulasi (userId = pemilik) dan webhook/cek status Midtrans (userId = null). Hanya pesanan 'pending' yang berubah,
// jadi memanggil ulang tidak menambah durasi premium dua kali.
async function settleOrder(orderId, userId, outcome) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[order]] = await conn.query(
      `SELECT * FROM subscription_orders WHERE id = ? ${userId ? 'AND user_id = ?' : ''} FOR UPDATE`,
      userId ? [orderId, userId] : [orderId]
    );
    if (!order) {
      await conn.rollback();
      return { result: 'NOT_FOUND', order: null };
    }
    if (order.status !== 'pending') {
      await conn.rollback();
      return { result: 'UNCHANGED', order };
    }

    if (outcome === 'failed') {
      await conn.query("UPDATE subscription_orders SET status = 'failed' WHERE id = ?", [orderId]);
    } else {
      await conn.query(
        "UPDATE subscription_orders SET status = 'paid', paid_at = NOW() WHERE id = ?",
        [orderId]
      );
      await conn.query(
        `UPDATE users
         SET is_premium = 1,
             premium_until = DATE_ADD(GREATEST(NOW(), COALESCE(premium_until, NOW())), INTERVAL ? MONTH)
         WHERE id = ?`,
        [order.duration_months, order.user_id]
      );
    }

    await conn.commit();
    const updated = await findOrderById(orderId, order.user_id);
    return { result: 'UPDATED', order: updated };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function setPaymentLink(orderId, token, url) {
  await pool.query('UPDATE subscription_orders SET snap_token = ?, payment_url = ? WHERE id = ?', [token, url, orderId]);
}

async function findOrderByIdAny(orderId) {
  const [[row]] = await pool.query('SELECT * FROM subscription_orders WHERE id = ?', [orderId]);
  return row || null;
}

async function getCustomer(userId) {
  const [[row]] = await pool.query(
    'SELECT u.email, p.full_name AS name FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id WHERE u.id = ?',
    [userId]
  );
  return row || { email: '', name: '' };
}

async function expireOldPremium() {
  await pool.query(
    'UPDATE users SET is_premium = 0 WHERE is_premium = 1 AND premium_until IS NOT NULL AND premium_until < NOW()'
  );
}

async function getStatus(userId) {
  const [[user]] = await pool.query(
    'SELECT is_premium, premium_until FROM users WHERE id = ?',
    [userId]
  );
  const [[lastOrder]] = await pool.query(
    `SELECT id, plan_name, duration_months, amount, payment_method, status, paid_at, payment_url, snap_token
     FROM subscription_orders WHERE user_id = ? ORDER BY id DESC LIMIT 1`,
    [userId]
  );
  return { user: user || { is_premium: 0, premium_until: null }, lastOrder: lastOrder || null };
}

module.exports = {
  PAYMENT_METHODS,
  getPlans,
  getPlan,
  buildRequestHash,
  findByIdempotencyKey,
  findActivePendingOrder,
  findOrderById,
  createOrder,
  settleOrder,
  setPaymentLink,
  findOrderByIdAny,
  getCustomer,
  expireOldPremium,
  getStatus,
};