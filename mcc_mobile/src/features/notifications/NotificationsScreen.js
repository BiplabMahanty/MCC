import { Alert, Button, ScrollView, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAuth from '../../hooks/useAuth';
import { request } from './notificationsApi';

export default function NotificationsScreen({ navigation }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const history = useQuery({ queryKey: ['notifications'], queryFn: () => request(), refetchInterval: 30000 });
  const refresh = () => client.invalidateQueries({ queryKey: ['notifications'] });
  async function open(item) {
    try {
      await request(`/${item._id}/read`, { method: 'PATCH' });
      refresh();
      if (user.role !== 'student' || !item.entityId) return;
      navigation.navigate(item.eventType === 'resultPublished' ? 'StudentExamResult' : 'ExamDetail', { id: item.entityId, examId: item.entityId, role: 'student' });
    } catch (error) { Alert.alert('Unable to open', error.message); }
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f7fb' }}>
    <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
      <Button title="Back" onPress={() => navigation.goBack()} />
      <Text style={{ fontSize: 26, fontWeight: '700' }}>Notifications</Text>
      {user.role === 'admin' && <Button title="Notification settings" onPress={() => navigation.navigate('NotificationSettings')} />}
      {history.error && <Text>{history.error.message}</Text>}
      <Button title="Refresh" onPress={() => history.refetch()} />
      <Button title="Mark all read" onPress={async () => { try { await request('/read-all', { method: 'PATCH' }); refresh(); } catch (error) { Alert.alert('Unable to update', error.message); } }} />
      {history.isLoading && <Text>Loading…</Text>}
      {history.data?.data?.length === 0 && <Text>No notifications yet.</Text>}
      {history.data?.data?.map(item => <Pressable key={item._id} onPress={() => open(item)} style={{ padding: 18, borderRadius: 14, backgroundColor: item.readAt ? 'white' : '#e3efff' }}><Text style={{ fontWeight: '700', fontSize: 17 }}>{item.title}</Text><Text style={{ marginVertical: 8 }}>{item.body}</Text><Text>{new Date(item.createdAt).toLocaleString()}</Text></Pressable>)}
    </ScrollView>
  </SafeAreaView>;
}
