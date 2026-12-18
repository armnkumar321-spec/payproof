'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AuthForm({ mode }) {
  const router = useRouter();
  const signup = mode === 'signup';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const res = await fetch(signup ? '/api/auth/signup' : '/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Kuch gadbad hui. Phir try karo.');
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      {signup && (
        <div className="field">
          <label htmlFor="name">Tumhara naam</label>
          <input id="name" name="name" type="text" autoComplete="name" required />
        </div>
      )}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={6} required />
        {signup && <span className="hint">Kam se kam 6 characters.</span>}
      </div>
      {signup && (
        <>
          <div className="field">
            <label htmlFor="shopName">Dukaan ka naam</label>
            <input id="shopName" name="shopName" type="text" placeholder="Sharma General Store" required />
          </div>
          <div className="field">
            <label htmlFor="upiId">Tumhara UPI ID (jis pe paisa aata hai)</label>
            <input id="upiId" name="upiId" type="text" className="mono" placeholder="sharmastore@okaxis" autoCapitalize="none" spellCheck={false} required />
            <span className="hint">PayProof check karega ki screenshot ka paisa isi UPI ID pe gaya ya nahi.</span>
          </div>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Ruko…' : signup ? 'Account banao' : 'Login karo'}
      </button>
      <p className="switch">
        {signup ? (
          <>
            Account pehle se hai? <Link href="/login">Login karo</Link>
          </>
        ) : (
          <>
            Naye ho? <Link href="/signup">Account banao</Link>
          </>
        )}
      </p>
    </form>
  );
}
