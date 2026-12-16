'use client';

import { useRef, useState } from 'react';
import { useTranslations } from '@/i18n';
import { authRequest } from '@/lib/auth/account-client';
import { Button } from '@/components/ui/button';
import { AuthShell } from './AuthShell';
import { AuthHeading, PasswordField } from './AuthFields';
import { AuthLink, AuthMessage, errorTranslationKey, LiveField, normalizePhone } from './LiveAuthShared';
import { RegisterForm } from './LiveAccountForms';

export function TestCenterRegistration({ emailEnabled }: { emailEnabled: boolean }) {
  const t = useTranslations('auth_design');
  const live = useTranslations('auth_live');
  const [emailSignup, setEmailSignup] = useState(false);
  const [name, setName] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);

  if (emailEnabled && emailSignup) return <RegisterForm />;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting.current || done) return;
    const data = { name: name.trim(), full_name: fullName.trim(), phone: normalizePhone(phone), password };
    if ([data.name, data.full_name].some(value => value.length < 2 || value.length > 100)) {
      setError(live('test_center_names'));
      return;
    }
    if (!/^\+[1-9]\d{7,14}$/.test(data.phone)) {
      setError(t('invalid_phone'));
      return;
    }
    if (Array.from(password).length < 12 || new TextEncoder().encode(password).length > 72) {
      setError(live('test_center_password'));
      return;
    }
    submitting.current = true;
    setError('');
    setBusy(true);
    try {
      const result = await authRequest<{ success: boolean }>('/api/auth/accounts/register-test', {
        method: 'POST', body: JSON.stringify(data),
      });
      if (result?.success !== true) {
        setError(live('error_generic'));
        return;
      }
      setPassword('');
      setDone(true);
    } catch (failure) {
      setError(live(errorTranslationKey(failure)));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return <AuthShell>
    <AuthHeading title={live('test_center_title')} description={live(done ? 'test_center_success' : 'test_center_description')} />
    {!done && <form onSubmit={submit} className="space-y-5">
      <LiveField id="name" label={t('organization_name')} value={name} onChange={setName} minLength={2} maxLength={100} autoComplete="organization" disabled={busy} />
      <LiveField id="full_name" label={t('full_name')} value={fullName} onChange={setFullName} minLength={2} maxLength={100} autoComplete="name" disabled={busy} />
      <LiveField id="phone" label={t('phone')} type="tel" value={phone} onChange={setPhone} maxLength={32} autoComplete="tel" placeholder="+996 555 00 00 00" disabled={busy} />
      <PasswordField value={password} onChange={setPassword} newPassword disabled={busy} />
      <AuthMessage error={error} />
      <Button type="submit" disabled={busy} className="h-12 w-full text-h4">{busy ? live('loading') : live('create_action')}</Button>
      {emailEnabled && <Button type="button" variant="link" disabled={busy} onClick={() => setEmailSignup(true)}>{live('email_login')}</Button>}
    </form>}
    <p className="mt-6 text-center"><AuthLink href="/login#phone">{t('back_login')}</AuthLink></p>
  </AuthShell>;
}
