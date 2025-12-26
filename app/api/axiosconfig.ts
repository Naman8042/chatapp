import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// ✅ CORRECT: Use the clean Render URL
// Do not add http:// or :5000 here
const RENDER_URL = 'chatapp-backend-hj9n.onrender.com'; 

export const API_BASE_URL = `https://${RENDER_URL}`; 
// WebSocket URL (wss:// for secure HTTPS connections)
export const WS_URL = `wss://${RENDER_URL}`; 

const AUTH_TOKEN_KEY = 'authToken'; // Ensure this matches your Login screen key

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;