const express = require('express');
const router = express.Router();
const { requireLogin } = require('../middleware/auth');
const programs = require('../controllers/programController');

// Applies to every route in this file, so it is not repeated line by line.
router.use(requireLogin);

router.get('/', programs.list);

// Declared BEFORE '/:id', otherwise the parameter route would match the word
// "new" and treat it as an id.
router.get('/new', programs.showNew);
router.post('/', programs.create);

router.get('/:id', programs.show);
router.get('/:id/edit', programs.showEdit);
router.post('/:id/edit', programs.update);

// HTML forms can only send GET and POST, so deletion is a POST to a
// /delete path rather than a real DELETE request.
router.post('/:id/delete', programs.remove);

module.exports = router;
