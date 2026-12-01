const express = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');
const panel = require('../controllers/mentor.panel.controller');
const questions = require('../controllers/mentor.question.controller');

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

module.exports = router;
