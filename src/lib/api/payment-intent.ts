import type { CreatePaymentDto } from '@/types/finance';

export interface PaymentIntent {
  data: CreatePaymentDto;
  idempotencyKey: string;
}

// Keep the key only for the current form attempt, including ambiguous failures.
export function createPaymentIntentTracker() {
  let current: PaymentIntent | undefined;
  return {
    prepare(data: CreatePaymentDto): PaymentIntent {
      const previous = current?.data;
      if (!current || !previous || previous.student_id !== data.student_id ||
          previous.amount !== data.amount || previous.method !== data.method ||
          previous.description !== data.description) {
        current = { data: { ...data }, idempotencyKey: crypto.randomUUID() };
      }
      return current;
    },
    reset() {
      current = undefined;
    },
  };
}
