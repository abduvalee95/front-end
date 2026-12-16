import { requireAccountEmail } from '@/lib/auth/account-email';
import { RegisterForm } from '@/components/auth/LiveAccountForms';

export default function RegisterPage() {
  requireAccountEmail();
  return <RegisterForm />;
}
