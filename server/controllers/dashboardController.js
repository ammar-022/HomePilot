const HouseholdItem = require('../models/HouseholdItem');
const Notification = require('../models/Notification');
const financeService = require('../services/financeService');
const alertEngine = require('../services/alertEngine');
const { generateRecommendations } = require('../services/recommendationEngine');
const { asyncHandler, sendSuccess } = require('../utils/helpers');

// GET /api/recommendations
const getRecommendations = asyncHandler(async (req, res) => {
  sendSuccess(res, await generateRecommendations(req.household));
});

// GET /api/home - everything the Home page needs in ONE request, all from MongoDB.
const getHomeSummary = asyncHandler(async (req, res) => {
  const household = req.household;
  await alertEngine.syncAlerts(household);

  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  const [month, allTime, savings, series, categories, transactions, activities, alerts, lowItems, recommendations, unreadCount] =
    await Promise.all([
      financeService.getMonthTotals(household._id),
      financeService.getTotals(household._id),
      financeService.getSavingsTotals(household._id),
      financeService.monthlySeries(household._id, from, now),
      financeService.expenseByCategory(household._id, { $gte: monthStart, $lt: monthEnd }),
      financeService.listTransactions(household._id, {}),
      Notification.find({ household: household._id, type: 'activity' }).sort({ createdAt: -1 }).limit(6),
      Notification.find({ household: household._id, type: { $ne: 'activity' } }).sort({ createdAt: -1 }).limit(5),
      HouseholdItem.find({ household: household._id, $expr: { $and: [{ $gt: ['$minQuantity', 0] }, { $lt: ['$quantity', '$minQuantity'] }] } }).limit(6),
      generateRecommendations(household),
      Notification.countDocuments({ household: household._id, read: false }),
    ]);

  sendSuccess(res, {
    household: { name: household.name, currency: household.currency, monthlyBudget: household.monthlyBudget },
    month: { ...month, label: now.toISOString().slice(0, 7) },
    allTime,
    savings,
    monthly: series,
    expenseCategories: categories,
    recentTransactions: transactions.slice(0, 8),
    recentActivities: activities,
    alerts,
    inventoryAlerts: lowItems,
    recommendations: recommendations.slice(0, 4),
    unreadCount,
  });
});

module.exports = { getRecommendations, getHomeSummary };
