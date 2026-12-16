import { requireAccountEmail } from '@/lib/auth/account-email';
import { ForgotPasswordForm } from '@/components/auth/LiveAccountForms';

export default function ForgotPasswordPage() {
  requireAccountEmail();
  return <ForgotPasswordForm />;
}
