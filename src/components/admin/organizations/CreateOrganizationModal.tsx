'use client';

import { Controller, useForm } from 'react-hook-form';
import { Loader2, Building2, UserCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FormField, FormModalHeader, FormSection } from '@/components/ui/form';
import { useCreateOrganization } from '@/hooks/useOrganizations';
import type { CreateOrganizationPayload, UserRole } from '@/types/platform';
import { useTranslations } from '@/i18n/index';

interface CreateOrganizationModalProps {
  open: boolean;
  onClose: () => void;
}

type FormValues = {
  Org_name: string;
  Org_email: string;
  adminName: string;
  adminEmail: string;
  phone: string;
  password: string;
  adminRole: UserRole;
};

export function CreateOrganizationModal({ open, onClose }: CreateOrganizationModalProps) {
  const createOrg = useCreateOrganization();
  const t = useTranslations('common');
  const tSettings = useTranslations('settings');
  const tAuth = useTranslations('auth');
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      Org_name: '',
      Org_email: '',
      adminName: '',
      adminEmail: '',
      phone: '',
      password: '',
      adminRole: 'ADMIN',
    },
  });

  const onSubmit = (values: FormValues) => {
    const payload: CreateOrganizationPayload = { ...values, Org_status: 'ACTIVE' };
    createOrg.mutate(payload, {
      onSuccess: () => { reset(); onClose(); },
    });
  };

  const handleOpenChange = (v: boolean) => {
    if (!v) { reset(); onClose(); }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[540px]">
        <FormModalHeader
          icon={<Building2 />}
          title={t('create_organization')}
          description={t('create_organization_desc')}
        />

        <form id="create-org-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <FormSection title={tSettings('organization')} icon={<Building2 />}>
            <FormField label={tSettings('organization_name')} htmlFor="org-name" required error={errors.Org_name?.message}>
              <Input
                id="org-name"
                {...register('Org_name', { required: t('required') })}
                placeholder="e.g. Tech Academy"
                aria-invalid={!!errors.Org_name || undefined}
              />
            </FormField>
            <FormField label={tSettings('business_email')} htmlFor="org-email" required error={errors.Org_email?.message}>
              <Input
                id="org-email"
                type="email"
                {...register('Org_email', { required: t('required') })}
                placeholder="info@company.com"
                aria-invalid={!!errors.Org_email || undefined}
              />
            </FormField>
            <FormField label={t('phone')} htmlFor="org-phone" error={errors.phone?.message}>
              <Input
                id="org-phone"
                type="tel"
                {...register('phone', { required: t('required') })}
                placeholder="+996901234567"
                aria-invalid={!!errors.phone || undefined}
              />
            </FormField>
          </FormSection>

          <Separator />

          <FormSection title={t('admin_account')} icon={<UserCircle2 />}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={tSettings('full_name')} htmlFor="org-admin-name" error={errors.adminName?.message}>
                <Input
                  id="org-admin-name"
                  {...register('adminName', { required: t('required') })}
                  placeholder="First Last"
                  aria-invalid={!!errors.adminName || undefined}
                />
              </FormField>
              <FormField label={t('admin_email')} htmlFor="org-admin-email" error={errors.adminEmail?.message}>
                <Input
                  id="org-admin-email"
                  type="email"
                  {...register('adminEmail', { required: t('required') })}
                  placeholder="admin@company.com"
                  aria-invalid={!!errors.adminEmail || undefined}
                />
              </FormField>
              <FormField label={tAuth('password')} htmlFor="org-password" error={errors.password?.message}>
                <Input
                  id="org-password"
                  type="password"
                  {...register('password', { required: t('required'), minLength: { value: 6, message: t('min_6_chars') } })}
                  placeholder="••••••"
                  aria-invalid={!!errors.password || undefined}
                />
              </FormField>
              <FormField label={t('role')} htmlFor="org-role">
                <Controller
                  control={control}
                  name="adminRole"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(value) => field.onChange(value)}
                      disabled={createOrg.isPending}
                    >
                      <SelectTrigger id="org-role" onBlur={field.onBlur}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ADMIN">ADMIN</SelectItem>
                        <SelectItem value="MANAGER">MANAGER</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </div>
          </FormSection>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={createOrg.isPending}>
            {t('cancel')}
          </Button>
          <Button type="submit" form="create-org-form" disabled={createOrg.isPending}>
            {createOrg.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            {t('create_organization')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
