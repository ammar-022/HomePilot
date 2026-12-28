const Purchase = require('../models/Purchase');
const SavingsGoal = require('../models/SavingsGoal');
const financeService = require('../services/financeService');
const { asyncHandler, sendSuccess, buildDateCondition } = require('../utils/helpers');

/** Resolve the report period. Default = last 6 months including this one. */
function resolvePeriod(query) {
  const now = new Date();
  const from = query.from
    ? new Date(query.from)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
  const to = query.to ? new Date(query.to) : now;
  return { from, to, range: buildDateCondition(from.toISOString().slice(0, 10), to.toISOString().slice(0, 10)) };
}

// GET /api/reports?from=YYYY-MM-DD&to=YYYY-MM-DD
const getReport = asyncHandler(async (req, res) => {
  const { from, to, range } = resolvePeriod(req.query);
  const id = req.household._id;
  const [totals, monthly, categories, purchases, goals] = await Promise.all([
    financeService.getTotals(id, range),
    financeService.monthlySeries(id, from, to),
    financeService.expenseByCategory(id, range),
    Purchase.find({ household: id, date: range }).sort({ date: -1 }).limit(100).populate('purchasedBy', 'fullName'),
    SavingsGoal.find({ household: id }).sort({ targetDate: 1 }),
  ]);
  sendSuccess(res, {
    period: { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) },
    totals,
    monthly,
    expenseCategories: categories,
    purchases,
    savings: goals.map((g) => ({
      title: g.title, targetAmount: g.targetAmount, savedAmount: g.savedAmount, status: g.status,
      percent: Math.min(Math.round((g.savedAmount / g.targetAmount) * 100), 100),
    })),
  });
});

// GET /api/reports/export.csv  - downloadable monthly summary
const exportCsv = asyncHandler(async (req, res) => {
  const { from, to, range } = resolvePeriod(req.query);
  const rows = await financeService.listTransactions(req.household._id, {
    from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10),
  });
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = ['Date,Type,Title,Category,Amount,Family member,Description'];
  rows.forEach((r) => lines.push([
    r.date.toISOString().slice(0, 10), r.type, r.title, r.category, r.amount, r.familyMember, r.description,
  ].map(escape).join(',')));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="homepilot-report.csv"');
  res.send(lines.join('\r\n'));
});

module.exports = { getReport, exportCsv };
