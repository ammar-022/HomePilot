const mongoose = require('mongoose');

// "activity" = something the user did. The others are automatic alerts raised by alertEngine.js.
const TYPES = ['activity', 'low_stock', 'expiry', 'deadline', 'budget'];

const notificationSchema = new mongoose.Schema(
  {
    household: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', required: true },
    type: { type: String, enum: TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 400 },
    read: { type: Boolean, default: false },
    // Used to stop the same alert from being created twice for an unchanged condition.
    dedupeKey: { type: String, default: undefined },
    link: { type: String, default: '' }, // frontend route to open, e.g. /inventory
  },
  { timestamps: true }
);

notificationSchema.index({ household: 1, createdAt: -1 });
// Unique only when a dedupeKey exists (activity notifications have none).
notificationSchema.index(
  { household: 1, dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } }
);
notificationSchema.statics.TYPES = TYPES;

module.exports = mongoose.model('Notification', notificationSchema);
