import { apiRequest } from './apiClient';

export async function submitPrediction(matchId, payload) {
  const data = await apiRequest(`/api/matches/${matchId}/predictions`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.prediction;
}

export async function getMyPredictions(matchId) {
  const data = await apiRequest(`/api/matches/${matchId}/predictions/me`);
  return data.predictions || [];
}
