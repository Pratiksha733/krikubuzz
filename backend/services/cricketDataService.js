const CACHE_TTL_MS = 60_000;
const cache = new Map();
const ECRICSCORE_URL = 'https://api.cricapi.com/v1/cricScore';

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key, data) {
  cache.set(key, { data, ts: Date.now() });
}

async function cricketDataFetch(baseUrl, extraParams = {}) {
  const apiKey = process.env.CRICKETDATA_LIVE_SCORE?.trim();
  if (!apiKey) {
    const err = new Error('CRICKETDATA_LIVE_SCORE is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }
  if (!baseUrl) {
    const err = new Error('CricketData endpoint URL is not configured.');
    err.statusCode = 503;
    throw err;
  }

  const url = new URL(baseUrl);
  url.searchParams.set('apikey', apiKey);
  for (const [k, v] of Object.entries(extraParams)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }

  const cacheKey = `${url.pathname}?${Object.entries(extraParams)
    .map(([k, v]) => `${k}=${v}`)
    .join('&')}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  let res;
  try {
    res = await fetch(url.toString(), { signal: controller.signal });
  } catch (e) {
    const err = new Error(
      e.name === 'AbortError'
        ? 'CricketData API request timed out.'
        : 'Unable to reach CricketData API.'
    );
    err.statusCode = e.name === 'AbortError' ? 504 : 502;
    throw err;
  } finally {
    clearTimeout(timeout);
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || !json) {
    const err = new Error(`CricketData API error (${res.status})`);
    err.statusCode = res.status >= 400 ? res.status : 502;
    throw err;
  }

  if (json.status !== 'success') {
    const err = new Error(json.reason || json.message || 'CricketData request failed.');
    err.statusCode = 502;
    throw err;
  }

  setCached(cacheKey, json);
  return json;
}

export async function getCurrentMatches(offset = 0) {
  const baseUrl = process.env.CRICKETDATA_LIVE_MATCH?.trim() || 'https://api.cricapi.com/v1/currentMatches';
  return cricketDataFetch(baseUrl, { offset });
}

export async function getECricScore() {
  return cricketDataFetch(ECRICSCORE_URL);
}

export async function getBallByBall(matchId) {
  const baseUrl = process.env.CRICKETDATA_BALL_BY_BALL?.trim() || 'https://api.cricapi.com/v1/match_bbb';
  return cricketDataFetch(baseUrl, { id: matchId });
}
