// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import SchedulePage from '@/app/(dashboard)/schedule/page';

const auth = vi.hoisted(() => ({
  isAuthenticated: true,
  isHydrated: true,
  user: { id: 'a', organization_id: 'one' },
}));
vi.mock('@/store/auth.store', () => ({
  useAuthStore: (select: (s: typeof auth) => unknown) => select(auth),
}));
vi.mock('@/hooks/usePermissions', () => ({ usePermissions: () => ({}) }));
vi.mock('@/hooks/useGroups', () => ({ useGroups: () => ({ data: [] }) }));
vi.mock('@/services/groups', () => ({ groupService: {} }));
vi.mock('@tanstack/react-query', () => ({ useQueries: () => [] }));
vi.mock('@/i18n/index', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/chart-theme', () => ({ useChartTheme: () => ({}), seriesColor: () => '' }));

afterEach(() => {
  cleanup();
  Object.assign(auth, { user: { id: "a", organization_id: "one" }, isAuthenticated: true, isHydrated: true });
  localStorage.clear();
  vi.restoreAllMocks();
});

it('isolates saved tasks and drafts on account and organization switches', () => {
  const legacy = 'bilim_nuru_todos_v1';
  localStorage.setItem(legacy, '[{"text":"legacy"}]');
  const reads = vi.spyOn(Storage.prototype, 'getItem');
  const { rerender } = render(<SchedulePage />);
  function openTodos() {
    fireEvent.click(screen.getByRole('tab', { name: /tab_todo/ }));
    return screen.getByPlaceholderText('todo_placeholder') as HTMLInputElement;
  }
  const input = openTodos();
  fireEvent.change(input, { target: { value: 'private task' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(screen.getByText('private task')).toBeTruthy();
  fireEvent.change(input, { target: { value: 'unsaved draft' } });
  for (const [id, organization_id] of [['b', 'one'], ['a', 'two']]) {
    auth.user = { id, organization_id };
    rerender(<SchedulePage />);
    expect(openTodos().value).toBe('');
    expect(screen.queryByText('private task')).toBeNull();
  }
  auth.user = { id: 'a', organization_id: 'one' };
  rerender(<SchedulePage />);
  openTodos();
  expect(screen.getByText('private task')).toBeTruthy();
  expect(reads).not.toHaveBeenCalledWith(legacy);
  expect(localStorage.getItem(legacy)).toBe('[{"text":"legacy"}]');
});

it('never reads or writes storage before a complete signed-in identity exists', () => {
  const reads = vi.spyOn(Storage.prototype, 'getItem');
  const writes = vi.spyOn(Storage.prototype, 'setItem');
  for (const [id, organization_id, isAuthenticated, isHydrated] of [
    ['', 'one', true, true], ['a', ' ', true, true], ['a', 'one', false, true], ['a', 'one', true, false],
  ] as const) {
    Object.assign(auth, { user: { id, organization_id }, isAuthenticated, isHydrated });
    const { container, unmount } = render(<SchedulePage />);
    expect(container.textContent).toBe(isAuthenticated && isHydrated ? 'user_not_found' : '');
    unmount();
  }
  expect(reads).not.toHaveBeenCalled();
  expect(writes).not.toHaveBeenCalled();
});
