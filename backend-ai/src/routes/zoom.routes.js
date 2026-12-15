const express = require('express');
const { createZoomSignature } = require('../controllers/zoom.controller');

const router = express.Router();

// POST /api/zoom/signature
// Dapat dipanggil langsung oleh halaman /embed/zoom maupun aplikasi mobile
router.post('/signature', createZoomSignature);

module.exports = router;
