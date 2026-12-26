const BASE_URL = 'https://opencricketapi.com';
const CACHE_TTL_MS = 60_000;
const cache = new Map();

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

async function openCricketFetch(pathWithQuery) {
  const apiKey = process.env.OPENCRICKET_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error('OPENCRICKET_API_KEY is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }

  const cached = getCached(pathWithQuery);
  if (cached) return cached;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  let res;
  try {
    res = await fetch(`${BASE_URL}${pathWithQuery}`, {
      headers: { 'X-API-Key': apiKey },
      signal: controller.signal,
    });
  } catch (e) {
    const err = new Error(
      e.name === 'AbortError'
        ? 'OpenCricket API request timed out.'
        : 'Unable to reach OpenCricket API.'
    );
    err.statusCode = e.name === 'AbortError' ? 504 : 502;
    throw err;
  } finally {
    clearTimeout(timeout);
  }

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const status = res.status;
    let message = json?.error?.message || json?.message || `OpenCricket API error (${status})`;
    if (status === 401 || status === 403) {
      message = 'OpenCricket API authentication failed or plan does not include this endpoint.';
    } else if (status === 429) {
      message = 'OpenCricket API rate limit exceeded. Please try again shortly.';
    }
    const err = new Error(message);
    err.statusCode = status;
    throw err;
  }

  setCached(pathWithQuery, json);
  return json;
}

export async function getOpenCricketMatches({ limit = 12, format, team, competition } = {}) {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (format && format !== 'all') params.set('format', format);
  if (team) params.set('team', team);
  if (competition) params.set('competition', competition);
  return openCricketFetch(`/v1/matches?${params.toString()}`);
}

export async function getOpenCricketMatchById(matchId) {
  return openCricketFetch(`/v1/matches/${encodeURIComponent(matchId)}`);
}

export async function getOpenCricketCompetitions({ limit = 12 } = {}) {
  return openCricketFetch(`/v1/competitions?limit=${limit}`);
}

export async function searchOpenCricket(q) {
  return openCricketFetch(`/v1/search?q=${encodeURIComponent(q)}`);
}
