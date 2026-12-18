import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="page">
      <section className="auth">
        <h1>Ye page nahi mila</h1>
        <p className="sub">Shayad ye check delete ho gaya, ya link galat hai.</p>
        <p style={{ marginTop: '1.5rem' }}>
          <Link className="btn" href="/dashboard">
            Dashboard pe jao
          </Link>
        </p>
      </section>
    </main>
  );
}
