const express = require('express');
const router = express.Router();
const { requireLogin } = require('../middleware/auth');
const exercises = require('../controllers/exerciseController');

router.use(requireLogin);

router.get('/new', exercises.showNew);
router.post('/', exercises.create);

router.get('/:id/edit', exercises.showEdit);
router.post('/:id/edit', exercises.update);
router.post('/:id/delete', exercises.remove);

module.exports = router;
