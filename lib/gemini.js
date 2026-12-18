// Small client for the Gemini REST API (generateContent) with JSON output.
// Server-only: the API key never reaches the browser.

const BASE = (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com').replace(/\/$/, '');
const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.1-flash-lite'];

export class AIError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

export function modelsToTry() {
  const primary = (process.env.GEMINI_MODEL || '').trim();
  return [...new Set([primary, ...FALLBACK_MODELS].filter(Boolean))];
}

// Models sometimes wrap JSON in ```json fences or add a sentence. Take the JSON part.
export function parseModelJSON(text) {
  if (!text) throw new Error('empty response');
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error('response was not JSON');
  }
}

async function callOnce(model, body, timeoutMs) {
  const res = await fetch(`${BASE}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const raw = await res.text();
  let json = null;
  try {
    json = JSON.parse(raw);
  } catch {
    /* non-JSON error page */
  }
  return { status: res.status, json, raw };
}

/**
 * Sends one request and returns parsed JSON.
 * Tries the configured model first, then fallbacks if a model name is not available.
 */
export async function generateJSON({ system, parts, schema, timeoutMs = 45000 }) {
  if (!process.env.GEMINI_API_KEY) {
    throw new AIError('GEMINI_API_KEY set nahi hai. Vercel → Settings → Environment Variables mein add karke redeploy karo.', 500);
  }

  let lastError = 'Gemini se jawab nahi mila.';
  for (const model of modelsToTry()) {
    let body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseMimeType: 'application/json',
        ...(schema ? { responseSchema: schema } : {}),
        thinkingConfig: { thinkingLevel: 'LOW' },
      },
    };

    for (let attempt = 0; attempt < 3; attempt++) {
      let result;
      try {
        result = await callOnce(model, body, timeoutMs);
      } catch (err) {
        if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
          throw new AIError('Gemini ne time pe jawab nahi diya. Ek baar phir try karo.', 504);
        }
        throw new AIError('Gemini tak pahunch nahi paaye. Internet ya API key check karo.', 502);
      }

      const { status, json, raw } = result;
      const message = json?.error?.message || raw.slice(0, 300);

      if (status === 200) {
        const candidate = json?.candidates?.[0];
        const text = (candidate?.content?.parts || [])
          .filter((p) => typeof p.text === 'string' && !p.thought)
          .map((p) => p.text)
          .join('');
        if (!text) {
          const reason = candidate?.finishReason || json?.promptFeedback?.blockReason || 'empty';
          throw new AIError(`Gemini ne khaali jawab diya (${reason}). Doosra screenshot try karo.`, 502);
        }
        try {
          return { data: parseModelJSON(text), model };
        } catch {
          throw new AIError('Gemini ka jawab samajh nahi aaya. Ek baar phir try karo.', 502);
        }
      }

      // Older or different models may not accept a setting. Drop it and retry the same model.
      if (status === 400 && /thinking/i.test(message) && body.generationConfig.thinkingConfig) {
        const { thinkingConfig, ...rest } = body.generationConfig;
        body = { ...body, generationConfig: rest };
        continue;
      }
      if (status === 400 && /schema/i.test(message) && body.generationConfig.responseSchema) {
        const { responseSchema, ...rest } = body.generationConfig;
        body = { ...body, generationConfig: rest };
        continue;
      }
      if (status === 400 && /api key/i.test(message)) {
        throw new AIError('Gemini API key galat hai. Vercel mein GEMINI_API_KEY dobara check karo.', 500);
      }
      if (status === 401 || status === 403) {
        throw new AIError('Gemini API key ko permission nahi mili. AI Studio mein key check karo.', 500);
      }
      if (status === 429) {
        throw new AIError('Gemini ki free limit abhi bhar gayi hai. 1 minute baad phir try karo.', 429);
      }
      // Unknown model name, or the model is overloaded: move on to the next model.
      lastError = `Gemini error ${status}: ${message}`;
      break;
    }
  }
  throw new AIError(lastError, 502);
}
