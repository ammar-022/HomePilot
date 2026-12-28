# HomePilot - Manage Your Home, The Smarter Way.

HomePilot is a full-stack household management web application: React frontend, Express REST API and a local MongoDB database.
Student: **Ammar Saif** - Roll No: **FA24-BSE-022** - Course: Web Technologies (BS Software Engineering).

> This file is project documentation only. It is not part of the website.

---

## 1. Objectives

Help a family manage in one place: income, expenses, purchases, household inventory, savings goals,
family members, transactions, recommendations, alerts and financial reports. Everything is saved in MongoDB and
read back through our own REST API. There is no dummy data and no paid or external service.

## 2. Technologies

| Part | Technology |
|------|------------|
| Frontend | HTML5, CSS3, JavaScript ES6+, React 19, Vite, Bootstrap 5, Bootstrap Icons, React Router DOM, Chart.js + react-chartjs-2 |
| Backend | Node.js, Express 5, REST APIs, Fetch API on the client |
| Database | MongoDB Community Server (local), Mongoose, MongoDB Compass (viewer) |
| Security | bcrypt, express-session + connect-mongo, Helmet, own CSRF middleware, express-validator, dotenv |

### API and dependency policy

| Category | Details |
|----------|---------|
| REST APIs built by HomePilot | `/api/auth`, `/api/household`, `/api/family-members`, `/api/income`, `/api/expenses`, `/api/purchases`, `/api/inventory`, `/api/savings`, `/api/transactions`, `/api/notifications`, `/api/recommendations`, `/api/reports`, `/api/settings`, `/api/home` - all written in `server/` |
| Free open-source libraries | The npm packages listed above (see `server/package.json` and `client/package.json`) |
| Optional external services | **None.** No paid API, no AI API, no MongoDB Atlas, no API keys. Recommendations and alerts are plain JavaScript rules. |

## 3. Features

- Register / login / logout with bcrypt-hashed passwords and MongoDB-stored sessions
- One household per user, with ownership checks on every request (data isolation)
- Family members (used when recording income, expenses and purchases)
- Full CRUD for income, expenses, purchases, household items, savings goals
- Inventory: quick quantity change, low-stock and expiry alerts, no duplicate alerts
- Savings: progress bar, remaining amount, "add money", automatic Completed status
- Transactions: one merged list with filters (dates, type, category, member) and a detail view
- Recommendations engine and alert engine (local JavaScript)
- Reports with Chart.js, date filters, print and CSV export
- Settings: profile, password, currency, monthly budget, notification preferences
- Dark, responsive UI; sidebar is hidden after login and opened with the hamburger button

## 4. Financial rule (no double counting)

```
Income            = money received
Expense           = bills / services (rent, electricity, ...)
Purchase          = goods bought for the home (stored ONLY in Purchases)
Total spending    = Expenses + Purchases
Remaining balance = Income - Total spending
Savings           = tracked separately (not subtracted from the balance)
```
A purchase never creates an expense record, so nothing is counted twice. All totals are calculated on the
server from MongoDB records (`server/services/financeService.js`). The Home page shows the current month; "All time" is shown as a hint.

## 5. Folder structure

```
HomePilot/
├── client/                  React + Vite frontend
│   ├── public/images/       Photos (see IMAGE_SOURCES.md)
│   └── src/
│       ├── components/      Reusable UI (Modal, ResourcePage, Charts, ...)
│       ├── context/         AuthContext, ToastContext
│       ├── hooks/           useFetch
│       ├── layouts/         AppLayout (header + sidebar)
│       ├── pages/           Landing, Login, Register, Home, Income, ...
│       ├── services/api.js  ALL fetch calls to the backend
│       ├── css/             theme, layout, components, landing, print
│       └── utils/           formatting, constants, chart setup
├── server/                  Express backend
│   ├── config/db.js         Mongoose connection
│   ├── models/              User, Household, FamilyMember, Income, Expense, Purchase, HouseholdItem, SavingsGoal, Notification
│   ├── routes/              One route file per module
│   ├── controllers/         Request handling (crudFactory.js shares the CRUD logic)
│   ├── middleware/          auth, household, csrf, validators, errorHandler, requestLogger
│   ├── services/            financeService, recommendationEngine, alertEngine
│   ├── tests/e2e.test.js    API test script
│   ├── app.js               Express app (middleware order is documented here)
│   └── server.js            Starts DB + server
├── .env.example  .gitignore  package.json
├── README.md  VIVA_GUIDE.md  IMAGE_SOURCES.md
```

