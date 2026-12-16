import { requireAccountEmail } from '@/lib/auth/account-email';
import { VerifyEmailForm } from '@/components/auth/LiveAccountForms';

export default function VerifyEmailPage() {
  requireAccountEmail();
  return <VerifyEmailForm />;
}
