// Small helpers shared by the API routes.

import { NextResponse } from 'next/server';
import { currentUser } from './auth.js';

export const json = (data, status = 200) => NextResponse.json(data, { status });
export const fail = (message, status = 400) => NextResponse.json({ error: message }, { status });

// Runs a handler that needs a logged-in user, and turns thrown errors into JSON.
export function withUser(handler) {
  return async (request, context) => {
    try {
      const user = await currentUser();
      if (!user) return fail('Pehle login karo.', 401);
      return await handler(request, context, user);
    } catch (err) {
      return serverError(err);
    }
  };
}

export function serverError(err) {
  if (err?.status && err?.message) return fail(err.message, err.status);
  console.error('[payproof]', err);
  if (/DATABASE_URL/.test(err?.message || '')) return fail(err.message, 500);
  return fail('Server pe kuch gadbad hui. Thodi der baad phir try karo.', 500);
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isUpi = (v) => typeof v === 'string' && /^[a-z0-9._-]{2,256}@[a-z][a-z0-9.-]{1,64}$/i.test(v.trim());

// Shapes one database row for the browser.
export function publicCheck(row) {
  return {
    id: row.id,
    source: row.source,
    expectedAmount: row.expected_amount === null ? null : Number(row.expected_amount),
    receiverUpi: row.receiver_upi,
    utr: row.utr,
    amount: row.amount === null ? null : Number(row.amount),
    extracted: row.extracted,
    checks: row.rule_results,
    riskScore: row.risk_score,
    verdict: row.verdict,
    reconciliation: row.reconciliation,
    model: row.model,
    createdAt: row.created_at,
  };
}
