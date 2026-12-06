import { apiRequest } from '../../../services/apiClient';

function qs(params) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export function listQuestionSets(params, signal, role = 'admin') {
  return apiRequest(`/${role}/question-sets${qs(params)}`, { auth: true, signal });
}

export function getQuestionSet(id, signal, role = 'admin') {
  return apiRequest(`/${role}/question-sets/${id}`, { auth: true, signal });
}

export function createQuestionSet(body, role = 'admin') {
  return apiRequest(`/${role}/question-sets`, {
    method: 'POST',
    body,
    auth: true,
  });
}

export function updateQuestionSet(id, body, role = 'admin') {
  return apiRequest(`/${role}/question-sets/${id}`, {
    method: 'PATCH',
    body,
    auth: true,
  });
}

export function deleteQuestionSet(id, role = 'admin') {
  return apiRequest(`/${role}/question-sets/${id}`, { method: 'DELETE', auth: true });
}
