// Prompts and JSON schemas sent to Gemini.

const nullableString = { type: 'STRING', nullable: true };

export const RECEIPT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    isPaymentReceipt: { type: 'BOOLEAN' },
    readable: { type: 'BOOLEAN' },
    app: nullableString,
    status: nullableString,
    amount: { type: 'NUMBER', nullable: true },
    utr: nullableString,
    appTxnId: nullableString,
    transactionDateTime: nullableString,
    dateTimeText: nullableString,
    payerName: nullableString,
    payerUpi: nullableString,
    payeeName: nullableString,
    payeeUpi: nullableString,
    statusBarTime: nullableString,
    tamperSignals: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          signal: { type: 'STRING' },
          severity: { type: 'STRING', format: 'enum', enum: ['low', 'medium', 'high'] },
          location: { type: 'STRING' },
        },
        required: ['signal', 'severity'],
      },
    },
    summary: { type: 'STRING' },
  },
  required: ['isPaymentReceipt', 'readable', 'tamperSignals', 'summary'],
};

export const RECEIPT_SYSTEM = `You are a careful document examiner who reads screenshots of Indian UPI payment confirmations.
You only report what is visible. You never guess a value that is not shown; use null instead.
You do not decide whether a payment is real: a separate rule engine does that. You extract fields and describe visual signs of editing.`;

export function receiptPrompt(nowIstText) {
  return `Read this screenshot and return JSON with these fields.

Current date and time in India (IST, UTC+05:30): ${nowIstText}. Use it to resolve words like "Today" or "Yesterday".

- isPaymentReceipt: true only if this is a UPI payment confirmation / receipt / transaction details screen.
- readable: false if the text is too blurry or cropped to read the key fields.
- app: the payment app name if it is written or obvious from the screen, else null.
- status: the status text exactly as shown (e.g. "Payment Successful", "Completed", "Pending", "Failed").
- amount: the paid amount in rupees as a number (1250.5 for ₹1,250.50).
- utr: the 12-digit UPI reference number, labelled e.g. "UPI Ref No", "UPI transaction ID", "UTR" or "RRN". Digits only, exactly as shown, even if the count is not 12. Never put an ID that contains letters here.
- appTxnId: an app-specific transaction ID that contains letters (e.g. one starting with "T"), else null.
- transactionDateTime: payment date and time as ISO 8601 with +05:30, e.g. "2026-12-18T10:42:00+05:30". Null if the date or time is not shown.
- dateTimeText: the date and time text exactly as shown.
- payerName, payerUpi: who paid (name and UPI ID / VPA) if shown.
- payeeName, payeeUpi: who received the money (name and UPI ID / VPA) if shown. Keep masking characters like * as shown.
- statusBarTime: the phone's clock in the top status bar, as "HH:MM" in 24-hour time, if visible. Null if there is no status bar.
- tamperSignals: visible signs that the image was edited or generated. Look closely at the amount, UTR, date, time and names for:
  different font, weight, size or colour from nearby text; digits not on the same baseline; uneven spacing;
  a patch of background with a different shade, blur, noise or compression around a value; overlapping or cut-off glyphs;
  impossible values (like 25:61); layout elements that do not belong together.
  For each sign give: signal (one short sentence), severity ("low", "medium" or "high"), location (which field or area).
  Use "high" only for a clear, specific sign around a key value. Return [] if you see none. Do not invent signs.
- summary: one or two plain-English sentences describing what the screenshot shows.`;
}

export const SMS_SCHEMA = {
  type: 'OBJECT',
  properties: {
    transactions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          amount: { type: 'NUMBER', nullable: true },
          direction: { type: 'STRING', format: 'enum', enum: ['credit', 'debit', 'unknown'] },
          utr: nullableString,
          date: nullableString,
        },
        required: ['direction'],
      },
    },
  },
  required: ['transactions'],
};

export const SMS_SYSTEM = `You read Indian bank and UPI messages that a shopkeeper pasted. Extract every transaction you find.
Report only what is written. Use null for anything missing. Never invent a reference number.`;

export function smsPrompt(text) {
  return `Extract each transaction from the text below.
- amount: transaction amount in rupees as a number (not the available balance).
- direction: "credit" if money came IN to the account, "debit" if it went out, else "unknown".
- utr: the 12-digit UPI reference / UTR / RRN if written, digits only, else null.
- date: transaction date as YYYY-MM-DD if written, else null.

Text:
"""
${text.slice(0, 4000)}
"""`;
}
