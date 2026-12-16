import { testRegistrationEnabled } from '@/lib/auth/backend-preview';
import { accountEmailEnabled, requireAccountEmail } from '@/lib/auth/account-email';
import { TestCenterRegistration } from '@/components/auth/TestCenterRegistration';
import { RegisterForm } from '@/components/auth/LiveAccountForms';

export default function RegisterPage() {
  if (testRegistrationEnabled()) return <TestCenterRegistration emailEnabled={accountEmailEnabled()} />;
  requireAccountEmail();
  return <RegisterForm />;
}
