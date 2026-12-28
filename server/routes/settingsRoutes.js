const express = require('express');
const controller = require('../controllers/settingsController');
const { rules } = require('../middleware/validators');

const router = express.Router();
router.get('/', controller.getSettings);
router.put('/profile', rules.profile, controller.updateProfile);
router.put('/password', rules.password, controller.changePassword);
router.put('/preferences', rules.preferences, controller.updatePreferences);
module.exports = router;
