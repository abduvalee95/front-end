'use client';

import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, PenLine, UserCircle2, UsersRound } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { FormField, FormModalHeader, FormSection } from '@/components/ui/form';
import { studentService } from '@/services/students';
import { queryKeys } from '@/lib/api/query-keys';
import { useAuthStore } from '@/store/auth.store';
import { getErrorMessage } from '@/lib/api/client';
import type { Student, StudentStatus } from '@/types/student';
import { useTranslations } from '@/i18n/index';

interface EditStudentModalProps {
  student: Pick<Student, 'id' | 'name' | 'phone' | 'status'> & {
    address?: string;
    parent?: string;
    parent_phone?: string;
  };
  trigger?: React.ReactElement;
}

export function EditStudentModal({ student, trigger }: EditStudentModalProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const orgId = user?.organization_id;
  const t = useTranslations('students');
  const tCommon = useTranslations('common');
  const tSettings = useTranslations('settings');

  const initialForm = {
    name: student.name || '',
    phone: student.phone || '',
    address: student.address || '',
    parent: student.parent || '',
    parent_phone: student.parent_phone || '',
    status: student.status as StudentStatus,
  };
  const [formData, setFormData] = useState(initialForm);
  const baseline = useRef(initialForm);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim()) {
      toast.error(t('fill_required'));
      return;
    }

    // Compare with the opening snapshot, not a background refetch. A list row
    // may omit contacts, so untouched fields must never be sent as blanks.
    const patch: Partial<Student> = {};
    for (const field of ['name', 'phone', 'address', 'parent', 'parent_phone'] as const) {
      if (formData[field].trim() !== baseline.current[field].trim()) {
        patch[field] = formData[field].trim();
      }
    }
    if (formData.status !== baseline.current.status) patch.status = formData.status;
    if (Object.keys(patch).length === 0) {
      setOpen(false);
      return;
    }

    try {
      setIsLoading(true);
      await studentService.updateStudent(student.id, patch);
      toast.success(t('updated_success'));
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: queryKeys.students.all(orgId) });
    } catch (error: unknown) {
      toast.error(getErrorMessage(error) || t('failed_update'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      if (isLoading) return;
      if (nextOpen) {
        baseline.current = initialForm;
        setFormData(initialForm);
      }
      setOpen(nextOpen);
    }}>
      <DialogTrigger
        render={
          trigger || (
            <Button variant="ghost" size="icon" className="size-8">
              <PenLine className="size-4" />
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-xl">
        <FormModalHeader
          icon={<UsersRound />}
          title={t('edit_student')}
          description={t('edit_student_desc')}
        />
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormSection title={t('personal_info')} icon={<UserCircle2 />}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('full_name')} htmlFor={`edit-name-${student.id}`} required>
                <Input
                  id={`edit-name-${student.id}`}
                  placeholder={t('name_placeholder')}
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  disabled={isLoading}
                />
              </FormField>
              <FormField label={t('phone')} htmlFor={`edit-phone-${student.id}`} required>
                <Input
                  id={`edit-phone-${student.id}`}
                  type="tel"
                  placeholder={t('phone_placeholder')}
                  value={formData.phone}
                  onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                  disabled={isLoading}
                />
              </FormField>
              <FormField label={t('address')} htmlFor={`edit-address-${student.id}`} className="sm:col-span-2">
                <Input
                  id={`edit-address-${student.id}`}
                  placeholder={t('address_placeholder')}
                  value={formData.address}
                  onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                  disabled={isLoading}
                />
              </FormField>
            </div>
          </FormSection>

          <Separator />

          <FormSection title={t('parent_guardian')} icon={<UsersRound />}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('parent_info_label')} htmlFor={`edit-parent-${student.id}`}>
                <Input
                  id={`edit-parent-${student.id}`}
                  placeholder={t('parent_name_placeholder')}
                  value={formData.parent}
                  onChange={(e) => setFormData((prev) => ({ ...prev, parent: e.target.value }))}
                  disabled={isLoading}
                />
              </FormField>
              <FormField label={t('parent_phone')} htmlFor={`edit-parent-phone-${student.id}`}>
                <Input
                  id={`edit-parent-phone-${student.id}`}
                  type="tel"
                  placeholder={t('phone_placeholder')}
                  value={formData.parent_phone}
                  onChange={(e) => setFormData((prev) => ({ ...prev, parent_phone: e.target.value }))}
                  disabled={isLoading}
                />
              </FormField>
            </div>
          </FormSection>

          <Separator />

          <FormField label={tCommon('status')} htmlFor={`edit-status-${student.id}`}>
            <Select
              value={formData.status}
              onValueChange={(val: StudentStatus | null) => val && setFormData((prev) => ({ ...prev, status: val }))}
              disabled={isLoading}
              items={{
                ACTIVE: t('status_active'),
                INACTIVE: t('status_inactive'),
              }}
            >
              <SelectTrigger id={`edit-status-${student.id}`}>
                <SelectValue placeholder={t('select_status')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">{t('status_active')}</SelectItem>
                <SelectItem value="INACTIVE">{t('status_inactive')}</SelectItem>
              </SelectContent>
            </Select>
          </FormField>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isLoading}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {t('saving')}
                </>
              ) : (
                tSettings('save_changes')
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
