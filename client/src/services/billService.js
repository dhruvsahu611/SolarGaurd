import apiClient from './apiClient';

export const billService = {
  async getByPlant(plantId, params = {}) {
    return apiClient.get(`/plants/${plantId}/bills`, { params });
  },

  async create(plantId, payload) {
    return apiClient.post(`/plants/${plantId}/bills`, payload);
  },

  async audit(plantId, billId) {
    return apiClient.post(`/plants/${plantId}/bills/${billId}/audit`);
  },

  async remove(plantId, billId) {
    return apiClient.delete(`/plants/${plantId}/bills/${billId}`);
  },
};