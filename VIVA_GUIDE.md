# HomePilot - Viva Guide

Prepared for: Ammar Saif (FA24-BSE-022) - Web Technologies semester project.
This is a personal study document. It is not part of the website.

---

## 1. Project in one minute

**HomePilot** ("Manage Your Home, The Smarter Way") is a full-stack web app for managing a household: income, expenses,
purchases, inventory, savings goals, family members, alerts, recommendations and reports.

- **Frontend:** React (built with Vite) in the browser.
- **Backend:** Node.js + Express REST API.
- **Database:** MongoDB (accessed through Mongoose).
- All data is stored in MongoDB. No dummy data. No paid APIs, no AI services.

## 2. Architecture

```
React page -> services/api.js (fetch) -> Express route -> middleware -> controller -> Mongoose model -> MongoDB
```

Why layers? Each layer has one job, so code is easier to read, test and change:

| Layer | Job | Example file |
|-------|-----|--------------|
| Page / component | What the user sees | `pages/Income.jsx` |
| API service | Sends HTTP requests | `services/api.js` |
| Route | Maps URL + method to a function | `routes/incomeRoutes.js` |
| Middleware | Checks before the controller (login, validation) | `middleware/authMiddleware.js` |
| Controller | Handles the request | `controllers/crudFactory.js` |
| Model | Shape and rules of data | `models/Income.js` |
| Service | Business logic used by controllers | `services/financeService.js` |

## 3. Technology roles

- **HTML:** structure. Vite's `index.html` has one `<div id="root">`; React fills it.
- **CSS:** appearance. Bootstrap 5 for grid/forms plus our own files in `client/src/css`.
- **JavaScript (ES6+):** logic: arrow functions, `async/await`, destructuring, modules (`import/export`), spread operator.
- **React:** builds the UI from components (functions returning JSX). State (`useState`) re-renders the page when data changes. Hooks: `useState`, `useEffect`, `useContext`, `useCallback`.
- **Vite:** fast dev server and bundler. Also **proxies** `/api` to Express in development.
- **React Router DOM:** page navigation without reloading (`/home`, `/income`, ...).
- **Chart.js:** draws charts on a `<canvas>` using real data from the API.
- **Node.js:** runs JavaScript outside the browser.
- **Express:** web framework: routing + middleware.
- **MongoDB:** NoSQL document database (JSON-like documents in collections).
- **Mongoose:** ODM; defines schemas, validation, relations and queries.

## 4. REST API

REST uses URLs for resources and HTTP methods for actions:

| Action | Method | Example | Success status |
|--------|--------|---------|----------------|
| Read many | GET | `/api/income` | 200 |
| Read one | GET | `/api/income/:id` | 200 |
| Create | POST | `/api/income` | 201 |
| Update | PUT | `/api/income/:id` | 200 |
| Delete | DELETE | `/api/income/:id` | 200 |

Errors: 400 invalid input, 401 not logged in, 403 not allowed (or CSRF failed), 404 not found, 409 duplicate, 500 server error.
All responses are JSON with a consistent shape.

## 5. CRUD

CRUD = Create, Read, Update, Delete. In HomePilot `crudFactory.js` generates these 5 handlers for any model, so
Income, Expenses, Purchases, Inventory, Savings and Family Members share one tested implementation. The React side
uses one reusable `ResourcePage` component configured per module.

## 6. Express middleware

Middleware is a function `(req, res, next)` that runs between the request and the controller. It can change the
request, stop it with an error, or call `next()`. Order matters (see `server/app.js`):

1. `helmet()` - safe HTTP headers.
2. `requestLogger` - logs method, URL, status, time (never passwords).
3. `express.json()` - turns a JSON body into `req.body`.
4. `express-session` - session cookie + MongoDB store.
5. `verifyCsrf` - CSRF check for POST/PUT/PATCH/DELETE.
6. `requireAuth` - must be logged in.
7. `requireHousehold` - loads the user's household.
8. validators (express-validator) - check input.
9. controller.
10. `notFound` then `errorHandler` (always last).

## 7. Authentication and sessions

