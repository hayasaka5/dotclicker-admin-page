import axios from 'axios';

const API_URL = import.meta.env.VITE_ADMIN_BACKEND_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Добавляем токен к запросам
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Обработка ошибок авторизации
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email, password) => api.post('/api/auth/login', { email, password }),
  verify: () => api.get('/api/auth/verify'),
};

export const statisticsAPI = {
  getStatistics: () => api.get('/api/statistics'),
};

export const adminsAPI = {
  getAdmins: () => api.get('/api/admins'),
  createAdmin: (email, password, role) => api.post('/api/admins', { email, password, role }),
  deleteAdmin: (id) => api.delete(`/api/admins/${id}`),
  updateAdminRole: (id, role) => api.patch(`/api/admins/${id}/role`, { role }),
};

export default api;

