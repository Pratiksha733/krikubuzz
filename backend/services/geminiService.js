import { GoogleGenAI } from '@google/genai';

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'AI service is unavailable: GEMINI_API_KEY is not configured on the server.'
    );
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({ apiKey });
}

export async function generateGeminiText({ systemInstruction, contents, maxOutputTokens = 600 }) {
  const ai = getClient();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents,
      config: {
        systemInstruction,
        maxOutputTokens,
        temperature: 0.4,
      },
    });

    const text = response?.text?.trim();
    if (!text) {
      const err = new Error('AI provider returned an empty response.');
      err.statusCode = 502;
      throw err;
    }
    return text;
  } catch (error) {
    if (error.statusCode) throw error;
    console.error('Gemini API error:', error.status || '', error.message);

    const status = Number(error.status);
    let message = 'Gemini AI service is temporarily unavailable. Please try again.';
    let statusCode = 502;

    if (status === 401 || status === 403) {
      statusCode = 502;
      message = 'Gemini API authentication failed. Please check server API key configuration.';
    } else if (status === 404) {
      statusCode = 502;
      message = `Configured Gemini model (${DEFAULT_MODEL}) is not available.`;
    } else if (status === 429) {
      statusCode = 429;
      message = 'Gemini API rate limit or quota exceeded. Please wait and try again.';
    } else if (error.name === 'AbortError') {
      statusCode = 504;
      message = 'Gemini AI request timed out. Please try again.';
    }

    const err = new Error(message);
    err.statusCode = statusCode;
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
