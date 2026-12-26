import { Match } from '../models/Match.js';

export function normalizeProviderStatus(rawStatus = '', matchStarted = false, matchEnded = false) {
  const s = String(rawStatus).toLowerCase();
  if (s.includes('abandon')) return 'abandoned';
  if (s.includes('postpone')) return 'postponed';
  if (s.includes('cancel')) return 'cancelled';
  if (matchEnded || s.includes('won') || s.includes('draw') || s.includes('tied') || s.includes('complete')) {
    return 'completed';
  }
  if (matchStarted || s.includes('live') || s.includes('innings') || s.includes('opt to')) {
    return 'live';
  }
  return 'scheduled';
}

function toInternalStatus(normalized) {
  if (normalized === 'live') return 'in_progress';
  if (normalized === 'completed' || normalized === 'abandoned' || normalized === 'cancelled') {
    return 'completed';
  }
  return 'not_started';
}

export async function upsertProviderFixtures(provider, rawFixtures = []) {
  let upserted = 0;
  const now = new Date();

  for (const item of rawFixtures) {
    if (!item?.id || !Array.isArray(item.teams) || item.teams.length < 2) continue;

    const normalizedStatus = normalizeProviderStatus(
      item.status,
      Boolean(item.matchStarted),
      Boolean(item.matchEnded)
    );

    const scoreInfo = Array.isArray(item.score) && item.score.length > 0 ? item.score[0] : null;
    const legalBalls = scoreInfo?.o ? Math.round(Number(scoreInfo.o) * 6) : 0;

    await Match.findOneAndUpdate(
      { externalProviderId: String(item.id) },
      {
        $set: {
          matchId: `${provider}-${item.id}`,
          externalProviderId: String(item.id),
          dataSource: provider,
          teamA: item.teams[0],
          teamB: item.teams[1],
          format: (item.matchType || 'T20').toUpperCase(),
          series: item.series_id || item.name || '',
          venue: item.venue || '',
          startTime: item.dateTimeGMT ? new Date(item.dateTimeGMT) : undefined,
          normalizedStatus,
          status: toInternalStatus(normalizedStatus),
          resultText: item.status || '',
          currentRuns: scoreInfo?.r ?? 0,
          currentWickets: scoreInfo?.w ?? 0,
          legalBalls,
          currentOver: Math.floor(legalBalls / 6) + 1,
          lastSyncedAt: now,
          coverageAvailable: Boolean(item.score?.length),
        },
      },
      { upsert: true, new: true }
    );
    upserted += 1;
  }

  return upserted;
}
