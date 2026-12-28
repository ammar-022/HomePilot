const Household = require('../models/Household');
const { AppError } = require('../utils/helpers');

/**
 * requireHousehold: household authorization.
 * The household is NEVER taken from the request body or URL. It is looked up from the
 * logged-in user's id, so a user can only ever reach their own household's data.
 * Every controller then filters its queries with req.household._id.
 */
async function requireHousehold(req, res, next) {
  try {
    const household = await Household.findOne({ owner: req.user._id });
    if (!household) {
      throw new AppError('Please create your household first.', 403, 'NO_HOUSEHOLD');
    }
    // Double check ownership (defence in depth).
    if (String(household.owner) !== String(req.user._id)) {
      throw new AppError('You do not have access to this household.', 403, 'FORBIDDEN');
    }
    req.household = household;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireHousehold };
