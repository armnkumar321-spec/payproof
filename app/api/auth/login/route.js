import { query } from '@/lib/db';
import { checkPassword, startSession } from '@/lib/auth';
import { json, fail, readJson, serverError } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const body = await readJson(request);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) return fail('Email aur password dono likho.');

    const { rows } = await query('SELECT id, password_hash FROM users WHERE email = $1', [email]);
    const user = rows[0];
    if (!user || !(await checkPassword(password, user.password_hash))) {
      return fail('Email ya password galat hai.', 401);
    }
    await startSession(user.id);
    return json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
