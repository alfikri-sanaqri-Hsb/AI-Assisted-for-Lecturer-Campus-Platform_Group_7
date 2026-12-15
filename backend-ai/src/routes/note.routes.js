const express = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const noteController = require('../controllers/note.controller');

const router = express.Router();

router.use(authMiddleware);

router.get('/', noteController.getNotes);
router.post('/', noteController.saveNote);
router.put('/', noteController.saveNote);
router.put('/:id', noteController.updateNote);
router.delete('/:id', noteController.deleteNote);

module.exports = router;
