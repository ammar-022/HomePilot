/**
 * crudFactory.js - builds the list / get / create / update / delete handlers for a module.
 * Income, Expenses, Purchases, Inventory, Savings and Family Members all share this
 * logic, so the security rules (household isolation, whitelisting fields) are written ONCE.
 */
const FamilyMember = require('../models/FamilyMember');
const alertEngine = require('../services/alertEngine');
const { AppError, asyncHandler, pick, buildDateCondition, sendSuccess } = require('../utils/helpers');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function createCrudController(config) {
  const {
    Model, label, fields, titleOf,
    dateField = null, amountField = null, memberField = null,
    filterFields = [], searchFields = [], sortable = [],
    nullable = [], enumFields = [], defaultSort = { createdAt: -1 },
    trackCreator = true,
  } = config;

  /** Copy only allowed fields and clean empty values. */
  function cleanBody(body) {
    const data = pick(body, fields);
    nullable.forEach((key) => { if (data[key] === '') data[key] = null; });
    enumFields.forEach((key) => { if (data[key] === '') delete data[key]; });
    return data;
  }

  /** A selected family member must belong to the SAME household. */
  async function checkMember(req, data) {
    if (!memberField || !data[memberField]) return;
    const exists = await FamilyMember.exists({ _id: data[memberField], household: req.household._id });
    if (!exists) throw new AppError('The selected family member does not belong to your household.', 400, 'INVALID_MEMBER');
  }

  const populate = (query) => (memberField ? query.populate(memberField, 'fullName') : query);

  /** Every query starts with the household id, so other households' records are unreachable. */
  const findOwned = (req) => populate(Model.findOne({ _id: req.params.id, household: req.household._id }));

  const list = asyncHandler(async (req, res) => {
    const filter = { household: req.household._id };
    filterFields.forEach((key) => { if (req.query[key]) filter[key] = String(req.query[key]); });
    if (memberField && req.query.familyMember) filter[memberField] = String(req.query.familyMember);
    if (dateField) {
      const range = buildDateCondition(req.query.from, req.query.to);
      if (range) filter[dateField] = range;
    }
    if (req.query.q) {
      const regex = new RegExp(escapeRegex(String(req.query.q).slice(0, 60)), 'i');
      filter.$or = searchFields.map((f) => ({ [f]: regex }));
    }

    const sortKey = sortable.includes(req.query.sortBy) ? req.query.sortBy : null;
    const sort = sortKey ? { [sortKey]: req.query.order === 'asc' ? 1 : -1 } : defaultSort;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 200);

    const [records, total, sums] = await Promise.all([
      populate(Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit)),
      Model.countDocuments(filter),
      amountField
        ? Model.aggregate([{ $match: filter }, { $group: { _id: null, total: { $sum: `$${amountField}` } } }])
        : Promise.resolve([]),
    ]);

    sendSuccess(res, records, 200, {
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      totalAmount: Math.round((sums[0]?.total || 0) * 100) / 100,
    });
  });

  const getOne = asyncHandler(async (req, res) => {
    const record = await findOwned(req);
    if (!record) throw new AppError(`${label} record not found.`, 404, 'NOT_FOUND');
    sendSuccess(res, record);
  });

  const create = asyncHandler(async (req, res) => {
    const data = cleanBody(req.body);
    await checkMember(req, data);
    const record = new Model({ ...data, household: req.household._id, ...(trackCreator ? { createdBy: req.user._id } : {}) });
    await record.save();
    await alertEngine.afterChange(req, label, 'created', titleOf(record));
    sendSuccess(res, await populate(Model.findById(record._id)), 201, { message: `${label} created.` });
  });

  const update = asyncHandler(async (req, res) => {
    const record = await Model.findOne({ _id: req.params.id, household: req.household._id });
    if (!record) throw new AppError(`${label} record not found.`, 404, 'NOT_FOUND');
    const data = cleanBody(req.body);
    await checkMember(req, data);
    record.set(data);
    await record.save();
    await alertEngine.afterChange(req, label, 'updated', titleOf(record));
    sendSuccess(res, await populate(Model.findById(record._id)), 200, { message: `${label} updated.` });
  });

  const remove = asyncHandler(async (req, res) => {
    const record = await Model.findOne({ _id: req.params.id, household: req.household._id });
    if (!record) throw new AppError(`${label} record not found.`, 404, 'NOT_FOUND');
    if (config.beforeDelete) await config.beforeDelete(record, req);
    await record.deleteOne();
    await alertEngine.afterChange(req, label, 'deleted', titleOf(record));
    sendSuccess(res, { id: record._id }, 200, { message: `${label} deleted.` });
  });

  return { list, getOne, create, update, remove, helpers: { findOwned, populate } };
}

module.exports = createCrudController;
