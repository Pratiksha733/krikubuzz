/**
 * Provider-independent cricket data adapter.
 * Configured via CRICKET_PROVIDER and CRICKET_API_KEY in backend/.env.
 */

export async function fetchProviderFixtures() {
  const provider = (process.env.CRICKET_PROVIDER || 'cricapi').toLowerCase();
  const apiKey = process.env.CRICKET_API_KEY?.trim();

  if (!apiKey) {
    return {
      configured: false,
      provider,
      fixtures: [],
      message: 'CRICKET_API_KEY is not configured.',
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    if (provider === 'cricapi') {
      const res = await fetch(
        `https://api.cricapi.com/v1/currentMatches?apikey=${encodeURIComponent(apiKey)}&offset=0`,
        { signal: controller.signal }
      );
      if (!res.ok) {
        throw new Error(`Provider HTTP ${res.status}`);
      }
      const json = await res.json();
      if (json.status !== 'success' || !Array.isArray(json.data)) {
        throw new Error(json.reason || 'Invalid provider response');
      }
      return {
        configured: true,
        provider,
        fixtures: json.data,
      };
    }

    throw new Error(`Unsupported CRICKET_PROVIDER: ${provider}`);
  } finally {
    clearTimeout(timeout);
  }
}
