'use client';

import React from 'react';
import { useTranslations } from '@/i18n/index';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Save, CheckCircle2, XCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export interface SectionHeaderProps {
  icon: React.ReactNode;
  title: string;
  desc: string;
}

export function SectionHeader({ icon, title, desc }: SectionHeaderProps) {
  return (
    <div className="flex items-center gap-3 pb-1">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-control bg-primary-muted text-primary-emphasis [&_svg]:size-4">
        {icon}
      </div>
      <div>
        <h2 className="text-h3 text-foreground leading-tight">{title}</h2>
        <p className="text-caption text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}

export interface ToggleRowProps {
  title: string;
  desc: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  icon?: React.ReactNode;
  danger?: boolean;
}

export function ToggleRow({ title, desc, checked, onCheckedChange, icon, danger }: ToggleRowProps) {
  const t = useTranslations('admin');
  return (
    <div className="flex items-center justify-between gap-4 rounded-control border border-border bg-muted/40 px-4 py-3 transition-colors hover:bg-muted/60">
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-2">
          {icon && (
            <span aria-hidden="true" className={danger ? 'text-danger-emphasis' : 'text-muted-foreground'}>
              {icon}
            </span>
          )}
          <Label className={danger ? 'cursor-pointer text-danger-emphasis' : 'cursor-pointer text-foreground'}>
            {title}
          </Label>
          {danger && checked && (
            <Badge variant="danger">{t('active')}</Badge>
          )}
        </div>
        <p className="text-caption text-muted-foreground">{desc}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

export interface SaveButtonProps {
  isSaving: boolean;
  onClick: () => void;
  label: string;
}

export function SaveButton({ isSaving, onClick, label }: SaveButtonProps) {
  const t = useTranslations('admin');
  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={isSaving}
      className="shrink-0 gap-2"
    >
      {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
      {isSaving ? t('settings.saving') : label}
    </Button>
  );
}

export interface SecurityScoreCardProps {
  mandatory2FA: boolean;
  ipWhitelisting: boolean;
}

export function SecurityScoreCard({ mandatory2FA, ipWhitelisting }: SecurityScoreCardProps) {
  const t = useTranslations('admin');
  const checks = [
    { label: t('settings.mandatory_2fa'), ok: mandatory2FA },
    { label: t('settings.ip_whitelisting'), ok: ipWhitelisting },
    { label: 'JWT Auth', ok: true },
    { label: 'HTTPS Only', ok: true },
  ];
  const score = checks.filter((c) => c.ok).length;
  const pct = Math.round((score / checks.length) * 100);
  const color = pct >= 75 ? 'text-success-emphasis' : pct >= 50 ? 'text-warning-emphasis' : 'text-danger-emphasis';
  const barColor = pct >= 75 ? 'bg-success' : pct >= 50 ? 'bg-warning' : 'bg-danger';

  return (
    <Card className="h-fit">
      <CardHeader className="pb-3">
        <CardTitle className="text-h4">{t('settings.security_score')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className={`text-h1 text-center tabular-nums ${color}`}>{pct}%</div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className={`h-full rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${pct}%` }} />
        </div>
        <div className="space-y-2 pt-1">
          {checks.map((c) => (
            <div key={c.label} className="flex items-center gap-2 text-caption">
              {c.ok
                ? <CheckCircle2 className="size-3.5 shrink-0 text-success-emphasis" />
                : <XCircle className="size-3.5 shrink-0 text-muted-foreground/50" />
              }
              <span className={c.ok ? 'text-foreground' : 'text-muted-foreground'}>{c.label}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
