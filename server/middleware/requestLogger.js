// Logs method, URL, status and duration of each request. Bodies are never logged,
// so passwords and tokens can never leak into the console.
function requestLogger(req, res, next) {
  const startedAt = Date.now();
  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return;
    const url = req.originalUrl.split('?')[0]; // drop the query string
    console.log(`${req.method} ${url} -> ${res.statusCode} (${Date.now() - startedAt} ms)`);
  });
  next();
}

module.exports = requestLogger;
