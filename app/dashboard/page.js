import Link from 'next/link';
import AppHeader from '@/components/AppHeader';
import Checker from '@/components/Checker';
import { VerdictChip } from '@/components/Stamp';
import { requireUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { rupees, indianDateTime } from '@/lib/format';

export const metadata = { title: 'Naya check' };

export default async function Dashboard() {
  const user = await requireUser();
  const { rows } = await query(
    `SELECT id, amount, verdict, created_at FROM checks WHERE user_id = $1 ORDER BY created_at DESC LIMIT 6`,
    [user.id],
  );

  return (
    <>
      <AppHeader user={user} current="/dashboard" />
      <main className="page">
        <div className="app-title">
          <h1>Naya payment check</h1>
          <p>Customer ka screenshot daalo. Bill ka amount bhi likh doge toh check aur pakka hoga.</p>
        </div>

        <div className="dash">
          <Checker defaultUpi={user.upi_id} />

          <section aria-labelledby="recent">
            <h2 id="recent" style={{ fontSize: 'var(--step-2)' }}>
              Haal ke checks
            </h2>
            {rows.length === 0 ? (
              <p className="empty">Abhi koi check nahi hua. Pehla screenshot daalo, ya upar se sample try karo.</p>
            ) : (
              <>
                <table className="ledger" style={{ marginTop: '0.75rem' }}>
                  <thead>
                    <tr>
                      <th>Kab</th>
                      <th>Amount</th>
                      <th>Faisla</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <Link href={`/checks/${r.id}`}>{indianDateTime(r.created_at)}</Link>
                        </td>
                        <td className="amt">{rupees(r.amount)}</td>
                        <td>
                          <VerdictChip verdict={r.verdict} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p style={{ marginTop: '0.9rem', fontSize: 'var(--step--1)' }}>
                  <Link href="/history">Poori history dekho</Link>
                </p>
              </>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
