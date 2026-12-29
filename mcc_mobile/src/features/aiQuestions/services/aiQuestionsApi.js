import { apiRequest } from '../../../services/apiClient';
import { listEntities } from '../../admin/services/adminApi';

const root = '/admin/ai/questions';
const request = async (path, options = {}) =>
  (await apiRequest(`${root}${path}`, { ...options, auth: true })).data;

export const getAiUsage = (signal) => request('/usage', { signal });
export const listAiJobs = (signal) => request('/jobs', { signal });
export const getAiJob = (id, signal) => request(`/jobs/${id}`, { signal });
export const createAiJob = (body) => request('/jobs', { method: 'POST', body });
export const retryAiJob = (id) =>
  request(`/jobs/${id}/retry`, { method: 'POST' });
export const saveAiDraft = (jobId, draft) =>
  request(`/jobs/${jobId}/drafts/${draft._id}`, {
    method: 'PATCH',
    body: {
      revision: draft.revision,
      question: draft.question,
      reviewed: draft.reviewed,
      discarded: Boolean(draft.discarded),
    },
  });
export const commitAiDrafts = (id, draftIds) =>
  request(`/jobs/${id}/commit`, { method: 'POST', body: { draftIds } });

export async function listAiOptions(entity, subjectId, signal) {
  const items = [];
  let page = 1;
  while (true) {
    const result = await listEntities(
      entity,
      { page, limit: 100, isActive: true, ...(subjectId && { subjectId }) },
      signal,
    );
    items.push(...result.data);
    if (page >= (result.pagination?.totalPages || 1)) return items;
    page += 1;
  }
}
