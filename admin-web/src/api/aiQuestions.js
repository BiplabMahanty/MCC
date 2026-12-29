import client from './client';
import { getQuestionImageUploadUrl } from './questions';

const base = '/admin/ai/questions';
export const aiUsage = () => client.get(`${base}/usage`).then((r) => r.data.data);
export const aiJobs = () => client.get(`${base}/jobs`).then((r) => r.data.data);
export const aiJob = (id) => client.get(`${base}/jobs/${id}`).then((r) => r.data.data);
export const createAiJob = (body) => client.post(`${base}/jobs`, body).then((r) => r.data.data);
export const retryAiJob = (id) => client.post(`${base}/jobs/${id}/retry`).then((r) => r.data.data);
export const saveAiDraft = (jobId, draft) =>
  client
    .patch(`${base}/jobs/${jobId}/drafts/${draft._id}`, {
      revision: draft.revision,
      question: draft.question,
      reviewed: draft.reviewed,
      discarded: Boolean(draft.discarded),
    })
    .then((r) => r.data.data);
export const commitAiDrafts = (jobId, draftIds) =>
  client.post(`${base}/jobs/${jobId}/commit`, { draftIds }).then((r) => r.data.data);

export async function uploadAiImage(file) {
  const signed = await getQuestionImageUploadUrl({
    fileName: file.name,
    mimeType: file.type,
    size: file.size,
  });
  const form = new FormData();
  Object.entries(signed.fields).forEach(([key, value]) => form.append(key, value));
  form.append('file', file);
  const response = await fetch(signed.uploadUrl, { method: 'POST', body: form });
  if (!response.ok) throw new Error('Image upload failed. Please retry.');
  return { storageKey: signed.storageKey, url: signed.url, mimeType: file.type };
}
