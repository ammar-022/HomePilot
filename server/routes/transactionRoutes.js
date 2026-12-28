const express = require('express');
const controller = require('../controllers/transactionController');
const { rules, validate } = require('../middleware/validators');
const { param } = require('express-validator');

const router = express.Router();
router.get('/', rules.listQuery, controller.listTransactions);
router.get(
  '/:type/:id',
  param('type').isIn(['Income', 'Expense', 'Purchase']).withMessage('Invalid transaction type'),
  param('id').isMongoId().withMessage('Invalid record id'),
  validate,
  controller.getTransaction
);
module.exports = router;
