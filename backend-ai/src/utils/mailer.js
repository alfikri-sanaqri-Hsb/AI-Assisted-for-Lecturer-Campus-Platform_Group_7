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
 * Template HTML Email OTP — Clean Rounded Ticket Card Style (Blue & White Sahabat Alfary).
 * Inline CSS penuh agar rapi di Gmail Android, iOS, & Desktop.
 */
function buildOtpEmailHtml({ userName = '', otpCode, expiryMinutes = 15 }) {
  const safeName = escapeHtml(userName).trim();
  const greeting = safeName ? `Halo, ${safeName}` : 'Halo, Sahabat Alfary';
  const digits = String(otpCode || '').trim().split('');
  const minutes = Number(expiryMinutes) || 15;

  const digitCells = digits
    .map(
      (d) => `
        <td align="center" style="padding:0 4px;">
          <div style="width:46px;height:54px;line-height:54px;background-color:#F0F9FF;border:1.5px solid #38BDF8;border-radius:12px;font-family:'Courier New',Courier,monospace;font-size:26px;font-weight:800;color:#0F2A5A;text-align:center;">
            ${escapeHtml(d)}
          </div>
        </td>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light only" />
  <meta name="supported-color-schemes" content="light" />
  <title>Verifikasi Reset Password — Sahabat Alfary</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F2A5A;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F1F5F9;padding:32px 14px;">
    <tr>
      <td align="center">
        <!-- Clean Rounded Ticket Card -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background-color:#FFFFFF;border-radius:24px;overflow:hidden;border:1px solid #E2E8F0;box-shadow:0 12px 32px rgba(15,42,90,0.08);">
          <!-- Strip Aksen Gradien Biru Cerah -->
          <tr>
            <td style="height:6px;line-height:6px;font-size:0;background-color:#0095FF;background-image:linear-gradient(90deg,#0095FF 0%,#1E40AF 100%);">&nbsp;</td>
          </tr>

          <!-- Header Bersih & Terang -->
          <tr>
            <td align="center" style="padding:28px 28px 22px 28px;background-color:#FFFFFF;">
              <div style="width:56px;height:56px;line-height:56px;border-radius:999px;background-color:#E0F2FE;text-align:center;font-size:26px;margin:0 auto 14px auto;">
                &#128274;
              </div>
              <h1 style="margin:0;font-size:21px;font-weight:800;color:#0F2A5A;letter-spacing:-0.3px;line-height:1.3;">
                Verifikasi Reset Password
              </h1>
              <p style="margin:6px 0 0 0;font-size:13px;font-weight:600;color:#0095FF;letter-spacing:0.1px;">
                Sahabat Alfary &bull; Platform Belajar UTBK
              </p>
            </td>
          </tr>

          <!-- Garis Pemisah Tiket Atas -->
          <tr>
            <td style="padding:0 24px;background-color:#FFFFFF;">
              <div style="border-top:1.5px dashed #CBD5E1;height:1px;line-height:1px;font-size:0;">&nbsp;</div>
            </td>
          </tr>

          <!-- Isi & 6 Kotak Kode OTP -->
          <tr>
            <td style="padding:24px 28px 26px 28px;background-color:#FFFFFF;text-align:center;">
              <p style="margin:0 0 6px 0;font-size:16px;font-weight:700;color:#0F2A5A;line-height:1.4;">
                ${greeting},
              </p>
              <p style="margin:0 0 22px 0;font-size:13.5px;color:#475569;line-height:1.6;">
                Masukkan 6 digit kode verifikasi berikut di aplikasi untuk mengatur ulang kata sandi akun kamu:
              </p>

              <!-- 6 Kotak Digit OTP Berjejer Rapi -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 20px auto;">
                <tr>
                  ${digitCells}
                </tr>
              </table>

              <!-- Badge Masa Berlaku -->
              <div style="display:inline-block;background-color:#FFFBEB;border:1px solid #FDE68A;border-radius:999px;padding:6px 14px;font-size:12px;font-weight:700;color:#B45309;">
                &#9201; Berlaku selama ${minutes} menit
              </div>
            </td>
          </tr>

          <!-- Garis Pemisah Tiket Bawah -->
          <tr>
            <td style="padding:0 24px;background-color:#FFFFFF;">
              <div style="border-top:1.5px dashed #CBD5E1;height:1px;line-height:1px;font-size:0;">&nbsp;</div>
            </td>
          </tr>

          <!-- Catatan Keamanan & Footer -->
          <tr>
            <td style="padding:20px 28px 24px 28px;background-color:#F8FAFC;text-align:center;">
              <p style="margin:0 0 12px 0;font-size:12px;color:#64748B;line-height:1.6;">
                Jangan bagikan kode ini kepada siapa pun. Abaikan email ini jika kamu tidak merasa meminta reset password.
              </p>
              <p style="margin:0;font-size:11.5px;font-weight:600;color:#94A3B8;">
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
