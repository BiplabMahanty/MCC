import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useTeachers, useTeacherPermissions, useUpdateTeacherPermissions } from '../../hooks/useTeachers';
import { useToast } from '../../components/ui/Toast';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import ErrorState from '../../components/ui/ErrorState';
import { PERMISSION_GROUPS } from './TeacherPermissionsModal';

export default function TeacherPermissionsPage() {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState('');
  const [permissions, setPermissions] = useState([]);
  const teachersQuery = useTeachers({ page: 1, limit: 100, isActive: 'true' });
  const teachers = teachersQuery.data?.data ?? [];
  const selectedTeacher = teachers.find((teacher) => teacher._id === selectedId);
  const permissionsQuery = useTeacherPermissions(selectedId);
  const update = useUpdateTeacherPermissions();

  useEffect(() => {
    if (!selectedId && teachers[0]?._id) setSelectedId(teachers[0]._id);
  }, [selectedId, teachers]);

  useEffect(() => {
    setPermissions(permissionsQuery.data?.permissions ?? []);
  }, [permissionsQuery.data, selectedId]);

  const toggle = (permission) => setPermissions((current) => current.includes(permission)
    ? current.filter((item) => item !== permission)
    : [...current, permission]);

  const save = async () => {
    try {
      await update.mutateAsync({ id: selectedId, permissions });
      toast.success('Teacher permissions updated.');
    } catch (error) {
      toast.error(error.response?.data?.message ?? 'Could not update permissions.');
    }
  };

  if (teachersQuery.isError) return <ErrorState title="Failed to load teachers" onRetry={teachersQuery.refetch} />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Teacher Permissions</h1>
        <p className="mt-1 text-sm text-text-muted">Choose a teacher and control their question and exam actions.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Card>
          <CardHeader title="Teachers" subtitle={`${teachers.length} active teacher${teachers.length === 1 ? '' : 's'}`} />
          <CardBody className="space-y-1">
            {teachersQuery.isLoading ? <p className="text-sm text-text-muted">Loading teachers...</p> : teachers.map((teacher) => (
              <button key={teacher._id} type="button" onClick={() => setSelectedId(teacher._id)} className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${selectedId === teacher._id ? 'bg-brand/10 text-brand' : 'text-text-primary hover:bg-surface'}`}>
                <p className="text-sm font-medium">{teacher.name}</p>
                <p className="text-xs text-text-muted">{teacher.email}</p>
              </button>
            ))}
            {!teachersQuery.isLoading && teachers.length === 0 && <p className="text-sm text-text-muted">No active teachers found.</p>}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={selectedTeacher?.name ?? 'Select a teacher'}
            subtitle={selectedTeacher?.email}
            action={selectedTeacher && <Button size="sm" onClick={save} loading={update.isPending} disabled={permissionsQuery.isLoading}>Save permissions</Button>}
          />
          <CardBody>
            {!selectedTeacher ? <p className="text-sm text-text-muted">Select a teacher to manage permissions.</p> : permissionsQuery.isLoading ? <p className="text-sm text-text-muted">Loading permissions...</p> : (
              <div className="space-y-6">
                <div className="flex items-start gap-3 rounded-lg bg-brand/5 p-3 text-sm text-text-muted">
                  <ShieldCheck size={18} className="mt-0.5 shrink-0 text-brand" />
                  <p>Resource ownership, subject, batch, and institute access are still enforced by the server.</p>
                </div>
                {PERMISSION_GROUPS.map((group) => (
                  <section key={group.label}>
                    <div className="mb-2 flex items-center gap-2">
                      <h2 className="text-sm font-semibold text-text-primary">{group.label}</h2>
                      <Badge variant="neutral">{group.items.filter(([value]) => permissions.includes(value)).length}/{group.items.length}</Badge>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                      {group.items.map(([value, label]) => (
                        <label key={value} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-3 text-sm text-text-primary hover:bg-surface">
                          <input type="checkbox" checked={permissions.includes(value)} onChange={() => toggle(value)} />
                          {label}
                        </label>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
