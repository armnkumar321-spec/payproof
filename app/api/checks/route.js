import { query } from '@/lib/db';
import { readScreenshot } from '@/lib/analyze';
import { runChecks } from '@/lib/rules';
import { json, fail, readJson, isUpi, withUser, publicCheck } from '@/lib/http';

export const runtime = 'nodejs';
export const maxDuration = 60;

const SAMPLES = new Set(['genuine', 'edited', 'fake']);
const DATA_URL = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/;

// History of this shop's checks, newest first.
export const GET = withUser(async (_request, _context, user) => {
  const { rows } = await query('SELECT * FROM checks WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100', [user.id]);
  return json({ checks: rows.map(publicCheck) });
});

// New check: Gemini reads the screenshot, the rule engine scores it, the result is saved.
// The image itself is never stored, only the fields read from it.
export const POST = withUser(async (request, _context, user) => {
  const body = await readJson(request);

  const match = DATA_URL.exec(typeof body.image === 'string' ? body.image : '');
  if (!match) return fail('Screenshot ki image bhejo (PNG, JPG ya WEBP).');
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const base64 = match[2];
  if (base64.length > 5_500_000) return fail('Screenshot bahut bada hai. 4 MB se chhota bhejo.', 413);

  let expectedAmount = null;
  if (body.expectedAmount !== undefined && body.expectedAmount !== null && String(body.expectedAmount).trim() !== '') {
    expectedAmount = Number(String(body.expectedAmount).replace(/[₹,\s]/g, ''));
    if (!Number.isFinite(expectedAmount) || expectedAmount < 0 || expectedAmount > 10_000_000) {
      return fail('Bill ka amount sahi number mein likho.');
    }
  }

  const receiverUpi = String(body.receiverUpi || user.upi_id || '').trim().toLowerCase();
  if (receiverUpi && !isUpi(receiverUpi)) return fail('Receiver UPI ID sahi format mein likho.');

  const source = SAMPLES.has(body.sample) ? `sample:${body.sample}` : 'upload';
  const now = new Date();

  const { extracted, model } = await readScreenshot({ base64, mimeType, now });

  let duplicateCount = 0;
  if (extracted.utr) {
    const { rows } = await query('SELECT count(*)::int AS n FROM checks WHERE user_id = $1 AND utr = $2', [user.id, extracted.utr]);
    duplicateCount = rows[0].n;
  }

  const result = runChecks(extracted, { receiverUpi, expectedAmount, now, duplicateCount });

  const { rows } = await query(
    `INSERT INTO checks (user_id, source, expected_amount, receiver_upi, utr, amount, extracted, rule_results, risk_score, verdict, model)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      user.id,
      source,
      expectedAmount,
      receiverUpi || null,
      extracted.utr,
      extracted.amount,
      JSON.stringify(extracted),
      JSON.stringify(result.checks),
      result.riskScore,
      result.verdict,
      model,
    ],
  );
  return json({ check: publicCheck(rows[0]) }, 201);
});
