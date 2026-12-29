import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles, ScanLine } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import AiChapterSelector from '../../components/questions/AiChapterSelector';
import AiImageUpload from '../../components/questions/AiImageUpload';
import AiDraftEditor from '../../components/questions/AiDraftEditor';
import {
  aiUsage,
  aiJobs,
  aiJob,
  createAiJob,
  retryAiJob,
  saveAiDraft,
  commitAiDrafts,
} from '../../api/aiQuestions';

const errorText = (error) =>
  error.response?.data?.details?.map((d) => d.message).join('; ') ||
  error.response?.data?.message ||
  error.message ||
  'Request failed.';
const excerpt = (draft) =>
  draft.question.content
    .map((b) => b.value || b.alt || '[table]')
    .join(' ')
    .slice(0, 180);

export default function AiQuestionsPage() {
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const jobId = params.get('job');
  const [mode, setMode] = useState('scan');
  const [settings, setSettings] = useState({
    subjectId: '',
    chapterId: '',
    topic: '',
    difficulty: 'medium',
    language: 'English',
    guidance: '',
    count: 10,
  });
  const [sources, setSources] = useState([]);
  const [role, setRole] = useState('page');
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selection, setSelection] = useState([]);
  const [editing, setEditing] = useState(null);
  const [assignment, setAssignment] = useState({ subjectId: '', chapterId: '' });
  const [page, setPage] = useState(1);
  const usage = useQuery({ queryKey: ['ai-usage'], queryFn: aiUsage });
  const history = useQuery({ queryKey: ['ai-jobs'], queryFn: aiJobs });
  const current = useQuery({
    queryKey: ['ai-job', jobId],
    queryFn: () => aiJob(jobId),
    enabled: Boolean(jobId),
    refetchInterval: (query) =>
      ['queued', 'processing'].includes(query.state.data?.status) ? 2500 : false,
  });
  const job = current.data;
  const processing = ['queued', 'processing'].includes(job?.status);
  const drafts = job?.drafts || [];
  const selected = drafts.filter(
    (d) => selection.includes(d._id) && !d.savedQuestionId && !d.discarded
  );
  const ready = drafts.filter(
    (d) => d.reviewed && !d.errors.length && !d.savedQuestionId && !d.discarded
  );
  const visible = drafts.slice((page - 1) * 20, page * 20);
  const update = (fields) => {
    setSettings({ ...settings, ...fields });
    setRequestId(crypto.randomUUID());
  };
  const refresh = async () => {
    await Promise.all(
      ['ai-job', 'ai-jobs', 'ai-usage', 'questions'].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      )
    );
  };
  function openJob(id) {
    setParams(id ? { job: id } : {});
    setEditing(null);
    setSelection([]);
    setPage(1);
    setError('');
    setNotice('');
  }
  async function start(body) {
    setBusy(true);
    setError('');
    try {
      const result = await createAiJob(body);
      openJob(result._id);
      setRequestId(crypto.randomUUID());
      await refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  async function retry() {
    setBusy(true);
    setError('');
    try {
      await retryAiJob(jobId);
      await refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  async function toggleSkipped(draft) {
    setBusy(true);
    setError('');
    try {
      await saveAiDraft(jobId, { ...draft, discarded: !draft.discarded, reviewed: false });
      setSelection(selection.filter((id) => id !== draft._id));
      await refresh();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  async function assign() {
    setBusy(true);
    setError('');
    try {
      for (const draft of selected)
        await saveAiDraft(jobId, {
          ...draft,
          reviewed: false,
          question: { ...draft.question, ...assignment },
        });
      setNotice(`Assigned ${selected.length} drafts. Review them before saving.`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  async function commit() {
    setBusy(true);
    setError('');
    setNotice('');
    let saved = 0;
    const failures = [];
    try {
      for (let offset = 0; offset < selected.length; offset += 100) {
        const result = await commitAiDrafts(
          jobId,
          selected.slice(offset, offset + 100).map((d) => d._id)
        );
        saved += result.filter((r) => r.questionId).length;
        failures.push(...result.filter((r) => r.error));
        setNotice(`Saved ${saved} of ${selected.length} selected questions…`);
      }
      setNotice(
        `Saved ${saved} questions to the question bank. ${failures.length ? `${failures.length} need attention.` : ''}`
      );
      if (failures.length)
        setError(
          failures
            .slice(0, 5)
            .map((f) => f.error)
            .join(' ')
        );
      setSelection(failures.map((f) => f.draftId));
    } catch (err) {
      setError(`${errorText(err)} Already-saved questions will not be duplicated when you retry.`);
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  const controlsDisabled = busy || processing || Boolean(editing);
  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex justify-between gap-3 flex-wrap items-start">
        <div>
          <h1 className="text-2xl font-semibold flex gap-2 items-center">
            <Sparkles className="text-brand" />
            AI Questions
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Extract from photos or create original practice questions. Review every answer before
            saving.
          </p>
        </div>
        <Button
          variant="secondary"
          disabled={busy || Boolean(editing)}
          onClick={() => openJob(null)}
        >
          New scan / generation
        </Button>
      </div>
      <div className="bg-white border border-border rounded-xl p-3 text-sm flex justify-between flex-wrap gap-2">
        <span>
          {usage.data?.model || 'Gemini'} · Estimated monthly usage: $
          {Number(usage.data?.spentUsd || 0).toFixed(4)} / ${usage.data?.budgetUsd ?? '—'}
        </span>
        <span className="text-text-muted">
          Reserved: ${Number(usage.data?.reservedUsd || 0).toFixed(4)} · UTC month
        </span>
      </div>
      {usage.data && !usage.data.configured && (
        <p className="text-error">
          The backend API key is missing. Configure GEMINI_API_KEY and restart the backend.
        </p>
      )}
      <div className="grid lg:grid-cols-[240px_minmax(0,1fr)] gap-5">
        <aside className="bg-white border border-border rounded-xl p-3 space-y-2 self-start">
          <h2 className="font-semibold mb-3">Recent jobs</h2>
          {history.isError && <p className="text-error text-sm">Could not load history.</p>}
          {history.data?.map((item) => (
            <button
              key={item._id}
              disabled={busy || Boolean(editing)}
              onClick={() => openJob(item._id)}
              className={`block w-full text-left rounded-lg p-2 text-sm ${jobId === item._id ? 'bg-brand-light text-brand' : 'hover:bg-surface'}`}
            >
              <span className="block font-medium truncate">{item.settings.topic}</span>
              <span className="text-xs">
                {item.mode} · {item.status} · {new Date(item.createdAt).toLocaleDateString()}
              </span>
            </button>
          ))}
          {!history.data?.length && (
            <p className="text-sm text-text-muted">Your jobs and review drafts will appear here.</p>
          )}
        </aside>
        <main className="min-w-0 space-y-4">
          {!jobId && (
            <section className="bg-white border border-border rounded-xl p-5 space-y-4">
              <div className="flex gap-2">
                <Button
                  disabled={busy}
                  variant={mode === 'scan' ? 'primary' : 'secondary'}
                  onClick={() => {
                    setMode('scan');
                    setRequestId(crypto.randomUUID());
                  }}
                >
                  <ScanLine size={16} />
                  Scan pages
                </Button>
                <Button
                  disabled={busy}
                  variant={mode === 'generate' ? 'primary' : 'secondary'}
                  onClick={() => {
                    setMode('generate');
                    setRequestId(crypto.randomUUID());
                  }}
                >
                  <Sparkles size={16} />
                  Generate questions
                </Button>
              </div>
              <fieldset disabled={busy} className="space-y-4">
                <AiChapterSelector
                  subjectId={settings.subjectId}
                  chapterId={settings.chapterId}
                  onChange={update}
                  disabled={busy}
                />
                <div className="grid sm:grid-cols-2 gap-3">
                  <Input
                    label="Topic"
                    maxLength={120}
                    value={settings.topic}
                    onChange={(e) => update({ topic: e.target.value })}
                  />
                  <Select
                    label={mode === 'scan' ? 'Default difficulty' : 'Difficulty'}
                    value={settings.difficulty}
                    options={['easy', 'medium', 'hard'].map((v) => ({ value: v, label: v }))}
                    onChange={(e) => update({ difficulty: e.target.value })}
                  />
                </div>
                {mode === 'generate' ? (
                  <>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <Input
                        label="Number of questions (1–50)"
                        type="number"
                        min="1"
                        max="50"
                        value={settings.count}
                        onChange={(e) => update({ count: Number(e.target.value) })}
                      />
                      <Input
                        label="Language"
                        maxLength={60}
                        value={settings.language}
                        onChange={(e) => update({ language: e.target.value })}
                      />
                    </div>
                    <label className="block text-sm font-medium">
                      Class, exam, or syllabus guidance
                      <textarea
                        rows={3}
                        maxLength={2000}
                        className="block w-full border border-border rounded-lg p-3 mt-1 font-normal"
                        value={settings.guidance}
                        onChange={(e) => update({ guidance: e.target.value })}
                        placeholder="Example: Class 10, board exam practice, include word problems"
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-text-muted">
                      Any number of questions per page; no 80-question cutoff. Upload up to 10 page
                      sections/answer-key images per job (5 MB each after cropping). Large scans
                      stop with a clear message if they reach the processing or spending allowance.
                    </p>
                    <Select
                      label="Next upload contains"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      options={[
                        { value: 'page', label: 'Questions / page section' },
                        { value: 'answerKey', label: 'Answer key only (up to 2)' },
                      ]}
                    />
                    {sources.length < 10 && (
                      <AiImageUpload
                        onUpload={(image) => {
                          setSources((previous) => [...previous, { ...image, role }]);
                          setRequestId(crypto.randomUUID());
                        }}
                      />
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {sources.map((source, index) => (
                        <div
                          key={`${source.storageKey}-${index}`}
                          className="border border-border rounded-lg p-2"
                        >
                          <img
                            src={source.url}
                            alt={`Source ${index + 1}`}
                            className="h-28 w-full object-contain"
                          />
                          <p className="text-xs mt-1">
                            {index + 1}.{' '}
                            {source.role === 'answerKey' ? 'Answer key' : 'Question page'}
                          </p>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSources(sources.filter((_, i) => i !== index));
                              setRequestId(crypto.randomUUID());
                            }}
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </fieldset>
              <Button
                loading={busy}
                disabled={
                  !settings.subjectId ||
                  !settings.chapterId ||
                  !settings.topic.trim() ||
                  (mode === 'scan' && !sources.some((s) => s.role === 'page')) ||
                  usage.data?.configured === false
                }
                onClick={() =>
                  start({
                    requestId,
                    mode,
                    ...settings,
                    sources:
                      mode === 'scan'
                        ? sources.map(({ storageKey, mimeType, role: sourceRole }) => ({
                            storageKey,
                            mimeType,
                            role: sourceRole,
                          }))
                        : [],
                  })
                }
              >
                {mode === 'scan' ? 'Extract questions' : `Generate ${settings.count} questions`}
              </Button>
            </section>
          )}
          {current.isLoading && jobId && <p>Loading saved drafts…</p>}
          {current.isError && (
            <p role="alert" className="text-error">
              Could not load this job.{' '}
              <button className="underline" onClick={() => current.refetch()}>
                Retry
              </button>
            </p>
          )}
          {job && (
            <>
              <section className="bg-white border border-border rounded-xl p-4 space-y-3">
                <h2 className="text-lg font-semibold">{job.settings.topic}</h2>
                <p className="text-sm">
                  {job.settings.subjectName} → {job.settings.chapterName} · {job.status} ·{' '}
                  {drafts.length} drafts · {job.batches} batches completed
                </p>
                {processing && (
                  <p role="status" className="text-brand text-sm">
                    Processing in the background. You can leave this page and return from Recent
                    jobs.
                  </p>
                )}
                {job.error && (
                  <p role="alert" className="text-error text-sm">
                    {job.error}
                  </p>
                )}
                {job.status === 'failed' && job.retryable && (
                  <Button loading={busy} disabled={Boolean(editing)} onClick={retry}>
                    Retry remaining work
                  </Button>
                )}
                {!!job.warnings.length && (
                  <ul className="text-sm text-amber-800 list-disc pl-5">
                    {job.warnings.map((warning, i) => (
                      <li key={i}>{warning}</li>
                    ))}
                  </ul>
                )}
                {!!job.sources.length && (
                  <details>
                    <summary className="text-brand text-sm cursor-pointer">
                      View original pages and answer keys
                    </summary>
                    <div className="grid gap-3 mt-3">
                      {job.sources.map((s, i) => (
                        <a key={i} href={s.url} target="_blank" rel="noreferrer">
                          <span className="text-xs">
                            Source {i + 1}: {s.role}
                          </span>
                          <img
                            src={s.url}
                            alt={`Source ${i + 1}`}
                            className="max-h-96 object-contain"
                          />
                        </a>
                      ))}
                    </div>
                  </details>
                )}
              </section>
              {!editing && drafts.length > 0 && (
                <section className="bg-white border border-border rounded-xl p-4 space-y-4">
                  <div className="flex gap-2 flex-wrap items-center">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={controlsDisabled}
                      onClick={() => setSelection(ready.map((d) => d._id))}
                    >
                      Select ready ({ready.length})
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={controlsDisabled}
                      onClick={() => setSelection([])}
                    >
                      Clear selection
                    </Button>
                    <Button disabled={controlsDisabled || !selected.length} onClick={commit}>
                      Save selected ({selected.length})
                    </Button>
                  </div>
                  <p className="text-xs text-text-muted">
                    Only reviewed, valid drafts can be saved. Questions are inactive by default;
                    enable them during review when ready.
                  </p>
                  <details>
                    <summary className="text-sm text-brand cursor-pointer">
                      Assign selected drafts to a subject / chapter
                    </summary>
                    <div className="space-y-3 mt-3">
                      <AiChapterSelector
                        {...assignment}
                        onChange={setAssignment}
                        disabled={controlsDisabled}
                      />
                      <Button
                        disabled={controlsDisabled || !selected.length || !assignment.chapterId}
                        onClick={assign}
                      >
                        Apply to {selected.length} selected drafts
                      </Button>
                    </div>
                  </details>
                  <div className="divide-y divide-border">
                    {visible.map((draft) => (
                      <div key={draft._id} className="py-3 flex gap-3 items-start">
                        <input
                          aria-label={`Select question ${draft.originalNumber}`}
                          type="checkbox"
                          className="mt-1"
                          disabled={controlsDisabled || Boolean(draft.savedQuestionId)}
                          checked={selection.includes(draft._id)}
                          onChange={(e) =>
                            setSelection(
                              e.target.checked
                                ? [...selection, draft._id]
                                : selection.filter((id) => id !== draft._id)
                            )
                          }
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">
                            {draft.originalNumber || 'Question'} · {excerpt(draft)}
                          </p>
                          <p className="text-xs mt-1 text-text-muted">
                            {draft.savedQuestionId
                              ? 'Saved'
                              : draft.discarded
                                ? 'Skipped'
                                : draft.reviewed && !draft.errors.length
                                  ? 'Ready to save'
                                  : 'Needs review'}{' '}
                            · {draft.warnings.length} warnings · {draft.errors.length} validation
                            issues
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={controlsDisabled || Boolean(draft.discarded)}
                          onClick={() => setEditing(draft)}
                        >
                          Review
                        </Button>
                        {!draft.savedQuestionId && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={controlsDisabled}
                            onClick={() => toggleSkipped(draft)}
                          >
                            {draft.discarded ? 'Restore' : 'Skip'}
                          </Button>
                        )}
                        {job.mode === 'generate' && !draft.savedQuestionId && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={controlsDisabled}
                            onClick={() =>
                              start({
                                requestId: crypto.randomUUID(),
                                mode: 'generate',
                                subjectId: draft.question.subjectId,
                                chapterId: draft.question.chapterId,
                                topic: draft.question.topic,
                                difficulty: draft.question.difficulty,
                                language: job.settings.language,
                                guidance:
                                  `Create a different replacement question. Avoid: ${excerpt(draft)}. ${job.settings.guidance}`.slice(
                                    0,
                                    2000
                                  ),
                                count: 1,
                                sources: [],
                              })
                            }
                          >
                            New alternative
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-3 items-center text-sm">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={page <= 1 || busy}
                      onClick={() => setPage(page - 1)}
                    >
                      Previous
                    </Button>
                    <span>
                      Page {page} / {Math.max(1, Math.ceil(drafts.length / 20))}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={page * 20 >= drafts.length || busy}
                      onClick={() => setPage(page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </section>
              )}
              {editing && (
                <AiDraftEditor
                  key={editing._id}
                  draft={editing}
                  jobId={jobId}
                  onClose={() => setEditing(null)}
                  onSaved={async (saved) => {
                    setEditing(saved);
                    await refresh();
                  }}
                />
              )}
            </>
          )}
          {notice && (
            <p role="status" className="bg-green-50 text-green-800 rounded-lg p-3 text-sm">
              {notice}
            </p>
          )}
          {error && (
            <p role="alert" className="bg-red-50 text-error rounded-lg p-3 text-sm">
              {error}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}
