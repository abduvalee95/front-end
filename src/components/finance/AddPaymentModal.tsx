'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations } from '@/i18n/index';
import { Loader2, Plus, CreditCard } from 'lucide-react';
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
import { createPaymentIntentTracker } from '@/lib/api/payment-intent';
import { useCreatePayment } from '@/hooks/useFinance';
import { useStudents } from '@/hooks/useStudents';
import type { CreatePaymentDto, Payment, PaymentMethod } from '@/types/finance';
import { ReceiptDialog } from './ReceiptDialog';

interface AddPaymentModalProps {
  open: boolean;
  onClose: () => void;
  studentId?: string;
  studentName?: string;
}

type FormValues = {
  student_id: string;
  amount: string;
  method: PaymentMethod;
  description: string;
};

const METHOD_LABEL_KEYS = {
  CASH: 'method_cash',
  CARD: 'method_card',
  TRANSFER: 'method_transfer',
} as const;

export function AddPaymentModal({ open, onClose, studentId, studentName }: AddPaymentModalProps) {
  const t = useTranslations('finance');
  const tCommon = useTranslations('common');
  const createPayment = useCreatePayment();
  const [intent] = useState(createPaymentIntentTracker);
  const studentsQuery = useStudents({ page: 1, limit: 500 }, open && !studentId);

  // After successful creation, store the returned payment to drive ReceiptDialog
  const [createdPayment, setCreatedPayment] = useState<Payment | null>(null);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      student_id: studentId ?? '',
      amount: '',
      method: 'CASH',
      description: '',
    },
  });

  // See AddExpenseModal: react-hook-form's `watch` opts this component out of
  // the React Compiler. An optimisation is skipped; behaviour is unaffected.
  // eslint-disable-next-line react-hooks/incompatible-library
  const methodValue = watch('method');
  const studentValue = watch('student_id');

  // Base UI's <SelectValue /> renders the raw value ("CASH") unless it is told
  // how to turn a value into a label, so the trigger needs the mapping too —
  // the <SelectItem> children only cover the open dropdown.
  const methodLabel = (method: string) =>
    t(METHOD_LABEL_KEYS[method as PaymentMethod] ?? METHOD_LABEL_KEYS.CASH);

  const students = studentsQuery.data?.items ?? [];
  const selectedStudent = studentId
    ? { name: studentName ?? studentId, phone: '' }
    : students.find((s) => s.id === studentValue);

  const onSubmit = (values: FormValues) => {
    const dto: CreatePaymentDto = {
      student_id: studentId ?? values.student_id,
      amount: parseFloat(values.amount),
      method: values.method,
      description: values.description || undefined,
    };
    createPayment.mutate(intent.prepare(dto), {
      onSuccess: (payment: Payment) => {
        intent.reset();
        reset();
        onClose(); // Close the create modal first
        setCreatedPayment(payment); // Then open receipt dialog
      },
    });
  };

  const handleClose = () => {
    if (createPayment.isPending) return;
    intent.reset();
    reset();
    onClose();
  };

  const handleReceiptClose = () => {
    setCreatedPayment(null);
  };

  return (
    <>
      {/* Receipt dialog is a sibling — opens after the create modal closes */}
      <ReceiptDialog
        payment={createdPayment}
        open={createdPayment !== null}
        onClose={handleReceiptClose}
      />

    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent>
        <FormModalHeader
          icon={<CreditCard />}
          title={t('add_payment')}
          description={t('record_new_payment')}
          tone="success"
        />

        <form id="add-payment-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            label={tCommon('student')}
            htmlFor={!studentId ? 'payment-student' : undefined}
            required={!studentId}
            error={errors.student_id ? tCommon('required') : undefined}
          >
            {studentId ? (
              <div className="flex h-9 items-center rounded-control border border-border bg-muted/40 px-3 text-body text-foreground">
                {studentName ?? studentId}
              </div>
            ) : (
              <>
                {/* The Select is not a native input, so the value is mirrored into a
                    registered hidden field — otherwise nothing validates it and an
                    empty student_id reaches the API. */}
                <input type="hidden" {...register('student_id', { required: true })} />
                <Select
                  value={studentValue}
                  onValueChange={(v) => setValue('student_id', v ?? '', { shouldValidate: true })}
                  disabled={createPayment.isPending}
                >
                  <SelectTrigger id="payment-student" aria-invalid={!!errors.student_id || undefined}>
                    {selectedStudent
                      ? <span className="truncate">{selectedStudent.name}{(selectedStudent as { phone?: string }).phone ? ` — ${(selectedStudent as { phone?: string }).phone}` : ''}</span>
                      : <SelectValue placeholder={tCommon('select_student')} />}
                  </SelectTrigger>
                  <SelectContent className="max-h-[220px]">
                    {(studentsQuery.data?.items ?? []).map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} — {s.phone}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            )}
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              label={`${t('amount')} (KGS)`}
              htmlFor="payment-amount"
              required
              error={errors.amount ? tCommon('required') : undefined}
            >
              <Input
                id="payment-amount"
                type="number"
                min="0"
                step="1"
                placeholder={t('amount_placeholder')}
                {...register('amount', { required: true, min: 1 })}
                disabled={createPayment.isPending}
                aria-invalid={!!errors.amount || undefined}
                className="tabular-nums"
              />
            </FormField>

            <FormField label={t('payment_type')} htmlFor="payment-method" required>
              <Select
                value={methodValue}
                onValueChange={(v) => setValue('method', (v ?? 'CASH') as PaymentMethod)}
                disabled={createPayment.isPending}
              >
                <SelectTrigger id="payment-method">
                  <SelectValue>{(v: string) => methodLabel(v)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">{t('method_cash')}</SelectItem>
                  <SelectItem value="CARD">{t('method_card')}</SelectItem>
                  <SelectItem value="TRANSFER">{t('method_transfer')}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField label={tCommon('description')} hint={tCommon('optional')} htmlFor="payment-description">
            <Input
              id="payment-description"
              placeholder={t('description_placeholder')}
              {...register('description')}
              disabled={createPayment.isPending}
            />
          </FormField>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={createPayment.isPending}>
            {tCommon('cancel')}
          </Button>
          <Button
            type="submit"
            form="add-payment-form"
            disabled={createPayment.isPending}
          >
            {createPayment.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            <Plus className="mr-1.5 size-4" />
            {t('add_payment')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}
