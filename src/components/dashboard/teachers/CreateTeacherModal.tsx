'use client';

import { subjectsToCreate, teacherPhoneRules, trimTeacherText } from './teacher-form';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2, GraduationCap, UserCircle2, Wallet } from 'lucide-react';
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
import { useCreateTeacher } from '@/hooks/useTeachers';
import { useSubjects, useCreateSubject } from '@/hooks/useSubjects';
import { SubjectCombobox } from './SubjectCombobox';
import { type SalaryType } from '@/types/teacher';
import { useTranslations } from '@/i18n/index';

interface CreateTeacherModalProps {
  open: boolean;
  onClose: () => void;
}

type FormValues = {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  hourly_rate?: number;
  qualifications?: string;
};

export function CreateTeacherModal({ open, onClose }: CreateTeacherModalProps) {
  const createTeacher = useCreateTeacher();
  const createSubject = useCreateSubject();
  const { data: orgSubjects } = useSubjects(open);
  const t = useTranslations('teachers');
  const tCommon = useTranslations('common');
  const tAuth = useTranslations('auth');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [subjectError, setSubjectError] = useState('');
  const [salaryType, setSalaryType] = useState<SalaryType>('FIXED');
  const [fixedSalary, setFixedSalary] = useState<number | undefined>(undefined);
  const [percentRate, setPercentRate] = useState<number | undefined>(undefined);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      full_name: '',
      email: '',
      phone: '',
      password: '',
      hourly_rate: undefined,
      qualifications: '',
    },
  });

  const busy = isSubmitting || createTeacher.isPending;
  const onSubmit = async (values: FormValues) => {
    if (busy) return;
    if (selectedSubjects.length === 0) {
      setSubjectError(t('subject_required'));
      return;
    }

    const newSubjects = subjectsToCreate(selectedSubjects, orgSubjects);
    if (!newSubjects) {
      setSubjectError(t('subjects_unavailable'));
      return;
    }
    try {
      for (const name of newSubjects) {
        await createSubject.mutateAsync({ name });
      }
    } catch {
      setSubjectError(tCommon('error'));
      return;
    }

    createTeacher.mutate({
      full_name: values.full_name,
      email: values.email,
      phone: values.phone,
      password: values.password,
      subjects: selectedSubjects,
      hourly_rate: salaryType === 'HOURLY' ? (values.hourly_rate ? Number(values.hourly_rate) : undefined) : undefined,
      salary_type: salaryType,
      fixed_salary: salaryType === 'FIXED' ? fixedSalary : undefined,
      percent_rate: salaryType === 'GROUP_PERCENT' ? percentRate : undefined,
      qualifications: trimTeacherText(values.qualifications) || undefined,
    }, {
      onSuccess: closeForm,
    });
  };

  function closeForm() {
    reset();
    setSelectedSubjects([]);
    setSubjectError('');
    setSalaryType('FIXED');
    setFixedSalary(undefined);
    setPercentRate(undefined);
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && closeForm()}>
      <DialogContent className="sm:max-w-xl">
        <FormModalHeader
          icon={<GraduationCap />}
          title={t('add_teacher')}
          description={t('add_teacher_desc')}
        />

        <form id="create-teacher-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <FormSection title={t('account_info')} icon={<UserCircle2 />}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('full_name')} required error={errors.full_name?.message}>
                <Input
                  {...register('full_name', { setValueAs: trimTeacherText, required: tCommon('required') })}
                  placeholder={t('name_placeholder')}
                  aria-invalid={!!errors.full_name}
                />
              </FormField>
              <FormField label={tCommon('email')} required error={errors.email?.message}>
                <Input
                  type="email"
                  {...register('email', { setValueAs: trimTeacherText, required: tCommon('required') })}
                  placeholder={t('email_placeholder')}
                  aria-invalid={!!errors.email}
                />
              </FormField>
              <FormField label={t('phone')} required error={errors.phone?.message}>
                <Input
                  type="tel"
                  {...register('phone', teacherPhoneRules(t('phone_required'), t('phone_format')))}
                  placeholder="+996XXXXXXXXX"
                  aria-invalid={!!errors.phone}
                />
              </FormField>
              <FormField label={tAuth('password')} required error={errors.password?.message}>
                <Input
                  type="password"
                  {...register('password', { required: tCommon('required'), minLength: { value: 6, message: tCommon('min_6_chars') } })}
                  placeholder="••••••••"
                  aria-invalid={!!errors.password}
                />
              </FormField>
            </div>
          </FormSection>

          <Separator />

          <FormSection title={t('professional_info')} icon={<GraduationCap />}>
            <FormField label={tCommon('subjects')} required error={subjectError}>
              <SubjectCombobox
                value={selectedSubjects}
                onChange={(next) => { setSelectedSubjects(next); setSubjectError(''); }}
                invalid={!!subjectError}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('salary_type_label')} htmlFor="teacher-salary-type">
                <Select
                  value={salaryType}
                  onValueChange={(v) => setSalaryType(v as SalaryType)}
                  items={{
                    FIXED: t('salary_fixed'),
                    HOURLY: t('salary_hourly'),
                    GROUP_PERCENT: t('salary_group_percent'),
                  }}
                >
                  <SelectTrigger id="teacher-salary-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FIXED">{t('salary_fixed')}</SelectItem>
                    <SelectItem value="HOURLY">{t('salary_hourly')}</SelectItem>
                    <SelectItem value="GROUP_PERCENT">{t('salary_group_percent')}</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              {salaryType === 'FIXED' && (
                <FormField label={t('fixed_salary_label')} icon={<Wallet />}>
                  <Input
                    type="number"
                    value={fixedSalary ?? ''}
                    onChange={(e) => setFixedSalary(e.target.value ? Number(e.target.value) : undefined)}
                    placeholder="300"
                    className="tabular-nums"
                  />
                </FormField>
              )}
              {salaryType === 'HOURLY' && (
                <FormField label={t('hourly_rate_label')} error={errors.hourly_rate?.message} icon={<Wallet />}>
                  <Input
                    type="number"
                    {...register('hourly_rate')}
                    placeholder="500"
                    step="1"
                    className="tabular-nums"
                    aria-invalid={!!errors.hourly_rate}
                  />
                </FormField>
              )}
              {salaryType === 'GROUP_PERCENT' && (
                <FormField label={t('percent_rate_label')} icon={<Wallet />}>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={percentRate ?? ''}
                    onChange={(e) => setPercentRate(e.target.value ? Number(e.target.value) : undefined)}
                    placeholder="30"
                    className="tabular-nums"
                  />
                </FormField>
              )}
            </div>
            <FormField label={t('qualifications')} error={errors.qualifications?.message}>
              <Input
                {...register('qualifications')}
                placeholder={t('qualifications_placeholder')}
              />
            </FormField>
          </FormSection>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={closeForm} disabled={busy}>
            {tCommon('cancel')}
          </Button>
          <Button type="submit" form="create-teacher-form" disabled={busy}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            {t('add_teacher')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
