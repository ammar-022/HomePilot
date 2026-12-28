const mongoose = require('mongoose');

const CATEGORIES = ['Food & Pantry', 'Cleaning', 'Toiletries', 'Kitchen', 'Medicine', 'Electronics', 'Tools', 'Other'];
const UNITS = ['pcs', 'kg', 'g', 'litre', 'ml', 'pack', 'box', 'bottle'];

const householdItemSchema = new mongoose.Schema(
  {
    household: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    quantity: { type: Number, required: true, min: [0, 'Quantity cannot be negative'] },
    unit: { type: String, enum: UNITS, default: 'pcs' },
    minQuantity: { type: Number, min: 0, default: 0 }, // alert when quantity < minQuantity
    purchaseDate: { type: Date, default: null },
    expiryDate: { type: Date, default: null },
    storageLocation: { type: String, trim: true, maxlength: 80, default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

householdItemSchema.index({ household: 1, name: 1 });
householdItemSchema.statics.CATEGORIES = CATEGORIES;
householdItemSchema.statics.UNITS = UNITS;

module.exports = mongoose.model('HouseholdItem', householdItemSchema);
