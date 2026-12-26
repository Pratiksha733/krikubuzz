import { apiRequest } from './apiClient';

export async function getMatchLeaderboard(matchId, period = 'global') {
  if (!matchId) return [];
  const data = await apiRequest(
    `/api/matches/${encodeURIComponent(matchId)}/leaderboard?period=${encodeURIComponent(period)}`
  );
  return data.leaderboard || [];
}
