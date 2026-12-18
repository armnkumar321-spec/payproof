import Link from 'next/link';
import { cookies } from 'next/headers';
import Logo from '@/components/Logo';
import Stamp from '@/components/Stamp';
import { COOKIE } from '@/lib/auth';

export default async function Home() {
  const loggedIn = Boolean((await cookies()).get(COOKIE));

  return (
    <>
      <header className="site-header">
        <Link href="/" className="brand">
          <Logo /> PayProof
        </Link>
        <nav className="nav" aria-label="Main">
          {loggedIn ? (
            <Link href="/dashboard">Dashboard kholo</Link>
          ) : (
            <>
              <Link href="/login">Login</Link>
              <Link href="/signup">Account banao</Link>
            </>
          )}
        </nav>
      </header>

      <main className="page">
        <section className="hero">
          <div>
            <h1>Screenshot asli hai ya edited? Saamaan dene se pehle check karo.</h1>
            <p className="lede">
              PayProof customer ke UPI screenshot ko AI se padhta hai, 9 checks chalata hai, aur tumhare bank SMS se milata hai.
              &ldquo;Verified&rdquo; sirf tab, jab paisa sach mein aaya ho.
            </p>
            <div className="actions">
              <Link className="btn" href={loggedIn ? '/dashboard' : '/signup'}>
                {loggedIn ? 'Naya check karo' : 'Free account banao'}
              </Link>
              {!loggedIn && (
                <Link className="btn ghost" href="/login">
                  Login
                </Link>
              )}
            </div>
          </div>

          <div className="hero-receipt" aria-label="Example: an edited payment screenshot marked likely fake">
            <div className="receipt">
              <p className="r-title">DemoPay · Payment successful</p>
              <p className="r-amount">₹12,500.00</p>
              <dl>
                <dt>UTR</dt>
                <dd>634512789012</dd>
                <dt>Paid to</dt>
                <dd>sharmastore@okdemo</dd>
                <dt>Time</dt>
                <dd>18 Dec, 10:42 am</dd>
              </dl>
              <p className="r-foot">Bank SMS: ₹1,250 credited, same UTR</p>
              <Stamp verdict="likely_fake" />
            </div>
          </div>
        </section>

        <section className="steps" aria-labelledby="how">
          <h2 id="how">Ye faisla kaise karta hai</h2>
          <div className="step">
            <span className="num">1</span>
            <h3>Padhna</h3>
            <p>Gemini vision screenshot se amount, UTR, time aur UPI ID nikaalta hai, aur font ya background mein editing ke nishaan dhoondhta hai.</p>
          </div>
          <div className="step">
            <span className="num">2</span>
            <h3>Jaanchna</h3>
            <p>9 rules chalte hain: UTR 12 digit ka hai, paisa tumhare UPI ID pe gaya, amount bill se mila, phone ki ghadi payment ke baad ki hai, aur UTR pehle use nahi hua.</p>
          </div>
          <div className="step">
            <span className="num">3</span>
            <h3>Milana</h3>
            <p>Apne bank ka credit SMS paste karo. Same UTR aur amount mila, tabhi stamp lagta hai: VERIFIED.</p>
          </div>
        </section>

        <section className="principle">
          <blockquote>Screenshot sirf ek daawa hai. Proof wahi hai jo tumhare bank mein aaya.</blockquote>
          <p>
            Fake payment apps aur editing tools se bane screenshots bilkul asli jaise dikhte hain. Isliye PayProof mein AI sirf padhta aur
            shaq batata hai. Aakhri faisla tumhare bank ka SMS karta hai.
          </p>
        </section>

        <section className="inspired" aria-labelledby="inspired">
          <h2 id="inspired">Veridox se inspired</h2>
          <div>
            <p>
              Veridox, Manchester (UK) ki startup, ne 1 December 2026 ko $6.5M ka seed round raise kiya. Woh insurance claims mein AI se
              banayi ya badli gayi photos aur documents pakadti hai.
            </p>
            <p>
              PayProof wahi forensic soch India ke kirana counter tak laata hai, jahan nakli cheez ek UPI screenshot hoti hai.{' '}
              <a href="https://github.com/armnkumar321-spec/payproof">Code aur research GitHub pe hai.</a>
            </p>
          </div>
        </section>

        <footer className="footer">
          <p>Aman Kumar ne banaya, AI-Powered Startup Replication Challenge ke liye.</p>
          <p>
            <a href="https://amankr.online">amankr.online</a>
          </p>
        </footer>
      </main>
    </>
  );
}