## 6. Software requirements

- Node.js 20 or newer and npm (checked on the development machine: Node v26.13.1, npm 11.20.0)
- MongoDB Community Server (the development machine already had it running as the Windows service **MongoDB** on port 27017)
- MongoDB Compass (optional viewer)
- A modern browser, Visual Studio Code

Verify Node and npm:

```
node -v
npm -v
```

## 7. Install MongoDB Community Server and Compass (Windows)

If MongoDB is not installed on your computer:

1. Open https://www.mongodb.com/try/download/community and download the **MSI** for Windows.
2. Run the installer, choose **Complete**, and keep **"Install MongoDB as a Service"** ticked (Run as Network Service).
3. Keep **"Install MongoDB Compass"** ticked (or download it from https://www.mongodb.com/try/download/compass).
4. Finish the installer. Check the service is running:
   - Press `Win + R`, type `services.msc`, find **MongoDB Server** and make sure the status is **Running**.
   - Or in PowerShell: `Get-Service MongoDB`
   - To start it: `net start MongoDB` (run PowerShell as Administrator).
5. Open Compass and connect to `mongodb://127.0.0.1:27017`. After you use HomePilot you will see the
   database **homepilot** with collections `users`, `households`, `incomes`, `expenses`, `purchases`,
   `householditems`, `savingsgoals`, `notifications`, `familymembers` and `sessions`.

## 8. Configure environment variables

In the HomePilot root folder copy `.env.example` to `.env`:

```
copy .env.example .env
```

Open `.env` and set a long random `SESSION_SECRET` (the command to generate one is inside the file).
Never commit `.env` (it is in `.gitignore`). Default values:

| Variable | Meaning |
|----------|---------|
| `PORT` | Express port (5000) |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/homepilot` |
| `SESSION_SECRET` | Secret used to sign session cookies |
| `COOKIE_SECURE` | `true` only when using HTTPS |

## 9. Install and run

```
npm run install:all          # installs server + client dependencies
```

(or run `npm install` inside `server/` and inside `client/`)

**Development (two terminals):**

```
npm run server               # terminal 1 -> http://localhost:5000  (Express API)
npm run client               # terminal 2 -> http://localhost:5173  (Vite dev server)
```

Open **http://localhost:5173**. Vite forwards `/api/...` requests to Express (proxy in `client/vite.config.js`),
so cookies and CSRF work without CORS settings.

**Production style (one server):**

```
npm run build                # builds client/dist
npm start                    # Express serves the API and the built React app on http://localhost:5000
```

First use: Register -> create your household -> add family members -> add income/expenses.

## 10. API overview

All routes except `/api/auth/*` and `/api/health` need a logged-in session. All data routes also need a household.
State-changing requests (POST, PUT, PATCH, DELETE) need the header `X-CSRF-Token`.

| Module | Endpoints |
|--------|-----------|
| Auth | `GET /api/auth/csrf`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Household | `GET/POST/PUT/DELETE /api/household` |
| Family members | `GET/POST /api/family-members`, `GET/PUT/DELETE /api/family-members/:id` |
| Income | `GET/POST /api/income`, `GET/PUT/DELETE /api/income/:id` |
| Expenses | `GET/POST /api/expenses`, `GET/PUT/DELETE /api/expenses/:id` |
| Purchases | `GET/POST /api/purchases`, `GET/PUT/DELETE /api/purchases/:id` |
| Inventory | CRUD on `/api/inventory`, plus `PATCH /api/inventory/:id/quantity` |
| Savings | CRUD on `/api/savings`, plus `POST /api/savings/:id/contribute` |
| Transactions | `GET /api/transactions`, `GET /api/transactions/:type/:id` (read only, derived) |
| Notifications | `GET /api/notifications`, `GET .../unread-count`, `PATCH .../:id` (read/unread), `PATCH .../read-all`, `DELETE .../:id`, `DELETE /api/notifications` |
| Recommendations | `GET /api/recommendations` |
| Reports | `GET /api/reports?from&to`, `GET /api/reports/export.csv` |
| Settings | `GET /api/settings`, `PUT .../profile`, `PUT .../password`, `PUT .../preferences` |
| Home | `GET /api/home` (all Home page data in one call) |

List endpoints support `q` (search), `page`, `limit`, `sortBy`, `order`, `from`, `to`, `familyMember` and module filters such as `category`.
Responses look like `{ "success": true, "data": ..., "message": "..." }`; errors like `{ "success": false, "message": "...", "code": "...", "errors": [...] }`.

## 11. Database models

`User` (hash, preferences) -> owns one `Household` (currency, monthly budget) -> has many `FamilyMember`, `Income`,
`Expense`, `Purchase`, `HouseholdItem`, `SavingsGoal`, `Notification`. Income, Expense and Purchase can point to a
FamilyMember. Every record stores `household` so queries can be restricted to the owner's data.

## 12. Authentication and middleware

Order registered in `server/app.js`: Helmet -> request logger -> JSON parser -> session (MongoDB store) -> CSRF check ->
routes (`requireAuth` -> `requireHousehold` -> validators -> controller) -> 404 handler -> error handler.

- **authMiddleware** loads the user from the session. 401 if missing.
- **householdMiddleware** finds the household of the logged-in user (never from the request) and attaches it. 403 if none.
- **csrfMiddleware** session-stored token + `X-CSRF-Token` header check.
- **validators** express-validator rules per module (emails, amounts, dates, ObjectIds, enums).
- **errorHandler** converts validation, Mongoose, duplicate-key, cast and unexpected errors into JSON. No stack traces in production.
- **requestLogger** logs method, path, status and duration only.

## 13. CRUD overview

`server/controllers/crudFactory.js` builds list / get / create / update / delete for a model once. It (1) whitelists fields,
(2) always filters by `household`, (3) checks selected family members belong to the same household, (4) creates the
activity notification and re-checks alerts after each change. Income, expense, purchase, inventory, savings and family
member controllers use it with a small configuration. On the frontend `ResourcePage.jsx` does the same for the UI.

Deleting a family member keeps their financial records and sets the member reference to empty (no broken references).

## 14. Testing

With the server running (`npm run server`), in another terminal:

```
npm test
```

`server/tests/e2e.test.js` registers throw-away users and checks 58 behaviours against the real API and MongoDB:
registration, duplicate email, CSRF rejection, login/logout, protected routes, household CRUD and ownership,
income/expense/purchase calculations (no double counting), safe member delete, inventory alerts (created once, resolved
on restock), savings progress, notifications (read/unread/delete), settings and cross-household access attempts.

The test users are left in the database (names start with `alice...@test.com`, `eve...@test.com`); delete them in Compass if you like.

Manual UI checklist: register, create household, sidebar hamburger, every page's Add / View / Edit / Delete / filters / search,
Quantity and Add money dialogs, notifications, reports (Print / Export CSV), settings and logout.

## 15. Known limitations

- All 49 visual containers use distinct local photos stored in `client/public/images/` (see `IMAGE_SOURCES.md` for full sources and licences).
- One household per user (the owner). Family members are records, not separate login accounts.
- Email "verification" for an email change is done by asking for the current password (no email service is used).
