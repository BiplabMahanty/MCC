import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AdminHeader from '../components/AdminHeader';
import { listEntities, getTeacherPermissions, updateTeacherPermissions } from '../services/adminApi';
import Screen from '../../../components/common/Screen';
import colors from '../../../theme/colors';

const GROUPS = [
  { label: 'Questions', items: [['question.view', 'View'], ['question.create', 'Create'], ['question.update', 'Update'], ['question.delete', 'Delete'], ['question.bulk_create', 'Bulk create']] },
  { label: 'Question sets', items: [['question_set.view', 'View'], ['question_set.create', 'Create'], ['question_set.update', 'Update'], ['question_set.delete', 'Delete']] },
  { label: 'Exams', items: [['exam.view', 'View'], ['exam.create', 'Create'], ['exam.update', 'Update'], ['exam.delete', 'Delete'], ['exam.publish', 'Publish'], ['exam.unpublish', 'Unpublish']] },
  { label: 'Results', items: [['result.view', 'View'], ['result.publish', 'Publish'], ['result.unpublish', 'Unpublish']] },
];

export default function TeacherPermissionsScreen({ navigation }) {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState('');
  const [permissions, setPermissions] = useState([]);
  const teachersQuery = useQuery({ queryKey: ['admin', 'teachers', 'permission-options'], queryFn: ({ signal }) => listEntities('teachers', { page: 1, limit: 100, isActive: true }, signal) });
  const teachers = teachersQuery.data?.data || [];
  const selectedTeacher = useMemo(() => teachers.find((teacher) => teacher._id === selectedId), [teachers, selectedId]);
  const permissionsQuery = useQuery({ queryKey: ['admin', 'teacher-permissions', selectedId], queryFn: ({ signal }) => getTeacherPermissions(selectedId, signal), enabled: Boolean(selectedId) });
  const saveMutation = useMutation({ mutationFn: ({ id, values }) => updateTeacherPermissions(id, values), onSuccess: (result) => queryClient.setQueryData(['admin', 'teacher-permissions', selectedId], result) });

  useEffect(() => {
    if (!selectedId && teachers[0]?._id) setSelectedId(teachers[0]._id);
  }, [selectedId, teachers]);

  useEffect(() => {
    setPermissions(permissionsQuery.data?.data?.permissions || []);
  }, [permissionsQuery.data, selectedId]);

  const toggle = (permission) => setPermissions((current) => current.includes(permission) ? current.filter((item) => item !== permission) : [...current, permission]);
  const save = async () => {
    try {
      await saveMutation.mutateAsync({ id: selectedId, values: permissions });
      Alert.alert('Saved', 'Teacher permissions updated successfully.');
    } catch (error) {
      Alert.alert('Error', error.message || 'Could not update permissions.');
    }
  };

  return (
    <Screen>
      <StatusBar style="dark" />
      <AdminHeader title="Teacher Permissions" subtitle="Control teacher exam actions" onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Select teacher</Text>
        {teachersQuery.isPending ? <ActivityIndicator color={colors.primary} /> : null}
        {teachersQuery.error ? <Text style={styles.error}>{teachersQuery.error.message}</Text> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.teacherRow}>
          {teachers.map((teacher) => <Pressable key={teacher._id} onPress={() => setSelectedId(teacher._id)} style={[styles.teacherChip, selectedId === teacher._id && styles.teacherChipActive]}><Text style={[styles.teacherName, selectedId === teacher._id && styles.activeText]}>{teacher.name}</Text><Text style={[styles.teacherEmail, selectedId === teacher._id && styles.activeText]}>{teacher.email}</Text></Pressable>)}
        </ScrollView>
        {selectedTeacher && (permissionsQuery.isPending ? <ActivityIndicator color={colors.primary} /> : <>
          <Text style={styles.selectedTitle}>{selectedTeacher.name}</Text>
          {GROUPS.map((group) => <View key={group.label} style={styles.group}><Text style={styles.groupTitle}>{group.label}</Text>{group.items.map(([value, label]) => <Pressable key={value} onPress={() => toggle(value)} style={styles.permissionRow}><View style={[styles.checkbox, permissions.includes(value) && styles.checkboxActive]}>{permissions.includes(value) ? <Text style={styles.check}>✓</Text> : null}</View><Text style={styles.permissionText}>{label}</Text></Pressable>)}</View>)}
          <Pressable onPress={save} disabled={saveMutation.isPending} style={[styles.saveButton, saveMutation.isPending && styles.disabled]}><Text style={styles.saveText}>{saveMutation.isPending ? 'Saving...' : 'Save permissions'}</Text></Pressable>
        </>)}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, paddingBottom: 32 },
  label: { color: colors.dashSubText, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  teacherRow: { gap: 10, paddingBottom: 4 },
  teacherChip: { backgroundColor: colors.dashCard, borderColor: colors.dashBorder, borderRadius: 12, borderWidth: 1, minWidth: 150, padding: 12 },
  teacherChipActive: { backgroundColor: colors.dashGreen, borderColor: colors.dashGreen },
  teacherName: { color: colors.dashText, fontSize: 13, fontWeight: '800' },
  teacherEmail: { color: colors.dashSubText, fontSize: 10, marginTop: 3 },
  activeText: { color: colors.white },
  selectedTitle: { color: colors.dashText, fontSize: 20, fontWeight: '900', marginTop: 4 },
  group: { backgroundColor: colors.dashCard, borderColor: colors.dashBorder, borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  groupTitle: { color: colors.dashText, fontSize: 15, fontWeight: '900', padding: 14 },
  permissionRow: { alignItems: 'center', borderTopColor: colors.dashBorder, borderTopWidth: 1, flexDirection: 'row', gap: 10, padding: 13 },
  checkbox: { alignItems: 'center', borderColor: colors.dashBorder, borderRadius: 5, borderWidth: 1, height: 22, justifyContent: 'center', width: 22 },
  checkboxActive: { backgroundColor: colors.dashGreen, borderColor: colors.dashGreen },
  check: { color: colors.white, fontSize: 15, fontWeight: '900' },
  permissionText: { color: colors.dashText, fontSize: 14 },
  saveButton: { alignItems: 'center', backgroundColor: colors.dashGreen, borderRadius: 12, padding: 14 },
  saveText: { color: colors.white, fontSize: 14, fontWeight: '900' },
  disabled: { opacity: 0.6 },
  error: { color: colors.error, paddingVertical: 8 },
});
