'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function SettingsForm({ user }) {
  const router = useRouter();
  const [shopName, setShopName] = useState(user.shop_name || '');
  const [upiId, setUpiId] = useState(user.upi_id || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ shopName, upiId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Save nahi hua.');
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="settings" onSubmit={submit}>
      <div className="field">
        <label htmlFor="shopName">Dukaan ka naam</label>
        <input id="shopName" type="text" value={shopName} onChange={(e) => setShopName(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="upiId">UPI ID jis pe paisa aata hai</label>
        <input id="upiId" type="text" className="mono" value={upiId} onChange={(e) => setUpiId(e.target.value)} autoCapitalize="none" spellCheck={false} />
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {saved && <p className="ok-note">Save ho gaya.</p>}
      <div>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Save ho raha hai…' : 'Save karo'}
        </button>
      </div>
    </form>
  );
}
