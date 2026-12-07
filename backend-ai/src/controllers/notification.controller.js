/**
 * NOTIFIKASI: aplikasi mendaftarkan token perangkat (FCM) setelah login, dan menghapusnya saat logout.
 */
const device = require('../models/device.model');
const notifier = require('../services/notification.service');
const handler = require('../utils/handler');
const v = require('../utils/validators');

const PLATFORMS = ['android', 'ios', 'web'];
const lastTest = new Map(); // userId -> waktu uji terakhir (batasi spam)

function tokenFrom(body) {
  const token = v.str(body.token, 'token', { max: 512, required: true });
  if (token.length < 20 || /\s/.test(token)) throw v.bad('token tidak valid');
  return token;
}

const registerDevice = handler(async (req, res) => {
  const token = tokenFrom(req.body);
  const platform = v.oneOf(req.body.platform, 'platform', PLATFORMS) || 'android';
  await device.registerToken(req.user.id, token, platform);
  res.status(201).json({ success: true, message: 'Perangkat terdaftar untuk notifikasi', data: { platform } });
});

const unregisterDevice = handler(async (req, res) => {
  const removed = await device.removeToken(req.user.id, tokenFrom(req.body));
  res.json({ success: true, message: 'Perangkat dihapus dari notifikasi', data: { removed: removed > 0 } });
});

// Kirim notifikasi uji ke perangkat milik sendiri (untuk mengecek FCM dan izin notifikasi di HP)
const sendTest = handler(async (req, res) => {
  if (!notifier.isConfigured()) throw v.bad('Layanan notifikasi (FCM) belum dikonfigurasi di server', 503);
  const last = lastTest.get(req.user.id) || 0;
  if (Date.now() - last < 10000) throw v.bad('Tunggu 10 detik sebelum uji berikutnya', 429);
  lastTest.set(req.user.id, Date.now());

  const tokens = await device.getTokensForUser(req.user.id);
  if (tokens.length === 0) throw v.bad('Belum ada perangkat terdaftar. Daftarkan token lewat POST /api/notifications/devices', 404);

  const result = await notifier.sendMany(tokens, {
    title: 'Tes notifikasi Sahabat AlFaRy',
    body: 'Kalau kamu membaca ini, notifikasi sudah berjalan.',
    data: { type: 'test' },
  });
  await device.removeTokens(result.invalid);
  res.json({ success: true, message: 'Notifikasi uji dikirim', data: { sent: result.sent, failed: result.failed } });
});

module.exports = { registerDevice, unregisterDevice, sendTest };
