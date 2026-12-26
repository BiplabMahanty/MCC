import { useInfiniteQuery } from '@tanstack/react-query';
import { listQuestionSets } from '../services/examsApi';

export function useQuestionSets(params = {}, role = 'admin', enabled = true) {
  return useInfiniteQuery({
    queryKey: ['question-sets', params],
    queryFn: ({ pageParam = 1 }) =>
      listQuestionSets({ ...params, page: pageParam, limit: 20 }, role),
    getNextPageParam: (lastPage) => {
      const { page, totalPages } = lastPage.pagination || {};
      return page < totalPages ? page + 1 : undefined;
    },
    initialPageParam: 1,
    enabled,
  });
}
