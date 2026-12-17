'use client';

import { useState } from 'react';
import { useTranslations } from '@/i18n/index';
import { useQueryClient } from '@tanstack/react-query';
import { isCoursePrice } from '@/lib/course-price';
import { toast } from 'sonner';
import { BookOpen, Loader2, Plus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormField, FormModalHeader } from '@/components/ui/form';
import { courseService } from '@/services/courses';
import { queryKeys } from '@/lib/api/query-keys';
import { useAuthStore } from '@/store/auth.store';
import type { CourseStatus } from '@/types/group';

interface CreateCourseModalProps {
  open?: boolean;
  onClose?: () => void;
}

export function CreateCourseModal({ open: externalOpen, onClose }: CreateCourseModalProps = {}) {
  const isControlled = externalOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? externalOpen : internalOpen;
  const setOpen = isControlled
    ? (val: boolean) => { if (!val) onClose?.(); }
    : setInternalOpen;
  const t = useTranslations('courses');
  const tCommon = useTranslations('common');
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    status: 'ACTIVE' as CourseStatus,
  });

  const resetForm = () => setFormData({ title: '', description: '', price: '', status: 'ACTIVE' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.price.trim()) {
      toast.error(t('title_price_required'));
      return;
    }

    if (!isCoursePrice(formData.price)) {
      toast.error(t('invalid_price'));
      return;
    }

    try {
      setIsLoading(true);
      await courseService.createCourse({
        title: formData.title,
        description: formData.description || undefined,
        price: formData.price.trim(),
        status: formData.status,
      });
      toast.success(tCommon('course_created_success'));
      resetForm();
      setOpen(false);
      const user = useAuthStore.getState().user;
      queryClient.invalidateQueries({ queryKey: queryKeys.courses.all(user?.organization_id) });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || tCommon('failed_create_course'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger
          render={
            <Button>
              <Plus className="size-4" />
              {t('add_course')}
            </Button>
          }
        />
      )}
      <DialogContent>
        <FormModalHeader
          icon={<BookOpen />}
          title={t('create_new_course')}
          description={t('add_new_educational_program')}
        />
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormField label={t('course_title')} htmlFor="course-title" required>
            <Input
              id="course-title"
              placeholder={t('course_title_placeholder')}
              value={formData.title}
              onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
              disabled={isLoading}
            />
          </FormField>

          <FormField label={tCommon('description')} htmlFor="course-desc">
            <Textarea
              id="course-desc"
              placeholder={t('course_description_placeholder')}
              value={formData.description}
              onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
              disabled={isLoading}
              className="resize-none"
              rows={3}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t('price')} htmlFor="course-price" required>
              <Input
                id="course-price"
                type="number"
                min="0"
                step="any"
                placeholder={t('price_placeholder')}
                value={formData.price}
                onChange={(e) => setFormData((p) => ({ ...p, price: e.target.value }))}
                disabled={isLoading}
                className="tabular-nums"
              />
            </FormField>
            <FormField label={tCommon('status')} htmlFor="course-status">
              <Select
                value={formData.status}
                onValueChange={(v) => setFormData((p) => ({ ...p, status: (v ?? 'ACTIVE') as CourseStatus }))}
                disabled={isLoading}
                items={{ ACTIVE: tCommon('active'), INACTIVE: tCommon('inactive') }}
              >
                <SelectTrigger id="course-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">{tCommon('active')}</SelectItem>
                  <SelectItem value="INACTIVE">{tCommon('inactive')}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>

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
              ) : t('create_course')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
