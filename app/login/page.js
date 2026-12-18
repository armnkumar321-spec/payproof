import Link from 'next/link';
import AuthForm from '@/components/AuthForm';
import Logo from '@/components/Logo';

export const metadata = { title: 'Login' };

export default function LoginPage() {
  return (
    <>
      <header className="site-header">
        <Link href="/" className="brand">
          <Logo /> PayProof
        </Link>
      </header>
      <main className="page">
        <section className="auth">
          <h1>Login karo</h1>
          <p className="sub">Apni dukaan ke checks aur history dekhne ke liye.</p>
          <AuthForm mode="login" />
        </section>
      </main>
    </>
  );
}
