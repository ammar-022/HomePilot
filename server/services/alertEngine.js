/**
 * alertEngine.js - creates REAL notifications from REAL database state.
 *
 * Two kinds of notifications:
 *  1. Activity notifications  - written when the user creates/updates/deletes something.
 *  2. Condition alerts        - low stock, expiring items, goal deadlines, budget.
 *     These are re-checked by syncAlerts(). Each alert has a "dedupeKey" (for example
 *     "lowstock:<itemId>:3"), so the same unchanged condition never creates a second
 *     notification. When the condition is fixed (e.g. item restocked) the alert is removed.
 */
const HouseholdItem = require('../models/HouseholdItem');
const SavingsGoal = require('../models/SavingsGoal');
const Notification = require('../models/Notification');
const User = require('../models/User');
const financeService = require('./financeService');
const { monthKey } = require('../utils/helpers');

const DAY = 24 * 60 * 60 * 1000;
const EXPIRY_WARNING_DAYS = 7;
const DEADLINE_WARNING_DAYS = 14;
const CONDITION_TYPES = ['low_stock', 'expiry', 'deadline', 'budget'];

/** Save an "activity" notification (if the user wants them). */
async function recordActivity(req, module, action, title) {
  if (!req.user.preferences.notifyActivity) return;
  await Notification.create({
    household: req.household._id,
    type: 'activity',
    title: `${module} ${action}`,
    message: `${module} record "${title}" was ${action}.`,
  });
}

/** Work out which condition alerts should exist right now. */
async function computeConditions(household, preferences) {
  const conditions = [];
  const now = new Date();

  if (preferences.notifyLowStock) {
    const items = await HouseholdItem.find({ household: household._id });
    items.forEach((item) => {
      if (item.minQuantity > 0 && item.quantity < item.minQuantity) {
        conditions.push({
          type: 'low_stock', dedupeKey: `lowstock:${item._id}:${item.quantity}`, link: '/inventory',
          title: `Low stock: ${item.name}`,
          message: `${item.name} has ${item.quantity} ${item.unit} left (minimum is ${item.minQuantity}). Consider buying more.`,
        });
      }
      if (item.expiryDate) {
        const daysLeft = Math.ceil((item.expiryDate - now) / DAY);
        if (daysLeft <= EXPIRY_WARNING_DAYS) {
          conditions.push({
            type: 'expiry', dedupeKey: `expiry:${item._id}:${item.expiryDate.toISOString().slice(0, 10)}`, link: '/inventory',
            title: daysLeft < 0 ? `Expired: ${item.name}` : `Expiring soon: ${item.name}`,
            message: daysLeft < 0
              ? `${item.name} expired ${Math.abs(daysLeft)} day(s) ago.`
              : `${item.name} expires in ${daysLeft} day(s).`,
          });
        }
      }
    });
  }

  if (preferences.notifyDeadlines) {
    const goals = await SavingsGoal.find({ household: household._id, status: 'Active' });
    goals.forEach((goal) => {
      const daysLeft = Math.ceil((goal.targetDate - now) / DAY);
      if (daysLeft <= DEADLINE_WARNING_DAYS) {
        const remaining = goal.targetAmount - goal.savedAmount;
        conditions.push({
          type: 'deadline', dedupeKey: `deadline:${goal._id}:${goal.targetDate.toISOString().slice(0, 10)}`, link: '/savings',
          title: daysLeft < 0 ? `Goal overdue: ${goal.title}` : `Goal deadline near: ${goal.title}`,
          message: daysLeft < 0
            ? `The target date for "${goal.title}" has passed. ${remaining} still needed.`
            : `"${goal.title}" is due in ${daysLeft} day(s). ${remaining} still needed.`,
        });
      }
    });
  }

  if (household.monthlyBudget > 0) {
    const totals = await financeService.getMonthTotals(household._id);
    const ratio = totals.spending / household.monthlyBudget;
    const key = monthKey(now);
    if (ratio >= 1) {
      conditions.push({
        type: 'budget', dedupeKey: `budget:${key}:over`, link: '/reports',
        title: 'Monthly budget exceeded',
        message: `Spending this month (${totals.spending}) is over your budget of ${household.monthlyBudget}.`,
      });
    } else if (ratio >= 0.8) {
      conditions.push({
        type: 'budget', dedupeKey: `budget:${key}:near`, link: '/reports',
        title: 'Approaching monthly budget',
        message: `You have used ${Math.round(ratio * 100)}% of your monthly budget.`,
      });
    }
  }
  return conditions;
}

/**
 * Bring the condition alerts in line with the database:
 * add missing ones (once), remove the ones that are no longer true.
 */
async function syncAlerts(household) {
  const owner = await User.findById(household.owner);
  if (!owner) return;
  const conditions = await computeConditions(household, owner.preferences);
  const activeKeys = conditions.map((c) => c.dedupeKey);

  // Remove alerts whose condition has been resolved or turned off.
  await Notification.deleteMany({
    household: household._id,
    type: { $in: CONDITION_TYPES },
    dedupeKey: { $nin: activeKeys },
  });

  // Insert only the alerts that do not exist yet (upsert + unique index = no duplicates).
  await Promise.all(conditions.map((c) =>
    Notification.updateOne(
      { household: household._id, dedupeKey: c.dedupeKey },
      { $setOnInsert: { household: household._id, ...c, read: false } },
      { upsert: true }
    ).catch((err) => { if (err.code !== 11000) throw err; })
  ));
}

/** Called by controllers after any create / update / delete. */
async function afterChange(req, module, action, title) {
  await recordActivity(req, module, action, title);
  await syncAlerts(req.household);
}

module.exports = { recordActivity, syncAlerts, afterChange };
