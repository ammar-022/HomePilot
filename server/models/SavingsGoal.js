const mongoose = require('mongoose');

const STATUSES = ['Active', 'Paused', 'Completed'];

const savingsGoalSchema = new mongoose.Schema(
  {
    household: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    targetAmount: { type: Number, required: true, min: [1, 'Target must be at least 1'] },
    savedAmount: { type: Number, min: [0, 'Saved amount cannot be negative'], default: 0 },
    startDate: { type: Date, required: true },
    targetDate: { type: Date, required: true },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: STATUSES, default: 'Active' },
  },
  { timestamps: true }
);

// Keep status in sync with progress: reaching the target completes the goal,
// and lowering the saved amount re-opens a completed goal.
savingsGoalSchema.pre('validate', function syncStatus() {
  if (this.savedAmount >= this.targetAmount) this.status = 'Completed';
  else if (this.status === 'Completed') this.status = 'Active';
  if (this.targetDate < this.startDate) this.invalidate('targetDate', 'Target date must be after the start date');
});

savingsGoalSchema.index({ household: 1, targetDate: 1 });
savingsGoalSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('SavingsGoal', savingsGoalSchema);
