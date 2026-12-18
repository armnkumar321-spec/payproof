// Login sessions: bcrypt password hashes + a signed JWT in an httpOnly cookie.

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { query, connectionString, usingLocalDb } from './db.js';

export const COOKIE = 'pp_session';
const WEEK = 7 * 24 * 60 * 60;

// JWT_SECRET is optional: without it, a secret is derived from the database URL,
// which is already private and stays the same between deploys.
// On a local run with the embedded database, a per-folder secret is used.
function secret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const base = connectionString() || (usingLocalDb() ? `local:${process.cwd()}` : '');
  if (!base) throw new Error('JWT_SECRET or DATABASE_URL is required');
  return createHash('sha256').update('payproof-session:' + base).digest('hex');
}

export const hashPassword = (plain) => bcrypt.hash(plain, 10);
export const checkPassword = (plain, hash) => bcrypt.compare(plain, hash);

export async function startSession(userId) {
  const token = jwt.sign({ sub: String(userId) }, secret(), { expiresIn: WEEK });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: WEEK,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function currentUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  let sub;
  try {
    ({ sub } = jwt.verify(token, secret()));
  } catch {
    return null;
  }
  const { rows } = await query('SELECT id, name, email, shop_name, upi_id FROM users WHERE id = $1', [sub]);
  return rows[0] || null;
}

// For pages: send logged-out visitors to /login.
export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect('/login');
  return user;
}
