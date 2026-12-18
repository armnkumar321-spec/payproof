'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

// Two clicks instead of a browser confirm box.
export default function DeleteCheckButton({ checkId }) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!armed) {
      setArmed(true);
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/checks/${checkId}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/history');
      router.refresh();
    } else {
      setBusy(false);
      setArmed(false);
    }
  }

  return (
    <button type="button" className="btn danger small" onClick={remove} disabled={busy} onBlur={() => setArmed(false)}>
      {busy ? 'Delete ho raha hai…' : armed ? 'Pakka? Phir se click karo' : 'Ye check delete karo'}
    </button>
  );
}
