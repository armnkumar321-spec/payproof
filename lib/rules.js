// PayProof rule engine.
// Turns the fields Gemini read from a screenshot into a list of checks,
// a 0-100 risk score and a verdict. There is no AI in this file:
// the same input always gives the same answer, so every verdict can be explained.

export const PASS = 'pass';
export const WARN = 'warn';
export const FAIL = 'fail';
export const SKIP = 'skip';

const IST_OFFSET = '+05:30';

export function normalizeUpi(value) {
  if (!value || typeof value !== 'string') return null;
  const v = value.trim().toLowerCase().replace(/\s+/g, '');
  return v.includes('@') ? v : null;
}

export function digitsOnly(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\D/g, '');
}

// Reads an ISO-like date string. A string without a time zone is treated as Indian time.
export function parseTxnDate(value) {
  if (!value || typeof value !== 'string') return null;
  let s = value.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s)) s += IST_OFFSET;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

// "10:42", "10:42 am", "22:05" -> minutes since midnight
export function minutesOfDay(text) {
  if (!text || typeof text !== 'string') return null;
  const m = text.trim().toLowerCase().match(/^(\d{1,2})[:.](\d{2})\s*(am|pm)?/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  if (min > 59 || h > 23) return null;
  if (m[3] === 'pm' && h < 12) h += 12;
  if (m[3] === 'am' && h === 12) h = 0;
  return h * 60 + min;
}

// Minutes since midnight of a Date, in Indian time.
export function istMinutes(date) {
  const ist = new Date(date.getTime() + 330 * 60 * 1000);
  return ist.getUTCHours() * 60 + ist.getUTCMinutes();
}

// Some apps hide part of the UPI ID (sharma****@okaxis). Treat * as "any characters".
export function upiMatches(seen, expected) {
  const a = normalizeUpi(seen);
  const b = normalizeUpi(expected);
  if (!a || !b) return false;
  if (a === b) return true;
  if (!a.includes('*')) return false;
  const pattern = '^' + a.split(/\*+/).map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$';
  return new RegExp(pattern).test(b);
}

const rupee = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

function check(id, label, result, detail, points = 0, critical = false) {
  return { id, label, result, detail, points: result === PASS || result === SKIP ? 0 : points, critical: result === FAIL && critical };
}

const SUCCESS_WORDS = /(success|successful|completed|complete|paid|sent|done)/i;
const BAD_WORDS = /(pending|processing|failed|failure|declined|unsuccessful|cancel|reversed|refund)/i;

/**
 * @param {object} x  normalized extraction (see lib/extraction.js)
 * @param {object} ctx { receiverUpi, expectedAmount, now: Date, duplicateCount }
 */
export function runChecks(x, ctx = {}) {
  const now = ctx.now instanceof Date ? ctx.now : new Date();
  const checks = [];

  // 1. Is it a payment receipt at all?
  if (!x.isPaymentReceipt) {
    checks.push(check('receipt', 'Payment receipt hai?', FAIL, 'Ye image UPI payment ki confirmation screen nahi lagti.', 60, true));
  } else if (!x.readable) {
    checks.push(check('receipt', 'Payment receipt hai?', WARN, 'Screenshot dhundhla hai, kuch details saaf nahi padhi ja sakin. Saaf screenshot maango.', 15));
  } else {
    checks.push(check('receipt', 'Payment receipt hai?', PASS, 'UPI payment ki confirmation screen hai.'));
  }

  // 2. Status text
  if (!x.status) {
    checks.push(check('status', 'Status "Successful" hai?', WARN, 'Screenshot pe payment ka status nahi dikha.', 10));
  } else if (BAD_WORDS.test(x.status)) {
    checks.push(check('status', 'Status "Successful" hai?', FAIL, `Status "${x.status}" hai. Paisa abhi pahuncha nahi hai.`, 40, true));
  } else if (SUCCESS_WORDS.test(x.status)) {
    checks.push(check('status', 'Status "Successful" hai?', PASS, `Status: "${x.status}".`));
  } else {
    checks.push(check('status', 'Status "Successful" hai?', WARN, `Status "${x.status}" saaf nahi hai.`, 10));
  }

  // 3. UTR / UPI reference number: real UPI references are 12 digits
  const utr = digitsOnly(x.utr);
  if (!utr) {
    const detail = x.appTxnId
      ? `Sirf app ka transaction ID (${x.appTxnId}) dikha, 12 digit ka UTR nahi. Customer se UTR wala screen maango.`
      : 'UTR / UPI Ref No screenshot pe nahi dikha. Iske bina bank se milaan mushkil hai.';
    checks.push(check('utr', 'UTR 12 digit ka hai?', WARN, detail, x.appTxnId ? 10 : 15));
  } else if (utr.length !== 12) {
    checks.push(check('utr', 'UTR 12 digit ka hai?', FAIL, `UTR ${utr} mein ${utr.length} digit hain. Asli UPI reference hamesha 12 digit ka hota hai.`, 30, true));
  } else {
    checks.push(check('utr', 'UTR 12 digit ka hai?', PASS, `UTR ${utr} sahi format mein hai.`));
  }

  // 4. Did the money go to this shop's UPI ID?
  const expectedUpi = normalizeUpi(ctx.receiverUpi);
  if (!expectedUpi) {
    checks.push(check('payee', 'Paisa tumhare UPI ID pe gaya?', SKIP, 'Tumhara UPI ID nahi diya gaya, isliye ye check chhod diya.'));
  } else if (!x.payeeUpi) {
    checks.push(check('payee', 'Paisa tumhare UPI ID pe gaya?', WARN, `Screenshot pe receiver ka UPI ID nahi dikha. Tumhara UPI ID ${expectedUpi} hai.`, 15));
  } else if (upiMatches(x.payeeUpi, expectedUpi)) {
    checks.push(check('payee', 'Paisa tumhare UPI ID pe gaya?', PASS, `Receiver ${x.payeeUpi} tumhara hi UPI ID hai.`));
  } else {
    checks.push(check('payee', 'Paisa tumhare UPI ID pe gaya?', FAIL, `Paisa ${x.payeeUpi} ko gaya dikh raha hai, par tumhara UPI ID ${expectedUpi} hai.`, 45, true));
  }

  // 5. Amount vs the bill
  const expectedAmount = ctx.expectedAmount === null || ctx.expectedAmount === undefined || ctx.expectedAmount === '' ? null : Number(ctx.expectedAmount);
  if (expectedAmount === null || Number.isNaN(expectedAmount)) {
    checks.push(check('amount', 'Amount bill se match?', SKIP, 'Bill ka amount nahi diya gaya, isliye ye check chhod diya.'));
  } else if (x.amount === null || x.amount === undefined) {
    checks.push(check('amount', 'Amount bill se match?', WARN, 'Screenshot pe amount saaf nahi padha gaya.', 15));
  } else if (Math.abs(Number(x.amount) - expectedAmount) <= 0.5) {
    checks.push(check('amount', 'Amount bill se match?', PASS, `${rupee(x.amount)} bill ke barabar hai.`));
  } else {
    checks.push(check('amount', 'Amount bill se match?', FAIL, `Bill ${rupee(expectedAmount)} ka hai, screenshot ${rupee(x.amount)} dikhata hai.`, 40, true));
  }

  // 6. Payment time: not in the future, not too old
  const txnDate = parseTxnDate(x.transactionDateTime);
  if (!txnDate) {
    checks.push(check('time', 'Payment ka time theek hai?', WARN, 'Payment ki date ya time nahi dikha.', 10));
  } else {
    const diffMin = (now.getTime() - txnDate.getTime()) / 60000;
    if (diffMin < -10) {
      checks.push(check('time', 'Payment ka time theek hai?', FAIL, 'Payment ka time future ka hai. Asli receipt mein aisa nahi hota.', 40, true));
    } else if (diffMin > 24 * 60) {
      const days = Math.floor(diffMin / (24 * 60));
      checks.push(check('time', 'Payment ka time theek hai?', WARN, `Ye payment ${days} din purani hai. Purana screenshot dobara dikhaya ja sakta hai.`, 20));
    } else if (diffMin > 30) {
      const hours = Math.max(1, Math.round(diffMin / 60));
      checks.push(check('time', 'Payment ka time theek hai?', WARN, `Payment lagbhag ${hours} ghante pehle ki hai. Counter pe abhi ki payment ka screenshot hona chahiye.`, 8));
    } else {
      checks.push(check('time', 'Payment ka time theek hai?', PASS, 'Payment abhi-abhi ki hai.'));
    }
  }

  // 7. Phone clock in the status bar vs the payment time.
  // A screenshot cannot be taken before the payment happened.
  const clock = minutesOfDay(x.statusBarTime);
  if (clock === null || !txnDate) {
    checks.push(check('clock', 'Phone ki ghadi vs payment time', SKIP, 'Phone ki ghadi ya payment ka time nahi dikha, isliye ye check chhod diya.'));
  } else {
    const paid = istMinutes(txnDate);
    const gap = paid - clock; // minutes the payment is "after" the screenshot
    if (gap > 2 && gap <= 12 * 60) {
      checks.push(check('clock', 'Phone ki ghadi vs payment time', FAIL, `Phone ki ghadi ${x.statusBarTime} dikhati hai, par payment ${gap} minute baad ki likhi hai. Screenshot payment se pehle nahi liya ja sakta.`, 35, true));
    } else {
      checks.push(check('clock', 'Phone ki ghadi vs payment time', PASS, `Ghadi (${x.statusBarTime}) payment ke time ke baad ki hai.`));
    }
  }

  // 8. Same UTR checked before = same screenshot shown again
  if (!utr) {
    checks.push(check('duplicate', 'UTR pehle use hua?', SKIP, 'UTR nahi mila, isliye ye check chhod diya.'));
  } else if ((ctx.duplicateCount || 0) > 0) {
    const n = ctx.duplicateCount;
    checks.push(check('duplicate', 'UTR pehle use hua?', FAIL, `Ye UTR tumhari dukaan pe pehle bhi ${n} baar check ho chuka hai. Ek hi payment ka screenshot dobara dikhaya ja raha hai.`, 50, true));
  } else {
    checks.push(check('duplicate', 'UTR pehle use hua?', PASS, 'Ye UTR pehli baar aaya hai.'));
  }

  // 9. Visual editing signs that Gemini noticed. These are hints, not proof.
  const signals = Array.isArray(x.tamperSignals) ? x.tamperSignals : [];
  const high = signals.filter((s) => s.severity === 'high').length;
  const medium = signals.filter((s) => s.severity === 'medium').length;
  const low = signals.filter((s) => s.severity === 'low').length;
  const visualPoints = Math.min(35, high * 20 + medium * 8 + low * 3);
  if (signals.length === 0) {
    checks.push(check('visual', 'Editing ke nishaan (AI)', PASS, 'Gemini ko font, alignment ya background mein koi gadbad nahi dikhi.'));
  } else if (high > 0) {
    checks.push(check('visual', 'Editing ke nishaan (AI)', FAIL, `Gemini ko ${signals.length} jagah editing ke nishaan dikhe, ${high} gambhir.`, visualPoints));
  } else {
    checks.push(check('visual', 'Editing ke nishaan (AI)', WARN, `Gemini ko ${signals.length} halke nishaan dikhe. Dhyan se dekho.`, visualPoints));
  }

  const riskScore = Math.min(100, checks.reduce((sum, c) => sum + c.points, 0));
  const critical = checks.some((c) => c.critical);
  return { checks, riskScore, critical, verdict: verdictFor({ riskScore, critical }) };
}

// Verdict before the bank SMS is matched. Only a matched bank credit can make it "verified".
export function verdictFor({ riskScore, critical }) {
  if (critical || riskScore >= 60) return 'likely_fake';
  if (riskScore >= 25) return 'suspicious';
  return 'unverified';
}

export const VERDICTS = {
  verified: { stamp: 'VERIFIED', title: 'Paisa aa gaya', tone: 'good', advice: 'Bank SMS mein ye payment mil gaya. Saamaan de sakte ho.' },
  not_received: { stamp: 'NOT RECEIVED', title: 'Paisa nahi aaya', tone: 'bad', advice: 'Bank mein ye payment nahi mila. Jab tak credit SMS na aaye, saamaan mat do.' },
  likely_fake: { stamp: 'LIKELY FAKE', title: 'Nakli lag raha hai', tone: 'bad', advice: 'Is screenshot mein pakki gadbad hai. Bank SMS ya app mein credit dekhe bina saamaan mat do.' },
  suspicious: { stamp: 'SUSPICIOUS', title: 'Shaq hai', tone: 'warn', advice: 'Kuch cheezein theek nahi hain. Bank SMS se milaan karke hi aage badho.' },
  unverified: { stamp: 'UNVERIFIED', title: 'Theek dikh raha hai', tone: 'neutral', advice: 'Screenshot mein koi gadbad nahi mili, par screenshot proof nahi hota. Bank SMS se confirm karo.' },
};
