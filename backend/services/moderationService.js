const MODERATION_PROMPT = `You are a content moderator for Krikbuzz Live, a cricket fan chat platform.
Evaluate the following user chat message against platform guidelines.
Reject messages containing: abusive language, harassment, threats, hate speech, spam, or inappropriate attacks.
Allow normal cricket discussions, match predictions, player discussions, and friendly banter/disagreement.

Respond ONLY with a valid JSON object in this exact format:
{"approved": true, "category": "safe", "reason": "The message follows the chat guidelines."}
or
{"approved": false, "category": "abusive_language", "reason": "The message violates the chat guidelines."}`;

const BLOCKED_TERMS = [
  'abuse',
  'idiot',
  'stupid',
  'scam',
  'spam',
  'hate',
  'kill',
  'fuck',
  'shit',
  'bitch',
  'asshole',
];

function localModerationFallback(text) {
  const lower = text.toLowerCase();

  if (/(https?:\/\/|www\.)\S+/i.test(text)) {
    return {
      approved: false,
      category: 'spam_link',
      reason: 'Links are not permitted in Fan Chat.',
    };
  }

  const hasBlocked = BLOCKED_TERMS.some((term) => new RegExp(`\\b${term}\\b`, 'i').test(lower));
  if (hasBlocked) {
    return {
      approved: false,
      category: 'abusive_language',
      reason: 'Message rejected by moderation: inappropriate or abusive language is not allowed.',
    };
  }

  return {
    approved: true,
    category: 'safe_fallback',
    reason: 'Approved by local moderation fallback.',
  };
}

export async function moderateMessage(text) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.warn('Moderation fallback: GEMINI_API_KEY not configured, using local rules.');
    return localModerationFallback(text);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${MODERATION_PROMPT}\n\nMessage: "${text}"` }],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      console.warn(`Gemini moderation HTTP ${response.status}; using local fallback.`);
      return localModerationFallback(text);
    }

    const data = await response.json().catch(() => null);
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    const parsed = JSON.parse(rawText);

    if (typeof parsed?.approved !== 'boolean') {
      console.warn('Gemini moderation invalid JSON; using local fallback.');
      return localModerationFallback(text);
    }

    return {
      approved: parsed.approved,
      category: typeof parsed.category === 'string' ? parsed.category : 'unknown',
      reason: typeof parsed.reason === 'string' ? parsed.reason : '',
    };
  } catch (err) {
    console.warn('Gemini moderation unavailable:', err.message, '— using local fallback.');
    return localModerationFallback(text);
  } finally {
    clearTimeout(timeout);
  }
}
