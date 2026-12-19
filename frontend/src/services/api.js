const TOKEN_KEY = 'gurukul_jwt_token';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = { ...(options.headers || {}) };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token && !options.skipAuth) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  });

  if (response.status === 401 && !options.skipAuth) {
    if (unauthorizedHandler) unauthorizedHandler();
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.message || `Request failed with status ${response.status}`);
    err.status = response.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  login: (username, password) =>
    request('/api/login', {
      method: 'POST',
      body: { username, password },
      skipAuth: true
    }),
  getMe: () => request('/api/auth/me'),

  getStudents: () => request('/api/students'),
  createStudent: (payload) => request('/api/students', { method: 'POST', body: payload }),
  updateStudent: (id, payload) => request(`/api/students/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deleteStudent: (id) => request(`/api/students/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getAttendance: () => request('/api/attendance'),
  saveAttendance: (date, records) => request('/api/attendance', { method: 'POST', body: { date, records } }),

  getFeesHistory: () => request('/api/fees/history'),
  payFees: (studentId) => request('/api/fees/pay', { method: 'POST', body: { studentId } }),

  getTeachers: () => request('/api/teachers'),
  getTeacherCount: () => request('/api/teachers/count'),
  createTeacher: (payload) => request('/api/teachers', { method: 'POST', body: payload }),
  updateTeacher: (id, payload) => request(`/api/teachers/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deleteTeacher: (id) => request(`/api/teachers/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getPtmParentContact: (studentId) => request(`/api/ptm/parent-contact/${encodeURIComponent(studentId)}`),
  getPtms: () => request('/api/ptm'),
  schedulePtm: (payload) => request('/api/ptm', { method: 'POST', body: payload }),
  approvePtm: (id) => request(`/api/ptm/${encodeURIComponent(id)}/approve`, { method: 'PATCH' }),
  reschedulePtm: (id, payload) => request(`/api/ptm/${encodeURIComponent(id)}/reschedule`, { method: 'PATCH', body: payload }),
  cancelPtm: (id) => request(`/api/ptm/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' }),

  getWeather: (city) => request(`/api/weather?city=${encodeURIComponent(city)}`)
};
