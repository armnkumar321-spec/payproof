import Link from 'next/link';
import AppHeader from '@/components/AppHeader';
import { VerdictChip } from '@/components/Stamp';
import { requireUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { rupees, indianDateTime, sampleLabel } from '@/lib/format';

export const metadata = { title: 'History' };

export default async function HistoryPage() {
  const user = await requireUser();
  const { rows } = await query(
    `SELECT id, amount, utr, verdict, risk_score, source, created_at, extracted->>'payeeUpi' AS payee
     FROM checks WHERE user_id = $1 ORDER BY created_at DESC LIMIT 200`,
    [user.id],
  );

  return (
    <>
      <AppHeader user={user} current="/history" />
      <main className="page">
        <div className="app-title">
          <h1>History</h1>
          <p>Tumhari dukaan ke saare checks. Same UTR dobara aaye toh PayProof turant pakad leta hai.</p>
        </div>
        {rows.length === 0 ? (
          <p className="empty">
            Abhi koi check nahi hua. <Link href="/dashboard">Pehla check karo.</Link>
          </p>
        ) : (
          <table className="ledger">
            <thead>
              <tr>
                <th>Kab</th>
                <th>Amount</th>
                <th className="hide-sm">UTR</th>
                <th className="hide-sm">Paid to</th>
                <th>Risk</th>
                <th>Faisla</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link href={`/checks/${r.id}`}>{indianDateTime(r.created_at)}</Link>
                    {sampleLabel(r.source) && <div style={{ color: 'var(--muted)', fontSize: '0.75rem' }}>{sampleLabel(r.source)}</div>}
                  </td>
                  <td className="amt">{rupees(r.amount)}</td>
                  <td className="amt hide-sm">{r.utr || '—'}</td>
                  <td className="amt hide-sm">{r.payee || '—'}</td>
                  <td className="amt">{r.risk_score}</td>
                  <td>
                    <VerdictChip verdict={r.verdict} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </>
  );
}
