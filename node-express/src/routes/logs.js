const express = require('express');
const router = express.Router();
const { requireLogin } = require('../middleware/auth');
const logs = require('../controllers/logController');

router.use(requireLogin);

// Mounted at /logs in app.js, so '/' here answers GET /logs
router.get('/', logs.overview);

router.get('/new/:exerciseId', logs.showNew);
router.post('/new/:exerciseId', logs.create);

router.get('/exercise/:exerciseId', logs.history);
router.post('/:id/delete', logs.remove);

module.exports = router;
