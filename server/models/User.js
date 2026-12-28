const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }, // bcrypt hash, never the plain password
    household: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', default: null },
    // Notification preferences (managed from the Settings page)
    preferences: {
      notifyActivity: { type: Boolean, default: true },
      notifyLowStock: { type: Boolean, default: true },
      notifyDeadlines: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

// Never send the password hash to the browser.
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
