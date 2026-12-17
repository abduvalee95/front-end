'use client';

import { useForm } from 'react-hook-form';
import { useTranslations } from '@/i18n/index';
import { Loader2, Plus, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { FormField, FormModalHeader } from '@/components/ui/form';
import { useCreateExpense } from '@/hooks/useFinance';
import type { CreateExpenseDto, ExpenseCategory } from '@/types/finance';

interface AddExpenseModalProps {
  open: boolean;
  onClose: () => void;
}

const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: 'RENT', label: 'Rent' },
  { value: 'SALARY', label: 'Salary' },
  { value: 'UTILITIES', label: 'Utilities' },
  { value: 'MARKETING', label: 'Marketing' },
  { value: 'SUPPLIES', label: 'Supplies' },
  { value: 'EQUIPMENT', label: 'Equipment' },
  { value: 'OTHER', label: 'Other' },
];

type FormValues = {
  amount: string;
  category: ExpenseCategory;
  description: string;
};

export function AddExpenseModal({ open, onClose }: AddExpenseModalProps) {
  const t = useTranslations('finance');
  const tCommon = useTranslations('common');
  const createExpense = useCreateExpense();

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      amount: '',
      category: 'OTHER',
      description: '',
    },
  });

  // react-hook-form's `watch` subscribes through a mutable ref the React
  // Compiler cannot reason about, so it skips compiling this component. That
  // costs an optimisation, not correctness — the form works either way. Left
  // as a documented exception rather than a standing warning, so the lint gate
  // stays at zero and a NEW warning still means something.
  // eslint-disable-next-line react-hooks/incompatible-library
  const categoryValue = watch('category');

  const onSubmit = (values: FormValues) => {
    const dto: CreateExpenseDto = {
      amount: parseFloat(values.amount),
      category: values.category,
      description: values.description,
    };
    createExpense.mutate(dto, {
      onSuccess: () => { reset(); onClose(); },
    });
  };

  const handleClose = () => { reset(); onClose(); };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent>
        <FormModalHeader
          icon={<TrendingDown />}
          title={t('add_expense')}
          description={t('record_organization_expense')}
          tone="danger"
        />

        <form id="add-expense-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField
              label={`${t('amount')} (KGS)`}
              htmlFor="expense-amount"
              required
              error={errors.amount ? tCommon('required') : undefined}
            >
              <Input
                id="expense-amount"
                type="number"
                min="0"
                step="1"
                placeholder={t('amount_placeholder')}
                {...register('amount', { required: true, min: 1 })}
                disabled={createExpense.isPending}
                aria-invalid={!!errors.amount || undefined}
                className="tabular-nums"
              />
            </FormField>

            <FormField label={t('category')} htmlFor="expense-category" required>
              <Select
                value={categoryValue}
                onValueChange={(v) => setValue('category', (v ?? 'OTHER') as ExpenseCategory)}
                disabled={createExpense.isPending}
              >
                <SelectTrigger id="expense-category">
                  <SelectValue>
                    {(v: string) =>
                      EXPENSE_CATEGORIES.find((c) => c.value === v)?.label ?? v
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField label={tCommon('description')} hint={tCommon('optional')} htmlFor="expense-description">
            <Input
              id="expense-description"
              placeholder={t('expense_description_placeholder')}
              {...register('description')}
              disabled={createExpense.isPending}
            />
          </FormField>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={createExpense.isPending}>
            {tCommon('cancel')}
          </Button>
          <Button
            type="submit"
            form="add-expense-form"
            disabled={createExpense.isPending}
          >
            {createExpense.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            <Plus className="mr-1.5 size-4" />
            {t('add_expense')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
