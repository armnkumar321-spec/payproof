// Quick deploy check: is the database reachable and is a Gemini key set?
// Never returns secret values.
import { query, dbKind } from '@/lib/db';
import { modelsToTry } from '@/lib/gemini';
import { json } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  let database = 'ok';
  try {
    await query('SELECT 1');
    if ((await dbKind()) === 'pglite') database = 'ok (local PGlite)';
  } catch (err) {
    database = /DATABASE_URL/.test(err.message) ? 'DATABASE_URL missing' : 'cannot connect';
  }
  return json({
    ok: database.startsWith('ok') && Boolean(process.env.GEMINI_API_KEY),
    database,
    geminiKey: process.env.GEMINI_API_KEY ? 'set' : 'missing',
    models: modelsToTry(),
  });
}
