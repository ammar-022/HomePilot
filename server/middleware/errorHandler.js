const { AppError } = require('../utils/helpers');

/** 404 handler for unknown routes (registered after all real routes). */
function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl.split('?')[0]}`, 404, 'NOT_FOUND'));
}

/**
 * Central error handler. Every error in the app ends up here and is converted
 * into one consistent JSON shape: { success:false, message, code, errors? }
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Something went wrong.';
  let code = err.code && typeof err.code === 'string' ? err.code : 'SERVER_ERROR';
  let errors;

  if (err.name === 'ValidationError' && err.errors) {
    // Mongoose schema validation
    status = 400;
    code = 'VALIDATION_ERROR';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = errors[0].message;
  } else if (err.name === 'CastError') {
    status = 400;
    code = 'INVALID_ID';
    message = `Invalid value for ${err.path}.`;
  } else if (err.code === 11000) {
    status = 409;
    code = 'DUPLICATE';
    const field = Object.keys(err.keyPattern || {}).find((k) => k !== 'household') || 'value';
    message = `A record with this ${field} already exists.`;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    code = 'BAD_JSON';
    message = 'The request body is not valid JSON.';
  } else if (!err.isOperational) {
    status = 500;
    code = 'SERVER_ERROR';
    console.error('Unexpected error:', err);
    // Do not leak internal details in production.
    if (process.env.NODE_ENV === 'production') message = 'Something went wrong on the server.';
  }

  const body = { success: false, message, code };
  if (errors) body.errors = errors;
  if (err.fieldErrors) body.errors = err.fieldErrors;
  if (status === 500 && process.env.NODE_ENV !== 'production') body.stack = err.stack;
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
