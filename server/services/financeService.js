/**
 * financeService.js - all money calculations are done here, on the server, from real MongoDB records.
 *
 * ACCOUNTING RULE (documented in README):
 *   - Income      = money received.
 *   - Expense     = bills and services (rent, electricity, groceries bill, ...).
 *   - Purchase    = physical goods bought for the home (kept separate from Expense).
 *   - A Purchase NEVER creates an Expense record, so nothing is counted twice.
 *   - Total spending     = Expenses + Purchases
 *   - Remaining balance  = Income - Total spending
 *   - Savings are tracked separately (they are not subtracted from the balance).
 */
const mongoose = require('mongoose');
const Income = require('../models/Income');
const Expense = require('../models/Expense');
const Purchase = require('../models/Purchase');
const SavingsGoal = require('../models/SavingsGoal');
const { monthRange, monthKey } = require('../utils/helpers');

const toId = (id) => new mongoose.Types.ObjectId(String(id));
const round2 = (n) => Math.round((n || 0) * 100) / 100;

/** Sum of one numeric field, optionally inside a date range { $gte, $lt }. */
async function sumField(Model, field, dateField, householdId, range) {
  const match = { household: toId(householdId) };
  if (range) match[dateField] = range;
  const [row] = await Model.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: `$${field}` } } }]);
  return round2(row ? row.total : 0);
}

/** Totals for one period. `range` is a Mongo date condition or null for "all time". */
async function getTotals(householdId, range = null) {
  const [income, expenses, purchases] = await Promise.all([
    sumField(Income, 'amount', 'date', householdId, range),
    sumField(Expense, 'amount', 'date', householdId, range),
    sumField(Purchase, 'totalPrice', 'date', householdId, range),
  ]);
  const spending = round2(expenses + purchases);
  return { income, expenses, purchases, spending, balance: round2(income - spending) };
}

async function getMonthTotals(householdId, date = new Date()) {
  const { start, end } = monthRange(date);
  return getTotals(householdId, { $gte: start, $lt: end });
}

async function getSavingsTotals(householdId) {
  const [row] = await SavingsGoal.aggregate([
    { $match: { household: toId(householdId) } },
    { $group: { _id: null, saved: { $sum: '$savedAmount' }, target: { $sum: '$targetAmount' }, goals: { $sum: 1 } } },
  ]);
  return { saved: round2(row?.saved), target: round2(row?.target), goals: row?.goals || 0 };
}

/** Group a collection by month ("2026-12") and return { "2026-12": total }. */
async function totalsByMonth(Model, field, householdId, range) {
  const rows = await Model.aggregate([
    { $match: { household: toId(householdId), ...(range ? { date: range } : {}) } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$date' } }, total: { $sum: `$${field}` } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id, round2(r.total)]));
}

/**
 * Month-by-month series for charts: income, expenses, purchases, balance and running balance.
 * `from` / `to` are Date objects (inclusive months).
 */
async function monthlySeries(householdId, from, to) {
  const range = { $gte: from, $lt: new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() + 1, 1)) };
  const [inc, exp, pur] = await Promise.all([
    totalsByMonth(Income, 'amount', householdId, range),
    totalsByMonth(Expense, 'amount', householdId, range),
    totalsByMonth(Purchase, 'totalPrice', householdId, range),
  ]);

  const series = [];
  let running = 0;
  const cursor = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1));
  while (cursor < range.$lt && series.length < 60) {
    const key = monthKey(cursor);
    const income = inc[key] || 0;
    const expenses = exp[key] || 0;
    const purchases = pur[key] || 0;
    const balance = round2(income - expenses - purchases);
    running = round2(running + balance);
    series.push({ month: key, income, expenses, purchases, balance, runningBalance: running });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return series;
}

/** Expense totals grouped by category for a date range. */
async function expenseByCategory(householdId, range) {
  const rows = await Expense.aggregate([
    { $match: { household: toId(householdId), ...(range ? { date: range } : {}) } },
    { $group: { _id: '$category', total: { $sum: '$amount' } } },
    { $sort: { total: -1 } },
  ]);
  return rows.map((r) => ({ category: r._id, total: round2(r.total) }));
}

/**
 * One merged, filterable list of income + expense + purchase records.
 * Purchases appear once (as type "Purchase"); they are not duplicated as expenses.
 */
async function listTransactions(householdId, filters = {}) {
  const { from, to, type, category, familyMember } = filters;
  const range = {};
  if (from) range.$gte = new Date(from);
  if (to) {
    const end = new Date(to);
    end.setUTCDate(end.getUTCDate() + 1);
    range.$lt = end;
  }
  const base = { household: householdId };
  if (Object.keys(range).length) base.date = range;

  const wants = (name) => !type || type === name;
  const jobs = [];

  if (wants('Income')) {
    const q = { ...base };
    if (category) q.category = category;
    if (familyMember) q.familyMember = familyMember;
    jobs.push(Income.find(q).populate('familyMember', 'fullName').lean().then((rows) => rows.map((r) => ({
      id: r._id, type: 'Income', title: r.title, amount: r.amount, category: r.category, date: r.date,
      familyMember: r.familyMember?.fullName || '', description: r.description, detail: { Source: r.source },
    }))));
  }
  if (wants('Expense')) {
    const q = { ...base };
    if (category) q.category = category;
    if (familyMember) q.familyMember = familyMember;
    jobs.push(Expense.find(q).populate('familyMember', 'fullName').lean().then((rows) => rows.map((r) => ({
      id: r._id, type: 'Expense', title: r.title, amount: r.amount, category: r.category, date: r.date,
      familyMember: r.familyMember?.fullName || '', description: r.description, detail: { 'Payment method': r.paymentMethod },
    }))));
  }
  if (wants('Purchase')) {
    const q = { ...base };
    if (category) q.category = category;
    if (familyMember) q.purchasedBy = familyMember;
    jobs.push(Purchase.find(q).populate('purchasedBy', 'fullName').lean().then((rows) => rows.map((r) => ({
      id: r._id, type: 'Purchase', title: r.productName, amount: r.totalPrice, category: r.category, date: r.date,
      familyMember: r.purchasedBy?.fullName || '', description: r.notes,
      detail: { Quantity: r.quantity, 'Unit price': r.unitPrice, Store: r.store || '-' },
    }))));
  }

  const lists = await Promise.all(jobs);
  return lists.flat().sort((a, b) => new Date(b.date) - new Date(a.date));
}

module.exports = {
  getTotals, getMonthTotals, getSavingsTotals, monthlySeries, expenseByCategory, listTransactions, round2, toId,
};
