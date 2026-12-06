import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { useTeacherPermissions, useUpdateTeacherPermissions } from '../../hooks/useTeachers';
import { useToast } from '../../components/ui/Toast';

export const PERMISSION_GROUPS = [
  { label: 'Questions', items: [['question.view', 'View'], ['question.create', 'Create'], ['question.update', 'Update'], ['question.delete', 'Delete'], ['question.bulk_create', 'Bulk create']] },
  { label: 'Question sets', items: [['question_set.view', 'View'], ['question_set.create', 'Create'], ['question_set.update', 'Update'], ['question_set.delete', 'Delete']] },
  { label: 'Exams', items: [['exam.view', 'View'], ['exam.create', 'Create'], ['exam.update', 'Update'], ['exam.delete', 'Delete'], ['exam.publish', 'Publish'], ['exam.unpublish', 'Unpublish']] },
  { label: 'Results', items: [['result.view', 'View'], ['result.publish', 'Publish'], ['result.unpublish', 'Unpublish']] },
];

export default function TeacherPermissionsModal({ teacher, open, onClose }) {
  const { toast } = useToast();
  const query = useTeacherPermissions(teacher?._id, open);
  const update = useUpdateTeacherPermissions();
  const [permissions, setPermissions] = useState([]);

  useEffect(() => {
    if (query.data?.permissions) setPermissions(query.data.permissions);
  }, [query.data]);

  const toggle = (permission) => setPermissions((current) => current.includes(permission)
    ? current.filter((item) => item !== permission)
    : [...current, permission]);

  const save = async () => {
    try {
      await update.mutateAsync({ id: teacher._id, permissions });
      toast.success('Teacher permissions updated.');
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message ?? 'Could not update permissions.');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Permissions · ${teacher?.name ?? ''}`} size="lg" confirm confirmLabel="Save permissions" onConfirm={save} loading={update.isPending}>
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-lg bg-brand/5 p-3 text-sm text-text-muted">
          <ShieldCheck size={18} className="mt-0.5 text-brand" />
          <p>These permissions control teacher actions in the question and exam workflow. Resource ownership and subject assignments are still enforced by the server.</p>
        </div>
        {query.isLoading ? <p className="text-sm text-text-muted">Loading permissions...</p> : PERMISSION_GROUPS.map((group) => (
          <section key={group.label}>
            <h3 className="mb-2 text-sm font-semibold text-text-primary">{group.label}</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {group.items.map(([value, label]) => (
                <label key={value} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-2 text-sm text-text-primary hover:bg-surface">
                  <input type="checkbox" checked={permissions.includes(value)} onChange={() => toggle(value)} />
                  {label}
                </label>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Modal>
  );
}
