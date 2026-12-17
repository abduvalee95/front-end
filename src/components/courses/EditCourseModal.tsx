'use client';

import { useTranslations } from '@/i18n/index';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isCoursePrice } from '@/lib/course-price';
import { toast } from 'sonner';
import { BookOpen, Loader2, PenLine } from 'lucide-react';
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
import type { Course, CourseStatus } from '@/types/group';

interface EditCourseModalProps {
  course: Course;
}

export function EditCourseModal({ course }: EditCourseModalProps) {
  const t = useTranslations('courses');
  const tCommon = useTranslations('common');
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    title: course.title,
    description: course.description || '',
    price: course.price,
    status: course.status,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.price) {
      toast.error(t('title_price_required'));
      return;
    }

    if (!isCoursePrice(formData.price)) {
      toast.error(t('invalid_price'));
      return;
    }

    try {
      setIsLoading(true);
      await courseService.updateCourse(course.id, {
        title: formData.title,
        description: formData.description || undefined,
        price: formData.price.trim(),
        status: formData.status,
      });
      toast.success('Course updated successfully');
      setOpen(false);
      const user = useAuthStore.getState().user;
      queryClient.invalidateQueries({ queryKey: queryKeys.courses.all(user?.organization_id) });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || 'Failed to update course');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="ghost" size="icon" className="size-8" title="Edit course">
            <PenLine className="size-4" />
          </Button>
        }
      />
      <DialogContent>
        <FormModalHeader
          icon={<BookOpen />}
          title="Edit Course"
          description="Update course details and availability status."
        />
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormField label="Course Title" htmlFor={`edit-ctitle-${course.id}`} required>
            <Input
              id={`edit-ctitle-${course.id}`}
              value={formData.title}
              onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
              disabled={isLoading}
            />
          </FormField>

          <FormField label="Description" htmlFor={`edit-cdesc-${course.id}`}>
            <Textarea
              id={`edit-cdesc-${course.id}`}
              value={formData.description}
              onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
              disabled={isLoading}
              className="resize-none"
              rows={3}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Price" htmlFor={`edit-cprice-${course.id}`} required>
              <Input
                id={`edit-cprice-${course.id}`}
                type="number"
                min="0"
                step="any"
                value={formData.price}
                onChange={(e) => setFormData((p) => ({ ...p, price: e.target.value }))}
                disabled={isLoading}
                className="tabular-nums"
              />
            </FormField>
            <FormField label={tCommon('status')} htmlFor={`edit-cstatus-${course.id}`}>
              <Select
                value={formData.status}
                onValueChange={(v) => setFormData((p) => ({ ...p, status: (v ?? 'ACTIVE') as CourseStatus }))}
                disabled={isLoading}
                items={{ ACTIVE: tCommon('active'), INACTIVE: tCommon('inactive') }}
              >
                <SelectTrigger id={`edit-cstatus-${course.id}`}>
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
                  {tCommon('loading')}
                </>
              ) : tCommon('save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
