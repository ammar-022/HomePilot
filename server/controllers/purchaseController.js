const createCrudController = require('./crudFactory');
const Purchase = require('../models/Purchase');

// A purchase is stored ONLY here. It is not copied into Expenses, so it is never counted twice.
module.exports = createCrudController({
  Model: Purchase,
  label: 'Purchase',
  fields: ['productName', 'category', 'quantity', 'unitPrice', 'date', 'purchasedBy', 'store', 'notes'],
  titleOf: (r) => r.productName,
  dateField: 'date',
  amountField: 'totalPrice',
  memberField: 'purchasedBy',
  filterFields: ['category'],
  searchFields: ['productName', 'store', 'notes'],
  sortable: ['date', 'totalPrice', 'productName'],
  nullable: ['purchasedBy'],
  enumFields: ['category'],
  defaultSort: { date: -1, createdAt: -1 },
});
