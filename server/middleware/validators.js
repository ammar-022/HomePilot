const { body, param, query, validationResult } = require('express-validator');
const Income = require('../models/Income');
const Expense = require('../models/Expense');
const Purchase = require('../models/Purchase');
const HouseholdItem = require('../models/HouseholdItem');
const FamilyMember = require('../models/FamilyMember');
const SavingsGoal = require('../models/SavingsGoal');
const Household = require('../models/Household');
const { AppError } = require('../utils/helpers');

/** Runs after a list of validation rules; rejects the request if any rule failed. */
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const fieldErrors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  const error = new AppError(fieldErrors[0].message, 400, 'VALIDATION_ERROR');
  error.fieldErrors = fieldErrors;
  next(error);
}

// ---- reusable rule builders -------------------------------------------------
const text = (field, label, { required = true, max = 100 } = {}) => {
  const rule = body(field).optional({ values: required ? undefined : 'falsy' }).trim();
  return required
    ? body(field).trim().notEmpty().withMessage(`${label} is required`).isLength({ max }).withMessage(`${label} must be at most ${max} characters`)
    : rule.isLength({ max }).withMessage(`${label} must be at most ${max} characters`);
};
const money = (field, label, min = 0.01) =>
  body(field).notEmpty().withMessage(`${label} is required`).bail().isFloat({ min }).withMessage(`${label} must be a number of at least ${min}`).toFloat();
const dateField = (field, label, required = true) =>
  required
    ? body(field).notEmpty().withMessage(`${label} is required`).bail().isISO8601().withMessage(`${label} must be a valid date`)
    : body(field).optional({ values: 'falsy' }).isISO8601().withMessage(`${label} must be a valid date`);
const oneOf = (field, label, list, required = false) =>
  (required ? body(field).notEmpty().withMessage(`${label} is required`).bail() : body(field).optional({ values: 'falsy' }))
    .isIn(list).withMessage(`${label} must be one of: ${list.join(', ')}`);
const optionalId = (field, label) => body(field).optional({ values: 'falsy' }).isMongoId().withMessage(`${label} is invalid`);

const idParam = [param('id').isMongoId().withMessage('Invalid record id'), validate];

const passwordRules = (field = 'password') =>
  body(field)
    .isLength({ min: 8, max: 72 }).withMessage('Password must be 8 to 72 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/[0-9]/).withMessage('Password must contain a number');

// ---- rule sets per module ---------------------------------------------------
const rules = {
  register: [
    text('fullName', 'Full name', { max: 80 }),
    body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
    passwordRules('password'),
    body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match'),
    validate,
  ],
  login: [
    body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
    body('password').notEmpty().withMessage('Password is required'),
    validate,
  ],
  household: [
    text('name', 'Household name', { max: 80 }),
    text('description', 'Description', { required: false, max: 500 }),
    text('location', 'Location', { required: false, max: 120 }),
    validate,
  ],
  familyMember: [
    text('fullName', 'Full name', { max: 80 }),
    text('relationship', 'Relationship', { max: 40 }),
    text('contactNumber', 'Contact number', { required: false, max: 25 }),
    body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Enter a valid email address'),
    oneOf('role', 'Role', FamilyMember.ROLES),
    text('notes', 'Notes', { required: false, max: 500 }),
    validate,
  ],
  income: [
    text('title', 'Title'), money('amount', 'Amount'), text('source', 'Source'),
    oneOf('category', 'Category', Income.CATEGORIES), dateField('date', 'Date'),
    optionalId('familyMember', 'Family member'), text('description', 'Description', { required: false, max: 500 }),
    validate,
  ],
  expense: [
    text('title', 'Title'), money('amount', 'Amount'),
    oneOf('category', 'Category', Expense.CATEGORIES, true), dateField('date', 'Date'),
    optionalId('familyMember', 'Family member'), oneOf('paymentMethod', 'Payment method', Expense.PAYMENT_METHODS),
    text('description', 'Description', { required: false, max: 500 }),
    validate,
  ],
  purchase: [
    text('productName', 'Product name'), oneOf('category', 'Category', Purchase.CATEGORIES),
    money('quantity', 'Quantity'), money('unitPrice', 'Unit price', 0), dateField('date', 'Purchase date'),
    optionalId('purchasedBy', 'Purchased by'), text('store', 'Store', { required: false }),
    text('notes', 'Notes', { required: false, max: 500 }),
    validate,
  ],
  inventory: [
    text('name', 'Item name'), oneOf('category', 'Category', HouseholdItem.CATEGORIES),
    body('quantity').notEmpty().withMessage('Quantity is required').bail().isFloat({ min: 0 }).withMessage('Quantity must be 0 or more').toFloat(),
    oneOf('unit', 'Unit', HouseholdItem.UNITS),
    body('minQuantity').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Minimum quantity must be 0 or more').toFloat(),
    dateField('purchaseDate', 'Purchase date', false), dateField('expiryDate', 'Expiry date', false),
    text('storageLocation', 'Storage location', { required: false, max: 80 }),
    text('description', 'Description', { required: false, max: 500 }),
    validate,
  ],
  inventoryQuantity: [
    body('quantity').notEmpty().withMessage('Quantity is required').bail().isFloat({ min: 0 }).withMessage('Quantity must be 0 or more').toFloat(),
    validate,
  ],
  savings: [
    text('title', 'Goal title'), money('targetAmount', 'Target amount', 1),
    body('savedAmount').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Saved amount must be 0 or more').toFloat(),
    dateField('startDate', 'Start date'), dateField('targetDate', 'Target date'),
    oneOf('status', 'Status', SavingsGoal.STATUSES), text('description', 'Description', { required: false, max: 500 }),
    validate,
  ],
  savingsContribution: [money('amount', 'Amount'), validate],
  profile: [
    text('fullName', 'Full name', { max: 80 }),
    body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
    validate,
  ],
  password: [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    passwordRules('newPassword'),
    body('confirmPassword').custom((v, { req }) => v === req.body.newPassword).withMessage('Passwords do not match'),
    validate,
  ],
  preferences: [
    oneOf('currency', 'Currency', Household.CURRENCIES),
    body('monthlyBudget').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Monthly budget must be 0 or more').toFloat(),
    body(['notifyActivity', 'notifyLowStock', 'notifyDeadlines']).optional().isBoolean().withMessage('Preference must be true or false'),
    validate,
  ],
  listQuery: [
    query('page').optional().isInt({ min: 1 }).withMessage('page must be 1 or more'),
    query('limit').optional().isInt({ min: 1, max: 200 }).withMessage('limit must be between 1 and 200'),
    query('from').optional({ values: 'falsy' }).isISO8601().withMessage('from must be a valid date'),
    query('to').optional({ values: 'falsy' }).isISO8601().withMessage('to must be a valid date'),
    query('familyMember').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid family member'),
    validate,
  ],
};

module.exports = { validate, rules, idParam };
