// Database access.
// - On Vercel (and anywhere DATABASE_URL is set): PostgreSQL through the `pg` driver (Neon in production).
// - On your own computer without DATABASE_URL: PGlite, a real Postgres compiled to WebAssembly,
//   saved in the .pglite folder. No database setup is needed to try the app locally.
// Tables are created automatically on the first query.

import pg from 'pg';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  shop_name     TEXT NOT NULL DEFAULT '',
  upi_id        TEXT NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS checks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source          TEXT NOT NULL DEFAULT 'upload',
  expected_amount NUMERIC(12,2),
  receiver_upi    TEXT,
  utr             TEXT,
  amount          NUMERIC(12,2),
  extracted       JSONB NOT NULL,
  rule_results    JSONB NOT NULL DEFAULT '[]',
  risk_score      INTEGER NOT NULL,
  verdict         TEXT NOT NULL,
  reconciliation  JSONB,
  model           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS checks_user_time ON checks (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS checks_user_utr ON checks (user_id, utr);
`;

export function connectionString() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
}

// True when the app will use the embedded local database.
export function usingLocalDb() {
  return !connectionString() && !process.env.VERCEL;
}

async function createDb() {
  const cs = connectionString();
  if (cs) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(cs);
    const pool = new pg.Pool({
      connectionString: cs,
      ssl: local || /sslmode=/.test(cs) ? undefined : { rejectUnauthorized: true },
      max: Number(process.env.PG_POOL_MAX || 3),
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });
    return { kind: 'postgres', exec: (sql) => pool.query(sql), query: (text, params) => pool.query(text, params) };
  }
  if (process.env.VERCEL) {
    throw new Error('DATABASE_URL set nahi hai. Vercel → Storage mein Neon Postgres database jodo.');
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const lite = await PGlite.create(process.env.PGLITE_DIR || './.pglite');
  return {
    kind: 'pglite',
    exec: (sql) => lite.exec(sql),
    query: async (text, params) => {
      const r = await lite.query(text, params);
      return { rows: r.rows, rowCount: r.affectedRows ?? r.rows.length };
    },
  };
}

async function getDb() {
  if (!globalThis.__payproofDb) {
    globalThis.__payproofDb = (async () => {
      const db = await createDb();
      await db.exec(SCHEMA);
      return db;
    })().catch((err) => {
      globalThis.__payproofDb = null; // try again on the next request
      throw err;
    });
  }
  return globalThis.__payproofDb;
}

export async function dbKind() {
  return (await getDb()).kind;
}

export async function query(text, params = []) {
  const db = await getDb();
  return db.query(text, params);
}
