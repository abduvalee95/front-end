'use client';

import { Server, AlertTriangle, Zap, Activity } from 'lucide-react';
import { useTranslations } from '@/i18n/index';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { FormField } from '@/components/ui/form';
import { SectionHeader, ToggleRow, SaveButton } from './SharedComponents';

interface PlatformSectionProps {
  platformName: string;
  setPlatformName: (v: string) => void;
  supportEmail: string;
  setSupportEmail: (v: string) => void;
  maintenanceMode: boolean;
  setMaintenanceMode: (v: boolean) => void;
  selfRegistration: boolean;
  setSelfRegistration: (v: boolean) => void;
  trialPeriod: string;
  setTrialPeriod: (v: string) => void;
  maxOrgs: string;
  setMaxOrgs: (v: string) => void;
  savingSection: string | null;
  handleSave: (section: string) => void;
  systemMetrics: { label: string; value: string }[];
}

export function PlatformSection({
  platformName, setPlatformName,
  supportEmail, setSupportEmail,
  maintenanceMode, setMaintenanceMode,
  selfRegistration, setSelfRegistration,
  trialPeriod, setTrialPeriod,
  maxOrgs, setMaxOrgs,
  savingSection, handleSave,
  systemMetrics
}: PlatformSectionProps) {
  const t = useTranslations('admin');
  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <SectionHeader icon={<Server className="size-4" />} title={t('settings.nav_platform')} desc={t('settings.platform_header_desc')} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader className="border-b border-border/60 bg-muted/40 pb-4">
            <CardTitle className="text-h3">{t('settings.core_config')}</CardTitle>
            <CardDescription>{t('settings.core_config_desc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('settings.platform_name')} htmlFor="platform-name">
                <Input id="platform-name" value={platformName} onChange={(e) => setPlatformName(e.target.value)} />
              </FormField>
              <FormField label={t('settings.support_email')} htmlFor="platform-support-email">
                <Input id="platform-support-email" type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} />
              </FormField>
              <FormField label={t('settings.trial_period')} htmlFor="platform-trial-period">
                <Input
                  id="platform-trial-period"
                  value={trialPeriod}
                  onChange={(e) => setTrialPeriod(e.target.value)}
                  type="number"
                  min="1"
                  className="tabular-nums"
                />
              </FormField>
              <FormField label={t('settings.max_orgs')} htmlFor="platform-max-orgs">
                <Input
                  id="platform-max-orgs"
                  value={maxOrgs}
                  onChange={(e) => setMaxOrgs(e.target.value)}
                  type="number"
                  min="1"
                  className="tabular-nums"
                />
              </FormField>
            </div>
            <Separator />
            <div className="space-y-2">
              <ToggleRow
                title={t('settings.maintenance_mode')}
                desc={t('settings.maintenance_mode_desc')}
                checked={maintenanceMode}
                onCheckedChange={setMaintenanceMode}
                danger
              />
              <ToggleRow
                title={t('settings.self_registration')}
                desc={t('settings.self_registration_desc')}
                checked={selfRegistration}
                onCheckedChange={setSelfRegistration}
              />
            </div>
          </CardContent>
          <CardFooter className="flex items-center justify-between gap-4 border-t border-border/60 bg-muted/40 p-4">
            {maintenanceMode ? (
              <Alert className="flex-1 rounded-control border-warning/30 bg-warning-muted px-3 py-2">
                <AlertTriangle className="size-3.5 text-warning-emphasis" />
                <AlertDescription className="text-caption text-warning-emphasis">{t('settings.maintenance_warning')}</AlertDescription>
              </Alert>
            ) : (
              <div />
            )}
            <SaveButton isSaving={savingSection === 'platform'} onClick={() => handleSave('platform')} label={t('settings.save_changes')} />
          </CardFooter>
        </Card>

        <div className="space-y-4">
          <Card className="relative overflow-hidden bg-primary text-primary-foreground">
            <CardHeader className="relative pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-control bg-primary-muted">
                  <Activity className="size-4 text-primary-emphasis" />
                </div>
                <CardTitle className="text-body text-primary-foreground">{t('settings.system_health')}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="relative space-y-2.5">
              {systemMetrics.map((m) => (
                <div key={m.label} className="flex items-center justify-between text-caption">
                  <span className="text-primary-foreground/70">{m.label}</span>
                  <span className="text-primary-foreground tabular-nums">{m.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {maintenanceMode ? (
            <Alert className="border-warning/30 bg-warning-muted">
              <AlertTriangle className="size-4 text-warning-emphasis" />
              <AlertTitle className="text-h4 text-warning-emphasis">{t('settings.maintenance_active')}</AlertTitle>
              <AlertDescription className="text-caption text-warning-emphasis">{t('settings.maintenance_active_desc')}</AlertDescription>
            </Alert>
          ) : (
            <Alert className="border-success/30 bg-success-muted">
              <Zap className="size-4 text-success-emphasis" />
              <AlertTitle className="text-h4 text-success-emphasis">{t('settings.platform_live')}</AlertTitle>
              <AlertDescription className="text-caption text-success-emphasis">{t('settings.platform_live_desc')}</AlertDescription>
            </Alert>
          )}
        </div>
      </div>
    </div>
  );
}
