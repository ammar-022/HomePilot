/**
 * End-to-end API test. Start the server first (npm run dev), then run: npm test
 * It uses a throw-away database user, talks to the real API and checks MongoDB-backed results.
 */
const BASE = process.env.TEST_URL || 'http://localhost:5000/api';
let passed = 0;
let failed = 0;

/** Tiny HTTP client with its own cookie jar and CSRF token (acts like one browser). */
class Client {
  constructor() { this.cookie = ''; this.csrf = ''; }
  async call(method, url, body, { withCsrf = true } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.cookie) headers.Cookie = this.cookie;
    if (withCsrf && this.csrf) headers['X-CSRF-Token'] = this.csrf;
    const res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.getSetCookie?.() || [];
    if (set.length) this.cookie = set.map((c) => c.split(';')[0]).join('; ');
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch { json = { raw: text }; }
    return { status: res.status, body: json };
  }
  async init() { const r = await this.call('GET', '/auth/csrf'); this.csrf = r.body.data.csrfToken; }
}

function check(name, condition, extra = '') {
  if (condition) { passed += 1; console.log(`  PASS  ${name}`); }
  else { failed += 1; console.log(`  FAIL  ${name} ${extra}`); }
}

const stamp = Date.now();
const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

async function register(email, name) {
  const c = new Client(); await c.init();
  const r = await c.call('POST', '/auth/register', { fullName: name, email, password: 'Passw0rd!', confirmPassword: 'Passw0rd!' });
  c.csrf = r.body.data.csrfToken;
  return { c, r };
}

