'use client';

export default function ErrorPage({ reset }) {
  return (
    <main className="page">
      <section className="auth">
        <h1>Kuch gadbad ho gayi</h1>
        <p className="sub">
          Server ne page nahi banaya. Agar app abhi deploy hua hai, toh <a href="/api/health">/api/health</a> kholo: wahan dikhega ki database
          aur Gemini key jude hain ya nahi.
        </p>
        <p style={{ marginTop: '1.5rem' }}>
          <button className="btn" type="button" onClick={() => reset()}>
            Phir try karo
          </button>
        </p>
      </section>
    </main>
  );
}