- **Registration:** validate -> check email is unique -> `bcrypt.hash(password, 12)` -> save only the hash.
- **bcrypt:** one-way hash with a random salt. Login uses `bcrypt.compare`. Even we cannot read a password.
- **Login:** compare hash -> `session.regenerate()` (new session id; prevents session fixation) -> store `userId` in the session.
- **Session:** the browser keeps only a random id in an `httpOnly` cookie (JavaScript cannot read it). The session data lives in MongoDB (`connect-mongo`, collection `sessions`).
- **Logout:** `session.destroy()` and clear the cookie.
- Same error message for wrong email or wrong password, so attackers cannot discover which emails exist.

**Session vs JWT:** sessions are stored on the server and can be revoked instantly; JWTs are stored by the client. We chose sessions (required, and simpler to secure).

## 8. CSRF protection

CSRF = a malicious site tricks your browser (which automatically sends your cookie) into sending a request to our server.
Our defence (`csrfMiddleware.js`): a random token is stored in the session; the frontend fetches it
(`GET /api/auth/csrf`) and sends it in the `X-CSRF-Token` header. The server compares them for every state-changing request.
A different website cannot read the token, so it cannot add the header. Cookies also use `SameSite=Lax`.
(We implemented this ourselves because the popular `csurf` package is deprecated.)

## 9. Other security measures

- **Helmet:** security headers (e.g. against clickjacking, MIME sniffing).
- **express-validator:** server-side validation (never trust the browser).
- **Mass-assignment protection:** `pick()` copies only allowed fields from `req.body`.
- **NoSQL injection:** query values are converted with `String()`, search text is regex-escaped.
- **Secrets in `.env`**, not in code; `.env` is ignored by git.
- **Error handler** hides stack traces in production.
- **Password hash never sent:** `toJSON` removes `passwordHash`.

## 10. Database models and relationships

```
User 1 ──── 1 Household 1 ──── * FamilyMember
                      1 ──── * Income        (optional -> FamilyMember)
                      1 ──── * Expense       (optional -> FamilyMember)
                      1 ──── * Purchase      (optional purchasedBy -> FamilyMember)
                      1 ──── * HouseholdItem
                      1 ──── * SavingsGoal
                      1 ──── * Notification
```

Relationships are ObjectId references (`ref: 'FamilyMember'`) and `populate()` replaces the id with the member's name.
Indexes: e.g. `{ household: 1, date: -1 }` for fast month queries; unique `{ household, dedupeKey }` on notifications.
Mongoose gives `timestamps` (`createdAt`, `updatedAt`) and validation (`required`, `min`, `enum`).

## 11. Household authorization and data isolation

Most important security idea in the project:

1. The household id is **never** taken from the browser. `requireHousehold` finds it using the logged-in user's id.
2. Every query includes `household: req.household._id`, e.g. `Income.findOne({ _id, household })`.
3. So if Eve asks for Alice's income id, the query matches nothing and the answer is **404**.
4. When a record references a family member, the server checks that member belongs to the same household.

This is proven by the cross-household tests in `server/tests/e2e.test.js`.

## 12. Financial logic

- Income = money in. Expense = bills/services. Purchase = goods bought (own collection).
- Total spending = Expenses + Purchases; Remaining balance = Income - Spending.
- Purchases do **not** create expenses, so there is **no double counting**.
- `totalPrice = quantity x unitPrice` is calculated in the Purchase model (`pre('validate')`), not trusted from the browser.
- Totals use MongoDB **aggregation** (`$match`, `$group`, `$sum`, `$dateToString`) in `financeService.js`.
- Frontend never sends totals; after each change the page re-fetches from the API, so figures stay in sync.

## 13. Alerts (alertEngine.js)

- **Activity notifications:** created after create/update/delete.
- **Condition alerts:** low stock (`quantity < minQuantity`), expiring/expired items, savings deadline within 14 days or overdue, budget at 80%/100%.
- `syncAlerts()` computes which alerts should exist now. Each gets a `dedupeKey` such as `lowstock:<itemId>:3`.
  It uses an **upsert** with a unique index, so the same unchanged condition is never saved twice.
  Alerts whose condition has disappeared (e.g. restocked) are deleted automatically.

## 14. Recommendations (recommendationEngine.js)

Pure JavaScript rules, no AI: spending higher than income, spending 20% above last month, a category 50% above last month,
budget usage, restock/expiry, savings goals behind schedule (expected progress by time vs actual), no income recorded.
They are calculated on request from real data, so they are never random, stale or duplicated.

## 15. Frontend - backend communication

