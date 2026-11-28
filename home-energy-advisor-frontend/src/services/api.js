import axios from 'axios';

// Use Vite environment variable or default to local backend during development
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle responses and errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    if (error.code === 'NETWORK_ERROR' || !error.response) {
      console.error('Network error - make sure backend is running on port 5000');
    }
    
    return Promise.reject(error);
  }
);

export const energyAPI = {
  getEnergyData: (params = {}) => api.get('/api/energy-data', { params }),
  getBillData: (filters = {}) => api.get('/api/bill-data', { params: filters }),
  getDashboardSummary: (params = {}) => api.get('/api/dashboard-summary', { params }),
  getHouseholds: () => api.get('/api/households'),
  getPersonalizedTips: (params = {}) => api.get('/api/personalized-tips', { params }),
};

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  signup: ({ email, password, firstName, lastName, phone } = {}) =>
    api.post('/auth/signup', { email, password, firstName, lastName, phone }),
};

export const testConnection = async () => {
  try {
    const response = await api.get('/api/health');
    return response.data;
  } catch (error) {
    console.error('Backend connection failed:', error);
    throw error;
  }
};

export default api;