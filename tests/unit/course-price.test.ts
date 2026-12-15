import { expect, it } from 'vitest';
import { isCoursePrice } from '@/lib/course-price';

it.each(['0', '500', ' 500.50 '])('accepts billing price %s', value => {
  expect(isCoursePrice(value)).toBe(true);
});

it.each(['', ' ', '-1', '1e3', '1,000', 'NaN', '12 USD', '12.'])('rejects invalid price %s', value => {
  expect(isCoursePrice(value)).toBe(false);
});
