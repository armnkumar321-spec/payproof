import { query } from '@/lib/db';
import { json, fail, withUser, publicCheck } from '@/lib/http';

export const runtime = 'nodejs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const GET = withUser(async (_request, { params }, user) => {
  const { id } = await params;
  if (!UUID.test(id)) return fail('Ye check nahi mila.', 404);
  const { rows } = await query('SELECT * FROM checks WHERE id = $1 AND user_id = $2', [id, user.id]);
  if (!rows[0]) return fail('Ye check nahi mila.', 404);
  return json({ check: publicCheck(rows[0]) });
});

export const DELETE = withUser(async (_request, { params }, user) => {
  const { id } = await params;
  if (!UUID.test(id)) return fail('Ye check nahi mila.', 404);
  const { rowCount } = await query('DELETE FROM checks WHERE id = $1 AND user_id = $2', [id, user.id]);
  if (!rowCount) return fail('Ye check nahi mila.', 404);
  return json({ ok: true });
});