async function run() {
  console.log('\n== Authentication ==');
  const a = new Client(); await a.init();
  const noCsrf = await a.call('POST', '/auth/register', {}, { withCsrf: false });
  check('POST without CSRF token is rejected (403)', noCsrf.status === 403);
  const bad = await a.call('POST', '/auth/register', { fullName: '', email: 'x', password: '1', confirmPassword: '2' });
  check('Invalid registration rejected (400)', bad.status === 400);

  const emailA = `alice${stamp}@test.com`;
  const { c: alice, r: regA } = await register(emailA, 'Alice Test');
  check('Register returns 201', regA.status === 201);
  check('Password hash is not exposed', !JSON.stringify(regA.body).includes('passwordHash'));
  const dup = await (async () => { const c = new Client(); await c.init(); return c.call('POST', '/auth/register', { fullName: 'A', email: emailA, password: 'Passw0rd!', confirmPassword: 'Passw0rd!' }); })();
  check('Duplicate email rejected (409)', dup.status === 409);
  check('Session persists (GET /auth/me)', (await alice.call('GET', '/auth/me')).status === 200);

  const anon = new Client(); await anon.init();
  check('Protected API without login -> 401', (await anon.call('GET', '/income')).status === 401);
  const wrong = await anon.call('POST', '/auth/login', { email: emailA, password: 'WrongPass1' });
  check('Wrong password -> 401', wrong.status === 401);
  const good = await anon.call('POST', '/auth/login', { email: emailA, password: 'Passw0rd!' });
  check('Login works', good.status === 200);
  anon.csrf = good.body.data.csrfToken;
  check('Logout works', (await anon.call('POST', '/auth/logout')).status === 200);
  check('After logout /me -> 401', (await anon.call('GET', '/auth/me')).status === 401);

  console.log('\n== Household ==');
  check('Module API before household -> 403', (await alice.call('GET', '/income')).status === 403);
  const hh = await alice.call('POST', '/household', { name: 'Test Home', description: 'd', location: 'Lahore' });
  check('Create household 201', hh.status === 201);
  check('Second household rejected (409)', (await alice.call('POST', '/household', { name: 'Again' })).status === 409);
  check('Update household', (await alice.call('PUT', '/household', { name: 'Renamed Home' })).body.data?.name === 'Renamed Home');

  console.log('\n== Family members ==');
  const mem = await alice.call('POST', '/family-members', { fullName: 'Bob Test', relationship: 'Brother', role: 'Adult' });
  check('Add member 201', mem.status === 201);
  const memberId = mem.body.data._id;
  check('Edit member', (await alice.call('PUT', `/family-members/${memberId}`, { fullName: 'Bobby', relationship: 'Brother', role: 'Adult' })).body.data.fullName === 'Bobby');

  console.log('\n== Income / Expense / Purchase / totals ==');
  const inc = await alice.call('POST', '/income', { title: 'Salary', amount: 1000, source: 'Company', category: 'Salary', date: day(0), familyMember: memberId });
  check('Add income 201', inc.status === 201);
  check('Invalid amount rejected', (await alice.call('POST', '/income', { title: 'x', amount: -5, source: 's', date: day(0) })).status === 400);
  const exp = await alice.call('POST', '/expenses', { title: 'Rent', amount: 300, category: 'Rent', date: day(0), paymentMethod: 'Cash', familyMember: memberId });
  check('Add expense 201', exp.status === 201);
  const pur = await alice.call('POST', '/purchases', { productName: 'Rice', category: 'Food & Grocery', quantity: 4, unitPrice: 25, date: day(0), purchasedBy: memberId });
  check('Add purchase 201 with calculated total = 100', pur.status === 201 && pur.body.data.totalPrice === 100);

  let home = (await alice.call('GET', '/home')).body.data;
  check('Home: income 1000', home.month.income === 1000);
  check('Home: expenses 300 (purchase not double counted)', home.month.expenses === 300);
  check('Home: purchases 100', home.month.purchases === 100);
  check('Home: balance = 1000 - 300 - 100 = 600', home.month.balance === 600);
  const tx = (await alice.call('GET', '/transactions')).body;
  check('Transactions: 3 records (1 per record, no duplicates)', tx.pagination.total === 3);
  check('Transactions filter by type', (await alice.call('GET', '/transactions?type=Purchase')).body.pagination.total === 1);
  check('Transactions filter by member', (await alice.call('GET', `/transactions?familyMember=${memberId}`)).body.pagination.total === 3);

  await alice.call('PUT', `/income/${inc.body.data._id}`, { title: 'Salary', amount: 1500, source: 'Company', category: 'Salary', date: day(0) });
  home = (await alice.call('GET', '/home')).body.data;
  check('Edit income updates balance to 1100', home.month.balance === 1100);
  await alice.call('DELETE', `/expenses/${exp.body.data._id}`);
  home = (await alice.call('GET', '/home')).body.data;
  check('Delete expense updates balance to 1400', home.month.balance === 1400);

  const report = (await alice.call('GET', `/reports?from=${day(-30)}&to=${day(1)}`)).body.data;
  check('Report totals match records', report.totals.income === 1500 && report.totals.purchases === 100);

  console.log('\n== Safe delete of family member ==');
  await alice.call('DELETE', `/family-members/${memberId}`);
  const incAfter = await alice.call('GET', `/income/${inc.body.data._id}`);
  check('Income remains, member reference cleared', incAfter.status === 200 && incAfter.body.data.familyMember === null);

  console.log('\n== Inventory + alerts ==');
  const item = await alice.call('POST', '/inventory', { name: 'Rice bag', category: 'Food & Pantry', quantity: 10, unit: 'kg', minQuantity: 5 });
  check('Add item 201', item.status === 201);
  let notes = (await alice.call('GET', '/notifications?type=low_stock')).body;
  check('No low-stock alert while quantity >= minimum', notes.data.length === 0);
  await alice.call('PATCH', `/inventory/${item.body.data._id}/quantity`, { quantity: 3 });
  notes = (await alice.call('GET', '/notifications?type=low_stock')).body;
  check('Low-stock alert created when quantity 3 < 5', notes.data.length === 1);
  await alice.call('GET', '/notifications'); await alice.call('GET', '/home');
  notes = (await alice.call('GET', '/notifications?type=low_stock')).body;
  check('No duplicate alert for unchanged condition', notes.data.length === 1);
  const recs = (await alice.call('GET', '/recommendations')).body.data;
  check('Recommendation to restock exists', recs.some((r) => r.id.startsWith('restock:')));
  await alice.call('PATCH', `/inventory/${item.body.data._id}/quantity`, { quantity: 20 });
  notes = (await alice.call('GET', '/notifications?type=low_stock')).body;
  check('Alert resolved after restock', notes.data.length === 0);

  console.log('\n== Savings ==');
  const goal = await alice.call('POST', '/savings', { title: 'Holiday', targetAmount: 1000, savedAmount: 100, startDate: day(-10), targetDate: day(100) });
  check('Create goal 201', goal.status === 201);
  const added = await alice.call('POST', `/savings/${goal.body.data._id}/contribute`, { amount: 400 });
  check('Add money -> saved 500', added.body.data.savedAmount === 500);
  check('Edit saved amount', (await alice.call('PUT', `/savings/${goal.body.data._id}`, { title: 'Holiday', targetAmount: 1000, savedAmount: 1000, startDate: day(-10), targetDate: day(100) })).body.data.status === 'Completed');
  home = (await alice.call('GET', '/home')).body.data;
  check('Home savings total = 1000', home.savings.saved === 1000);

  console.log('\n== Notifications ==');
  const all = (await alice.call('GET', '/notifications')).body;
  check('Activity notifications generated', all.data.some((n) => n.type === 'activity'));
  const first = all.data[0];
  await alice.call('PATCH', `/notifications/${first._id}`, { read: true });
  check('Mark as read persists', (await alice.call('GET', '/notifications')).body.data.find((n) => n._id === first._id).read === true);
  await alice.call('PATCH', `/notifications/${first._id}`, { read: false });
  check('Mark as unread persists', (await alice.call('GET', '/notifications')).body.data.find((n) => n._id === first._id).read === false);
  await alice.call('DELETE', `/notifications/${first._id}`);
  check('Delete notification', !(await alice.call('GET', '/notifications')).body.data.some((n) => n._id === first._id));

  console.log('\n== Settings ==');
  check('Update preferences', (await alice.call('PUT', '/settings/preferences', { currency: 'USD', monthlyBudget: 500 })).status === 200);
  check('Currency saved in household', (await alice.call('GET', '/home')).body.data.household.currency === 'USD');
  check('Wrong current password rejected', (await alice.call('PUT', '/settings/password', { currentPassword: 'nope', newPassword: 'NewPass123', confirmPassword: 'NewPass123' })).status === 400);
  check('Password change works', (await alice.call('PUT', '/settings/password', { currentPassword: 'Passw0rd!', newPassword: 'NewPass123', confirmPassword: 'NewPass123' })).status === 200);

  console.log('\n== Cross-household isolation ==');
  const { c: eve } = await register(`eve${stamp}@test.com`, 'Eve Other');
  await eve.call('POST', '/household', { name: 'Eve Home' });
  check("Eve cannot read Alice's income by id", (await eve.call('GET', `/income/${inc.body.data._id}`)).status === 404);
  check("Eve cannot update Alice's income", (await eve.call('PUT', `/income/${inc.body.data._id}`, { title: 'hack', amount: 1, source: 's', date: day(0) })).status === 404);
  check("Eve cannot delete Alice's purchase", (await eve.call('DELETE', `/purchases/${pur.body.data._id}`)).status === 404);
  check("Eve cannot see Alice's inventory", (await eve.call('GET', '/inventory')).body.data.length === 0);
  check("Eve's home totals are empty", (await eve.call('GET', '/home')).body.data.month.income === 0);
  check("Eve cannot use Alice's member id on her records", (await eve.call('POST', '/income', { title: 'x', amount: 5, source: 's', date: day(0), familyMember: memberId })).status === 400);

  console.log('\n== Delete household ==');
  check('Delete household', (await alice.call('DELETE', '/household')).status === 200);
  check('Records gone after household delete', (await alice.call('GET', '/income')).status === 403);
  await eve.call('DELETE', '/household');

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

run().catch((err) => { console.error('Test crashed:', err); process.exit(1); });
