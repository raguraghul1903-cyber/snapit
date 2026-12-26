const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'snapit-auth-token';

export const getStoredToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
};

export const setStoredToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage quota/privacy errors
  }
};

async function request(path, { method = 'GET', body, token, isFormData = false } = {}) {
  const headers = {};
  const authToken = token !== undefined ? token : getStoredToken();
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  if (!isFormData && body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // System & status
  health: () => request('/health', { token: '' }),
  getAiStatus: () => request('/ai/status', { token: '' }),
  searchFoods: (q = '') => request(`/ai/foods?q=${encodeURIComponent(q)}`, { token: '' }),

  // Phase 3: Auth & profile
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, token: '' }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload, token: '' }),
  getMe: () => request('/auth/me'),
  updateGoals: (goals) => request('/auth/goals', { method: 'PUT', body: goals }),
  updateSettings: (settings) => request('/auth/settings', { method: 'PUT', body: settings }),
  resetData: () => request('/auth/reset', { method: 'POST' }),

  // Phase 3: Meals CRUD & summary
  listMeals: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return request(`/meals${qs ? `?${qs}` : ''}`);
  },
  createMeal: (meal) => request('/meals', { method: 'POST', body: meal }),
  updateMeal: (id, changes) => request(`/meals/${encodeURIComponent(id)}`, { method: 'PUT', body: changes }),
  deleteMeal: (id) => request(`/meals/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getMealSummary: (date = '') =>
    request(`/meals/summary${date ? `?date=${encodeURIComponent(date)}` : ''}`),

  // Phase 4 & 5: AI Food Recognition & Nutrition Estimation
  recognizeFood: (file, hint = '') => {
    const formData = new FormData();
    formData.append('image', file);
    if (hint && hint.trim()) formData.append('hint', hint.trim());
    return request('/ai/recognize', { method: 'POST', body: formData, isFormData: true });
  },
  estimateNutrition: (description) =>
    request('/ai/estimate-nutrition', { method: 'POST', body: { description } }),
  recalculateEstimate: (items) =>
    request('/ai/recalculate', { method: 'POST', body: { items } }),
  getScanHistory: (limit = 15) => request(`/ai/scans?limit=${limit}`),
  saveScanAsMeal: (scanId, payload) =>
    request(`/ai/scans/${encodeURIComponent(scanId)}/save-meal`, {
      method: 'POST',
      body: payload,
    }),

  // AI Nutrition Coach & Food Combination Agent
  getCoachHistory: () => request('/ai/coach/history'),
  sendCoachMessage: (message, dietPreference = 'Any') =>
    request('/ai/coach/chat', {
      method: 'POST',
      body: { message, dietPreference },
    }),
  clearCoachHistory: () => request('/ai/coach/history', { method: 'DELETE' }),
};
