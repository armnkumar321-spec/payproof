import Link from 'next/link';
import AuthForm from '@/components/AuthForm';
import Logo from '@/components/Logo';

export const metadata = { title: 'Account banao' };

export default function SignupPage() {
  return (
    <>
      <header className="site-header">
        <Link href="/" className="brand">
          <Logo /> PayProof
        </Link>
      </header>
      <main className="page">
        <section className="auth">
          <h1>Dukaan ka account banao</h1>
          <p className="sub">Free hai. Tumhara UPI ID isliye chahiye taaki hum check kar sakein ki paisa tumhare paas hi aaya.</p>
          <AuthForm mode="signup" />
        </section>
      </main>
    </>
  );
}
