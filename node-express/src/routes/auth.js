// Routers map a URL and method to a controller function. No logic lives here.

const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');

router.get('/', auth.home);

// Same URL, different verb: GET shows the form, POST processes it.
router.get('/register', auth.showRegister);
router.post('/register', auth.register);

router.get('/login', auth.showLogin);
router.post('/login', auth.login);

// POST because it changes state. A GET link could be triggered by a prefetch.
router.post('/logout', auth.logout);

module.exports = router;
