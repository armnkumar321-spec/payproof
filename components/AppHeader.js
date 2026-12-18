import Link from 'next/link';
import Logo from './Logo';
import LogoutButton from './LogoutButton';

const LINKS = [
  ['/dashboard', 'Naya check'],
  ['/history', 'History'],
  ['/settings', 'Settings'],
];

export default function AppHeader({ user, current }) {
  return (
    <header className="site-header">
      <Link href="/dashboard" className="brand">
        <Logo /> PayProof
      </Link>
      <div className="shop-tag">
        <strong>{user.shop_name}</strong>
        <span className="mono">{user.upi_id}</span>
      </div>
      <nav className="nav" aria-label="Main">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={current === href ? 'page' : undefined}>
            {label}
          </Link>
        ))}
        <LogoutButton />
      </nav>
    </header>
  );
}
