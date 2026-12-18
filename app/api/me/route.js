import { query } from '@/lib/db';
import { json, fail, readJson, isUpi, withUser } from '@/lib/http';

export const runtime = 'nodejs';

export const GET = withUser(async (_request, _context, user) => {
  return json({ user });
});

// Update the shop name and the UPI ID that payments should reach.
export const PATCH = withUser(async (request, _context, user) => {
  const body = await readJson(request);
  const shopName = String(body.shopName || '').trim().slice(0, 80);
  const upiId = String(body.upiId || '').trim().toLowerCase();
  if (!shopName) return fail('Dukaan ka naam likho.');
  if (!isUpi(upiId)) return fail('UPI ID sahi format mein likho, jaise sharmastore@okaxis.');

  const { rows } = await query(
    'UPDATE users SET shop_name = $1, upi_id = $2 WHERE id = $3 RETURNING id, name, email, shop_name, upi_id',
    [shopName, upiId, user.id],
  );
  return json({ user: rows[0] });
});
