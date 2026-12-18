// Bank SMS parsing and matching.
// A screenshot is only a claim. The shop's own bank SMS is the proof.
// This file reads credit SMS with plain rules (regex). Gemini is used only
// when these rules cannot find an amount (see lib/analyze.js).

import { digitsOnly, parseTxnDate } from './rules.js';
import { toAmount } from './extraction.js';

const AMOUNT_RE = /(?:rs\.?|inr|₹)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/gi;
const BALANCE_NEAR = /(bal|balance|avl|available|limit)[^0-9₹]{0,12}$/i;
const CREDIT_RE = /\b(credited|received|deposited|added|cr)\b/i;
const DEBIT_RE = /\b(debited|spent|paid|sent|withdrawn|dr)\b/i;
const UTR_LABELLED = /(?:upi\s*ref(?:erence)?\.?\s*(?:no\.?|number|id)?|utr(?:\s*no\.?)?|rrn|ref\.?\s*no\.?|txn\s*id|ref)\s*[:\-#.]?\s*([0-9]{12})\b/i;
const UTR_BARE = /(?<![0-9])([0-9]{12})(?![0-9])/;
const DATE_RE = /\b(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})\b/;

// Splits pasted text into separate messages: blank lines, or one message per line
// when each line has its own amount.
export function splitMessages(text) {
  const blocks = String(text || '')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  const out = [];
  for (const b of blocks) {
    const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
    const withAmount = lines.filter((l) => /(?:rs\.?|inr|₹)\s*[0-9]/i.test(l));
    if (lines.length > 1 && withAmount.length === lines.length) out.push(...lines);
    else out.push(b.replace(/\s*\n\s*/g, ' '));
  }
  return out.slice(0, 30);
}

function firstIndex(re, s) {
  const m = s.match(re);
  return m ? m.index : -1;
}

export function parseSms(message) {
  const s = String(message || '');

  let amount = null;
  for (const m of s.matchAll(AMOUNT_RE)) {
    const before = s.slice(Math.max(0, m.index - 16), m.index);
    if (BALANCE_NEAR.test(before)) continue;
    amount = toAmount(m[1]);
    if (amount !== null) break;
  }

  const c = firstIndex(CREDIT_RE, s);
  const d = firstIndex(DEBIT_RE, s);
  let direction = null;
  if (c >= 0 && (d < 0 || c < d)) direction = 'credit';
  else if (d >= 0) direction = 'debit';

  const labelled = s.match(UTR_LABELLED);
  const bare = s.match(UTR_BARE);
  const utr = labelled ? labelled[1] : bare ? bare[1] : null;

  let date = null;
  const dm = s.match(DATE_RE);
  if (dm) {
    const day = Number(dm[1]);
    const month = Number(dm[2]);
    let year = Number(dm[3]);
    if (year < 100) year += 2000;
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  return { amount, direction, utr, date, text: s.slice(0, 300) };
}

export function parseSmsBatch(text) {
  return splitMessages(text).map(parseSms).filter((t) => t.amount !== null || t.utr);
}

// IST calendar date (YYYY-MM-DD) of the screenshot's payment time
function istDay(iso) {
  const d = parseTxnDate(iso);
  if (!d) return null;
  return new Date(d.getTime() + 330 * 60000).toISOString().slice(0, 10);
}

const same = (a, b) => a !== null && b !== null && Math.abs(Number(a) - Number(b)) <= 0.5;
const rupee = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

/**
 * Looks for the screenshot's payment among the bank messages.
 * Verified only when a CREDIT has the same UTR and amount
 * (or, if the SMS has no UTR, the same amount on the same day).
 */
export function matchPayment(extracted, txns) {
  const credits = txns.filter((t) => t.direction !== 'debit');
  const utr = digitsOnly(extracted.utr) || null;
  const amount = extracted.amount;
  const day = istDay(extracted.transactionDateTime);

  if (txns.length === 0) {
    return { matched: false, reasons: ['Pasted text mein koi bank message nahi mila.'], match: null };
  }
  if (credits.length === 0) {
    return { matched: false, reasons: ['Pasted messages mein koi credit nahi hai, sirf debit hain.'], match: null };
  }

  if (utr) {
    const sameUtr = credits.find((t) => t.utr === utr);
    if (sameUtr) {
      if (amount === null || same(sameUtr.amount, amount)) {
        return { matched: true, reasons: [`Bank SMS mein same UTR ${utr} ke saath ${rupee(sameUtr.amount)} credit mila.`], match: sameUtr };
      }
      return {
        matched: false,
        reasons: [`UTR ${utr} bank mein mila, par bank mein ${rupee(sameUtr.amount)} aaye aur screenshot ${rupee(amount)} dikhata hai. Amount edit kiya gaya hai.`],
        match: sameUtr,
      };
    }
  }

  const noUtrSameAmount = credits.find((t) => !t.utr && same(t.amount, amount) && (!t.date || !day || t.date === day));
  if (noUtrSameAmount) {
    return {
      matched: true,
      reasons: [`${rupee(amount)} ka credit mila. SMS mein UTR nahi tha, isliye amount aur date se milaya.`],
      match: noUtrSameAmount,
    };
  }

  const sameAmountOtherUtr = credits.find((t) => t.utr && utr && same(t.amount, amount));
  if (sameAmountOtherUtr) {
    return {
      matched: false,
      reasons: [`${rupee(amount)} ka credit mila, par uska UTR ${sameAmountOtherUtr.utr} hai, screenshot ka ${utr}. Ye shayad kisi aur ki payment hai.`],
      match: null,
    };
  }

  return {
    matched: false,
    reasons: [utr ? `Kisi bhi credit SMS mein UTR ${utr} nahi mila.` : `${amount === null ? 'Is' : rupee(amount)} amount ka koi credit nahi mila.`],
    match: null,
  };
}
