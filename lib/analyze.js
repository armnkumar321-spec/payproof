// Joins the AI step and the rule step for one screenshot or one batch of SMS.

import { generateJSON } from './gemini.js';
import { RECEIPT_SCHEMA, RECEIPT_SYSTEM, receiptPrompt, SMS_SCHEMA, SMS_SYSTEM, smsPrompt } from './prompts.js';
import { normalizeExtraction, toAmount } from './extraction.js';
import { parseSmsBatch } from './sms.js';
import { digitsOnly } from './rules.js';

export function nowInIndia(date = new Date()) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

// Step 1: Gemini vision reads the screenshot and lists visual editing signs.
export async function readScreenshot({ base64, mimeType, now = new Date() }) {
  const { data, model } = await generateJSON({
    system: RECEIPT_SYSTEM,
    schema: RECEIPT_SCHEMA,
    parts: [{ inlineData: { mimeType, data: base64 } }, { text: receiptPrompt(nowInIndia(now)) }],
  });
  return { extracted: normalizeExtraction(data), model };
}

// Bank SMS: rules first (fast, exact). If the rules find no amount at all,
// the text is unusual (a statement line, a forwarded message), so ask Gemini.
export async function readBankMessages(text) {
  const byRules = parseSmsBatch(text);
  if (byRules.some((t) => t.amount !== null)) return { txns: byRules, method: 'rules' };

  const { data } = await generateJSON({ system: SMS_SYSTEM, schema: SMS_SCHEMA, parts: [{ text: smsPrompt(text) }], timeoutMs: 30000 });
  const list = Array.isArray(data?.transactions) ? data.transactions : [];
  const txns = list
    .map((t) => ({
      amount: toAmount(t.amount),
      direction: t.direction === 'credit' || t.direction === 'debit' ? t.direction : null,
      utr: digitsOnly(t.utr).length === 12 ? digitsOnly(t.utr) : null,
      date: typeof t.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : null,
      text: '',
    }))
    .filter((t) => t.amount !== null || t.utr);
  return { txns, method: 'gemini' };
}
