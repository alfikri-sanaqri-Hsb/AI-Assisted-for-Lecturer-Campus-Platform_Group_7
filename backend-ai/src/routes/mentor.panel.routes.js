const express = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');
const panel = require('../controllers/mentor.panel.controller');
const questions = require('../controllers/mentor.question.controller');
const extra = require('../controllers/mentor.panel.extra.controller');
const content = require('../controllers/admin.content.controller');

const router = express.Router();

// Hanya akun ber-role mentor
router.use(authMiddleware, requireRole('mentor'));

router.get('/summary', panel.summary);
router.get('/materials', panel.listOwn);
router.post('/materials', panel.create);
router.put('/materials/:id', panel.update);
router.post('/materials/:id/submit', panel.submit);
router.delete('/materials/:id', panel.remove);

// Soal milik mentor (fix15)
router.get('/questions', questions.list);
router.post('/questions', questions.create);
router.get('/questions/:id', questions.get);
router.put('/questions/:id', questions.update);
router.delete('/questions/:id', questions.remove);
router.post('/questions/:id/submit', questions.submit);
router.post('/questions/:id/publish', questions.publish);

// Paket tryout, jadwal (read-only), dan profil mentor sendiri
router.get('/tryouts', extra.listTryouts);
router.get('/tryouts/:id', extra.getTryout);
router.post('/tryouts', extra.createTryout);
router.put('/tryouts/:id', extra.updateTryout);
router.post('/tryouts/:id/submit', extra.submitTryout);
router.delete('/tryouts/:id', extra.deleteTryout);
router.get('/schedules', extra.listSchedules);
router.get('/profile', extra.getProfile);
router.put('/profile', extra.updateProfile);

// Video pembelajaran milik mentor
router.get('/videos', content.listMentorVideos);
router.post('/videos', content.createMentorVideo);
router.put('/videos/:id', content.updateMentorVideo);
router.post('/videos/:id/submit', content.submitMentorVideo);
router.delete('/videos/:id', content.deleteMentorVideo);

module.exports = router;
