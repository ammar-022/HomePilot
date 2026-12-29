const path = require('path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const fs = require('fs');

const requestLogger = require('./middleware/requestLogger');
const { verifyCsrf } = require('./middleware/csrfMiddleware');
const { requireAuth } = require('./middleware/authMiddleware');
const { requireHousehold } = require('./middleware/householdMiddleware');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Trust Render's HTTPS reverse proxy so secure session cookies work in production.
app.set('trust proxy', 1);

// 1. Security headers (Helmet)
app.use(helmet());

// 2. Request logging (method, url, status, duration - never bodies)
app.use(requestLogger);

// 3. Body parsing (small limit protects against huge payloads)
app.use(express.json({ limit: '100kb' }));

// 4. Sessions stored in MongoDB (connect-mongo). The browser only holds a random session id cookie.
const cookieSecure = process.env.COOKIE_SECURE
  ? process.env.COOKIE_SECURE === 'true'
  : process.env.NODE_ENV === 'production';

app.use(
  session({
    name: 'homepilot.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI, collectionName: 'sessions', ttl: 60 * 60 * 24 * 7 }),
    cookie: {
      httpOnly: true, // JavaScript in the page cannot read the cookie
      sameSite: 'lax', // not sent on cross-site POSTs
      secure: cookieSecure, // true over HTTPS in production
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  })
);

// 5. API routes. CSRF check applies to every state-changing request under /api.
app.use('/api', verifyCsrf);

app.get('/api/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));
app.use('/api/auth', require('./routes/authRoutes'));

// Everything below needs a logged-in user ...
app.use('/api/household', requireAuth, require('./routes/householdRoutes'));
app.use('/api/settings', requireAuth, require('./routes/settingsRoutes'));

// ... and a household that belongs to that user.
const privateApi = [requireAuth, requireHousehold];
app.use('/api/home', privateApi, require('./routes/homeRoutes'));
app.use('/api/family-members', privateApi, require('./routes/familyMemberRoutes'));
app.use('/api/income', privateApi, require('./routes/incomeRoutes'));
app.use('/api/expenses', privateApi, require('./routes/expenseRoutes'));
app.use('/api/purchases', privateApi, require('./routes/purchaseRoutes'));
app.use('/api/inventory', privateApi, require('./routes/inventoryRoutes'));
app.use('/api/savings', privateApi, require('./routes/savingsRoutes'));
app.use('/api/transactions', privateApi, require('./routes/transactionRoutes'));
app.use('/api/notifications', privateApi, require('./routes/notificationRoutes'));
app.use('/api/recommendations', privateApi, require('./routes/recommendationRoutes'));
app.use('/api/reports', privateApi, require('./routes/reportRoutes'));

// Unknown /api routes -> JSON 404
app.use('/api', notFound);

// 6. Production: serve the built React app (client/dist) from Express.
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  // Any non-API, non-file URL (e.g. /home after a refresh) gets the React app.
  // "root" is needed because the project path may contain a dot-folder (sendFile rejects those otherwise).
  app.get(/^(?!\/api)[^.]*$/, (req, res) => res.sendFile('index.html', { root: clientDist }));
}

// 7. Other unknown routes, then the central error handler (must be last).
app.use(notFound);
app.use(errorHandler);

module.exports = app;
