const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const defaultApiBaseUrl = import.meta.env.DEV ? 'http://localhost:4000/api' : '/api';
const API_BASE_URL = (configuredApiBaseUrl || defaultApiBaseUrl).replace(/\/+$/, '');

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: options.credentials || 'include',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error('network');
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error?.code || 'request_failed');
    error.status = response.status;
    throw error;
  }
  return payload;
}

export function getProjects() {
  return request('/projects').then((payload) => payload.data);
}

export function getPublicProfile() {
  return request('/profile').then((payload) => payload.data);
}

export function getPublicCertificates() {
  return request('/certificates').then((payload) => payload.data);
}

export function getAssetUrl(path) {
  if (!path) return '';
  return `${API_BASE_URL}${path.replace(/^\/api/, '')}`;
}

export function trackEvent(event, page = window.location.pathname) {
  return request('/analytics', {
    method: 'POST',
    body: JSON.stringify({ event, page: page || '/' }),
    keepalive: true,
  }).catch(() => undefined);
}

export function sendContactMessage(data) {
  return request('/contact', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export const adminApi = {
  session: () => request('/admin/session'),
  login: (email, password) => request('/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  logout: () => request('/admin/logout', { method: 'POST' }),
  dashboard: () => request('/admin/dashboard').then((payload) => payload.data),
  analytics: () => request('/admin/analytics').then((payload) => payload.data),
  messages: () => request('/admin/messages').then((payload) => payload.data),
  profile: () => request('/admin/profile').then((payload) => payload.data),
  saveProfile: (profile) => request('/admin/profile', { method: 'PUT', body: JSON.stringify(profile) }).then((payload) => payload.data),
  projects: () => request('/admin/projects').then((payload) => payload.data),
  certificates: () => request('/admin/certificates').then((payload) => payload.data),
  saveProject: (project, existingId) => request(`/admin/projects${existingId ? `/${encodeURIComponent(existingId)}` : ''}`, {
    method: existingId ? 'PUT' : 'POST',
    body: JSON.stringify(project),
  }).then((payload) => payload.data),
  deleteProject: (id) => request(`/admin/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  saveCertificate: (certificate, existingId) => request(`/admin/certificates${existingId ? `/${encodeURIComponent(existingId)}` : ''}`, {
    method: existingId ? 'PUT' : 'POST',
    body: JSON.stringify(certificate),
  }).then((payload) => payload.data),
  deleteCertificate: (id) => request(`/admin/certificates/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  uploadAsset: async (key, file) => {
    let response;
    try {
      response = await fetch(`${API_BASE_URL}/admin/assets/${encodeURIComponent(key)}`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': file.type,
          'X-File-Name': encodeURIComponent(file.name),
        },
        body: file,
      });
    } catch {
      throw new Error('network');
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error?.code || 'upload_failed');
    return payload.data;
  },
  deleteAsset: (key) => request(`/admin/assets/${encodeURIComponent(key)}`, { method: 'DELETE' }),
};
