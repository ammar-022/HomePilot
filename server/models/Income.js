const mongoose = require('mongoose');

const CATEGORIES = ['Salary', 'Business', 'Freelance', 'Rental Income', 'Gift', 'Other'];

const incomeSchema = new mongoose.Schema(
  {
    household: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: [0.01, 'Amount must be greater than zero'] },
    source: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    date: { type: Date, required: true },
    familyMember: { type: mongoose.Schema.Types.ObjectId, ref: 'FamilyMember', default: null },
    description: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

incomeSchema.index({ household: 1, date: -1 });
incomeSchema.statics.CATEGORIES = CATEGORIES;

module.exports = mongoose.model('Income', incomeSchema);
