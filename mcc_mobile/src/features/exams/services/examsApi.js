import { Alert } from 'react-native';
import { apiRequest } from '../../../services/apiClient';

function qs(params) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export function listExams(role, params, signal) {
  return apiRequest(`/${role}/exams${qs(params)}`, { auth: true, signal });
}

export function getExam(role, id, signal) {
  return apiRequest(`/${role}/exams/${id}`, { auth: true, signal });
}

// Admin only
export function createExam(body, role = 'admin') {
  return apiRequest(`/${role}/exams`, { method: 'POST', body, auth: true });
}

export function updateExam(id, body, role = 'admin') {
  return apiRequest(`/${role}/exams/${id}`, {
    method: 'PATCH',
    body,
    auth: true,
  });
}

export function deleteExam(id, role = 'admin') {
  return apiRequest(`/${role}/exams/${id}`, { method: 'DELETE', auth: true });
}

export async function publishExam(id, role = 'admin') {
  return apiRequest(`/${role}/exams/${id}/publish`, {
    method: 'POST',
    auth: true,
    body: { notifyStudents: await confirmNotification('examPublished') },
  });
}

export function unpublishExam(id, role = 'admin') {
  return apiRequest(`/${role}/exams/${id}/unpublish`, {
    method: 'POST',
    auth: true,
  });
}

export function duplicateExam(id, body) {
  return apiRequest(`/admin/exams/${id}/duplicate`, {
    method: 'POST',
    body,
    auth: true,
  });
}

// Student attempt
export function startAttempt(examId) {
  return apiRequest(`/student/exams/${examId}/attempt`, {
    method: 'POST',
    auth: true,
  });
}

export function getAttempt(examId, signal) {
  return apiRequest(`/student/exams/${examId}/attempt`, { auth: true, signal });
}

export function syncAnswers(examId, answers) {
  return apiRequest(`/student/exams/${examId}/attempt/answers`, {
    method: 'PUT',
    body: { answers },
    auth: true,
  });
}

export function submitAttempt(examId) {
  return apiRequest(`/student/exams/${examId}/attempt/submit`, {
    method: 'POST',
    auth: true,
  });
}

export function getAttemptReview(examId, signal) {
  return apiRequest(`/student/results/${examId}/review`, { auth: true, signal });
}

// Results
export function listStudentResults(params, signal) {
  return apiRequest(`/student/results${qs(params)}`, { auth: true, signal });
}

export function getStudentExamAnalysis(examId, signal) {
  return apiRequest(`/student/results/analysis${qs({ examId })}`, {
    auth: true,
    signal,
  });
}

export function getStudentResult(examId, signal) {
  return apiRequest(`/student/results/${examId}`, { auth: true, signal });
}

export function listExamResults(examId, params, signal) {
  return apiRequest(`/admin/exams/${examId}/results${qs(params)}`, {
    auth: true,
    signal,
  });
}

export async function publishResults(examId, role = 'admin') {
  return apiRequest(role === 'admin' ? `/admin/exams/${examId}/results/publish` : `/teacher/exams/${examId}/results/publish`, {
    method: 'POST',
    auth: true,
    body: { notifyStudents: await confirmNotification('resultPublished') },
  });
}

export function unpublishResults(examId, role = 'admin') {
  return apiRequest(role === 'admin' ? `/admin/exams/${examId}/results/unpublish` : `/teacher/exams/${examId}/results/unpublish`, {
    method: 'POST',
    auth: true,
  });
}

// Teacher analytics
export function getExamMonitor(examId, signal) {
  return apiRequest(`/teacher/exams/${examId}/monitor`, { auth: true, signal });
}

export function getExamAnalytics(examId, signal) {
  return apiRequest(`/teacher/exams/${examId}/analytics`, {
    auth: true,
    signal,
  });
}

export function listTeacherExamResults(examId, params, signal) {
  return apiRequest(`/teacher/exams/${examId}/results${qs(params)}`, {
    auth: true,
    signal,
  });
}

export function getTeacherStudentAnswerReview(examId, studentId, signal) {
  return apiRequest(`/teacher/exams/${examId}/results/${studentId}/review`, {
    auth: true,
    signal,
  });
}

// Question Sets
export function listQuestionSets(params, role = 'admin') {
  return apiRequest(`/${role}/question-sets${qs(params)}`, { auth: true });
}

async function confirmNotification(event) {
  const settings = await apiRequest('/notifications/settings', { auth: true });
  if (!settings.data.enabled || !settings.data[event]) return false;
  return new Promise(resolve => Alert.alert('Publish', 'Notify students about this publication?', [
    { text: 'Publish silently', onPress: () => resolve(false) },
    { text: 'Notify students', onPress: () => resolve(true) },
  ], { cancelable: false }));
}
