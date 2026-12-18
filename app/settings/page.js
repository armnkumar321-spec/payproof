import AppHeader from '@/components/AppHeader';
import SettingsForm from '@/components/SettingsForm';
import { requireUser } from '@/lib/auth';

export const metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const user = await requireUser();
  return (
    <>
      <AppHeader user={user} current="/settings" />
      <main className="page">
        <div className="app-title">
          <h1>Settings</h1>
          <p>
            Logged in as <span className="mono">{user.email}</span>
          </p>
        </div>
        <SettingsForm user={user} />
      </main>
    </>
  );
}
