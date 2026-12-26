import { apiRequest } from './apiClient';

export async function getChatHistory(matchId) {
  const data = await apiRequest(`/api/matches/${matchId}/chat`);
  return data.messages || [];
}

export async function sendChatMessage(matchId, text) {
  const data = await apiRequest(`/api/matches/${matchId}/chat`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
  return data.message;
}
