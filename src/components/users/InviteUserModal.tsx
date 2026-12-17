'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyRound, Loader2, User } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FormField, FormModalHeader } from '@/components/ui/form';

import { useInviteUser } from '@/hooks/useUsers';
import type { InviteUserDto } from '@/types/user';
import { useTranslations } from '@/i18n/index';

interface InviteUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type FormValues = InviteUserDto;

export function InviteUserModal({ open, onOpenChange }: InviteUserModalProps) {
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const inviteUser = useInviteUser();
  const t = useTranslations('users');
  const tCommon = useTranslations('common');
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
      role: 'STUDENT',
    },
  });

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(() => {
      reset();
      setTempPassword(null);
    }, 200);
  };

  const onSubmit = (values: FormValues) => {
    inviteUser.mutate(values, {
      onSuccess: (data) => {
        if (data.temporaryPassword) {
          setTempPassword(data.temporaryPassword);
        } else {
          handleClose();
        }
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <FormModalHeader
          icon={<User />}
          title={t('invite_user')}
          description={t('invite_user_desc')}
        />

        {tempPassword ? (
          <div className="space-y-4 py-1">
            <div className="space-y-3 rounded-card border border-success/25 bg-success-muted p-5 text-center">
              <KeyRound aria-hidden="true" className="mx-auto size-8 text-success-emphasis" />
              <div className="space-y-1">
                <p className="text-h4 text-success-emphasis">{t('invited_success')}</p>
                <p className="text-body-sm text-success-emphasis">{t('temp_password_desc')}</p>
              </div>
              <div className="rounded-control border border-success/25 bg-card px-3 py-2.5 text-h3 tracking-wider text-foreground tabular-nums select-all">
                {tempPassword}
              </div>
            </div>
            <Button className="w-full" onClick={handleClose}>
              {tCommon('done')}
            </Button>
          </div>
        ) : (
          <form id="invite-user-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={tSettings('full_name')} required error={errors.full_name?.message}>
                <Input
                  {...register('full_name', { required: t('full_name_required'), minLength: { value: 2, message: t('min_2_chars') } })}
                  placeholder="e.g. John Doe"
                  aria-invalid={!!errors.full_name}
                />
              </FormField>
              <FormField label={tSettings('email')} required error={errors.email?.message}>
                <Input
                  type="email"
                  {...register('email', {
                    required: t('email_required'),
                    pattern: { value: /^\S+@\S+\.\S+$/, message: t('email_invalid') },
                  })}
                  placeholder="user@example.com"
                  aria-invalid={!!errors.email}
                />
              </FormField>
              <FormField label={tSettings('phone')} required error={errors.phone?.message}>
                <Input
                  type="tel"
                  {...register('phone', {
                    required: t('phone_required'),
                    pattern: { value: /^\+996\d{9}$/, message: t('phone_format') },
                  })}
                  placeholder="+996XXXXXXXXX"
                  aria-invalid={!!errors.phone}
                />
              </FormField>
              <FormField label={t('title_optional')}>
                <Input
                  {...register('title')}
                  placeholder="Senior English Teacher"
                />
              </FormField>
            </div>

            <Separator />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={tCommon('role')} htmlFor="invite-role" required error={errors.role?.message}>
                <Controller
                  control={control}
                  name="role"
                  rules={{ required: t('role_required') }}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(value) => field.onChange(value)}
                      items={{
                        STUDENT: t('role_student'),
                        TEACHER: t('role_teacher'),
                        MANAGER: t('role_manager'),
                        ADMIN: t('role_admin'),
                      }}
                    >
                      <SelectTrigger id="invite-role" aria-invalid={!!errors.role || undefined}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="STUDENT">{t('role_student')}</SelectItem>
                        <SelectItem value="TEACHER">{t('role_teacher')}</SelectItem>
                        <SelectItem value="MANAGER">{t('role_manager')}</SelectItem>
                        <SelectItem value="ADMIN">{t('role_admin')}</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
              <FormField label={tAuth('password')} required error={errors.password?.message}>
                <Input
                  type="password"
                  {...register('password', {
                    required: t('password_required'),
                    minLength: { value: 6, message: t('min_6_chars') },
                  })}
                  placeholder="••••••"
                  aria-invalid={!!errors.password}
                />
              </FormField>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose} disabled={inviteUser.isPending}>
                {tCommon('cancel')}
              </Button>
              <Button type="submit" disabled={inviteUser.isPending}>
                {inviteUser.isPending && <Loader2 className="size-4 animate-spin" />}
                {t('send_invitation')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
