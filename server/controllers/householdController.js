const Household = require('../models/Household');
const FamilyMember = require('../models/FamilyMember');
const Income = require('../models/Income');
const Expense = require('../models/Expense');
const Purchase = require('../models/Purchase');
const HouseholdItem = require('../models/HouseholdItem');
const SavingsGoal = require('../models/SavingsGoal');
const Notification = require('../models/Notification');
const { AppError, asyncHandler, pick, sendSuccess } = require('../utils/helpers');

const FIELDS = ['name', 'description', 'location'];

// GET /api/household - returns the user's household, or null if none exists yet.
const getHousehold = asyncHandler(async (req, res) => {
  const household = await Household.findOne({ owner: req.user._id });
  sendSuccess(res, household);
});

// POST /api/household - one household per user.
const createHousehold = asyncHandler(async (req, res) => {
  if (await Household.exists({ owner: req.user._id })) {
    throw new AppError('You already have a household.', 409, 'DUPLICATE');
  }
  const household = await Household.create({ ...pick(req.body, FIELDS), owner: req.user._id });
  req.user.household = household._id;
  await req.user.save();
  sendSuccess(res, household, 201, { message: 'Household created.' });
});

// PUT /api/household (requireHousehold runs first)
const updateHousehold = asyncHandler(async (req, res) => {
  req.household.set(pick(req.body, FIELDS));
  await req.household.save();
  sendSuccess(res, req.household, 200, { message: 'Household updated.' });
});

// DELETE /api/household - removes the household and ALL of its records.
const deleteHousehold = asyncHandler(async (req, res) => {
  const filter = { household: req.household._id };
  await Promise.all([
    FamilyMember.deleteMany(filter), Income.deleteMany(filter), Expense.deleteMany(filter),
    Purchase.deleteMany(filter), HouseholdItem.deleteMany(filter), SavingsGoal.deleteMany(filter),
    Notification.deleteMany(filter),
  ]);
  await req.household.deleteOne();
  req.user.household = null;
  await req.user.save();
  sendSuccess(res, null, 200, { message: 'Household deleted.' });
});

module.exports = { getHousehold, createHousehold, updateHousehold, deleteHousehold };
