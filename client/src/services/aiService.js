import apiClient from './apiClient';

export const aiService = {
  async askAssistant(plantId, question) {
    return apiClient.post(`/plants/${plantId}/ai/assistant`, { question });
  },

  async extractDocument(rawText) {
    return apiClient.post('/ai/extract-document', { rawText });
  },
};

export default aiService;