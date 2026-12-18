import { query } from '@/lib/db';
import { readBankMessages } from '@/lib/analyze';
import { matchPayment } from '@/lib/sms';
import { json, fail, readJson, withUser, publicCheck } from '@/lib/http';

export const runtime = 'nodejs';
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Matches the screenshot against the shop's own bank SMS.
// This is the only step that can mark a payment "verified".
export const POST = withUser(async (request, { params }, user) => {
  const { id } = await params;
  if (!UUID.test(id)) return fail('Ye check nahi mila.', 404);

  const body = await readJson(request);
  const sms = String(body.sms || '').trim();
  if (sms.length < 10) return fail('Bank ka credit SMS yahan paste karo.');
  if (sms.length > 8000) return fail('Itna lamba text nahi chalega. Sirf aakhri kuch SMS paste karo.');

  const found = await query('SELECT * FROM checks WHERE id = $1 AND user_id = $2', [id, user.id]);
  const check = found.rows[0];
  if (!check) return fail('Ye check nahi mila.', 404);

  const { txns, method } = await readBankMessages(sms);
  let result = matchPayment(check.extracted, txns);

  // One payment can only pay for one sale. If another check already used this UTR's money, this is a re-used screenshot.
  if (result.matched && check.utr) {
    const { rows } = await query(
      `SELECT count(*)::int AS n FROM checks WHERE user_id = $1 AND utr = $2 AND id <> $3 AND verdict = 'verified'`,
      [user.id, check.utr, id],
    );
    if (rows[0].n > 0) {
      result = {
        matched: false,
        reasons: [`UTR ${check.utr} ka paisa pehle hi ek aur check mein verify ho chuka hai. Ek payment do baar count nahi hoti.`],
        match: result.match,
      };
    }
  }

  const reconciliation = {
    matched: result.matched,
    reasons: result.reasons,
    method,
    found: txns.slice(0, 10).map(({ amount, direction, utr, date }) => ({ amount, direction, utr, date })),
    match: result.match ? { amount: result.match.amount, utr: result.match.utr, date: result.match.date } : null,
    at: new Date().toISOString(),
  };
  const verdict = result.matched ? 'verified' : 'not_received';

  const { rows } = await query(
    'UPDATE checks SET reconciliation = $1, verdict = $2 WHERE id = $3 AND user_id = $4 RETURNING *',
    [JSON.stringify(reconciliation), verdict, id, user.id],
  );
  return json({ check: publicCheck(rows[0]) });
});
