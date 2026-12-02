import apiClient from './apiClient';

export const analyticsService = {
  async getOverview(plantId, params = {}) {
    return apiClient.get(`/plants/${plantId}/analytics/overview`, { params });
  },

  async getApplianceWindow(plantId, date = '') {
    return apiClient.get(`/plants/${plantId}/analytics/appliance-window`, {
      params: date ? { date } : {},
    });
  },

  async getWarrantyCurve(plantId, includeSimulated = true) {
    return apiClient.get(`/plants/${plantId}/analytics/warranty`, {
      params: { includeSimulated },
    });
  },

  async getDiscomSummary(plantId) {
    return apiClient.get(`/plants/${plantId}/analytics/discom-audit`);
  },
};