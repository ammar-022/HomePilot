const express = require('express');
const controller = require('../controllers/householdController');
const { rules } = require('../middleware/validators');
const { requireHousehold } = require('../middleware/householdMiddleware');

const router = express.Router();
router.get('/', controller.getHousehold);
router.post('/', rules.household, controller.createHousehold);
router.put('/', requireHousehold, rules.household, controller.updateHousehold);
router.delete('/', requireHousehold, controller.deleteHousehold);

module.exports = router;
