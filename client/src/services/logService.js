import apiClient from './apiClient';

export const logService = {
  async getByPlant(plantId, params = {}) {
    return apiClient.get(`/plants/${plantId}/logs`, { params });
  },

  async create(plantId, payload) {
    return apiClient.post(`/plants/${plantId}/logs`, payload);
  },

  async remove(plantId, logId) {
    return apiClient.delete(`/plants/${plantId}/logs/${logId}`);
  },
};