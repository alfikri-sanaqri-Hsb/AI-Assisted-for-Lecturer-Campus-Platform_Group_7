const express = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');
const videoController = require('../controllers/video.controller');

const router = express.Router();

// Halaman HTML player khusus untuk WebView mobile (mengirim Referer & origin HTTPS asli agar lolos YouTube Error 152/153)
router.get('/embed/:videoId', videoController.renderYouTubeEmbed);

router.use(authMiddleware, requireRole('student'));

router.get('/', videoController.getVideos);
router.get('/:id', videoController.getVideoDetail);
router.post('/:id/watch', videoController.watchVideo);

module.exports = router;