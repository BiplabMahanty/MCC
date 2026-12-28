import { useState } from 'react';
import { Button, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import useAuth from '../../hooks/useAuth';
import { request } from './notificationsApi';

const controls = [
  ['enabled', 'Enable notifications', 'Control exam and result alerts for your institute.'],
  ['examPublished', 'Exam published', 'Notify eligible students when an exam is published.'],
  ['resultPublished', 'Result published', 'Notify students when their results become available.'],
];

export default function NotificationSettingsScreen({ navigation }) {
  const { user } = useAuth();
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const query = useQuery({ queryKey: ['notification-settings'], queryFn: () => request('/settings'), enabled: user?.role === 'admin' });
  const values = draft || query.data?.data;
  async function save() {
    setSaving(true); setMessage('');
    try {
      await request('/settings', { method: 'PATCH', body: Object.fromEntries(controls.map(([key]) => [key, values[key]])) });
      await query.refetch(); setDraft(null); setMessage('Settings saved.');
    } catch (error) { setMessage(error.message); }
    finally { setSaving(false); }
  }
  return <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f7fb' }}><ScrollView contentContainerStyle={{ padding: 20, gap: 20 }}>
    <Button title="Back" onPress={() => navigation.goBack()} />
    <Text style={{ fontSize: 26, fontWeight: '700' }}>Notification settings</Text>
    {user?.role !== 'admin' ? <Text>Only institute admins can change these settings.</Text> : <>
      <Text>Manage student push alerts and in-app notifications. Existing history stays available.</Text>
      {query.isLoading && <Text>Loading settings…</Text>}
      {query.error && <><Text>{query.error.message}</Text><Button title="Retry" onPress={() => query.refetch()} /></>}
      {values && <>
        {controls.map(([key, title, description]) => <View key={key} style={{ padding: 18, borderRadius: 16, backgroundColor: 'white', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ fontSize: 17, fontWeight: '600', flex: 1 }}>{title}</Text><Switch accessibilityLabel={title} value={values[key]} disabled={saving || (key !== 'enabled' && !values.enabled)} onValueChange={value => { setDraft({ ...values, [key]: value }); setMessage(''); }} /></View>
          <Text style={{ color: '#526174' }}>{description}</Text>
        </View>)}
        {!values.enabled && <Text>Both event alerts are paused. Your individual switch settings are preserved.</Text>}
        <Button title={saving ? 'Saving…' : 'Save changes'} disabled={saving || !draft} onPress={save} />
      </>}
      {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
    </>}
  </ScrollView></SafeAreaView>;
}
