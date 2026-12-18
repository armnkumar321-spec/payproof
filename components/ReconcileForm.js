'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

// Made-up bank messages for the made-up sample shop.
const SAMPLE_SMS = {
  genuine: 'Rs.1250.00 credited to A/c XX4821 on 18-12-26 by UPI Ref No 634512789012 from ROHIT VERMA. Avl Bal Rs.18,430.55 - DemoBank',
  edited: 'Rs.1250.00 credited to A/c XX4821 on 18-12-26 by UPI Ref No 634512789012 from ROHIT VERMA. Avl Bal Rs.18,430.55 - DemoBank',
  fake: 'Rs.200.00 credited to A/c XX4821 on 18-12-26 by UPI Ref No 698812340021 from PRIYA S. Avl Bal Rs.18,630.55 - DemoBank\nRs.1250.00 credited to A/c XX4821 on 18-12-26 by UPI Ref No 634512789012 from ROHIT VERMA. Avl Bal Rs.18,430.55 - DemoBank',
};

export default function ReconcileForm({ checkId, sampleKey, again }) {
  const router = useRouter();
  const [sms, setSms] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/checks/${checkId}/reconcile`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sms }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Milaan nahi ho paaya. Phir try karo.');
      setSms('');
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="reconcile" onSubmit={submit}>
      <div className="field">
        <label htmlFor="sms">{again ? 'Doosre SMS se phir milao' : 'Bank ka credit SMS yahan paste karo'}</label>
        <textarea
          id="sms"
          value={sms}
          onChange={(e) => setSms(e.target.value)}
          placeholder="Rs.1250.00 credited to A/c XX4821 on 18-12-26 by UPI Ref No 634512789012…"
        />
        <span className="hint">Ek ya zyada SMS chalenge. Sirf amount, UTR aur date save hote hain, poora SMS nahi.</span>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="submit-row" style={{ marginTop: 0 }}>
        <button className="btn" type="submit" disabled={busy || sms.trim().length < 10}>
          {busy ? 'Milaan ho raha hai…' : 'Bank SMS se milao'}
        </button>
        {sampleKey && SAMPLE_SMS[sampleKey] && (
          <button type="button" className="btn ghost small" onClick={() => setSms(SAMPLE_SMS[sampleKey])}>
            Sample SMS bharo
          </button>
        )}
      </div>
    </form>
  );
}
