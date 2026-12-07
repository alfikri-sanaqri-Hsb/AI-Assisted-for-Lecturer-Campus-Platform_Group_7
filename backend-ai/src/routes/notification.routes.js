const express = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const c = require('../controllers/notification.controller');

const router = express.Router();
router.use(authMiddleware); // semua peran yang sudah login

router.post('/devices', c.registerDevice);
router.delete('/devices', c.unregisterDevice);
router.post('/test', c.sendTest);

module.exports = router;
