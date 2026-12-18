import Link from 'next/link';
import { notFound } from 'next/navigation';
import AppHeader from '@/components/AppHeader';
import ReceiptCard from '@/components/ReceiptCard';
import RuleList from '@/components/RuleList';
import ReconcileForm from '@/components/ReconcileForm';
import DeleteCheckButton from '@/components/DeleteCheckButton';
import { requireUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { publicCheck } from '@/lib/http';
import { VERDICTS } from '@/lib/rules';
import { rupees, indianDateTime, sampleLabel } from '@/lib/format';

export const metadata = { title: 'Check ka result' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function meterColor(score) {
  if (score >= 60) return 'var(--red)';
  if (score >= 25) return 'var(--haldi)';
  return 'var(--green)';
}

export default async function CheckPage({ params }) {
  const user = await requireUser();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { rows } = await query('SELECT * FROM checks WHERE id = $1 AND user_id = $2', [id, user.id]);
  if (!rows[0]) notFound();
  const check = publicCheck(rows[0]);
  const v = VERDICTS[check.verdict] || VERDICTS.unverified;
  const x = check.extracted || {};
  const rec = check.reconciliation;
  const sampleKey = check.source?.startsWith('sample:') ? check.source.slice(7) : null;
  const signals = x.tamperSignals || [];

  return (
    <>
      <AppHeader user={user} current="" />
      <main className="page">
        <div className="result">
          <div className="result-left">
            <div className={`verdict-head ${v.tone}`}>
              <h1>{v.title}</h1>
              <p>{v.advice}</p>
            </div>
            <ReceiptCard check={check} />
          </div>

          <div>
            <div className="meter">
              <div className="meter-top">
                <span>Risk score</span>
                <span className="mono">{check.riskScore}/100</span>
              </div>
              <div className="meter-bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={check.riskScore} aria-label="Risk score">
                <div className="meter-fill" style={{ width: `${Math.max(2, check.riskScore)}%`, '--fill': meterColor(check.riskScore) }} />
              </div>
            </div>

            <RuleList checks={check.checks} />

            <section className="section" aria-labelledby="ai">
              <h2 id="ai">Gemini ne kya dekha</h2>
              <p>{x.summary || 'Koi summary nahi mili.'}</p>
              {signals.length > 0 ? (
                <ul className="signals">
                  {signals.map((s, i) => (
                    <li key={i}>
                      <span className={`sev ${s.severity}`}>{s.severity}</span>
                      {s.signal}
                      {s.location ? <span style={{ color: 'var(--muted)' }}> ({s.location})</span> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Editing ka koi nishaan nahi dikha. Yaad rakho: achhe fake mein nishaan nahi hote, isliye bank SMS se milaana zaroori hai.</p>
              )}
            </section>

            <section className="section" aria-labelledby="bank">
              <h2 id="bank">Bank SMS se milaan</h2>
              {rec ? (
                <div className={`match-box ${rec.matched ? 'good' : 'bad'}`}>
                  <strong>{rec.matched ? 'Bank mein payment mil gaya.' : 'Bank mein ye payment nahi mila.'}</strong>
                  <ul>
                    {rec.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                  <p style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--muted)' }}>
                    {rec.found?.length || 0} message padhe ({rec.method === 'gemini' ? 'Gemini se' : 'rules se'}),{' '}
                    {indianDateTime(rec.at)}
                  </p>
                </div>
              ) : (
                <p>Screenshot kabhi pakka proof nahi hota. Apne bank ya UPI app ka credit SMS paste karo, PayProof UTR aur amount milayega.</p>
              )}
              <ReconcileForm checkId={check.id} sampleKey={sampleKey} again={Boolean(rec)} />
            </section>

            <div className="meta">
              <span>Check kiya: {indianDateTime(check.createdAt)}</span>
              {check.expectedAmount !== null && <span>Bill: {rupees(check.expectedAmount)}</span>}
              {sampleLabel(check.source) && <span>{sampleLabel(check.source)}</span>}
              {check.model && <span>Model: {check.model}</span>}
              <Link href="/dashboard">Naya check karo</Link>
              <DeleteCheckButton checkId={check.id} />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
