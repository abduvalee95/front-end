import { redirect } from 'next/navigation';
import { accountEmailEnabled } from '@/lib/auth/account-email';

export default function InvitationsLayout({ children }: { children: React.ReactNode }) {
  if (!accountEmailEnabled()) redirect('/dashboard');
  return children;
}
