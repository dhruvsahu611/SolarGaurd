import apiClient from './apiClient';

export const authService = {
  async login(credentials) {
    const payload = {
      email: String(credentials?.email || '').trim().toLowerCase(),
      password: String(credentials?.password || ''),
    };
    return apiClient.post('/auth/login', payload);
  },

  async register(userData) {
    const payload = {
      name: String(userData?.name || '').trim(),
      email: String(userData?.email || '').trim().toLowerCase(),
      password: String(userData?.password || ''),
      pincode: String(userData?.pincode || '').trim(),
    };
    return apiClient.post('/auth/register', payload);
  },

  async getMe() {
    return apiClient.get('/auth/me');
  },
};

export default authService;