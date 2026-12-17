'use client';

import { useRef, useState } from 'react';
import { useTranslations } from '@/i18n/index';
import { Building2, Upload, Save, Loader2, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FormField } from '@/components/ui/form';
import type { OrganizationSettings } from '@/services/organization';
import { toast } from 'sonner';

interface OrganizationTabProps {
  formData: Partial<OrganizationSettings>;
  settings: OrganizationSettings | undefined;
  handleOrgInputChange: (field: keyof OrganizationSettings, value: string) => void;
  handleSaveOrganization: () => void;
  updateSettingsPending: boolean;
  uploadLogo: { mutate: (file: File, options: { onSuccess: (res: { logo_url: string }) => void }) => void; isPending: boolean };
  setFormData: React.Dispatch<React.SetStateAction<Partial<OrganizationSettings>>>;
}

export function OrganizationTab({ 
  formData, 
  settings, 
  handleOrgInputChange, 
  handleSaveOrganization, 
  updateSettingsPending,
  uploadLogo,
  setFormData
}: OrganizationTabProps) {
  const t = useTranslations('settings');
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Copied to clipboard');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadLogo.mutate(file, {
      onSuccess: (res: { logo_url: string }) => {
        setFormData((prev) => ({ ...prev, logo_url: res.logo_url }));
      },
    });
    e.target.value = '';
  };

  return (
    <div className="space-y-6 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4">
      <Card>
        <div className="h-32 bg-gradient-to-r from-primary/20 via-primary/10 to-primary/5" />
        <CardContent className="-mt-12 px-6 pb-6">
          <div className="flex items-end gap-4">
            <div className="group relative">
              <div className="flex size-24 items-center justify-center overflow-hidden rounded-card border-4 border-card bg-card shadow-card">
                {formData.logo_url ? (
                  // next/image would need every possible logo host listed in
                  // next.config remotePatterns. This URL is whatever an
                  // organisation pasted in, so there is no host list to write —
                  // and `unoptimized` would just be a heavier <img>.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={formData.logo_url}
                    alt="Organization logo"
                    className="size-full object-cover"
                  />
                ) : (
                  <Building2 className="size-10 text-primary" />
                )}
              </div>
              <button
                onClick={() => logoInputRef.current?.click()}
                disabled={uploadLogo.isPending}
                className="absolute inset-0 flex items-center justify-center rounded-card bg-overlay/60 opacity-0 transition-opacity group-hover:opacity-100"
              >
                {uploadLogo.isPending ? (
                  <Loader2 className="size-6 animate-spin text-background" />
                ) : (
                  <Upload className="size-6 text-background" />
                )}
              </button>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={handleLogoUpload}
              />
            </div>
            <div className="pb-2">
              <h3 className="text-h2 text-foreground">{formData.name || 'Organization'}</h3>
              <Badge variant={formData.status === 'ACTIVE' ? 'default' : 'secondary'} className="mt-1">
                {formData.status}
              </Badge>
              <p className="text-caption text-muted-foreground mt-1.5">{t('click_to_upload_logo')}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle className="text-h3">{t('organization_details')}</CardTitle>
          <CardDescription>{t('organization_details_desc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label={t('organization_name')} htmlFor="org-settings-name">
              <Input
                id="org-settings-name"
                value={formData.name || ''}
                onChange={(e) => handleOrgInputChange('name', e.target.value)}
              />
            </FormField>
            <FormField label={t('business_email')} htmlFor="org-settings-email">
              <Input
                id="org-settings-email"
                type="email"
                value={formData.email || ''}
                onChange={(e) => handleOrgInputChange('email', e.target.value)}
              />
            </FormField>
            <FormField label={t('contact_phone')} htmlFor="org-settings-phone">
              <Input
                id="org-settings-phone"
                type="tel"
                value={formData.phone || ''}
                onChange={(e) => handleOrgInputChange('phone', e.target.value)}
                placeholder="+996 XX XXX XX XX"
              />
            </FormField>
            <FormField label={t('organization_id')}>
              <div className="flex gap-2">
                <div className="flex h-9 flex-1 items-center rounded-control border border-border bg-muted px-3 text-body tabular-nums text-muted-foreground">
                  {settings?.id}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleCopyToClipboard(settings?.id || '')}
                  aria-label={t('organization_id')}
                >
                  {copied ? <Check className="size-4 text-success-emphasis" /> : <Copy className="size-4" />}
                </Button>
              </div>
            </FormField>
          </div>
        </CardContent>
        <CardFooter className="justify-end border-t border-border px-6 py-4">
          <Button onClick={handleSaveOrganization} disabled={updateSettingsPending} className="gap-2">
            {updateSettingsPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {t('save_changes')}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
