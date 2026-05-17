import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Inject access token on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sl-access-token');
  if (token) config.headers['Authorization'] = `Bearer ${token}`;
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem('sl-refresh-token');
      if (refresh) {
        try {
          const { data } = await axios.post('/api/auth/refresh', { refreshToken: refresh });
          localStorage.setItem('sl-access-token', data.data.accessToken);
          localStorage.setItem('sl-refresh-token', data.data.refreshToken);
          original.headers['Authorization'] = `Bearer ${data.data.accessToken}`;
          return api(original);
        } catch {
          localStorage.removeItem('sl-access-token');
          localStorage.removeItem('sl-refresh-token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);
