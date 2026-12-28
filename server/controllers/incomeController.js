const createCrudController = require('./crudFactory');
const Income = require('../models/Income');

module.exports = createCrudController({
  Model: Income,
  label: 'Income',
  fields: ['title', 'amount', 'source', 'category', 'date', 'familyMember', 'description'],
  titleOf: (r) => r.title,
  dateField: 'date',
  amountField: 'amount',
  memberField: 'familyMember',
  filterFields: ['category'],
  searchFields: ['title', 'source', 'description'],
  sortable: ['date', 'amount', 'title'],
  nullable: ['familyMember'],
  enumFields: ['category'],
  defaultSort: { date: -1, createdAt: -1 },
});
