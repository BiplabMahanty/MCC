import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import client from '../../api/client';

const controls = [
  ['enabled', 'Enable notifications', 'Control exam and result alerts for your institute.'],
  ['examPublished', 'Exam published', 'Notify eligible students when an exam is published.'],
  ['resultPublished', 'Result published', 'Notify students when their results become available.'],
];

export default function NotificationSettingsPage() {
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const query = useQuery({ queryKey: ['notification-settings'], queryFn: () => client.get('/notifications/settings').then(response => response.data.data) });
  const values = draft || query.data;
  async function save(event) {
    event.preventDefault(); setSaving(true); setMessage('');
    try {
      await client.patch('/notifications/settings', Object.fromEntries(controls.map(([key]) => [key, values[key]])));
      await query.refetch(); setDraft(null); setMessage('Settings saved.');
    } catch (error) { setMessage(error.response?.data?.message || 'Unable to save settings. Please try again.'); }
    finally { setSaving(false); }
  }
  return <div className="max-w-3xl space-y-6">
    <Link to="/notifications" className="text-brand hover:underline">← Notification history</Link>
    <div><h1 className="text-2xl font-bold">Notification settings</h1><p className="mt-2 text-slate-500">Manage student push alerts and in-app notifications for your institute. Existing history stays available.</p></div>
    {query.isLoading && <p>Loading settings…</p>}
    {query.isError && <div role="alert">Unable to load settings. <button onClick={() => query.refetch()} className="underline">Retry</button></div>}
    {values && <form onSubmit={save} className="space-y-4">
      {controls.map(([key, title, description]) => <label key={key} className="flex items-center justify-between gap-6 rounded-xl border border-slate-200 bg-white p-6">
        <span><span className="block font-semibold text-slate-900">{title}</span><span className="mt-1 block text-sm text-slate-500">{description}</span></span>
        <input type="checkbox" role="switch" aria-label={title} checked={values[key]} disabled={saving || (key !== 'enabled' && !values.enabled)} onChange={event => { setDraft({ ...values, [key]: event.target.checked }); setMessage(''); }} className="h-6 w-6 accent-indigo-600 disabled:opacity-40" />
      </label>)}
      {!values.enabled && <p className="text-sm text-slate-500">Both event alerts are paused. Your individual switch settings are preserved.</p>}
      <button type="submit" disabled={saving || !draft} className="rounded-lg bg-brand px-5 py-3 font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save changes'}</button>
    </form>}
    {message && <p role="status">{message}</p>}
  </div>;
}
