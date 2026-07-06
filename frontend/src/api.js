const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('teamflow_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401) {
    localStorage.removeItem('teamflow_token');
    localStorage.removeItem('teamflow_user');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || 'Request failed');
  }

  const contentType = res.headers.get('content-type');
  if (contentType?.includes('text/csv')) return res.blob();
  return res.json();
}

export async function downloadAttachment(attachmentId, filename) {
  const token = localStorage.getItem('teamflow_token');
  const res = await fetch(`/api/attachments/${attachmentId}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Download failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const api = {
  auth: {
    login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
    register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    me: () => request('/auth/me'),
    updateMe: (data) => request('/auth/me', { method: 'PATCH', body: JSON.stringify(data) }),
    users: () => request('/auth/users'),
  },
  projects: {
    list: () => request('/projects'),
    get: (id) => request(`/projects/${id}`),
    create: (data) => request('/projects', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    getViewPreference: (id) => request(`/projects/${id}/view-preference`),
    setViewPreference: (id, data) =>
      request(`/projects/${id}/view-preference`, { method: 'PUT', body: JSON.stringify(data) }),
  },
  tasks: {
    list: (projectId, params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/tasks/project/${projectId}${qs ? `?${qs}` : ''}`);
    },
    get: (id) => request(`/tasks/${id}`),
    create: (data) => request('/tasks', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    addComment: (id, content) =>
      request(`/tasks/${id}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),
    addAttachment: (id, file) => {
      const form = new FormData();
      form.append('file', file);
      return request(`/tasks/${id}/attachments`, { method: 'POST', body: form, headers: {} });
    },
    addRelation: (id, data) =>
      request(`/tasks/${id}/relations`, { method: 'POST', body: JSON.stringify(data) }),
    export: (projectId, params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/tasks/project/${projectId}/export${qs ? `?${qs}` : ''}`);
    },
  },
  rca: {
    list: (projectId, params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/rca/project/${projectId}${qs ? `?${qs}` : ''}`);
    },
    get: (id) => request(`/rca/${id}`),
    create: (data) => request('/rca', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/rca/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    submit: (id) => request(`/rca/${id}/submit`, { method: 'POST' }),
    updateSection: (rcaId, sectionId, data) =>
      request(`/rca/${rcaId}/sections/${sectionId}`, { method: 'PATCH', body: JSON.stringify(data) }),
    addReview: (id, data) => request(`/rca/${id}/reviews`, { method: 'POST', body: JSON.stringify(data) }),
    addComment: (id, content) =>
      request(`/rca/${id}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),
    addAttachment: (id, file) => {
      const form = new FormData();
      form.append('file', file);
      return request(`/rca/${id}/attachments`, { method: 'POST', body: form, headers: {} });
    },
  },
  notifications: {
    list: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return request(`/notifications${qs ? `?${qs}` : ''}`);
    },
    markRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
    markAllRead: () => request('/notifications/read-all', { method: 'PATCH' }),
  },
  analytics: {
    project: (projectId) => request(`/analytics/project/${projectId}`),
  },
  attachments: {
    download: (id) => `/api/attachments/${id}`,
  },
};

export default api;
