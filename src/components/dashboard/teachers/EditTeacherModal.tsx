'use client';

import { subjectsToCreate, teacherPhoneRules, trimTeacherText } from './teacher-form';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2, GraduationCap, UserCircle2, Wallet } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { FormField, FormSection } from '@/components/ui/form';
import { useUpdateTeacher } from '@/hooks/useTeachers';
import { useSubjects, useCreateSubject } from '@/hooks/useSubjects';
import { SubjectCombobox } from './SubjectCombobox';
import type { TeacherProfile, UpdateTeacherDto, SalaryType } from '@/types/teacher';
import { useTranslations } from '@/i18n/index';

interface EditTeacherModalProps {
  teacher: TeacherProfile | null;
  onClose: () => void;
}

type FormValues = {
  full_name: string;
  phone: string;
  hourly_rate?: number;
  qualifications?: string;
  bio?: string;
};

export function EditTeacherModal({ teacher, onClose }: EditTeacherModalProps) {
  if (!teacher) return null;
  return <EditTeacherForm key={teacher.id} teacher={teacher} onClose={onClose} />;
}

function EditTeacherForm({ teacher, onClose }: { teacher: TeacherProfile; onClose: () => void }) {
  const [subjectError, setSubjectError] = useState('');
  const updateTeacher = useUpdateTeacher();
  const createSubject = useCreateSubject();
  const { data: orgSubjects } = useSubjects();
  const t = useTranslations('teachers');
  const tCommon = useTranslations('common');
  const tSettings = useTranslations('settings');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(teacher.subjects ?? []);
  const [salaryType, setSalaryType] = useState<SalaryType>(teacher.salary_type ?? 'FIXED');
  const [fixedSalary, setFixedSalary] = useState<number | undefined>(teacher.fixed_salary ?? undefined);
  const [percentRate, setPercentRate] = useState<number | undefined>(teacher.percent_rate ?? undefined);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      full_name: teacher.full_name ?? '',
      phone: teacher.phone ?? '',
      hourly_rate: teacher.hourly_rate ?? undefined,
      qualifications: teacher.qualifications ?? '',
      bio: teacher.bio ?? '',
    },
  });

  const busy = isSubmitting || updateTeacher.isPending;
  const onSubmit = async (values: FormValues) => {
    if (busy) return;

    const newSubjects = subjectsToCreate(selectedSubjects, orgSubjects, teacher.subjects);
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

    const payload: UpdateTeacherDto = {
      full_name: values.full_name,
      phone: values.phone,
      subjects: selectedSubjects,
      hourly_rate: salaryType === 'HOURLY' ? (values.hourly_rate ? Number(values.hourly_rate) : undefined) : undefined,
      salary_type: salaryType,
      fixed_salary: salaryType === 'FIXED' ? fixedSalary : undefined,
      percent_rate: salaryType === 'GROUP_PERCENT' ? percentRate : undefined,
      qualifications: trimTeacherText(values.qualifications),
      bio: trimTeacherText(values.bio),
    };
    updateTeacher.mutate({ id: teacher.id, data: payload }, { onSuccess: onClose });
  };

  return (
    <Sheet open onOpenChange={(v) => !v && !busy && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-lg flex flex-col gap-0 p-0">
        <SheetHeader className="border-b border-border px-6 py-5 pr-12">
          <div className="flex items-center gap-3">
            {teacher && (
              <Avatar className="size-10 shrink-0">
                <AvatarFallback className="edu-gradient-avatar font-semibold">
                  {teacher.full_name?.charAt(0).toUpperCase() || 'T'}
                </AvatarFallback>
              </Avatar>
            )}
            <div className="min-w-0">
              <SheetTitle className="truncate">{teacher?.full_name ?? t('edit_teacher')}</SheetTitle>
              <SheetDescription>{t('edit_teacher_desc')}</SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <form id="edit-teacher-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <FormSection title={tCommon('basic_info')} icon={<UserCircle2 />}>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label={t('full_name')} required error={errors.full_name?.message}>
                  <Input
                    {...register('full_name', { setValueAs: trimTeacherText, required: tCommon('required') })}
                    aria-invalid={!!errors.full_name}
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
              </div>
            </FormSection>

            <Separator />

            <FormSection title={t('professional')} icon={<GraduationCap />}>
              <FormField label={tCommon('subjects')} error={subjectError}>
                <SubjectCombobox
                  value={selectedSubjects}
                  onChange={(next) => { setSelectedSubjects(next); setSubjectError(''); }}
                  invalid={!!subjectError}
                />
              </FormField>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label={t('salary_type_label')} htmlFor="edit-teacher-salary-type">
                  <Select
                    value={salaryType}
                    onValueChange={(v) => setSalaryType(v as SalaryType)}
                    items={{
                      FIXED: t('salary_fixed'),
                      HOURLY: t('salary_hourly'),
                      GROUP_PERCENT: t('salary_group_percent'),
                    }}
                  >
                    <SelectTrigger id="edit-teacher-salary-type">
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
                  <FormField label={t('hourly_rate_label')} icon={<Wallet />}>
                    <Input
                      type="number"
                      step="1"
                      {...register('hourly_rate')}
                      placeholder="500"
                      className="tabular-nums"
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
              <FormField label={t('qualifications')}>
                <Input {...register('qualifications')} placeholder={t('qualifications_placeholder')} />
              </FormField>
            </FormSection>
          </form>
        </div>

        <SheetFooter className="flex flex-row justify-end gap-2 border-t border-border px-6 py-4">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tCommon('cancel')}
          </Button>
          <Button type="submit" form="edit-teacher-form" disabled={busy}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            {tSettings('save_changes')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
