const createCrudController = require('./crudFactory');
const FamilyMember = require('../models/FamilyMember');
const Income = require('../models/Income');
const Expense = require('../models/Expense');
const Purchase = require('../models/Purchase');

module.exports = createCrudController({
  Model: FamilyMember,
  label: 'Family member',
  fields: ['fullName', 'relationship', 'contactNumber', 'email', 'role', 'notes'],
  titleOf: (r) => r.fullName,
  filterFields: ['role'],
  searchFields: ['fullName', 'relationship', 'email'],
  sortable: ['fullName'],
  enumFields: ['role'],
  defaultSort: { fullName: 1 },
  trackCreator: false,
  // Safe delete: the financial records stay, but they no longer point to the deleted member.
  async beforeDelete(member) {
    const filter = { household: member.household };
    await Promise.all([
      Income.updateMany({ ...filter, familyMember: member._id }, { $set: { familyMember: null } }),
      Expense.updateMany({ ...filter, familyMember: member._id }, { $set: { familyMember: null } }),
      Purchase.updateMany({ ...filter, purchasedBy: member._id }, { $set: { purchasedBy: null } }),
    ]);
  },
});
