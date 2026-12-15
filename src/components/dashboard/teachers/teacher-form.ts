import { normalizePhone } from '@/components/auth/LiveAuthShared';

export function teacherPhoneRules(required: string, format: string) {
  return {
    required,
    setValueAs: normalizePhone,
    pattern: { value: /^\+[1-9]\d{7,14}$/, message: format },
  };
}

export function trimTeacherText(value?: string) {
  return value?.trim() ?? '';
}

export function teacherPermissions(role?: string) {
  return {
    canEdit: role === 'ADMIN' || role === 'MANAGER',
    canDelete: role === 'ADMIN',
  };
}

// An unavailable subject list is different from a center with no subjects.
export function subjectsToCreate(
  selected: string[],
  catalog: { name: string }[] | undefined,
  original: string[] = [],
): string[] | null {
  const known = new Set(original.map(name => name.toLowerCase()));
  for (const subject of catalog ?? []) known.add(subject.name.toLowerCase());
  const missing = selected.filter(name => !known.has(name.toLowerCase()));
  return missing.length && !catalog ? null : missing;
}
