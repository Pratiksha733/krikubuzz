import { apiRequest } from './apiClient';
import { DEMO_MATCH, DEMO_COMMENTARY, DEMO_OVER_PROGRESSION } from '../utils/matchFixtures';

function mapOpenCricketMatch(m) {
  const teamA = m.teams?.[0]?.name || 'Team A';
  const teamB = m.teams?.[1]?.name || 'Team B';
  const shortA = m.teams?.[0]?.short_name || teamA.slice(0, 3).toUpperCase();
  const shortB = m.teams?.[1]?.short_name || teamB.slice(0, 3).toUpperCase();

  const inn1 = Array.isArray(m.innings) && m.innings[0] ? m.innings[0] : null;
  const inn2 = Array.isArray(m.innings) && m.innings[1] ? m.innings[1] : null;
  const activeInn = inn2 || inn1;
  const inn1Total = inn1?.total || inn1;
  const activeTotal = activeInn?.total || activeInn;

  const activeName = activeInn?.team || (inn2 ? teamB : teamA);
  const inn1Name = inn1?.team || teamA;

  return {
    id: m.id,
    isDemoFixture: false,
    format: m.format || 'Cricket',
    series: m.competition?.name || 'International / Domestic',
    venue: m.venue?.name || 'Venue unavailable',
    status: 'completed',
    statusText: typeof m.result === 'string' ? m.result : m.result?.summary || m.status || 'Completed',
    currentInnings: inn2 ? 2 : 1,
    target: inn2?.target?.runs ?? null,
    battingTeam: {
      name: activeName,
      shortName: activeName.slice(0, 3).toUpperCase(),
      color: '#2563EB',
      runs: activeTotal?.runs ?? '—',
      wickets: activeTotal?.wickets ?? '—',
      overs: activeTotal?.overs ?? '—',
      runRate:
        activeTotal?.runs != null && activeTotal?.balls > 0
          ? ((activeTotal.runs / activeTotal.balls) * 6).toFixed(2)
          : '—',
    },
    bowlingTeam: {
      name: inn2 ? inn1Name : teamB,
      shortName: (inn2 ? inn1Name : teamB).slice(0, 3).toUpperCase(),
      color: '#16A34A',
      runs: inn1Total?.runs ?? '—',
      wickets: inn1Total?.wickets ?? '—',
      overs: inn1Total?.overs ?? '—',
      runRate:
        inn1Total?.runs != null && inn1Total?.balls > 0
          ? ((inn1Total.runs / inn1Total.balls) * 6).toFixed(2)
          : '—',
    },
    currentOver: null,
    batters: [],
  };
}

export async function getMatchById(matchId) {
  if (matchId === DEMO_MATCH.id) {
    return {
      match: DEMO_MATCH,
      commentary: DEMO_COMMENTARY,
      overProgression: DEMO_OVER_PROGRESSION,
    };
  }

  try {
    const dbRes = await apiRequest(`/api/matches/${encodeURIComponent(matchId)}`);
    if (dbRes?.match) {
      const m = dbRes.match;
      const overs = `${Math.floor((m.legalBalls || 0) / 6)}.${(m.legalBalls || 0) % 6}`;
      return {
        match: {
          id: m.matchId,
          isDemoFixture: m.dataSource === 'demo',
          format: m.format || 'T20',
          series: m.series || (m.dataSource === 'demo' ? 'Demo Match' : 'Match Centre'),
          venue: m.venue || 'Krikbuzz Live',
          status: m.status,
          statusText: m.resultText || (m.dataSource === 'demo' ? 'DEMO • Live Simulator' : m.status),
          currentInnings: m.currentInnings || 1,
          battingTeam: {
            name: m.teamA,
            shortName: m.teamA.slice(0, 3).toUpperCase(),
            color: '#2563EB',
            runs: m.currentRuns || 0,
            wickets: m.currentWickets || 0,
            overs,
            runRate: m.legalBalls > 0 ? ((m.currentRuns / m.legalBalls) * 6).toFixed(2) : '0.00',
          },
          bowlingTeam: {
            name: m.teamB,
            shortName: m.teamB.slice(0, 3).toUpperCase(),
            color: '#16A34A',
            runs: 0,
            wickets: 0,
            overs: '0.0',
            runRate: '0.00',
          },
          currentOver: null,
          batters: [],
        },
        commentary: [],
        overProgression: [],
      };
    }
  } catch {
    // Not in local MongoDB; fall through to OpenCricket API
  }

  try {
    const ocRes = await apiRequest(`/api/opencricket/matches/${encodeURIComponent(matchId)}`);
    const rawMatch = ocRes?.data || ocRes;
    if (rawMatch?.id) {
      return {
        match: mapOpenCricketMatch(rawMatch),
        commentary: [],
        overProgression: [],
      };
    }
  } catch {
    return null;
  }

  return null;
}
