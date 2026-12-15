/**
 * MAILER — Brevo Transactional Email HTTPS API
 * Mengirim email OTP Reset Password lewat HTTPS (anti-timeout & tidak diblokir Railway).
 */

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const BREVO_TIMEOUT_MS = 8000;

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Template HTML Email OTP (inline CSS, responsif Gmail HP & Desktop, aman di dark mode).
 */
function buildOtpEmailHtml({ userName = '', otpCode, expiryMinutes = 15 }) {
  const safeName = escapeHtml(userName).trim();
  const greeting = safeName ? `Halo, ${safeName}` : 'Halo, Sahabat Alfary';
  const safeCode = escapeHtml(otpCode);
  const minutes = Number(expiryMinutes) || 15;

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>Kode Verifikasi Reset Password — Sahabat Alfary</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F7FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F4F7FB;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 8px 28px rgba(15,42,90,0.08);border:1px solid #E2E8F0;">
          <!-- Header Banner -->
          <tr>
            <td style="background-color:#0F2A5A;background-image:linear-gradient(135deg,#0F2A5A 0%,#1E40AF 100%);padding:28px 32px;text-align:center;">
              <div style="font-size:20px;font-weight:800;letter-spacing:0.2px;color:#FFFFFF;line-height:1.3;">
                Sahabat Alfary
              </div>
              <div style="font-size:13px;font-weight:500;color:#DBEAFE;margin-top:4px;letter-spacing:0.3px;">
                Platform Belajar UTBK
              </div>
            </td>
          </tr>

          <!-- Konten Utama -->
          <tr>
            <td style="padding:32px 32px 24px 32px;background-color:#FFFFFF;">
              <p style="margin:0 0 12px 0;font-size:18px;font-weight:700;color:#0F2A5A;line-height:1.4;">
                ${greeting},
              </p>
              <p style="margin:0 0 24px 0;font-size:14px;color:#475569;line-height:1.65;">
                Kami menerima permintaan untuk mengatur ulang kata sandi akun <strong style="color:#0F2A5A;">Sahabat Alfary</strong> kamu. Gunakan kode verifikasi (OTP) di bawah ini pada aplikasi untuk melanjutkan proses reset password:
              </p>

              <!-- Kotak Kode OTP -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;">
                <tr>
                  <td align="center">
                    <div style="display:inline-block;background-color:#EFF6FF;border:2px dashed #BFDBFE;border-radius:12px;padding:18px 32px;text-align:center;">
                      <span style="font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:800;letter-spacing:8px;color:#0F2A5A;line-height:1.2;">${safeCode}</span>
                    </div>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 16px 0;font-size:14px;color:#1E293B;text-align:center;line-height:1.6;">
                Kode ini berlaku selama <strong style="color:#1E40AF;">${minutes} menit</strong>.
              </p>

              <!-- Catatan Keamanan -->
              <div style="background-color:#F8FAFC;border-left:4px solid #1E40AF;border-radius:8px;padding:14px 16px;margin-top:20px;">
                <p style="margin:0;font-size:12.5px;color:#475569;line-height:1.6;">
                  <strong style="color:#0F2A5A;">Catatan Keamanan:</strong> Jangan bagikan kode ini kepada siapa pun, termasuk pihak yang mengaku dari tim Sahabat Alfary. Abaikan email ini jika kamu tidak merasa meminta reset password.
                </p>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F8FAFC;border-top:1px solid #E2E8F0;padding:18px 32px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#94A3B8;line-height:1.5;">
                Email ini dikirim secara otomatis, mohon tidak membalas.<br />
                &copy; 2026 Sahabat Alfary
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Kirim kode OTP reset password melalui Brevo Transactional Email HTTPS API.
 * Timeout ketat 8 detik agar tidak pernah menggantung di Railway.
 */
async function sendResetCode(email, code, ttlMinutes = 15, options = {}) {
  const apiKey = (process.env.BREVO_API_KEY || '').trim();
  const senderEmail = (process.env.EMAIL_FROM || process.env.BREVO_SENDER_EMAIL || '').trim();
  const senderName = (process.env.EMAIL_FROM_NAME || process.env.BREVO_SENDER_NAME || 'Sahabat Alfary').trim();
  const userName = options.userName ? String(options.userName).trim() : '';

  if (!apiKey || !senderEmail) {
    console.warn(
      `[MAILER/BREVO] BREVO_API_KEY atau EMAIL_FROM belum diisi. Kode reset untuk ${email}: ${code}`
    );
    const err = new Error('Layanan email OTP belum dikonfigurasi di server. Hubungi administrator.');
    err.statusCode = 503;
    throw err;
  }

  const htmlContent = buildOtpEmailHtml({
    userName,
    otpCode: code,
    expiryMinutes: ttlMinutes,
  });

  const payload = {
    sender: {
      name: senderName,
      email: senderEmail,
    },
    to: [
      userName ? { email, name: userName } : { email },
    ],
    subject: 'Kode Verifikasi Reset Password — Sahabat Alfary',
    htmlContent,
    textContent: `Halo${userName ? ` ${userName}` : ''},\n\nKode verifikasi reset password Sahabat Alfary kamu adalah: ${code}\nKode ini berlaku selama ${ttlMinutes} menit.\n\nJangan bagikan kode ini kepada siapa pun. Abaikan email ini jika kamu tidak meminta reset password.\n\n© 2026 Sahabat Alfary`,
  };

  try {
    const res = await fetch(BREVO_ENDPOINT, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error(
        `[MAILER/BREVO] Gagal kirim OTP ke ${email} | HTTP ${res.status} | Response: ${errBody}`
      );
      const err = new Error('Gagal mengirim kode verifikasi ke email. Silakan coba lagi beberapa saat lagi.');
      err.statusCode = 502;
      throw err;
    }

    const data = await res.json().catch(() => ({}));
    console.log(`[MAILER/BREVO] Kode OTP berhasil dikirim ke ${email} (messageId=${data.messageId || '-'})`);
    return { sent: true, provider: 'brevo', messageId: data.messageId || null };
  } catch (err) {
    if (err && err.statusCode) throw err;
    const isTimeout = err && (err.name === 'TimeoutError' || err.name === 'AbortError');
    console.error(
      `[MAILER/BREVO] Exception saat kirim OTP ke ${email}:`,
      isTimeout ? `Timeout > ${BREVO_TIMEOUT_MS}ms` : err.message
    );
    const wrapped = new Error(
      isTimeout
        ? 'Layanan email tidak merespons tepat waktu. Silakan coba lagi.'
        : 'Gagal menghubungi layanan pengiriman email. Silakan coba lagi.'
    );
    wrapped.statusCode = 503;
    throw wrapped;
  }
}

module.exports = { sendResetCode, buildOtpEmailHtml };