- All requests go through `client/src/services/api.js` using the **Fetch API** with `credentials: 'include'` (sends the cookie).
- It adds `X-CSRF-Token`, parses JSON, converts failures into an `ApiError` with a readable message, and retries once if the CSRF token expired.
- `AuthContext` stores the user/household; `ToastContext` shows messages; `useFetch` gives loading/error/data/reload.
- Forms disable the Save button while saving (prevents double submit) and show server field errors next to inputs.

## 16. Important code to know

| File | Why it matters |
|------|----------------|
| `server/app.js` | Middleware order and route registration |
| `server/controllers/crudFactory.js` | Shared CRUD + household isolation |
| `server/middleware/householdMiddleware.js` | Data isolation |
| `server/middleware/csrfMiddleware.js` | CSRF |
| `server/services/financeService.js` | Aggregations and accounting rule |
| `server/services/alertEngine.js` | Deduplicated alerts |
| `client/src/services/api.js` | All HTTP calls |
| `client/src/components/ResourcePage.jsx` | Reusable CRUD page |

## 17. Likely viva questions and answers

**Q1. What is HomePilot?** A full-stack household management app using React, Express and MongoDB. Users register, create a household and manage finances, inventory and savings, with alerts, recommendations and reports.

**Q2. Why React?** Component-based UI; state changes re-render only what is needed, so totals and lists update without refreshing the page.

**Q3. What is Vite?** A modern build tool/dev server with very fast start-up and hot reload; it also proxies `/api` to Express.

**Q4. What is the difference between HTML, CSS, JS and React?** HTML = structure, CSS = style, JS = behaviour. React is a JavaScript library that generates the HTML (via JSX) from components.

**Q5. What is Express?** A minimal Node.js framework for routing and middleware used to build the REST API.

**Q6. What is middleware?** A function that runs before the controller and can read/modify the request, reject it or call `next()`.

**Q7. Why MongoDB?** Flexible JSON-like documents, easy to use with JavaScript, free locally (Community Server), good aggregation framework.

**Q8. What does Mongoose do?** Schemas, validation, relations (`ref`/`populate`) and convenient queries on top of MongoDB.

**Q9. How are passwords stored?** Hashed with bcrypt (12 salt rounds). Plain passwords are never stored or logged.

**Q10. How does login stay active?** A session id in an httpOnly cookie; the session data is in MongoDB through connect-mongo.

**Q11. What is CSRF and how did you stop it?** See section 8: per-session token in a custom header, plus SameSite cookies.

**Q12. How do you stop one user seeing another household's data?** Household comes from the session user, every query filters by it, so other ids return 404 (section 11).

**Q13. How do you avoid counting a purchase twice?** Purchases live only in the Purchase collection; spending = expenses + purchases; the Transactions list merges the collections without copying records.

**Q14. Why are totals calculated on the server?** The browser cannot be trusted and the database is the single source of truth; totals are aggregated from records each time, so edits and deletes automatically update them.

**Q15. How are duplicate notifications prevented?** `dedupeKey` + unique partial index + upsert (section 13).

**Q16. What happens when a family member is deleted?** Their income/expense/purchase records are kept and the reference is set to `null`, so there are no broken references.

**Q17. What HTTP status codes do you use?** 200, 201, 400, 401, 403, 404, 409, 500 as in section 4.

**Q18. What is `async/await`?** Syntax to write asynchronous code (database/network calls) so it reads top-to-bottom; errors are caught with `try/catch` or passed to the error handler.

**Q19. What is the Fetch API?** The browser's built-in function to make HTTP requests and receive promises.

**Q20. How did you test?** `npm test` runs 58 automated API checks against the real server and MongoDB (auth, CRUD, totals, alerts, isolation), plus manual UI testing.

**Q21. What are indexes?** Data structures that make queries faster; ours speed up household + date queries and enforce unique emails/alerts.

**Q22. What would you improve?** Multiple login accounts per household with roles, email verification, recurring transactions, file uploads for receipts.

**Q23. Are any paid services or AI used?** No. Recommendations and alerts are rule-based JavaScript; the database is local MongoDB.

**Q24. How does the sidebar work?** `AppLayout` keeps `sidebarOpen` state (default `false`); the hamburger button toggles it; CSS classes show/hide the sidebar and on mobile add a backdrop.

**Q25. What is a React Context?** A way to share data (logged-in user, household) with all components without passing props through every level.
