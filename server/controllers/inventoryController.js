const createCrudController = require('./crudFactory');
const HouseholdItem = require('../models/HouseholdItem');
const alertEngine = require('../services/alertEngine');
const { AppError, asyncHandler, sendSuccess } = require('../utils/helpers');

const crud = createCrudController({
  Model: HouseholdItem,
  label: 'Inventory item',
  fields: ['name', 'category', 'quantity', 'unit', 'minQuantity', 'purchaseDate', 'expiryDate', 'storageLocation', 'description'],
  titleOf: (r) => r.name,
  filterFields: ['category', 'storageLocation'],
  searchFields: ['name', 'storageLocation', 'description'],
  sortable: ['name', 'quantity', 'expiryDate'],
  nullable: ['purchaseDate', 'expiryDate'],
  enumFields: ['category', 'unit'],
  defaultSort: { name: 1 },
});

/** PATCH /api/inventory/:id/quantity - quick quantity change that re-checks alerts. */
const updateQuantity = asyncHandler(async (req, res) => {
  const item = await HouseholdItem.findOne({ _id: req.params.id, household: req.household._id });
  if (!item) throw new AppError('Inventory item not found.', 404, 'NOT_FOUND');
  item.quantity = req.body.quantity;
  await item.save();
  await alertEngine.afterChange(req, 'Inventory item', 'updated', `${item.name} (quantity ${item.quantity})`);
  sendSuccess(res, item, 200, { message: 'Quantity updated.' });
});

module.exports = { ...crud, updateQuantity };
