const mongoose = require('mongoose');

const CATEGORIES = ['Food & Grocery', 'Cleaning Supplies', 'Kitchenware', 'Furniture', 'Electronics', 'Clothing', 'Personal Care', 'Other'];

const purchaseSchema = new mongoose.Schema(
  {
    household: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    productName: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    quantity: { type: Number, required: true, min: [0.01, 'Quantity must be greater than zero'] },
    unitPrice: { type: Number, required: true, min: [0, 'Unit price cannot be negative'] },
    totalPrice: { type: Number, default: 0 }, // always calculated: quantity x unitPrice
    date: { type: Date, required: true },
    purchasedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'FamilyMember', default: null },
    store: { type: String, trim: true, maxlength: 100, default: '' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

// The total is calculated on the server so the frontend can never send a wrong total.
purchaseSchema.pre('validate', function calculateTotal() {
  this.totalPrice = Math.round(this.quantity * this.unitPrice * 100) / 100;
});

purchaseSchema.index({ household: 1, date: -1 });
purchaseSchema.statics.CATEGORIES = CATEGORIES;

module.exports = mongoose.model('Purchase', purchaseSchema);
