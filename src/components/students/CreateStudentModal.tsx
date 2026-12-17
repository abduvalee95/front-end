'use client';

import { useState, useMemo, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BookOpen, Loader2, Plus, UsersRound, Percent, UserCircle2 } from 'lucide-react';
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
import { enrollmentService, type CreateEnrollmentPayload } from '@/services/enrollments';
import { useGroups } from '@/hooks/useGroups';
import { useCourses } from '@/hooks/useCourses';
import { queryKeys } from '@/lib/api/query-keys';
import { useAuthStore } from '@/store/auth.store';
import { getErrorMessage } from '@/lib/api/client';
import { useTranslations } from '@/i18n/index';

interface CreateStudentModalProps {
  open?: boolean;
  trigger?: React.ReactElement;
  parentContact?: { parent?: string; parent_phone?: string };
  onClose?: () => void;
}

const emptyForm = {
  name: '',
  phone: '',
  address: '',
  parent: '',
  parent_phone: '',
  groupId: '',
  discount: '',
};

function initialForm(contact?: CreateStudentModalProps['parentContact']) {
  return { ...emptyForm, parent: contact?.parent ?? '', parent_phone: contact?.parent_phone ?? '' };
}

interface SavedStudent {
  id: string;
  temporaryPassword?: string;
  enrollment: CreateEnrollmentPayload;
}

