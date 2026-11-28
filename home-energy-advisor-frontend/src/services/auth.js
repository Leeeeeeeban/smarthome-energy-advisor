import axios from 'axios';

const API_URL = process.env.VITE_API_URL || 'http://localhost:5000';

export const authService = {
  signup: async (email, password) => {
    const response = await axios.post(`${API_URL}/auth/signup`, { email, password });
    return response.data;
  },
  login: async (email, password) => {
    const response = await axios.post(`${API_URL}/auth/login`, { email, password });
    return response.data;
  },
};