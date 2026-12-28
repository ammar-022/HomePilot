const bcrypt = require('bcrypt');
const User = require('../models/User');
const Household = require('../models/Household');
const { AppError, asyncHandler, sendSuccess } = require('../utils/helpers');

const BOOLEAN_PREFS = ['notifyActivity', 'notifyLowStock', 'notifyDeadlines'];

// GET /api/settings - profile + preferences in one call
const getSettings = asyncHandler(async (req, res) => {
  const household = await Household.findOne({ owner: req.user._id });
  sendSuccess(res, {
    profile: { fullName: req.user.fullName, email: req.user.email },
    notifications: req.user.preferences,
    household: household ? { name: household.name, currency: household.currency, monthlyBudget: household.monthlyBudget } : null,
    currencies: Household.CURRENCIES,
  });
});

// PUT /api/settings/profile - changing the email requires the current password
const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, email, currentPassword } = req.body;
  if (email !== req.user.email) {
    if (!currentPassword || !(await bcrypt.compare(currentPassword, req.user.passwordHash))) {
      const error = new AppError('Enter your current password to change your email.', 400, 'VALIDATION_ERROR');
      error.fieldErrors = [{ field: 'currentPassword', message: 'Current password is incorrect or missing' }];
      throw error;
    }
    if (await User.exists({ email, _id: { $ne: req.user._id } })) {
      throw new AppError('That email is already used by another account.', 409, 'DUPLICATE');
    }
    req.user.email = email;
  }
  req.user.fullName = fullName;
  await req.user.save();
  sendSuccess(res, req.user, 200, { message: 'Profile updated.' });
});

// PUT /api/settings/password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!(await bcrypt.compare(currentPassword, req.user.passwordHash))) {
    const error = new AppError('Current password is incorrect.', 400, 'VALIDATION_ERROR');
    error.fieldErrors = [{ field: 'currentPassword', message: 'Current password is incorrect' }];
    throw error;
  }
  req.user.passwordHash = await bcrypt.hash(newPassword, 12);
  await req.user.save();
  sendSuccess(res, null, 200, { message: 'Password changed.' });
});

// PUT /api/settings/preferences - currency, budget and notification switches
const updatePreferences = asyncHandler(async (req, res) => {
  BOOLEAN_PREFS.forEach((key) => {
    if (req.body[key] !== undefined) req.user.preferences[key] = req.body[key] === true || req.body[key] === 'true';
  });
  await req.user.save();

  const household = await Household.findOne({ owner: req.user._id });
  if (household) {
    if (req.body.currency) household.currency = req.body.currency;
    if (req.body.monthlyBudget !== undefined) household.monthlyBudget = Number(req.body.monthlyBudget) || 0;
    await household.save();
  }
  sendSuccess(res, { notifications: req.user.preferences }, 200, { message: 'Preferences saved.' });
});

module.exports = { getSettings, updateProfile, changePassword, updatePreferences };
