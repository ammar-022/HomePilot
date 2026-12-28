// Central API service. ALL communication with the Express backend goes through this file.
// It adds: same-origin cookies (session), the CSRF token header, JSON handling and error handling.

export class ApiError extends Error {
  constructor(message, status = 0, fieldErrors = [], code = '') {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors; // [{ field, message }] from server validation
    this.code = code;
  }
}

let csrfToken = null;
let unauthorizedHandler = null;

/** AuthContext registers a function here so a 401 anywhere logs the user out in the UI. */
export const onUnauthorized = (handler) => { unauthorizedHandler = handler; };
export const setCsrfToken = (token) => { csrfToken = token; };

async function ensureCsrfToken() {
  if (!csrfToken) {
    const res = await fetch('/api/auth/csrf', { credentials: 'include' });
    const json = await res.json();
    csrfToken = json.data.csrfToken;
  }
  return csrfToken;
}

async function request(method, url, body, retry = true) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-Token'] = await ensureCsrfToken();

  let response;
  try {
    response = await fetch(`/api${url}`, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
  }

  let json = null;
  try { json = await response.json(); } catch { /* empty body */ }

  if (!response.ok) {
    // The CSRF token can expire with the session: fetch a new one and retry once.
    if (response.status === 403 && json?.code === 'CSRF_INVALID' && retry) {
      csrfToken = null;
      return request(method, url, body, false);
    }
    if (response.status === 401 && unauthorizedHandler && !url.startsWith('/auth/')) unauthorizedHandler();
    throw new ApiError(json?.message || 'Something went wrong. Please try again.', response.status, json?.errors || [], json?.code);
  }
  return json;
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body = {}) => request('POST', url, body),
  put: (url, body = {}) => request('PUT', url, body),
  patch: (url, body = {}) => request('PATCH', url, body),
  delete: (url) => request('DELETE', url),
};

/** Turn { page: 1, q: '' } into "?page=1" (empty values are skipped). */
export function toQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

/** Standard CRUD helper for a module, e.g. resource('/income'). */
export const resource = (path) => ({
  list: (params) => api.get(`${path}${toQuery(params)}`),
  get: (id) => api.get(`${path}/${id}`),
  create: (data) => api.post(path, data),
  update: (id, data) => api.put(`${path}/${id}`, data),
  remove: (id) => api.delete(`${path}/${id}`),
});

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

export const incomeApi = resource('/income');
export const expenseApi = resource('/expenses');
export const purchaseApi = resource('/purchases');
export const inventoryApi = { ...resource('/inventory'), setQuantity: (id, quantity) => api.patch(`/inventory/${id}/quantity`, { quantity }) };
export const savingsApi = { ...resource('/savings'), contribute: (id, amount) => api.post(`/savings/${id}/contribute`, { amount }) };
export const familyApi = resource('/family-members');
export const householdApi = {
  get: () => api.get('/household'),
  create: (data) => api.post('/household', data),
  update: (data) => api.put('/household', data),
  remove: () => api.delete('/household'),
};
export const transactionApi = {
  list: (params) => api.get(`/transactions${toQuery(params)}`),
  get: (type, id) => api.get(`/transactions/${type}/${id}`),
};
export const notificationApi = {
  list: (params) => api.get(`/notifications${toQuery(params)}`),
  unreadCount: () => api.get('/notifications/unread-count'),
  setRead: (id, read) => api.patch(`/notifications/${id}`, { read }),
  markAllRead: () => api.patch('/notifications/read-all'),
  remove: (id) => api.delete(`/notifications/${id}`),
  clear: (readOnly = false) => api.delete(`/notifications${readOnly ? '?readOnly=true' : ''}`),
};
export const homeApi = { get: () => api.get('/home') };
export const recommendationApi = { list: () => api.get('/recommendations') };
export const reportApi = { get: (params) => api.get(`/reports${toQuery(params)}`) };
export const settingsApi = {
  get: () => api.get('/settings'),
  updateProfile: (data) => api.put('/settings/profile', data),
  changePassword: (data) => api.put('/settings/password', data),
  updatePreferences: (data) => api.put('/settings/preferences', data),
};
