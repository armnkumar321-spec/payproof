import { query } from '@/lib/db';
import { hashPassword, startSession } from '@/lib/auth';
import { json, fail, readJson, isEmail, isUpi, serverError } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const body = await readJson(request);
    const name = String(body.name || '').trim().slice(0, 80);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const shopName = String(body.shopName || '').trim().slice(0, 80);
    const upiId = String(body.upiId || '').trim().toLowerCase();

    if (!name) return fail('Apna naam likho.');
    if (!isEmail(email)) return fail('Sahi email likho.');
    if (password.length < 6) return fail('Password kam se kam 6 characters ka rakho.');
    if (!shopName) return fail('Dukaan ka naam likho.');
    if (!isUpi(upiId)) return fail('UPI ID sahi format mein likho, jaise sharmastore@okaxis.');

    const hash = await hashPassword(password);
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, shop_name, upi_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [name, email, hash, shopName, upiId],
    );
    if (!rows[0]) return fail('Is email se account pehle se bana hai. Login karo.', 409);

    await startSession(rows[0].id);
    return json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
