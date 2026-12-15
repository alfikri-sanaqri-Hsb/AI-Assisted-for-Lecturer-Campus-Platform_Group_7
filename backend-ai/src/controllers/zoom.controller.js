const jwt = require('jsonwebtoken');

const SIGNATURE_TTL_SECONDS = 2 * 60 * 60; // 2 jam

/**
 * POST /api/zoom/signature
 * Body: { meetingNumber: "123 456 7890", role: 0 }
 * Menghasilkan JWT HS256 untuk Zoom Meeting SDK for Web.
 */
function createZoomSignature(req, res) {
  const sdkKey = (process.env.ZOOM_SDK_CLIENT_ID || '').trim();
  const sdkSecret = (process.env.ZOOM_SDK_CLIENT_SECRET || '').trim();

  if (!sdkKey || !sdkSecret) {
    return res.status(503).json({
      success: false,
      message: 'Zoom Meeting SDK belum dikonfigurasi di server (ZOOM_SDK_CLIENT_ID / ZOOM_SDK_CLIENT_SECRET kosong).',
    });
  }

  const body = req.body || {};
  const rawMn = body.meetingNumber !== undefined ? body.meetingNumber : body.meeting_number;
  if (rawMn === undefined || rawMn === null || String(rawMn).trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'meetingNumber wajib diisi',
    });
  }

  // Bersihkan spasi, tanda hubung (-), atau karakter non-digit
  const mn = String(rawMn).replace(/[\s-]+/g, '').trim();
  if (!/^\d{9,15}$/.test(mn)) {
    return res.status(400).json({
      success: false,
      message: 'Format meetingNumber tidak valid (harus 9–15 digit angka)',
    });
  }

  const rawRole = body.role === undefined || body.role === null || body.role === '' ? 0 : Number(body.role);
  if (rawRole !== 0 && rawRole !== 1) {
    return res.status(400).json({
      success: false,
      message: 'role harus 0 (peserta) atau 1 (host)',
    });
  }

  const iat = Math.floor(Date.now() / 1000) - 30;
  const exp = iat + SIGNATURE_TTL_SECONDS;

  const payload = {
    appKey: sdkKey,
    sdkKey,
    mn,
    role: rawRole,
    iat,
    exp,
    tokenExp: exp,
  };

  const signature = jwt.sign(payload, sdkSecret, { algorithm: 'HS256' });

  return res.status(200).json({
    success: true,
    message: 'Zoom SDK signature berhasil dibuat',
    data: {
      signature,
      sdkKey,
      meetingNumber: mn,
      role: rawRole,
      expiresAt: new Date(exp * 1000).toISOString(),
    },
  });
}

module.exports = { createZoomSignature };
