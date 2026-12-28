const mongoose = require('mongoose');

const CATEGORIES = [
  'Groceries', 'Electricity', 'Gas', 'Water', 'Rent', 'Internet',
  'Transportation', 'Education', 'Healthcare', 'Household Maintenance', 'Other',
];
const PAYMENT_METHODS = ['Cash', 'Card', 'Bank Transfer', 'Mobile Wallet', 'Other'];

const expenseSchema = new mongoose.Schema(
  {
    household: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: [0.01, 'Amount must be greater than zero'] },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    date: { type: Date, required: true },
    familyMember: { type: mongoose.Schema.Types.ObjectId, ref: 'FamilyMember', default: null },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'Cash' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

expenseSchema.index({ household: 1, date: -1 });
expenseSchema.statics.CATEGORIES = CATEGORIES;
expenseSchema.statics.PAYMENT_METHODS = PAYMENT_METHODS;

module.exports = mongoose.model('Expense', expenseSchema);
