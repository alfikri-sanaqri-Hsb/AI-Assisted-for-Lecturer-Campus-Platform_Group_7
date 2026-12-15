/**
 * Penyedia pembayaran: Midtrans Snap. Tanpa library tambahan (fetch bawaan Node + crypto).
 * Kunci rahasia (MIDTRANS_SERVER_KEY) hanya dibaca dari .env di server.
 * Sandbox (uji coba, uang tidak sungguhan) aktif selama MIDTRANS_IS_PRODUCTION bukan "true".
 */
const crypto = require('crypto');

const isProduction = () => process.env.MIDTRANS_IS_PRODUCTION === 'true';
const serverKey = () => process.env.MIDTRANS_SERVER_KEY || '';
const snapUrl = () => (isProduction() ? 'https://app.midtrans.com/snap/v1/transactions' : 'https://app.sandbox.midtrans.com/snap/v1/transactions');
const statusUrl = (id) => `${isProduction() ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com'}/v2/${encodeURIComponent(id)}/status`;

const isEnabled = () => (process.env.PAYMENT_MODE || 'simulation') === 'midtrans';
const authHeader = () => `Basic ${Buffer.from(`${serverKey()}:`).toString('base64')}`;

// ID pesanan di Midtrans = "SAL-<id pesanan>" (unik, mudah dikembalikan ke id kita)
const toGatewayOrderId = (orderId) => `SAL-${orderId}`;
function fromGatewayOrderId(gatewayId) {
  const m = /^SAL-(\d+)$/.exec(String(gatewayId || ''));
  return m ? Number(m[1]) : null;
}

const MIDTRANS_TIMEOUT_MS = 25000;

async function callMidtrans(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MIDTRANS_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: authHeader(),
        ...(options && options.headers),
      },
    });
  } catch (e) {
    const err = new Error(e.name === 'AbortError'
      ? 'Penyedia pembayaran tidak merespons tepat waktu'
      : 'Tidak dapat menghubungi penyedia pembayaran');
    err.statusCode = 502;
    throw err;
  } finally {
    clearTimeout(timer);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok && !(json && json.status_code)) {
    const err = new Error('Penyedia pembayaran tidak merespons dengan benar');
    err.statusCode = 502;
    throw err;
  }
  return json;
}

// Membuat transaksi Snap -> { token, redirect_url }
async function createSnapTransaction({ order, customer }) {
  if (!serverKey()) {
    const err = new Error('Pembayaran belum dikonfigurasi di server (MIDTRANS_SERVER_KEY kosong)');
    err.statusCode = 503;
    throw err;
  }
  const amount = Math.round(Number(order.amount));
  const customerDetails = {
    first_name: String((customer && customer.name) || 'Siswa').trim().slice(0, 50) || 'Siswa',
  };
  if (customer && customer.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(customer.email).trim())) {
    customerDetails.email = String(customer.email).trim();
  }
  const VA_CHANNELS = ['bca_va', 'bni_va', 'bri_va', 'echannel', 'permata_va', 'cimb_va', 'other_va'];
  const ENABLED_MAP = {
    virtual_account: VA_CHANNELS,
    bank_transfer: VA_CHANNELS,
    va: VA_CHANNELS,
    bca_va: ['bca_va'],
    bni_va: ['bni_va'],
    bri_va: ['bri_va'],
    mandiri_va: ['echannel'],
    permata_va: ['permata_va'],
    cimb_va: ['cimb_va'],
  };
  const enabledPayments = ENABLED_MAP[String(order.payment_method || '').toLowerCase()];

  const body = {
    transaction_details: { order_id: toGatewayOrderId(order.id), gross_amount: amount },
    item_details: [{ id: `premium-${order.duration_months}`, price: amount, quantity: 1, name: String(order.plan_name).slice(0, 50) }],
    customer_details: customerDetails,
    ...(enabledPayments ? { enabled_payments: enabledPayments } : {}),
  };
  const json = await callMidtrans(snapUrl(), { method: 'POST', body: JSON.stringify(body) });
  if (!json || !json.token || !json.redirect_url) {
    const err = new Error('Gagal membuat tautan pembayaran');
    err.statusCode = 502;
    throw err;
  }
  return { token: json.token, redirect_url: json.redirect_url };
}

// Cek status langsung ke Midtrans (dipakai tombol "Cek status pembayaran")
async function getTransactionStatus(orderId) {
  return callMidtrans(statusUrl(toGatewayOrderId(orderId)), { method: 'GET' });
}

// signature_key = SHA512(order_id + status_code + gross_amount + serverKey)
function verifySignature(payload) {
  if (!payload || !serverKey() || typeof payload.signature_key !== 'string') return false;
  if (payload.order_id === undefined || payload.status_code === undefined || payload.gross_amount === undefined) return false;
  const expected = crypto.createHash('sha512')
    .update(`${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey()}`)
    .digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(payload.signature_key);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// 'paid' | 'failed' | 'pending'
function mapStatus(payload) {
  const t = payload && payload.transaction_status;
  if (t === 'settlement') return 'paid';
  if (t === 'capture') {
    if (payload.fraud_status === 'deny') return 'failed';
    if (!payload.fraud_status || payload.fraud_status === 'accept') return 'paid';
    return 'pending';
  }
  if (['deny', 'cancel', 'expire', 'failure'].includes(t)) return 'failed';
  return 'pending';
}

module.exports = {
  isEnabled, toGatewayOrderId, fromGatewayOrderId, createSnapTransaction, getTransactionStatus, verifySignature, mapStatus,
};
