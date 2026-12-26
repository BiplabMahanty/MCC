import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  listQuestionSets,
  getQuestionSet,
  createQuestionSet,
  updateQuestionSet,
  deleteQuestionSet,
} from '../services/questionSetsApi';

export function useQuestionSetsList(params = {}, role = 'admin') {
  return useInfiniteQuery({
    queryKey: ['question-sets-list', params],
    queryFn: ({ pageParam = 1, signal }) =>
      listQuestionSets({ ...params, page: pageParam, limit: 20 }, signal, role),
    getNextPageParam: (lastPage) => {
      const { page, totalPages } = lastPage.pagination || {};
      return page < totalPages ? page + 1 : undefined;
    },
    initialPageParam: 1,
  });
}

export function useQuestionSet(id, role = 'admin') {
  return useQuery({
    queryKey: ['question-set', id],
    queryFn: ({ signal }) => getQuestionSet(id, signal, role),
    enabled: !!id,
  });
}

export function useCreateQuestionSet(role = 'admin') {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => createQuestionSet(data, role),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['question-sets'] }),
        queryClient.invalidateQueries({ queryKey: ['question-sets-list'] }),
      ]),
  });
}

export function useUpdateQuestionSet(role = 'admin') {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => updateQuestionSet(id, data, role),
    onSuccess: (_result, variables) =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['question-set', variables.id],
        }),
        queryClient.invalidateQueries({ queryKey: ['question-sets-list'] }),
      ]),
  });
}

export function useDeleteQuestionSet(role = 'admin') {
  return useMutation({
    mutationFn: (id) => deleteQuestionSet(id, role),
  });
}
