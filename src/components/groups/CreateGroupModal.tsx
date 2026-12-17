'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CalendarDays, Clock, Loader2, Plus, Users2 } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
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
import { useTranslations } from '@/i18n/index';
import { groupService } from '@/services/groups';
import { GROUPS_KEYS } from '@/hooks/useGroups';
import { useCourses } from '@/hooks/useCourses';
import { useTeachers } from '@/hooks/useTeachers';

interface CreateGroupModalProps {
  open?: boolean;
  onClose?: () => void;
}

export function CreateGroupModal({ open: externalOpen, onClose }: CreateGroupModalProps = {}) {
  const t = useTranslations('groups');
  const tCommon = useTranslations('common');
  const isControlled = externalOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? externalOpen : internalOpen;
  const setOpen = isControlled
    ? (val: boolean) => { if (!val) onClose?.(); }
    : setInternalOpen;
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);

  const coursesQuery = useCourses(open);
  const teachersQuery = useTeachers({ page: 1, limit: 100 }, open);

  const [formData, setFormData] = useState({
    name: '',
    course_id: '',
    teacher_id: '',
    start_date: '',
    end_date: '',
    start_time: '',
    end_time: '',
  });

  const resetForm = () => setFormData({ name: '', course_id: '', teacher_id: '', start_date: '', end_date: '', start_time: '', end_time: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { name, course_id, teacher_id, start_date, end_date, start_time, end_time } = formData;
    if (!name.trim() || !course_id || !teacher_id || !start_date || !end_date || !start_time || !end_time) {
      toast.error(t('fill_all_fields'));
      return;
    }

    try {
      setIsLoading(true);
      await groupService.createGroup(formData);
      toast.success(t('group_created'));
      resetForm();
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: GROUPS_KEYS.all(user?.organization_id) });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || t('group_create_failed'));
    } finally {
      setIsLoading(false);
    }
  };

  const courses = coursesQuery.data ?? [];
  const teachers = teachersQuery.data?.items ?? [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger
          render={
            <Button>
              <Plus className="size-4" />
              {t('add_group')}
            </Button>
          }
        />
      )}
      <DialogContent className="sm:max-w-xl">
        <FormModalHeader
          icon={<Users2 />}
          title={t('create_group')}
          description={t('create_group_desc')}
        />
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormSection>
            <FormField label={t('group_name')} htmlFor="group-name" required>
              <Input
                id="group-name"
                placeholder={t('group_name_placeholder')}
                value={formData.name}
                onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                disabled={isLoading}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('course')} htmlFor="group-course" required>
                <Select
                  value={formData.course_id || null}
                  onValueChange={(v) => setFormData((p) => ({ ...p, course_id: v ?? '' }))}
                  disabled={isLoading}
                  items={Object.fromEntries(courses.map((c) => [c.id, c.title]))}
                >
                  <SelectTrigger id="group-course">
                    <SelectValue placeholder={t('select_course')} />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>

              <FormField label={t('teacher')} htmlFor="group-teacher" required>
                <Select
                  value={formData.teacher_id || null}
                  onValueChange={(v) => setFormData((p) => ({ ...p, teacher_id: v ?? '' }))}
                  disabled={isLoading}
                  items={Object.fromEntries(teachers.map((teacher) => [teacher.id, teacher.full_name ?? t('unassigned')]))}
                >
                  <SelectTrigger id="group-teacher">
                    <SelectValue placeholder={t('select_teacher')} />
                  </SelectTrigger>
                  <SelectContent>
                    {teachers.map((teacher) => (
                      <SelectItem key={teacher.id} value={teacher.id}>{teacher.full_name ?? t('unassigned')}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            </div>
          </FormSection>

          <Separator />
          <FormSection title={t('schedule')} icon={<CalendarDays />}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('start_date')} htmlFor="group-start" required>
                <Input
                  id="group-start"
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData((p) => ({ ...p, start_date: e.target.value }))}
                  disabled={isLoading}
                />
              </FormField>
              <FormField label={t('end_date')} htmlFor="group-end" required>
                <Input
                  id="group-end"
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData((p) => ({ ...p, end_date: e.target.value }))}
                  disabled={isLoading}
                />
              </FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t('start_time')} htmlFor="group-start-time" required icon={<Clock />}>
                <Input
                  id="group-start-time"
                  type="time"
                  value={formData.start_time}
                  onChange={(e) => setFormData((p) => ({ ...p, start_time: e.target.value }))}
                  disabled={isLoading}
                />
              </FormField>
              <FormField label={t('end_time')} htmlFor="group-end-time" required icon={<Clock />}>
                <Input
                  id="group-end-time"
                  type="time"
                  value={formData.end_time}
                  onChange={(e) => setFormData((p) => ({ ...p, end_time: e.target.value }))}
                  disabled={isLoading}
                />
              </FormField>
            </div>
          </FormSection>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isLoading}>
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {t('creating')}
                </>
              ) : t('create_group')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
