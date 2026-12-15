import { expect, it } from 'vitest';
import { subjectsToCreate, teacherPhoneRules, teacherPermissions, trimTeacherText } from '@/components/dashboard/teachers/teacher-form';

const phone = teacherPhoneRules('required', 'format');
it.each([
  ['555 12-34-56', '+996555123456'],
  ['996 (555) 123 456', '+996555123456'],
  ['+998 90 123 45 67', '+998901234567'],
])('normalizes %s for phone login', (input, expected) => {
  expect(phone.setValueAs(input)).toBe(expected);
  expect(expected).toMatch(phone.pattern.value);
});

it.each([' ', '+0123456789', '1234', '+1234567890123456', 'abc123456789'])('rejects %s', input => {
  expect(phone.setValueAs(input)).not.toMatch(phone.pattern.value);
});

it('trims names and preserves empty text for profile clears', () => {
  expect(trimTeacherText('  Mary  ')).toBe('Mary');
  expect(trimTeacherText('  ')).toBe('');
  expect(trimTeacherText(undefined)).toBe('');
});

it('restricts teacher changes and deletion to the backend roles', () => {
  expect(teacherPermissions('ADMIN')).toEqual({ canEdit: true, canDelete: true });
  expect(teacherPermissions('MANAGER')).toEqual({ canEdit: true, canDelete: false });
  for (const role of ['TEACHER', 'SUPER_ADMIN', undefined]) {
    expect(teacherPermissions(role)).toEqual({ canEdit: false, canDelete: false });
  }
});

it('does not recreate existing subjects or guess when the catalog is unavailable', () => {
  expect(subjectsToCreate(['Math'], undefined, ['Math'])).toEqual([]);
  expect(subjectsToCreate(['Math', 'Art'], undefined, ['Math'])).toBeNull();
  expect(subjectsToCreate(['Math', 'Art'], [{ name: 'math' }])).toEqual(['Art']);
});
