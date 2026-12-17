'use client';

import { Lock, ShieldCheck, Globe, Clock, Key, History } from 'lucide-react';
import { useTranslations } from '@/i18n/index';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form';
import { toast } from 'sonner';
import { SectionHeader, ToggleRow, SaveButton, SecurityScoreCard } from './SharedComponents';

interface SecurityPolicySectionProps {
  mandatory2FA: boolean;
  setMandatory2FA: (v: boolean) => void;
  ipWhitelisting: boolean;
  setIpWhitelisting: (v: boolean) => void;
  sessionTimeout: string;
  setSessionTimeout: (v: string) => void;
  maxLoginAttempts: string;
  setMaxLoginAttempts: (v: string) => void;
  ipAllowlist: string;
  setIpAllowlist: (v: string) => void;
  savingSection: string | null;
  handleSave: (section: string) => void;
}

export function SecurityPolicySection({
  mandatory2FA, setMandatory2FA,
  ipWhitelisting, setIpWhitelisting,
  sessionTimeout, setSessionTimeout,
  maxLoginAttempts, setMaxLoginAttempts,
  ipAllowlist, setIpAllowlist,
  savingSection, handleSave
}: SecurityPolicySectionProps) {
  const t = useTranslations('admin');
  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <SectionHeader icon={<Lock className="size-4" />} title={t('settings.nav_security')} desc={t('settings.security_header_desc')} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader className="border-b border-border/60 bg-muted/40 pb-4">
            <CardTitle className="text-h3">{t('settings.global_policy')}</CardTitle>
            <CardDescription>{t('settings.global_policy_desc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-6">
            <ToggleRow
              title={t('settings.mandatory_2fa')}
              desc={t('settings.mandatory_2fa_desc')}
              checked={mandatory2FA}
              onCheckedChange={setMandatory2FA}
              icon={<ShieldCheck className="size-4" />}
            />
            <Separator />
            <ToggleRow
              title={t('settings.ip_whitelisting')}
              desc={t('settings.ip_whitelisting_desc')}
              checked={ipWhitelisting}
              onCheckedChange={setIpWhitelisting}
              icon={<Globe className="size-4" />}
            />
            {ipWhitelisting && (
              <FormField label={t('settings.allowed_ip')} htmlFor="allowed-ip" className="pt-1">
                <Textarea
                  id="allowed-ip"
                  value={ipAllowlist}
                  onChange={(e) => setIpAllowlist(e.target.value)}
                  placeholder={'192.168.1.0/24\n10.0.0.0/8'}
                  className="min-h-24 tabular-nums"
                />
              </FormField>
            )}
            <Separator />
            <div className="grid gap-4 pt-1 sm:grid-cols-2">
              <FormField label={t('settings.session_timeout')} htmlFor="session-timeout" icon={<Clock />}>
                <Input
                  id="session-timeout"
                  value={sessionTimeout}
                  onChange={(e) => setSessionTimeout(e.target.value)}
                  type="number"
                  min="1"
                  className="tabular-nums"
                />
              </FormField>
              <FormField label={t('settings.max_login_attempts')} htmlFor="max-login-attempts" icon={<Key />}>
                <Input
                  id="max-login-attempts"
                  value={maxLoginAttempts}
                  onChange={(e) => setMaxLoginAttempts(e.target.value)}
                  type="number"
                  min="1"
                  className="tabular-nums"
                />
              </FormField>
            </div>
          </CardContent>
          <CardFooter className="flex flex-wrap justify-between gap-2 border-t border-border/60 bg-muted/40 p-4">
            <Button variant="outline" onClick={() => toast.info(t('settings.security_logs_soon'))} className="gap-2">
              <History className="size-4" /> {t('settings.view_security_logs')}
            </Button>
            <SaveButton isSaving={savingSection === 'security'} onClick={() => handleSave('security')} label={t('settings.update_policy')} />
          </CardFooter>
        </Card>

        <SecurityScoreCard mandatory2FA={mandatory2FA} ipWhitelisting={ipWhitelisting} />
      </div>
    </div>
  );
}
