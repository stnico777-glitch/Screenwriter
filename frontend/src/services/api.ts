import axios from 'axios';
import { getDataMode } from './dataMode';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const DATA_MODE = getDataMode();

if ((DATA_MODE === 'api' || DATA_MODE === 'hybrid') && !process.env.REACT_APP_API_URL) {
  // Keep a safe default for local dev, but surface configuration intent.
  // eslint-disable-next-line no-console
  console.warn('REACT_APP_API_URL is not set; defaulting to http://localhost:5000/api');
}

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

