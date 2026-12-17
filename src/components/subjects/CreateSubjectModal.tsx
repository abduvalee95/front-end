'use client';

import { useState } from 'react';
import { useTranslations } from '@/i18n/index';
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
import { FormField, FormModalHeader } from '@/components/ui/form';
import { useCreateSubject } from '@/hooks/useSubjects';

interface CreateSubjectModalProps {
  open?: boolean;
  onClose?: () => void;
}

export function CreateSubjectModal({ open: externalOpen, onClose }: CreateSubjectModalProps = {}) {
  const isControlled = externalOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? externalOpen : internalOpen;
  const setOpen = isControlled
    ? (val: boolean) => { if (!val) onClose?.(); }
    : setInternalOpen;

  const t = useTranslations('subjects');
  const tCommon = useTranslations('common');
  const [name, setName] = useState('');
  const createSubject = useCreateSubject();

  const resetForm = () => setName('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(t('name_required'));
      return;
    }

    try {
      await createSubject.mutateAsync({ name: name.trim() });
      toast.success(tCommon('success'));
      resetForm();
      setOpen(false);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || tCommon('error'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger
          render={
            <Button>
              <Plus className="size-4" />
              {t('add_subject')}
            </Button>
          }
        />
      )}
      <DialogContent>
        <FormModalHeader
          icon={<BookOpen />}
          title={t('add_subject')}
          description={t('subtitle')}
        />
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormField label={t('subject_name')} htmlFor="subject-name" required>
            <Input
              id="subject-name"
              placeholder={t('subject_name_placeholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={createSubject.isPending}
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={createSubject.isPending}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" disabled={createSubject.isPending}>
              {createSubject.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {t('creating')}
                </>
              ) : t('create_subject')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
