'use client';

import { useForm } from 'react-hook-form';
import { useEffect } from 'react';
import { Loader2, Building2, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { FormField, FormSection } from '@/components/ui/form';
import { useUpdateOrganization } from '@/hooks/useOrganizations';
import type { PlatformOrganization, UpdateOrganizationPayload } from '@/types/platform';
import { useTranslations } from '@/i18n/index';

interface EditOrganizationModalProps {
  org: PlatformOrganization | null;
  onClose: () => void;
}

type FormValues = {
  name: string;
  email: string;
  phone: string;
  telegram_chat_id: string;
  whatsapp_target: string;
};

export function EditOrganizationModal({ org, onClose }: EditOrganizationModalProps) {
  const updateOrg = useUpdateOrganization();
  const t = useTranslations('common');
  const tSettings = useTranslations('settings');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>();

  useEffect(() => {
    if (org) {
      reset({
        name: org.name,
        email: org.email,
        phone: org.phone ?? '',
        telegram_chat_id: '',
        whatsapp_target: '',
      });
    }
  }, [org, reset]);

  const onSubmit = (values: FormValues) => {
    if (!org) return;
    const payload: UpdateOrganizationPayload = {
      name: values.name || undefined,
      email: values.email || undefined,
      phone: values.phone || undefined,
      telegram_chat_id: values.telegram_chat_id || undefined,
      whatsapp_target: values.whatsapp_target || undefined,
    };
    updateOrg.mutate({ id: org.id, payload }, { onSuccess: onClose });
  };

  return (
    <Sheet open={!!org} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col gap-0 p-0">
        <SheetHeader className="border-b border-border px-6 py-5 pr-12">
          <div className="flex items-center gap-3">
            {org && (
              <Avatar className="size-10 shrink-0">
                <AvatarFallback className="edu-gradient-avatar font-semibold">
                  {org.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            )}
            <div className="min-w-0">
              <SheetTitle className="truncate">{org?.name ?? t('edit_organization')}</SheetTitle>
              <SheetDescription>{t('update_org_details')}</SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <form id="edit-org-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <FormSection title={t('basic_info')} icon={<Building2 />}>
              <FormField label={t('name')} htmlFor="edit-org-name" required error={errors.name?.message}>
                <Input
                  id="edit-org-name"
                  {...register('name', { required: t('required') })}
                  aria-invalid={!!errors.name || undefined}
                />
              </FormField>
              <FormField label={t('email')} htmlFor="edit-org-email" required error={errors.email?.message}>
                <Input
                  id="edit-org-email"
                  type="email"
                  {...register('email', { required: t('required') })}
                  aria-invalid={!!errors.email || undefined}
                />
              </FormField>
              <FormField label={t('phone')} htmlFor="edit-org-phone" error={errors.phone?.message}>
                <Input
                  id="edit-org-phone"
                  type="tel"
                  {...register('phone')}
                  placeholder="+996901234567"
                />
              </FormField>
            </FormSection>

            <Separator />

            <FormSection title={tSettings('integrations')} icon={<MessageSquare />}>
              <FormField label={tSettings('chat_id')} htmlFor="edit-org-chat">
                <Input id="edit-org-chat" {...register('telegram_chat_id')} placeholder="-100xxxxxxxxxx" />
              </FormField>
              <FormField label={t('whatsapp_number')} htmlFor="edit-org-whatsapp">
                <Input id="edit-org-whatsapp" {...register('whatsapp_target')} placeholder="+996901234567" />
              </FormField>
            </FormSection>
          </form>
        </div>

        <SheetFooter className="flex flex-row justify-end gap-2 border-t border-border px-6 py-4">
          <Button variant="outline" onClick={onClose} disabled={updateOrg.isPending}>
            {t('cancel')}
          </Button>
          <Button type="submit" form="edit-org-form" disabled={updateOrg.isPending}>
            {updateOrg.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            {tSettings('save_changes')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
