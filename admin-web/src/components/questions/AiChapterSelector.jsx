import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import client from '../../api/client';
import { createChapter } from '../../api/chapters';
import Select from '../ui/Select';
import Input from '../ui/Input';
import Button from '../ui/Button';

async function allItems(path, params = {}) {
  const items = [];
  let page = 1;
  while (true) {
    const { data } = await client.get(path, {
      params: { ...params, isActive: true, limit: 100, page },
    });
    items.push(...data.data);
    if (page >= (data.pagination?.totalPages || 1)) return items;
    page += 1;
  }
}

export default function AiChapterSelector({ subjectId, chapterId, onChange, disabled = false }) {
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const subjects = useQuery({
    queryKey: ['ai-subjects'],
    queryFn: () => allItems('/admin/subjects'),
  });
  const chapters = useQuery({
    queryKey: ['ai-chapters', subjectId],
    queryFn: () => allItems('/admin/chapters', { subjectId }),
    enabled: Boolean(subjectId),
  });
  const options = (values) => (values || []).map((v) => ({ value: v._id, label: v.name }));
  async function add() {
    setBusy(true);
    setError('');
    try {
      const chapter = await createChapter({ subjectId, name: name.trim() });
      await queryClient.invalidateQueries({ queryKey: ['ai-chapters', subjectId] });
      await queryClient.invalidateQueries({ queryKey: ['chapters-select', subjectId] });
      onChange({ subjectId, chapterId: chapter._id });
      setCreating(false);
      setName('');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Could not create chapter. Check whether it already exists.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <Select
          label="Subject"
          placeholder="Select subject"
          options={options(subjects.data)}
          value={subjectId}
          disabled={disabled || busy}
          onChange={(e) => {
            onChange({ subjectId: e.target.value, chapterId: '' });
            setCreating(false);
            setError('');
          }}
        />
        <Select
          label="Chapter"
          placeholder="Select chapter"
          options={options(chapters.data)}
          value={chapterId}
          disabled={disabled || busy || !subjectId}
          onChange={(e) => onChange({ subjectId, chapterId: e.target.value })}
        />
      </div>
      {(subjects.isError || chapters.isError) && (
        <p className="text-error text-sm">
          Could not load subjects or chapters. Refresh and try again.
        </p>
      )}
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={disabled || !subjectId}
        onClick={() => setCreating(!creating)}
      >
        + Create chapter
      </Button>
      {creating && (
        <div className="flex gap-2 items-end">
          <Input
            label="New chapter name"
            value={name}
            maxLength={160}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="button" loading={busy} disabled={name.trim().length < 2} onClick={add}>
            Create & select
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-error text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
