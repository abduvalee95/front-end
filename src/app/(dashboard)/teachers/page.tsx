'use client';

import { useState, useCallback } from 'react';
import TeachersTable from '@/components/dashboard/teachers/TeachersTable';
import { EditTeacherModal } from '@/components/dashboard/teachers/EditTeacherModal';
import { CreateTeacherModal } from '@/components/dashboard/teachers/CreateTeacherModal';
import { DeleteTeacherConfirmDialog } from '@/components/dashboard/teachers/DeleteTeacherConfirmDialog';
import { TeacherDetailSheet } from '@/components/dashboard/teachers/TeacherDetailSheet';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useTranslations } from '@/i18n/index';
import { teacherPermissions } from '@/components/dashboard/teachers/teacher-form';
import { usePermissions } from '@/hooks/usePermissions';
import { TeacherStatusConfirmDialog } from '@/components/dashboard/teachers/TeacherStatusConfirmDialog';
import { useDeleteTeacher, useToggleTeacherStatus } from '@/hooks/useTeachers';
import type { TeacherProfile } from '@/types/teacher';

export default function TeachersPage() {
  const t = useTranslations('teachers');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<TeacherProfile | null>(null);
  const [viewTarget, setViewTarget] = useState<TeacherProfile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeacherProfile | null>(null);
  const { role, canViewTeachers } = usePermissions();
  const { canEdit, canDelete } = teacherPermissions(role);
  const [statusTarget, setStatusTarget] = useState<TeacherProfile | null>(null);
  const toggleStatus = useToggleTeacherStatus();
  const deleteTeacher = useDeleteTeacher();

  const handleStatusConfirm = () => {
    if (!statusTarget || toggleStatus.isPending || !canEdit) return;
    toggleStatus.mutate(
      { id: statusTarget.id, status: statusTarget.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' },
      { onSuccess: () => setStatusTarget(null) },
    );
  };

  const handleDeleteConfirm = useCallback(() => {
    if (!deleteTarget || !canDelete || deleteTeacher.isPending) return;
    deleteTeacher.mutate(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
    });
  }, [deleteTarget, deleteTeacher, canDelete]);

  if (!canViewTeachers) return null;

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-h1 tracking-tight text-foreground">{t('title')}</h1>
          <p className="text-muted-foreground mt-1">{t('subtitle')}</p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="size-4" /> {t('add_teacher')}
        </Button>
      </div>

      <TeachersTable
        onEditClick={setEditTarget}
        onViewClick={setViewTarget}
        onDeleteClick={setDeleteTarget}
        onToggleStatus={setStatusTarget}
      />

      <TeacherDetailSheet
        teacher={viewTarget}
        onClose={() => setViewTarget(null)}
        onEdit={setEditTarget}
        onToggleStatus={setStatusTarget}
        onDelete={setDeleteTarget}
      />

      <EditTeacherModal
        teacher={editTarget}
        onClose={() => setEditTarget(null)}
      />

      <CreateTeacherModal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />

      <TeacherStatusConfirmDialog
        teacher={statusTarget}
        isLoading={toggleStatus.isPending}
        onConfirm={handleStatusConfirm}
        onCancel={() => { if (!toggleStatus.isPending) setStatusTarget(null); }}
      />

      <DeleteTeacherConfirmDialog
        teacher={deleteTarget}
        isLoading={deleteTeacher.isPending}
        onConfirm={handleDeleteConfirm}
        onCancel={() => { if (!deleteTeacher.isPending) setDeleteTarget(null); }}
      />
    </div>
  );
}
