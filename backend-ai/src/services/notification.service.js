/**
 * PENGIRIM NOTIFIKASI (Firebase Cloud Messaging, API HTTP v1)
 * Tanpa library tambahan: tanda tangan JWT memakai modul crypto bawaan Node, kirim memakai fetch bawaan Node 18+.
 * Rahasia (FCM_PROJECT_ID, FCM_CLIENT_EMAIL, FCM_PRIVATE_KEY) hanya dari .env, tidak pernah di kode/repo.
 */
const crypto = require('node:crypto');

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const BATCH = 20;

let cached = { token: null, expiresAt: 0 };

function isConfigured() {
  return Boolean(process.env.FCM_PROJECT_ID && process.env.FCM_CLIENT_EMAIL && process.env.FCM_PRIVATE_KEY);
}

const b64url = (input) => Buffer.from(input).toString('base64url');

// Di file .env baris baru pada kunci ditulis sebagai \n, kembalikan ke baris baru asli
function privateKey() {
  return String(process.env.FCM_PRIVATE_KEY || '').replace(/\\n/g, '\n');
}

function signJwt(nowSec) {
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({
    iss: process.env.FCM_CLIENT_EMAIL, scope: SCOPE, aud: TOKEN_URL, iat: nowSec, exp: nowSec + 3600,
  }));
  const signature = crypto.sign('RSA-SHA256', Buffer.from(`${header}.${payload}`), privateKey()).toString('base64url');
  return `${header}.${payload}.${signature}`;
}

async function getAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  if (cached.token && cached.expiresAt - 60 > now) return cached.token;

  const res = await globalThis.fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: signJwt(now) }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.access_token) {
    throw new Error(`Gagal mengambil akses FCM (${res.status}): ${json.error_description || json.error || 'tidak diketahui'}`);
  }
  cached = { token: json.access_token, expiresAt: now + (Number(json.expires_in) || 3600) };
  return cached.token;
}

// FCM mewajibkan semua nilai "data" berupa teks
function stringifyData(data = {}) {
  return Object.fromEntries(Object.entries(data).map(([k, val]) => [k, String(val)]));
}

// Hasil: 'ok' | 'invalid' (token mati, hapus dari database) | 'error'
async function sendOne(accessToken, token, { title, body, data }) {
  const res = await globalThis.fetch(
    `https://fcm.googleapis.com/v1/projects/${process.env.FCM_PROJECT_ID}/messages:send`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: { token, notification: { title, body }, data: stringifyData(data), android: { priority: 'high' } },
      }),
    }
  );
  if (res.ok) return 'ok';
  const json = await res.json().catch(() => ({}));
  const details = (json.error && json.error.details) || [];
  if (res.status === 404 || details.some((d) => d.errorCode === 'UNREGISTERED')) return 'invalid';
  return 'error';
}

// Mengembalikan { sent, failed, invalid: [token yang sudah mati] }
async function sendMany(tokens, message) {
  const out = { sent: 0, failed: 0, invalid: [] };
  if (!tokens.length) return out;
  const accessToken = await getAccessToken();
  for (let i = 0; i < tokens.length; i += BATCH) {
    const chunk = tokens.slice(i, i + BATCH);
    // eslint-disable-next-line no-await-in-loop
    const results = await Promise.all(chunk.map((t) => sendOne(accessToken, t, message).catch(() => 'error')));
    results.forEach((r, idx) => {
      if (r === 'ok') out.sent += 1;
      else {
        out.failed += 1;
        if (r === 'invalid') out.invalid.push(chunk[idx]);
      }
    });
  }
  return out;
}

function resetCache() { cached = { token: null, expiresAt: 0 }; }

module.exports = { isConfigured, sendMany, signJwt, resetCache };
