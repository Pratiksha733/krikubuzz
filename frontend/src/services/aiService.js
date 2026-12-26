import { apiRequest } from './apiClient';

export async function askMatchAI(matchId, question) {
  return apiRequest(`/api/matches/${matchId}/ask`, {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
}

export async function sendCricketChat(message, history = []) {
  return apiRequest('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify({ message, history }),
  });
}

export async function getLiveMatchAnalysis(matchId) {
  return apiRequest('/api/ai/live-analysis', {
    method: 'POST',
    body: JSON.stringify({ matchId }),
  });
}

export async function analyzeCricketEntity(payload) {
  return apiRequest('/api/ai/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function searchCricketFallback(q) {
  return apiRequest(`/api/ai/search?q=${encodeURIComponent(q)}`);
}
