const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

export async function generateGeminiText({ systemInstruction, contents, maxOutputTokens = 600 }) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error('AI service is unavailable: GROQ_API_KEY is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }

  const messages = [];
  if (systemInstruction) {
    messages.push({ role: 'system', content: systemInstruction });
  }

  if (Array.isArray(contents)) {
    for (const item of contents) {
      const text = item?.parts?.map((p) => p?.text || '').join('\n').trim();
      if (!text) continue;
      messages.push({
        role: item.role === 'model' ? 'assistant' : 'user',
        content: text,
      });
    }
  } else if (typeof contents === 'string' && contents.trim()) {
    messages.push({ role: 'user', content: contents.trim() });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages,
        max_tokens: maxOutputTokens,
        temperature: 0.4,
      }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      console.error('Groq API error:', res.status, data?.error?.message || res.statusText);
      const err = new Error(
        res.status === 429
          ? 'Groq AI rate limit exceeded. Please wait and try again.'
          : 'Groq AI service is temporarily unavailable. Please try again.'
      );
      err.statusCode = res.status === 429 ? 429 : 502;
      throw err;
    }

    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      const err = new Error('Groq AI returned an empty response.');
      err.statusCode = 502;
      throw err;
    }
    return text;
  } catch (error) {
    if (error.statusCode) throw error;
    const err = new Error(
      error.name === 'AbortError'
        ? 'Groq AI request timed out. Please try again.'
        : 'Groq AI service is temporarily unavailable. Please try again.'
    );
    err.statusCode = error.name === 'AbortError' ? 504 : 502;
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
