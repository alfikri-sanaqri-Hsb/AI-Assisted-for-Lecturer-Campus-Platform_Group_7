const express = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');
const c = require('../controllers/proctor.controller');

const router = express.Router();
router.use(authMiddleware);

// Siswa
router.post('/sessions', requireRole('student'), c.startSession);
router.post('/sessions/:id/events', requireRole('student'), c.recordEvent);
router.post('/sessions/:id/finish', requireRole('student'), c.finishSession);

// Admin meninjau
router.get('/review', requireRole('admin'), c.reviewList);
router.get('/review/:id', requireRole('admin'), c.reviewDetail);

module.exports = router;
