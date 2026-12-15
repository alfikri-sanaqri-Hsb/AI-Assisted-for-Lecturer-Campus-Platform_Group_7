const express = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');
const progressController = require('../controllers/progress.controller');
const noteController = require('../controllers/note.controller');

const router = express.Router();

router.use(authMiddleware, requireRole('student'));

router.get('/summary', progressController.getSummary);
router.get('/overview', progressController.getOverview);
router.get('/statistics', progressController.getStudyStatistics);
router.get('/study-stats', progressController.getStudyStatistics);
router.get('/tryout-stats', progressController.getTryoutStats);
router.get('/streak', progressController.getStreak);
router.post('/streak/restore', progressController.restoreStreak);
router.get('/notes', noteController.getNotes);
router.post('/notes', noteController.saveNote);
router.put('/notes', noteController.saveNote);
router.put('/notes/:id', noteController.updateNote);
router.delete('/notes/:id', noteController.deleteNote);

module.exports = router;