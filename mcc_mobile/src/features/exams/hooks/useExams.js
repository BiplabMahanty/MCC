import {
  useMutation,
  useQuery,
  useQueryClient,
  useInfiniteQuery,
} from '@tanstack/react-query';
import {
  createExam,
  deleteExam,
  duplicateExam,
  getExam,
  getExamAnalytics,
  getExamMonitor,
  getStudentResult,
  getStudentExamAnalysis,
  listExamResults,
  listExams,
  listStudentResults,
  listTeacherExamResults,
  publishExam,
  publishResults,
  unpublishExam,
  unpublishResults,
  updateExam,
} from '../services/examsApi';

export function useExams(role, params) {
  return useInfiniteQuery({
    queryKey: ['exams', role, params],
    queryFn: ({ pageParam = 1, signal }) =>
      listExams(role, { ...params, page: pageParam }, signal),
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages
        ? last.pagination.page + 1
        : undefined,
    initialPageParam: 1,
  });
}

export function useExam(role, id) {
  return useQuery({
    queryKey: ['exam', role, id],
    queryFn: ({ signal }) => getExam(role, id, signal),
    enabled: !!id,
    select: (d) => d.data,
  });
}

export function useCreateExam(role = 'admin') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => createExam(body, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['exams'] }),
  });
}

export function useUpdateExam(role = 'admin') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }) => updateExam(id, body, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['exams'] }),
  });
}

export function useDeleteExam(role = 'admin') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteExam(id, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['exams'] }),
  });
}

export function usePublishExam(role = 'admin') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => publishExam(id, role),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['exams'] }),
        qc.invalidateQueries({ queryKey: ['exam'] }),
      ]),
  });
}

export function useUnpublishExam(role = 'admin') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => unpublishExam(id, role),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['exams'] }),
        qc.invalidateQueries({ queryKey: ['exam'] }),
      ]),
  });
}

export function useDuplicateExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }) => duplicateExam(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['exams'] }),
  });
}

// ── Results ───────────────────────────────────────────────────────────────────

export function useStudentResults(params) {
  return useInfiniteQuery({
    queryKey: ['studentResults', params],
    queryFn: ({ pageParam = 1, signal }) =>
      listStudentResults({ ...params, page: pageParam }, signal),
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages
        ? last.pagination.page + 1
        : undefined,
    initialPageParam: 1,
  });
}

export function useStudentResult(examId) {
  return useQuery({
    queryKey: ['studentResult', examId],
    queryFn: ({ signal }) => getStudentResult(examId, signal),
    enabled: !!examId,
    select: (d) => d.data,
  });
}

export function useStudentExamAnalysis(examId) {
  return useQuery({
    queryKey: ['studentExamAnalysis', examId ?? 'latest'],
    queryFn: ({ signal }) => getStudentExamAnalysis(examId, signal),
    select: (d) => d.data,
  });
}

export function useExamResults(examId, params) {
  return useInfiniteQuery({
    queryKey: ['examResults', examId, params],
    queryFn: ({ pageParam = 1, signal }) =>
      listExamResults(examId, { ...params, page: pageParam }, signal),
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages
        ? last.pagination.page + 1
        : undefined,
    initialPageParam: 1,
    enabled: !!examId,
  });
}

export function usePublishResults(role = 'admin') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => publishResults(id, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['examResults'] }),
  });
}

export function useUnpublishResults(role = 'admin') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => unpublishResults(id, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['examResults'] }),
  });
}

export function useTeacherExamResults(examId, params) {
  return useInfiniteQuery({
    queryKey: ['teacherExamResults', examId, params],
    queryFn: ({ pageParam = 1, signal }) =>
      listTeacherExamResults(examId, { ...params, page: pageParam }, signal),
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages
        ? last.pagination.page + 1
        : undefined,
    initialPageParam: 1,
    enabled: !!examId,
  });
}

// ── Analytics ─────────────────────────────────────────────────────────────────

export function useExamMonitor(examId) {
  return useQuery({
    queryKey: ['examMonitor', examId],
    queryFn: ({ signal }) => getExamMonitor(examId, signal),
    enabled: !!examId,
    select: (d) => d.data,
    refetchInterval: 15000, // poll every 15s for live monitoring
  });
}

export function useExamAnalytics(examId) {
  return useQuery({
    queryKey: ['examAnalytics', examId],
    queryFn: ({ signal }) => getExamAnalytics(examId, signal),
    enabled: !!examId,
    select: (d) => d.data,
  });
}
