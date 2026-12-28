const financeService = require('../services/financeService');
const { asyncHandler, sendSuccess, pick } = require('../utils/helpers');

// GET /api/transactions?from&to&type&category&familyMember&page&limit
const listTransactions = asyncHandler(async (req, res) => {
  const filters = pick(req.query, ['from', 'to', 'type', 'category', 'familyMember']);
  Object.keys(filters).forEach((k) => { filters[k] = String(filters[k]); });
  const all = await financeService.listTransactions(req.household._id, filters);

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 200);
  const totals = all.reduce(
    (t, tx) => { t[tx.type === 'Income' ? 'income' : 'spending'] += tx.amount; return t; },
    { income: 0, spending: 0 }
  );
  sendSuccess(res, all.slice((page - 1) * limit, page * limit), 200, {
    pagination: { page, limit, total: all.length, pages: Math.ceil(all.length / limit) || 1 },
    totals: { income: financeService.round2(totals.income), spending: financeService.round2(totals.spending) },
  });
});

// GET /api/transactions/:type/:id - one transaction with its details
const getTransaction = asyncHandler(async (req, res) => {
  const { AppError } = require('../utils/helpers');
  const all = await financeService.listTransactions(req.household._id, { type: req.params.type });
  const found = all.find((tx) => String(tx.id) === req.params.id);
  if (!found) throw new AppError('Transaction not found.', 404, 'NOT_FOUND');
  sendSuccess(res, found);
});

module.exports = { listTransactions, getTransaction };
