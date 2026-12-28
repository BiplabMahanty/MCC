import { Pressable, Text } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { request } from './notificationsApi';
export default function NotificationBell({ navigation }) {
  const { data } = useQuery({ queryKey: ['notifications', 'count'], queryFn: () => request('/unread-count'), refetchInterval: 30000 });
  return <Pressable accessibilityLabel="Notifications and settings" onPress={() => navigation.navigate('Notifications')} style={{ padding: 12 }}><Text style={{ color: '#165dab', fontWeight: '700' }}>🔔 Notifications {data?.data > 0 ? `(${data.data})` : ''}</Text></Pressable>;
}
