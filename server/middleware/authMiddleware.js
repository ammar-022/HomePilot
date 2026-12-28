const { AppError } = require('../utils/helpers');
const User = require('../models/User');

/**
 * requireAuth: lets a request continue only if it has a logged-in session.
 * It also loads the user from MongoDB and attaches it to req.user.
 */
async function requireAuth(req, res, next) {
  try {
    if (!req.session || !req.session.userId) {
      throw new AppError('Please log in to continue.', 401, 'UNAUTHENTICATED');
    }
    const user = await User.findById(req.session.userId);
    if (!user) {
      // The account was deleted while the session still existed.
      req.session.destroy(() => {});
      throw new AppError('Your session is no longer valid. Please log in again.', 401, 'UNAUTHENTICATED');
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireAuth };
