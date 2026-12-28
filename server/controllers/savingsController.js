const createCrudController = require('./crudFactory');
const SavingsGoal = require('../models/SavingsGoal');
const alertEngine = require('../services/alertEngine');
const { AppError, asyncHandler, sendSuccess } = require('../utils/helpers');

const crud = createCrudController({
  Model: SavingsGoal,
  label: 'Savings goal',
  fields: ['title', 'targetAmount', 'savedAmount', 'startDate', 'targetDate', 'description', 'status'],
  titleOf: (r) => r.title,
  filterFields: ['status'],
  searchFields: ['title', 'description'],
  sortable: ['targetDate', 'title'],
  amountField: 'savedAmount',
  defaultSort: { targetDate: 1 },
});

/** POST /api/savings/:id/contribute - add money to a goal. */
const contribute = asyncHandler(async (req, res) => {
  const goal = await SavingsGoal.findOne({ _id: req.params.id, household: req.household._id });
  if (!goal) throw new AppError('Savings goal not found.', 404, 'NOT_FOUND');
  goal.savedAmount = Math.round((goal.savedAmount + req.body.amount) * 100) / 100;
  await goal.save();
  await alertEngine.afterChange(req, 'Savings goal', `updated (+${req.body.amount} saved)`, goal.title);
  sendSuccess(res, goal, 200, { message: 'Money added to goal.' });
});

module.exports = { ...crud, contribute };
