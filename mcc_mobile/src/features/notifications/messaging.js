import { Platform, PermissionsAndroid } from 'react-native';
import { request } from './notificationsApi';
let messagingModule;
export function messaging() {
  if (Platform.OS !== 'android') return null;
  try {
    messagingModule = require('@react-native-firebase/messaging');
    return messagingModule.getMessaging();
  } catch { return null; }
}
export async function unregisterDevice() {
  const instance = messaging();
  if (!instance) return;
  try { await request('/devices', { method: 'DELETE', body: { token: await messagingModule.getToken(instance) } }); } finally { await messagingModule.deleteToken(instance); }
}
export async function registerDevice({ requestPermission = true } = {}) {
  const instance = messaging();
  if (!instance) return;
  if (Platform.Version >= 33) {
    const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
    const granted = await PermissionsAndroid.check(permission);
    if (!granted && (!requestPermission || await PermissionsAndroid.request(permission) !== PermissionsAndroid.RESULTS.GRANTED)) return;
  }
  await request('/devices', { method: 'POST', body: { token: await messagingModule.getToken(instance) } });
}
