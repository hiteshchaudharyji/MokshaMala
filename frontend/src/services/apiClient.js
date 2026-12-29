const AUTH_TOKEN_KEY = 'japamala_auth_token_v1';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function getStoredAuthToken() {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAuthToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export class ApiError extends Error {
  constructor(message, status = 0, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

async function request(path, { method = 'GET', body, token, signal } = {}) {
  const url = `${API_BASE}${path}`;
  const headers = { Accept: 'application/json' };
  const authToken = token !== undefined ? token : getStoredAuthToken();

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError(
      'Unable to reach the JapaMala server. Make sure the Spring Boot backend and MySQL are running.',
      0,
      true
    );
  }

  const contentType = response.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      data?.error ||
      data?.message ||
      (response.status === 502 || response.status === 504 || response.status === 503
        ? 'Backend server is currently unreachable. Start Spring Boot on port 8080 and try again.'
        : response.status === 401
          ? 'Please sign in again.'
          : `Request failed (${response.status})`);
    throw new ApiError(
      message,
      response.status,
      response.status === 502 || response.status === 503 || response.status === 504
    );
  }

  return data;
}

export const apiClient = {
  health() {
    return request('/api/health');
  },
  register({ name, email, password }) {
    return request('/api/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
  },
  login({ email, password }) {
    return request('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  },
  logout() {
    return request('/api/auth/logout', { method: 'POST' });
  },
  logoutOthers() {
    return request('/api/auth/logout-others', { method: 'POST' });
  },
  getLoginAnalytics() {
    return request('/api/auth/me');
  },
  updateProfile({ name }) {
    return request('/api/auth/profile', {
      method: 'PUT',
      body: { name },
    });
  },
  changePassword({ currentPassword, newPassword }) {
    return request('/api/auth/password', {
      method: 'PUT',
      body: { currentPassword, newPassword },
    });
  },
  getPracticeState() {
    return request('/api/practice/state');
  },
  saveSettings(settings) {
    return request('/api/practice/settings', {
      method: 'PUT',
      body: settings,
    });
  },
  saveActiveSession(activeSession) {
    return request('/api/practice/active', {
      method: 'PUT',
      body: {
        id: activeSession.id,
        startedAt: activeSession.startedAt,
        lastUpdatedAt: activeSession.lastUpdatedAt,
        status: activeSession.status,
        currentBeadCount: activeSession.currentBeadCount,
        completedMalas: activeSession.completedMalas,
        totalRepetitions: activeSession.totalRepetitions,
        elapsedMs: activeSession.elapsedMs,
        mantraId: activeSession.mantraId,
        customMantraName: activeSession.customMantraName,
        notes: activeSession.notes,
      },
    });
  },
  upsertSession(session) {
    return request('/api/practice/sessions', {
      method: 'POST',
      body: session,
    });
  },
  bulkUpsertSessions(sessions) {
    return request('/api/practice/sessions/bulk', {
      method: 'POST',
      body: { sessions },
    });
  },
  updateSessionNotes(sessionId, notes) {
    return request(`/api/practice/sessions/${encodeURIComponent(sessionId)}/notes`, {
      method: 'PATCH',
      body: { notes },
    });
  },
  deleteSession(sessionId) {
    return request(`/api/practice/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  },
  clearAllPractice() {
    return request('/api/practice/all', { method: 'DELETE' });
  },
};
