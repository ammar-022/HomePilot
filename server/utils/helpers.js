// Small helper utilities shared by the whole backend.

/** Custom error class for expected ("operational") errors such as 404 or 403. */
class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

/** Wraps async route handlers so rejected promises reach the error handler. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Return a new object that only contains the listed keys (prevents mass assignment). */
function pick(source, keys) {
  const result = {};
  keys.forEach((key) => {
    if (source[key] !== undefined) result[key] = source[key];
  });
  return result;
}

/** Start (inclusive) and end (exclusive) of the month that contains `date` (UTC). */
function monthRange(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
  return { start, end };
}

/** Build a Mongo date condition from optional "from" / "to" strings (YYYY-MM-DD). */
function buildDateCondition(from, to) {
  const condition = {};
  if (from) condition.$gte = new Date(from);
  if (to) {
    const end = new Date(to);
    end.setUTCDate(end.getUTCDate() + 1); // include the whole "to" day
    condition.$lt = end;
  }
  return Object.keys(condition).length ? condition : null;
}

const monthKey = (date) => new Date(date).toISOString().slice(0, 7); // "2026-12"

const sendSuccess = (res, data, status = 200, extra = {}) =>
  res.status(status).json({ success: true, data, ...extra });

module.exports = { AppError, asyncHandler, pick, monthRange, buildDateCondition, monthKey, sendSuccess };
