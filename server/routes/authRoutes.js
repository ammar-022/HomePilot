const express = require('express');
const auth = require('../controllers/authController');
const { rules } = require('../middleware/validators');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.get('/csrf', auth.csrf);
router.post('/register', rules.register, auth.register);
router.post('/login', rules.login, auth.login);
router.post('/logout', auth.logout);
router.get('/me', requireAuth, auth.me);

module.exports = router;
