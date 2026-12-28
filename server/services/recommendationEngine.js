/**
 * recommendationEngine.js - local, rule-based advice. No external AI is used.
 *
 * It reads the household's real records and returns a list of recommendations.
 * Recommendations are calculated on demand (not stored), so they always match the
 * current data and can never be duplicated or stale. Each has a stable "id".
 */
const HouseholdItem = require('../models/HouseholdItem');
const SavingsGoal = require('../models/SavingsGoal');
const Expense = require('../models/Expense');
const Income = require('../models/Income');
const financeService = require('./financeService');
const { monthRange } = require('../utils/helpers');

const DAY = 24 * 60 * 60 * 1000;

async function generateRecommendations(household) {
  const list = [];
  const add = (id, level, title, message, link) => list.push({ id, level, title, message, link });
  const now = new Date();
  const thisMonth = monthRange(now);
  const lastMonth = monthRange(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)));

  const [current, previous] = await Promise.all([
    financeService.getTotals(household._id, { $gte: thisMonth.start, $lt: thisMonth.end }),
    financeService.getTotals(household._id, { $gte: lastMonth.start, $lt: lastMonth.end }),
  ]);

  // 1. Spending is higher than income
  if (current.spending > current.income && current.spending > 0) {
    add('overspending', 'high', 'Spending is higher than income',
      `This month you spent ${current.spending} but earned ${current.income}. Review your biggest expenses.`, '/expenses');
  }

  // 2. Spending trend compared with last month
  if (previous.spending > 0 && current.spending > previous.spending * 1.2) {
    const pct = Math.round(((current.spending - previous.spending) / previous.spending) * 100);
    add('spending-up', 'medium', 'Monthly spending is increasing',
      `Spending is ${pct}% higher than last month (${current.spending} vs ${previous.spending}).`, '/reports');
  }

  // 3. A category is unusually high compared with last month
  const [catNow, catBefore] = await Promise.all([
    financeService.expenseByCategory(household._id, { $gte: thisMonth.start, $lt: thisMonth.end }),
    financeService.expenseByCategory(household._id, { $gte: lastMonth.start, $lt: lastMonth.end }),
  ]);
  catNow.forEach((row) => {
    const before = catBefore.find((c) => c.category === row.category);
    if (before && before.total > 0 && row.total > before.total * 1.5) {
      add(`category-high:${row.category}`, 'medium', `${row.category} spending is unusually high`,
        `${row.category} costs ${row.total} this month, much more than last month (${before.total}).`, '/expenses');
    }
  });

  // 4. Budget usage
  if (household.monthlyBudget > 0) {
    const ratio = current.spending / household.monthlyBudget;
    if (ratio >= 1) {
      add('budget-over', 'high', 'Monthly budget exceeded',
        `You have spent ${current.spending}, which is over your budget of ${household.monthlyBudget}.`, '/reports');
    } else if (ratio >= 0.8) {
      add('budget-near', 'medium', 'Approaching your monthly budget',
        `You have used ${Math.round(ratio * 100)}% of your ${household.monthlyBudget} budget.`, '/reports');
    }
  }

  // 5. Inventory
  const items = await HouseholdItem.find({ household: household._id });
  items.forEach((item) => {
    if (item.minQuantity > 0 && item.quantity < item.minQuantity) {
      add(`restock:${item._id}`, 'high', `Restock ${item.name}`,
        `Only ${item.quantity} ${item.unit} left, below the minimum of ${item.minQuantity}.`, '/inventory');
    }
    if (item.expiryDate) {
      const daysLeft = Math.ceil((item.expiryDate - now) / DAY);
      if (daysLeft < 0) add(`expired:${item._id}`, 'high', `${item.name} has expired`, `Remove or replace this item.`, '/inventory');
      else if (daysLeft <= 7) add(`expiring:${item._id}`, 'medium', `${item.name} expires soon`, `It expires in ${daysLeft} day(s). Use it first.`, '/inventory');
    }
  });

  // 6. Savings goals
  const goals = await SavingsGoal.find({ household: household._id, status: 'Active' });
  goals.forEach((goal) => {
    const total = goal.targetDate - goal.startDate;
    const elapsed = Math.min(Math.max(now - goal.startDate, 0), total);
    const expected = total > 0 ? elapsed / total : 1;
    const actual = goal.savedAmount / goal.targetAmount;
    const remaining = goal.targetAmount - goal.savedAmount;
    if (now > goal.targetDate) {
      add(`goal-overdue:${goal._id}`, 'high', `"${goal.title}" is past its target date`, `${remaining} is still needed. Consider extending the date.`, '/savings');
    } else if (actual < expected - 0.15) {
      const monthsLeft = Math.max((goal.targetDate - now) / (30 * DAY), 1);
      add(`goal-behind:${goal._id}`, 'medium', `"${goal.title}" is behind schedule`,
        `Save about ${Math.ceil(remaining / monthsLeft)} per month to reach it on time.`, '/savings');
    }
  });
  if (goals.length === 0 && current.balance > 0) {
    add('start-saving', 'low', 'Start a savings goal',
      `You have ${current.balance} left this month. Setting a savings goal can help you keep it.`, '/savings');
  }

  // 7. Missing data hints
  const incomeCount = await Income.countDocuments({ household: household._id, date: { $gte: thisMonth.start, $lt: thisMonth.end } });
  if (incomeCount === 0) {
    add('no-income', 'low', 'No income recorded this month', 'Add your income so balance and reports are accurate.', '/income');
  }
  const expenseCount = await Expense.countDocuments({ household: household._id });
  if (expenseCount === 0) {
    add('no-expenses', 'low', 'Track your first expense', 'Record your bills to see where your money goes.', '/expenses');
  }

  const order = { high: 0, medium: 1, low: 2 };
  return list.sort((a, b) => order[a.level] - order[b.level]);
}

module.exports = { generateRecommendations };
