const createCrudController = require('./crudFactory');
const Expense = require('../models/Expense');

module.exports = createCrudController({
  Model: Expense,
  label: 'Expense',
  fields: ['title', 'amount', 'category', 'date', 'familyMember', 'paymentMethod', 'description'],
  titleOf: (r) => r.title,
  dateField: 'date',
  amountField: 'amount',
  memberField: 'familyMember',
  filterFields: ['category', 'paymentMethod'],
  searchFields: ['title', 'description'],
  sortable: ['date', 'amount', 'title'],
  nullable: ['familyMember'],
  enumFields: ['paymentMethod'],
  defaultSort: { date: -1, createdAt: -1 },
});
