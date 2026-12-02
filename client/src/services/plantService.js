import apiClient from './apiClient';

export const plantService = {
  async getAll() {
    return apiClient.get('/plants');
  },

  async getById(plantId) {
    return apiClient.get(`/plants/${plantId}`);
  },

  async create(payload) {
    return apiClient.post('/plants', payload);
  },

  async update(plantId, payload) {
    return apiClient.put(`/plants/${plantId}`, payload);
  },

  async remove(plantId) {
    return apiClient.delete(`/plants/${plantId}`);
  },
};