export function CreateStudentModal({ open: externalOpen, onClose, trigger, parentContact }: CreateStudentModalProps = {}) {
  const isControlled = externalOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? externalOpen : internalOpen;
  const setOpen = isControlled
    ? (val: boolean) => { if (!val) onClose?.(); }
    : setInternalOpen;
  const [isLoading, setIsLoading] = useState(false);
  const submittingRef = useRef(false);
  // Keep recovery and credentials in this mounted component only, never storage.
  const savedStudentRef = useRef<SavedStudent | null>(null);
  const [savedStudent, setSavedStudent] = useState<SavedStudent | null>(null);
  const [enrollmentError, setEnrollmentError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const orgId = user?.organization_id;
  const t = useTranslations('students');
  const tCommon = useTranslations('common');

  const [formData, setFormData] = useState(() => initialForm(parentContact));
  const formLocked = isLoading || savedStudent !== null;

  const handleOpenChange = (nextOpen: boolean) => {
    // A pending request must settle before closing, including Escape/backdrop.
    if (!nextOpen && submittingRef.current) return;
    if (!savedStudentRef.current) setFormData(initialForm(parentContact));
    setOpen(nextOpen);
  };

  const { data: groupsData } = useGroups(open);
  const groups = useMemo(() => groupsData ?? [], [groupsData]);
  const { data: coursesData } = useCourses(open);
  const courses = useMemo(() => coursesData ?? [], [coursesData]);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === formData.groupId),
    [groups, formData.groupId],
  );
  const selectedCourse = useMemo(
    () => courses.find((c) => c.id === selectedGroup?.course_id),
    [courses, selectedGroup?.course_id],
  );
  const coursePrice = useMemo(
    () => Number(selectedCourse?.price ?? 0),
    [selectedCourse?.price],
  );
  const discountNumber = useMemo(() => {
    const n = Number(formData.discount);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [formData.discount]);
  const netPrice = Math.max(coursePrice - discountNumber, 0);
  const discountInvalid = discountNumber > coursePrice && coursePrice > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // React's disabled state cannot stop a second submit in the same turn.
    if (submittingRef.current) return;
    if (!savedStudentRef.current && (
      !formData.name.trim() || !formData.phone.trim()
    )) {
      toast.error(t('fill_required'));
      return;
    }
    if (!savedStudentRef.current && discountInvalid) {
      toast.error(t('discount_too_high'));
      return;
    }

    submittingRef.current = true;
    setIsLoading(true);
    setEnrollmentError(null);
    let saved = savedStudentRef.current;
    try {
      if (!saved) {
        const { groupId, name, phone, address, parent, parent_phone } = formData;
        const res = await studentService.createStudent({
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim() || undefined,
          parent: parent.trim() || undefined,
          parent_phone: parent_phone.trim() || undefined,
          status: 'ACTIVE',
        });

        void queryClient.invalidateQueries({ queryKey: queryKeys.students.all(orgId) });
        if (res.temporaryPassword) {
          toast.info(`${t('temp_password')}: ${res.temporaryPassword}`, { duration: 10000 });
        }

        if (groupId) {
          saved = {
            id: res.student.id,
            temporaryPassword: res.temporaryPassword,
            enrollment: {
              student_id: res.student.id,
              group_id: groupId,
              ...(discountNumber > 0 ? { discount_amount: discountNumber } : {}),
            },
          };
          savedStudentRef.current = saved;
          setSavedStudent(saved);
          await enrollmentService.create(saved.enrollment);
        }
      } else {
        // A lost response does not prove the write failed. Reconcile first;
        // if this read fails, keep recovery available without sending a POST.
        const enrollments = await enrollmentService.getByStudent(saved.id);
        const groupId = saved.enrollment.group_id;
        const alreadyEnrolled = enrollments.some((enrollment) => enrollment.group_id === groupId);
        if (!alreadyEnrolled) await enrollmentService.create(saved.enrollment);
      }

      if (saved) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.students.all(orgId) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.groups.all(orgId) });
        void queryClient.invalidateQueries({ queryKey: ['enrollments', 'group', saved.enrollment.group_id] });
        void queryClient.invalidateQueries({ queryKey: ['enrollments', 'student', saved.id] });
      }
      toast.success(t('created_success'));
      savedStudentRef.current = null;
      setSavedStudent(null);
      setFormData(initialForm(parentContact));
      setOpen(false);
    } catch (error: unknown) {
      const message = getErrorMessage(error) || t(saved ? 'failed_enrollment' : 'failed_create');
      if (saved) setEnrollmentError(message);
      toast.error(saved ? `${t('enrollment_pending_title')}. ${message}` : message);
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!isControlled && (
        <DialogTrigger
          render={trigger ?? (
            <Button>
              <Plus className="size-4" />
              {t('add_student')}
            </Button>
          )}
        />
      )}
      <DialogContent className="sm:max-w-xl">
        <FormModalHeader
          icon={<UsersRound />}
          title={t(parentContact ? 'add_sibling' : 'create_student')}
          description={t(parentContact ? 'sibling_description' : 'create_student_desc')}
        />
        {savedStudent && (
          <div role="status" className="space-y-2 rounded-card border border-border bg-muted/60 p-4 text-body-sm">
            <p className="text-h4">{t('enrollment_pending_title')}</p>
            <p className="text-muted-foreground">{t('enrollment_pending')}</p>
            {enrollmentError && <p className="text-caption text-danger-emphasis">{enrollmentError}</p>}
            {savedStudent.temporaryPassword && (
              <p className="flex flex-wrap items-center gap-1.5">
                {t('temp_password')}:
                <code className="rounded-control border border-border bg-card px-2 py-0.5 text-caption select-all">
                  {savedStudent.temporaryPassword}
                </code>
              </p>
            )}
            <p className="text-caption text-muted-foreground">{t('enrollment_resume_hint')}</p>
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormSection title={t('personal_info')} icon={<UserCircle2 />}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('full_name')} htmlFor="name" required>
                <Input
                  id="name"
                  placeholder={t('name_placeholder')}
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  disabled={formLocked}
                />
              </FormField>
              <FormField label={t('phone')} htmlFor="phone" required>
                <Input
                  id="phone"
                  type="tel"
                  placeholder={t('phone_placeholder')}
                  value={formData.phone}
                  onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                  disabled={formLocked}
                />
              </FormField>
              <FormField label={t('address')} htmlFor="address" className="sm:col-span-2">
                <Input
                  id="address"
                  placeholder={t('address_placeholder')}
                  value={formData.address}
                  onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                  disabled={formLocked}
                />
              </FormField>
            </div>
          </FormSection>

          <Separator />

          <FormSection title={t('parent_guardian')} icon={<UsersRound />}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('parent_info')} htmlFor="parent">
                <Input
                  id="parent"
                  placeholder={t('parent_name_placeholder')}
                  value={formData.parent}
                  onChange={(e) => setFormData((prev) => ({ ...prev, parent: e.target.value }))}
                  disabled={formLocked}
                />
              </FormField>
              <FormField label={t('parent_phone')} htmlFor="parent_phone">
                <Input
                  id="parent_phone"
                  type="tel"
                  placeholder={t('phone_placeholder')}
                  value={formData.parent_phone}
                  onChange={(e) => setFormData((prev) => ({ ...prev, parent_phone: e.target.value }))}
                  disabled={formLocked}
                />
              </FormField>
            </div>
          </FormSection>

          <Separator />

          <FormSection>
            <FormField label={t('group_optional')} htmlFor="group" icon={<BookOpen />}>
              <Select
                value={formData.groupId}
                onValueChange={(v) => setFormData((prev) => ({ ...prev, groupId: v ?? '', discount: '' }))}
                disabled={formLocked}
                items={{
                  '': t('no_group'),
                  ...Object.fromEntries(
                    groups.map((g) => [g.id, `${g.name}${g.course?.title ? ` — ${g.course.title}` : ''}`])
                  ),
                }}
              >
                <SelectTrigger id="group">
                  <SelectValue placeholder={t('no_group')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t('no_group')}</SelectItem>
                  {groups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.name}
                      {g.course?.title ? ` — ${g.course.title}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            {selectedGroup && (
              <div className="space-y-3 rounded-card border border-border bg-muted/40 p-4">
                <FormField
                  label={t('discount')}
                  htmlFor="discount"
                  icon={<Percent />}
                  error={discountInvalid ? t('discount_too_high') : undefined}
                  hint={t('discount_hint')}
                >
                  <Input
                    id="discount"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    placeholder="0"
                    value={formData.discount}
                    onChange={(e) => setFormData((prev) => ({ ...prev, discount: e.target.value }))}
                    disabled={formLocked}
                    aria-invalid={discountInvalid}
                    className="tabular-nums"
                  />
                </FormField>
                {coursePrice > 0 && (
                  <div className="space-y-1.5 text-caption">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>{t('course_price')}</span>
                      <span className="tabular-nums">{coursePrice.toLocaleString()} сом</span>
                    </div>
                    {discountNumber > 0 && (
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>{t('discount')}</span>
                        <span className="tabular-nums">- {discountNumber.toLocaleString()} сом</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between border-t border-border pt-2 text-h4 text-foreground">
                      <span>{t('net_price')}</span>
                      <span className="tabular-nums">{netPrice.toLocaleString()} сом</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </FormSection>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isLoading}
            >
              {savedStudent ? t('close_for_now') : tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {t(savedStudent ? 'enrolling' : 'creating')}
                </>
              ) : (
                t(savedStudent ? 'retry_enrollment' : 'create_student')
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
