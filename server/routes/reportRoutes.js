const express = require('express');
const controller = require('../controllers/reportController');
const { rules } = require('../middleware/validators');

const router = express.Router();
router.get('/', rules.listQuery, controller.getReport);
router.get('/export.csv', rules.listQuery, controller.exportCsv);
module.exports = router;
