import { testRegistrationEnabled } from '@/lib/auth/backend-preview';
import { GOOGLE_AUTH_ENABLED } from '@/lib/auth/google-auth';
import { Suspense } from 'react';
import { accountEmailEnabled } from '@/lib/auth/account-email';
import { LiveLogin } from '@/components/auth/LiveLogin';
import { AuthLoading } from '@/components/auth/LiveAuthShared';

export default function LoginPage() {
  return <Suspense fallback={<AuthLoading />}><LiveLogin googleEnabled={GOOGLE_AUTH_ENABLED && (process.env.NODE_ENV !== 'development' || process.env.LOCAL_TEST_REGISTRATION !== 'true')} emailEnabled={accountEmailEnabled()} testRegistration={testRegistrationEnabled()} /></Suspense>;
}
