import { useEffect, useState } from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import BlockEditor from './BlockEditor';
import QuestionRenderer from './QuestionRenderer';
import AiChapterSelector from './AiChapterSelector';
import AiImageUpload from './AiImageUpload';
import { saveAiDraft } from '../../api/aiQuestions';

export default function AiDraftEditor({ draft, jobId, onSaved, onClose }) {
  const [value, setValue] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const q = value.question;
  const patch = (fields) => {
    setDirty(true);
    setValue({ ...value, reviewed: false, question: { ...q, ...fields } });
  };
  useEffect(() => {
    const handler = (event) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
  async function save() {
    setBusy(true);
    setError('');
    try {
      const saved = await saveAiDraft(jobId, value);
      setValue(saved);
      setDirty(false);
      onSaved(saved);
    } catch (err) {
      setError(err.response?.data?.message || 'Draft could not be saved.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="bg-white border border-border rounded-xl p-4 space-y-4">
      <h2 className="text-lg font-semibold">Review question {draft.originalNumber || ''}</h2>
      {!!value.warnings.length && (
        <ul className="text-sm text-amber-800 list-disc pl-5">
          {value.warnings.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      )}
      {!!value.errors?.length && (
        <ul className="text-sm text-error list-disc pl-5">
          {value.errors.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      )}
      <fieldset disabled={busy || Boolean(value.savedQuestionId)} className="space-y-4">
        <AiChapterSelector subjectId={q.subjectId} chapterId={q.chapterId} onChange={patch} />
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Topic" value={q.topic} onChange={(e) => patch({ topic: e.target.value })} />
          <Select
            label="Difficulty"
            value={q.difficulty}
            options={['easy', 'medium', 'hard'].map((v) => ({ value: v, label: v }))}
            onChange={(e) => patch({ difficulty: e.target.value })}
          />
        </div>
        <BlockEditor blocks={q.content} onChange={(content) => patch({ content })} />
        <details>
          <summary className="cursor-pointer text-sm text-brand">
            Attach a diagram crop to the question
          </summary>
          <AiImageUpload
            label="Choose the source photo and crop the diagram"
            onUpload={(image) =>
              patch({
                content: [...q.content, { type: 'image', ...image, alt: 'Question diagram' }],
              })
            }
          />
        </details>
        <h3 className="font-semibold">Answer options</h3>
        {q.options.map((option, index) => (
          <div key={index} className="border border-border rounded-lg p-3 space-y-2">
            <div className="flex justify-between">
              <label className="text-sm flex gap-2">
                <input
                  type="radio"
                  name={`answer-${draft._id}`}
                  checked={q.correctOptionIndex === index}
                  onChange={() => patch({ correctOptionIndex: index })}
                />
                Option {String.fromCharCode(65 + index)} is correct
              </label>
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  patch({
                    options: q.options.filter((_, i) => i !== index),
                    correctOptionIndex: null,
                  })
                }
              >
                Remove
              </Button>
            </div>
            <BlockEditor
              allowedTypes={['text', 'formula', 'image']}
              blocks={option.content}
              onChange={(content) =>
                patch({ options: q.options.map((o, i) => (i === index ? { content } : o)) })
              }
            />
          </div>
        ))}
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={q.options.length >= 8}
            onClick={() =>
              patch({ options: [...q.options, { content: [{ type: 'text', value: '' }] }] })
            }
          >
            Add option
          </Button>
          <Button size="sm" variant="ghost" onClick={() => patch({ correctOptionIndex: null })}>
            Clear answer
          </Button>
        </div>
        <label className="flex gap-2 text-sm">
          <input
            type="checkbox"
            checked={q.isActive}
            onChange={(e) => patch({ isActive: e.target.checked })}
          />
          Make active in question bank when saved
        </label>
        <label className="flex gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={value.reviewed}
            onChange={(e) => {
              setDirty(true);
              setValue({ ...value, reviewed: e.target.checked });
            }}
          />
          I checked the text, answer, chapter, and all warnings.
        </label>
      </fieldset>
      <details>
        <summary className="cursor-pointer text-brand text-sm">Preview question</summary>
        <QuestionRenderer question={q} highlightIndex={q.correctOptionIndex} />
      </details>
      {error && (
        <p role="alert" className="text-error text-sm">
          {error}
        </p>
      )}
      <div className="flex gap-2 items-center">
        <Button loading={busy} disabled={Boolean(value.savedQuestionId)} onClick={save}>
          Save review draft
        </Button>
        <Button variant="secondary" disabled={busy || dirty} onClick={onClose}>
          Close review
        </Button>
        {dirty && (
          <span className="text-xs text-amber-800">Unsaved edits — save before closing.</span>
        )}
      </div>
    </section>
  );
}
