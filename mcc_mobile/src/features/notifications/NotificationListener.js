import { useEffect } from 'react';
import { Alert, AppState } from 'react-native';
import { createNavigationContainerRef } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import useAuth from '../../hooks/useAuth';
import { messaging, registerDevice } from './messaging';
import { request } from './notificationsApi';
export const notificationNavigation = createNavigationContainerRef();
let pending;
export default function NotificationListener() {
  const { user } = useAuth();
  const client = useQueryClient();
  useEffect(() => {
    const instance = messaging();
    if (!instance) return;
    const api = require('@react-native-firebase/messaging');
    const receive = message => { pending = message?.data; };
    api.getInitialNotification(instance).then(message => { if (message) receive(message); }).catch(() => {});
    const unsubscribe = api.onNotificationOpenedApp(instance, receive);
    const foreground = api.onMessage(instance, message => {
      client.invalidateQueries({ queryKey: ['notifications'] });
      if (user?.role === 'student' && String(user._id || user.id) === message.data?.recipientId && !['ExamEngine', 'StudentExamEngine'].includes(notificationNavigation.getCurrentRoute()?.name)) Alert.alert(message.notification?.title || 'Notification', message.notification?.body, [{ text: 'Later' }, { text: 'Open', onPress: () => receive(message) }]);
    });
    const refresh = api.onTokenRefresh(instance, token => { if (user) request('/devices', { method: 'POST', body: { token } }).catch(() => {}); });
    if (user) registerDevice().catch(error => console.warn('Push registration failed', error.message));
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active' && user) registerDevice({ requestPermission: false }).catch(error => console.warn('Push registration failed', error.message));
    });
    const timer = setInterval(async () => {
      if (!pending || !user || !notificationNavigation.isReady() || ['ExamEngine', 'StudentExamEngine'].includes(notificationNavigation.getCurrentRoute()?.name)) return;
      const data = pending;
      pending = null;
      if (user.role !== 'student' || String(user._id || user.id) !== data.recipientId) return;
      try {
        await request(`/${data.notificationId}/read`, { method: 'PATCH' });
        notificationNavigation.navigate(data.eventType === 'resultPublished' ? 'StudentExamResult' : 'ExamDetail', { id: data.examId, examId: data.examId, role: 'student' });
      } catch (error) { Alert.alert('Notification unavailable', error.message); }
    }, 1000);
    return () => { unsubscribe(); foreground(); refresh(); appState.remove(); clearInterval(timer); };
  }, [user, client]);
  return null;
}
