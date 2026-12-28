const mongoose = require('mongoose');

const ROLES = ['Head of Household', 'Adult', 'Teenager', 'Child', 'Guardian', 'Other'];

const familyMemberSchema = new mongoose.Schema(
  {
    household: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', required: true, index: true },
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    relationship: { type: String, required: true, trim: true, maxlength: 40 },
    contactNumber: { type: String, trim: true, maxlength: 25, default: '' },
    email: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
    role: { type: String, enum: ROLES, default: 'Adult' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

familyMemberSchema.statics.ROLES = ROLES;

module.exports = mongoose.model('FamilyMember', familyMemberSchema);
