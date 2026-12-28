const mongoose = require('mongoose');

const CURRENCIES = ['PKR', 'USD', 'EUR', 'GBP', 'AED', 'SAR', 'INR'];

const householdSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    currency: { type: String, enum: CURRENCIES, default: 'PKR' },
    monthlyBudget: { type: Number, min: 0, default: 0 }, // 0 = no budget set
  },
  { timestamps: true }
);

householdSchema.statics.CURRENCIES = CURRENCIES;

module.exports = mongoose.model('Household', householdSchema);
