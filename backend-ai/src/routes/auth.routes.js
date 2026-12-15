/**
 * AUTH ROUTES
 */

const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/auth.controller');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimit.middleware');
const { requestReset, verifyResetCode, confirmReset } = require('../controllers/passwordReset.controller');

// POST /api/auth/register
router.post('/register', registerLimiter, register);

// POST /api/auth/login
router.post('/login', loginLimiter, login);

// POST /api/auth/password-reset/request (alias: /api/auth/forgot-password)
router.post('/password-reset/request', registerLimiter, requestReset);
router.post('/forgot-password', registerLimiter, requestReset);

// POST /api/auth/password-reset/verify (alias: /api/auth/verify-reset-code)
router.post('/password-reset/verify', loginLimiter, verifyResetCode);
router.post('/verify-reset-code', loginLimiter, verifyResetCode);

// POST /api/auth/password-reset/confirm (alias: /api/auth/reset-password)
router.post('/password-reset/confirm', loginLimiter, confirmReset);
router.post('/reset-password', loginLimiter, confirmReset);

module.exports = router;