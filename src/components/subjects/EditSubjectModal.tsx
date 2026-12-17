'use client';

import { useState } from 'react';
import { useTranslations } from '@/i18n/index';
import { toast } from 'sonner';
import { BookOpen, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField, FormModalHeader } from '@/components/ui/form';
import { useUpdateSubject } from '@/hooks/useSubjects';
import type { Subject } from '@/types/subject';

interface EditSubjectModalProps {
  subject: Subject;
  open: boolean;
  onClose: () => void;
}

export function EditSubjectModal({ subject, open, onClose }: EditSubjectModalProps) {
  const t = useTranslations('subjects');
  const tCommon = useTranslations('common');
  const [name, setName] = useState(subject.name);
  const [prevOpen, setPrevOpen] = useState(open);
  const updateSubject = useUpdateSubject();

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setName(subject.name);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(t('name_required'));
      return;
    }

    try {
      await updateSubject.mutateAsync({ id: subject.id, data: { name: name.trim() } });
      toast.success(tCommon('success'));
      onClose();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || tCommon('error'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!val) onClose(); }}>
      <DialogContent>
        <FormModalHeader
          icon={<BookOpen />}
          title={t('edit_subject')}
          description={t('subtitle')}
        />
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormField label={t('subject_name')} htmlFor="edit-subject-name" required>
            <Input
              id="edit-subject-name"
              placeholder={t('subject_name_placeholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={updateSubject.isPending}
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={updateSubject.isPending}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={updateSubject.isPending}>
              {updateSubject.isPending ? (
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
