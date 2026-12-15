import { expect, it, vi } from 'vitest';
import { createPaymentIntentTracker } from '@/lib/api/payment-intent';
import { paymentService } from '@/services/finance';
import { api } from '@/lib/api/client';

vi.mock('@/lib/api/client', () => ({ api: { post: vi.fn() } }));

const dto = { student_id: 'a', amount: 10, method: 'CASH' } as const;

it('retries a failed payment with the original key and unchanged body', async () => {
  const tracker = createPaymentIntentTracker();
  const first = tracker.prepare(dto);
  const post = vi.mocked(api.post);
  post.mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce({ data: {} });
  await expect(paymentService.create(first)).rejects.toThrow('timeout');
  await paymentService.create(tracker.prepare({ ...dto }));
  for (const call of post.mock.calls) {
    expect(call).toEqual(['proxy/payment', dto, { headers: { 'Idempotency-Key': first.idempotencyKey } }]);
  }
  expect(post).toHaveBeenCalledTimes(2);
  tracker.reset();
  expect(tracker.prepare(dto).idempotencyKey).not.toBe(first.idempotencyKey);
});

it.each([{ amount: 11 }, { student_id: 'b' }, { method: 'CARD' as const }, { description: 'updated' }])(
  'rotates the key for a changed payment %o', change => {
    const tracker = createPaymentIntentTracker();
    const first = tracker.prepare(dto);
    expect(tracker.prepare({ ...dto, ...change }).idempotencyKey).not.toBe(first.idempotencyKey);
  },
);
