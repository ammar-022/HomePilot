const bcrypt = require('bcrypt');
const User = require('../models/User');
const { getOrCreateToken } = require('../middleware/csrfMiddleware');
const { AppError, asyncHandler, sendSuccess } = require('../utils/helpers');

const SALT_ROUNDS = 12;

/** Create a brand new session id (prevents session fixation) and log the user in. */
function startSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = String(userId);
      resolve(getOrCreateToken(req));
    });
  });
}

// GET /api/auth/csrf
const csrf = (req, res) => sendSuccess(res, { csrfToken: getOrCreateToken(req) });

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body;
  if (await User.exists({ email })) {
    const error = new AppError('An account with this email already exists.', 409, 'DUPLICATE');
    error.fieldErrors = [{ field: 'email', message: 'An account with this email already exists.' }];
    throw error;
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ fullName, email, passwordHash });
  const csrfToken = await startSession(req, user._id);
  sendSuccess(res, { user, csrfToken }, 201, { message: 'Account created.' });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  // Same message for "unknown email" and "wrong password" so attackers cannot find valid emails.
  const matches = user && (await bcrypt.compare(password, user.passwordHash));
  if (!matches) throw new AppError('Incorrect email or password.', 401, 'INVALID_CREDENTIALS');
  const csrfToken = await startSession(req, user._id);
  sendSuccess(res, { user, csrfToken }, 200, { message: 'Logged in.' });
});

// POST /api/auth/logout
const logout = (req, res, next) => {
  const cookieSecure = process.env.COOKIE_SECURE
    ? process.env.COOKIE_SECURE === 'true'
    : process.env.NODE_ENV === 'production';
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('homepilot.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: cookieSecure,
    });
    sendSuccess(res, null, 200, { message: 'Logged out.' });
  });
};

// GET /api/auth/me  (requireAuth runs first)
const me = asyncHandler(async (req, res) => {
  sendSuccess(res, { user: req.user, csrfToken: getOrCreateToken(req) });
});

module.exports = { csrf, register, login, logout, me };
