'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

// Fictional samples (made-up app "DemoPay", made-up shop) so anyone can try the app.
const SAMPLE_UPI = 'sharmastore@okdemo';
const SAMPLES = [
  { key: 'genuine', label: 'Asli', amount: '1250' },
  { key: 'edited', label: 'Amount edited', amount: '12500' },
  { key: 'fake', label: 'Fake app', amount: '850' },
];

const WAIT_LINES = [
  'Gemini screenshot padh raha hai…',
  'Amount, UTR aur time nikaal raha hai…',
  'Editing ke nishaan dhoondh raha hai…',
  '9 checks chala raha hai…',
];

const MAX_RAW_BYTES = 2_800_000; // keeps the request under Vercel's 4.5 MB body limit

function readAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('File padh nahi paaye.'));
    reader.readAsDataURL(blob);
  });
}

// Small, sharp screenshots are sent as they are. Big photos are resized to JPEG.
async function prepareImage(blob) {
  if (!/^image\//.test(blob.type)) throw new Error('Sirf image file chalegi (PNG, JPG ya WEBP).');
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Ye image khul nahi rahi. PNG ya JPG screenshot do.'));
      i.src = url;
    });
    const longSide = Math.max(img.naturalWidth, img.naturalHeight);
    if (/^image\/(png|jpeg|webp)$/.test(blob.type) && blob.size <= MAX_RAW_BYTES && longSide <= 2600) {
      return readAsDataUrl(blob);
    }
    const scale = Math.min(1, 1800 / longSide);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.92);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function Checker({ defaultUpi }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const [image, setImage] = useState(null);
  const [sample, setSample] = useState(null);
  const [amount, setAmount] = useState('');
  const [upi, setUpi] = useState(defaultUpi || '');
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState(0);
  const [error, setError] = useState('');

  const takeFile = useCallback(async (file, sampleKey = null) => {
    setError('');
    try {
      const dataUrl = await prepareImage(file);
      setImage(dataUrl);
      setSample(sampleKey);
      if (!sampleKey) setUpi((current) => (current === SAMPLE_UPI ? defaultUpi || '' : current));
    } catch (err) {
      setError(err.message);
    }
  }, [defaultUpi]);

  // Paste a screenshot with Ctrl+V / Cmd+V anywhere on the page.
  useEffect(() => {
    function onPaste(event) {
      const item = [...(event.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
      if (item) takeFile(item.getAsFile());
    }
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [takeFile]);

  useEffect(() => {
    if (!busy) return undefined;
    const t = setInterval(() => setLine((n) => (n + 1) % WAIT_LINES.length), 2200);
    return () => clearInterval(t);
  }, [busy]);

  async function loadSample(s) {
    setError('');
    try {
      const res = await fetch(`/samples/${s.key}.png`);
      if (!res.ok) throw new Error('Sample load nahi hua.');
      await takeFile(await res.blob(), s.key);
      setAmount(s.amount);
      setUpi(SAMPLE_UPI);
    } catch (err) {
      setError(err.message);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!image) {
      setError('Pehle screenshot daalo.');
      return;
    }
    setBusy(true);
    setLine(0);
    setError('');
    try {
      const res = await fetch('/api/checks', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ image, expectedAmount: amount, receiverUpi: upi, sample }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Check nahi ho paaya. Phir try karo.');
      router.push(`/checks/${data.check.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>Screenshot daalo</h2>

      <div
        className={`dropzone${over ? ' over' : ''}`}
        role="button"
        tabIndex={0}
        aria-label="Screenshot chuno ya yahan chhodo"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file) takeFile(file);
        }}
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="Chuna hua screenshot" />
        ) : (
          <div>
            <p className="big">Customer ka payment screenshot yahan chhodo</p>
            <p className="small">ya click karke chuno. Ctrl+V se paste bhi kar sakte ho.</p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) takeFile(file);
          e.target.value = '';
        }}
      />

      <div className="samples">
        <span>Screenshot nahi hai? Sample try karo:</span>
        {SAMPLES.map((s) => (
          <button key={s.key} type="button" className="chip-btn" aria-pressed={sample === s.key} onClick={() => loadSample(s)}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="amount">Bill kitne ka tha? (₹)</label>
          <input id="amount" type="text" inputMode="decimal" className="mono" placeholder="1250" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <span className="hint">Optional, par isse amount wala check chalta hai.</span>
        </div>
        <div className="field">
          <label htmlFor="upi">Paisa kis UPI ID pe aana chahiye?</label>
          <input id="upi" type="text" className="mono" value={upi} onChange={(e) => setUpi(e.target.value)} autoCapitalize="none" spellCheck={false} />
          {sample && <span className="hint">Sample ke liye nakli dukaan ka UPI ID bhara hai.</span>}
        </div>
      </div>

      {error && (
        <p className="error" role="alert" style={{ marginTop: '1rem' }}>
          {error}
        </p>
      )}

      <div className="submit-row">
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Check ho raha hai…' : 'Screenshot check karo'}
        </button>
        {busy && (
          <span className="working" aria-live="polite">
            {WAIT_LINES[line]}
          </span>
        )}
      </div>

      <p className="privacy-note">Screenshot save nahi hota. Sirf usse padhi gayi details (amount, UTR, time, UPI ID) tumhari history mein rehti hain.</p>
    </form>
  );
}
