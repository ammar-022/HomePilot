const crypto = require('crypto');
const { AppError } = require('../utils/helpers');

/**
 * CSRF protection (synchronizer token pattern).
 * - A random token is stored inside the user's server-side session.
 * - The frontend asks for it (GET /api/auth/csrf) and sends it in the "X-CSRF-Token" header.
 * - For every state-changing request (POST/PUT/PATCH/DELETE) the header must match the session token.
 * A malicious site cannot read the token, so it cannot forge requests.
 */
function getOrCreateToken(req) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(24).toString('hex');
  }
  return req.session.csrfToken;
}

function verifyCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const sent = req.get('X-CSRF-Token');
  const expected = req.session && req.session.csrfToken;
  const valid =
    sent && expected && sent.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected));

  if (!valid) return next(new AppError('Invalid or missing CSRF token.', 403, 'CSRF_INVALID'));
  next();
}

module.exports = { getOrCreateToken, verifyCsrf };
