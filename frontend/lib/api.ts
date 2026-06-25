const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const api = {
  async request(endpoint: string, options: RequestInit = {}) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    };
    const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
    if (res.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    }
    return res;
  },

  auth: {
    async login(username: string, password: string) {
      const formData = new URLSearchParams();
      formData.append('username', username);
      formData.append('password', password);
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData,
      });
      return res.json();
    },
    async register(username: string, email: string, password: string) {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });
      return res.json();
    },
    async me() {
      const res = await api.request('/api/auth/me');
      return res.json();
    },
  },

  zones: {
    async list(search = '', page = 1, pageSize = 20) {
      const params = new URLSearchParams({ search, page: page.toString(), page_size: pageSize.toString() });
      const res = await api.request(`/api/hosted-zones?${params}`);
      return res.json();
    },
    async create(data: { name: string; type: string; comment?: string }) {
      const res = await api.request('/api/hosted-zones', { method: 'POST', body: JSON.stringify(data) });
      return res.json();
    },
    async get(id: string) {
      const res = await api.request(`/api/hosted-zones/${id}`);
      return res.json();
    },
    async update(id: string, data: { comment?: string; type?: string }) {
      const res = await api.request(`/api/hosted-zones/${id}`, { method: 'PUT', body: JSON.stringify(data) });
      return res.json();
    },
    async delete(id: string) {
      return api.request(`/api/hosted-zones/${id}`, { method: 'DELETE' });
    },
  },

  records: {
    async list(zoneId: string, search = '', recordType = '', page = 1, pageSize = 20) {
      const params = new URLSearchParams({ search, record_type: recordType, page: page.toString(), page_size: pageSize.toString() });
      const res = await api.request(`/api/hosted-zones/${zoneId}/records?${params}`);
      return res.json();
    },
    async create(zoneId: string, data: object) {
      const res = await api.request(`/api/hosted-zones/${zoneId}/records`, { method: 'POST', body: JSON.stringify(data) });
      return res.json();
    },
    async update(zoneId: string, recordId: string, data: object) {
      const res = await api.request(`/api/hosted-zones/${zoneId}/records/${recordId}`, { method: 'PUT', body: JSON.stringify(data) });
      return res.json();
    },
    async delete(zoneId: string, recordId: string) {
      return api.request(`/api/hosted-zones/${zoneId}/records/${recordId}`, { method: 'DELETE' });
    },
  },
};
