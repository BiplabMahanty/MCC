import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAuth from '../../../hooks/useAuth';
import { getAiJob, getAiUsage, listAiJobs } from '../services/aiQuestionsApi';

export function useAiScope() {
  const { user } = useAuth();
  return {
    admin: user?.role === 'admin',
    userId: user?._id,
    key: ['ai-questions', user?._id],
  };
}
function useVisible() {
  const focused = useIsFocused();
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) =>
      setActive(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
  return focused && active;
}

export function useAiJob(id) {
  const { key, admin } = useAiScope();
  const visible = useVisible();
  const query = useQuery({
    queryKey: [...key, 'job', id],
    queryFn: ({ signal }) => getAiJob(id, signal),
    enabled: admin && Boolean(id),
    refetchInterval: (data) =>
      visible && ['queued', 'processing'].includes(data.state.data?.status)
        ? 2500
        : false,
    retry: 1,
  });
  const { refetch } = query;
  useFocusEffect(
    useCallback(() => {
      if (admin && id) void refetch();
    }, [admin, id, refetch]),
  );
  return query;
}
export function useAiHistory() {
  const { key, admin } = useAiScope();
  const visible = useVisible();
  const query = useQuery({
    queryKey: [...key, 'history'],
    queryFn: ({ signal }) => listAiJobs(signal),
    enabled: admin,
    refetchInterval: visible ? 10000 : false,
    retry: 1,
  });
  const { refetch } = query;
  useFocusEffect(
    useCallback(() => {
      if (admin) void refetch();
    }, [admin, refetch]),
  );
  return query;
}
export function useAiUsage() {
  const { key, admin } = useAiScope();
  return useQuery({
    queryKey: [...key, 'usage'],
    queryFn: ({ signal }) => getAiUsage(signal),
    enabled: admin,
    staleTime: 15000,
    retry: 1,
  });
}
export function useRefreshAi() {
  const client = useQueryClient();
  const { userId } = useAiScope();
  return useCallback(
    () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['ai-questions', userId] }),
        client.invalidateQueries({ queryKey: ['questions'] }),
        client.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
      ]),
    [client, userId],
  );
}
