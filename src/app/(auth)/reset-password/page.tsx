import { requireAccountEmail } from '@/lib/auth/account-email';
import { ResetPasswordForm } from '@/components/auth/LiveAccountForms';

export default function ResetPasswordPage() {
  requireAccountEmail();
  return <ResetPasswordForm />;
}
