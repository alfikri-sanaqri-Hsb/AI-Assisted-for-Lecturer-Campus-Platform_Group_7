const crypto = require('crypto');
const pool = require('../config/database');
const userModel = require('../models/user.model');
const { hashPassword, comparePassword } = require('../utils/password');
const { sendResetCode } = require('../utils/mailer');

const CODE_TTL_MINUTES = 15;
const MAX_ATTEMPTS = 5;
const MIN_PASSWORD_LENGTH = 8;

const MAX_CODES_PER_HOUR = 5;
const LOCKOUT_MINUTES = 15;
const LOCKOUT_ATTEMPTS = 5;

function makeCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

async function countRecentCodes(email) {
  const [[row]] = await pool.query(
    'SELECT COUNT(*) AS total FROM password_resets WHERE email = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)',
    [email]
  );
  return Number(row.total);
}

async function countRecentWrongAttempts(email) {
  const [[row]] = await pool.query(
    `SELECT COALESCE(SUM(attempts), 0) AS total FROM password_resets
      WHERE email = ? AND used_at IS NULL AND created_at >= DATE_SUB(NOW(), INTERVAL ${LOCKOUT_MINUTES} MINUTE)`,
    [email]
  );
  return Number(row.total);
}

async function checkLockout(email) {
  const wrong = await countRecentWrongAttempts(email);
  if (wrong >= LOCKOUT_ATTEMPTS) {
    return `Terlalu banyak percobaan salah. Coba lagi dalam ${LOCKOUT_MINUTES} menit.`;
  }
  return null;
}

// POST /api/auth/password-reset/request (alias: /api/auth/forgot-password)
const requestReset = async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (!email || !String(email).includes('@')) {
      return res.status(400).json({ success: false, message: 'Email tidak valid' });
    }
    const normalized = String(email).trim().toLowerCase();
    const user = await userModel.findUserByEmail(normalized);
    if (user) {
      const locked = await checkLockout(normalized);
      if (locked) {
        return res.status(429).json({ success: false, message: locked });
      }
      const recent = await countRecentCodes(normalized);
      if (recent >= MAX_CODES_PER_HOUR) {
        return res.status(429).json({
          success: false,
          message: `Maksimal ${MAX_CODES_PER_HOUR} kode reset per jam. Coba lagi nanti.`,
        });
      }
      const code = makeCode();
      const expiresAt = new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000);
      await pool.query(
        'INSERT INTO password_resets (email, code, expires_at) VALUES (?, ?, ?)',
        [normalized, code, expiresAt]
      );
      const profile = await userModel.findUserProfile(user.id).catch(() => null);
      const userName = (profile && profile.full_name) || '';
      await sendResetCode(normalized, code, CODE_TTL_MINUTES, { userName });
    }
    return res.status(200).json({
      success: true,
      message: 'Kode verifikasi dikirim jika email terdaftar. Periksa kotak masuk.',
      data: {
        email: normalized,
        expires_in_minutes: CODE_TTL_MINUTES,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/password-reset/verify (alias: /api/auth/verify-reset-code)
const verifyResetCode = async (req, res, next) => {
  try {
    const b = req.body || {};
    const email = b.email;
    const code = b.code !== undefined ? b.code : b.otp;
    if (!email || !code) {
      return res.status(400).json({ success: false, message: 'Email dan kode verifikasi wajib diisi' });
    }
    const normalized = String(email).trim().toLowerCase();
    const locked = await checkLockout(normalized);
    if (locked) {
      return res.status(429).json({ success: false, message: locked });
    }
    const [rows] = await pool.query(
      'SELECT * FROM password_resets WHERE email = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1',
      [normalized]
    );
    const row = rows[0];
    if (!row) {
      return res.status(400).json({ success: false, message: 'Kode tidak ditemukan. Minta kode baru.' });
    }
    if (row.attempts >= MAX_ATTEMPTS) {
      return res.status(400).json({ success: false, message: `Terlalu banyak percobaan. Coba lagi dalam ${LOCKOUT_MINUTES} menit.` });
    }
    if (new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ success: false, message: 'Kode sudah kedaluwarsa. Minta kode baru.' });
    }
    if (String(code).trim() !== String(row.code)) {
      await pool.query('UPDATE password_resets SET attempts = attempts + 1 WHERE id = ?', [row.id]);
      return res.status(400).json({ success: false, message: 'Kode verifikasi salah.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Kode verifikasi valid.',
      data: { email: normalized, valid: true },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/password-reset/confirm (alias: /api/auth/reset-password)
const confirmReset = async (req, res, next) => {
  try {
    const b = req.body || {};
    const email = b.email;
    const code = b.code !== undefined ? b.code : b.otp;
    const newPassword = b.new_password !== undefined ? b.new_password : b.password;

    if (!email || !code || !newPassword) {
      return res.status(400).json({ success: false, message: 'Email, kode, dan password baru wajib diisi' });
    }
    if (String(newPassword).length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Password baru minimal ${MIN_PASSWORD_LENGTH} karakter`,
      });
    }
    const normalized = String(email).trim().toLowerCase();
    const locked = await checkLockout(normalized);
    if (locked) {
      return res.status(429).json({ success: false, message: locked });
    }
    const [rows] = await pool.query(
      'SELECT * FROM password_resets WHERE email = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1',
      [normalized]
    );
    const row = rows[0];
    if (!row) {
      return res.status(400).json({ success: false, message: 'Kode tidak ditemukan. Minta kode baru.' });
    }
    if (row.attempts >= MAX_ATTEMPTS) {
      return res.status(400).json({ success: false, message: `Terlalu banyak percobaan. Coba lagi dalam ${LOCKOUT_MINUTES} menit.` });
    }
    if (new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ success: false, message: 'Kode sudah kedaluwarsa. Minta kode baru.' });
    }
    if (String(code).trim() !== String(row.code)) {
      await pool.query('UPDATE password_resets SET attempts = attempts + 1 WHERE id = ?', [row.id]);
      return res.status(400).json({ success: false, message: 'Kode salah.' });
    }
    const user = await userModel.findUserByEmail(normalized);
    if (!user) {
      return res.status(400).json({ success: false, message: 'Email tidak terdaftar.' });
    }
    if (user.password_hash) {
      const isSameAsOld = await comparePassword(String(newPassword), user.password_hash);
      if (isSameAsOld) {
        return res.status(400).json({
          success: false,
          message: 'Kata sandi baru tidak boleh sama dengan kata sandi lama. Gunakan kata sandi yang berbeda.',
        });
      }
    }
    const passwordHash = await hashPassword(String(newPassword));
    await userModel.updatePasswordHash(user.id, passwordHash);
    await pool.query('UPDATE password_resets SET used_at = NOW() WHERE id = ?', [row.id]);
    return res.status(200).json({
      success: true,
      message: 'Kata sandi berhasil diperbarui. Silakan login kembali.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { requestReset, verifyResetCode, confirmReset };
