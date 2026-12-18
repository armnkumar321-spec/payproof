// Cleans up the JSON that Gemini returns for a screenshot, so the rule engine
// always gets the same shape: numbers as numbers, UPI IDs in lower case,
// missing values as null. Pure functions, no network.

import { normalizeUpi, digitsOnly, parseTxnDate } from './rules.js';

const SEVERITIES = new Set(['low', 'medium', 'high']);

function text(v, max = 160) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!s || /^(null|none|n\/a|not visible|unknown)$/i.test(s)) return null;
  return s.slice(0, max);
}

export function toAmount(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null;
  const cleaned = String(v).replace(/[₹,\s]|rs\.?|inr/gi, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

export function normalizeExtraction(raw = {}) {
  const r = raw && typeof raw === 'object' ? raw : {};

  // A UTR is numeric. If the model put a letter ID (like T2412...) in "utr", move it to appTxnId.
  let utr = text(r.utr, 40);
  let appTxnId = text(r.appTxnId, 60);
  if (utr && /[a-z]/i.test(utr)) {
    appTxnId = appTxnId || utr;
    utr = null;
  }
  utr = utr ? digitsOnly(utr) || null : null;

  let when = text(r.transactionDateTime, 40);
  if (when && !parseTxnDate(when)) when = null;

  const signals = Array.isArray(r.tamperSignals) ? r.tamperSignals : [];
  const tamperSignals = signals
    .filter((s) => s && text(s.signal))
    .slice(0, 8)
    .map((s) => ({
      signal: text(s.signal, 240),
      severity: SEVERITIES.has(String(s.severity).toLowerCase()) ? String(s.severity).toLowerCase() : 'low',
      location: text(s.location, 80),
    }));

  return {
    isPaymentReceipt: r.isPaymentReceipt !== false,
    readable: r.readable !== false,
    app: text(r.app, 40),
    status: text(r.status, 60),
    amount: toAmount(r.amount),
    utr,
    appTxnId,
    transactionDateTime: when,
    dateTimeText: text(r.dateTimeText, 60),
    payerName: text(r.payerName, 80),
    payerUpi: normalizeUpi(text(r.payerUpi, 120)),
    payeeName: text(r.payeeName, 80),
    payeeUpi: normalizeUpi(text(r.payeeUpi, 120)),
    statusBarTime: text(r.statusBarTime, 12),
    tamperSignals,
    summary: text(r.summary, 400) || '',
  };
}
