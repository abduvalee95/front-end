import 'server-only';

import { redirect } from 'next/navigation';

export function accountEmailEnabled() {
  return process.env.ACCOUNT_EMAIL_ENABLED !== 'false';
}

export function requireAccountEmail() {
  if (!accountEmailEnabled()) redirect('/login');
}
