import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import AppInput from '../../../components/common/AppInput';
import AppButton from '../../../components/common/AppButton';
import RelationSelectField from '../../admin/components/RelationSelectField';
import { createEntity } from '../../admin/services/adminApi';
import { listAiOptions } from '../services/aiQuestionsApi';
import { useAiScope } from '../hooks/useAiQuestions';
import { errorMessage } from '../utils';
import { Message, SecondaryButton, styles } from './AiUi';

export default function AiAssignmentFields({
  subjectId,
  chapterId,
  onChange,
  disabled = false,
}) {
  const { key, admin } = useAiScope();
  const client = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const subjects = useQuery({
    queryKey: [...key, 'subjects'],
    queryFn: ({ signal }) => listAiOptions('subjects', null, signal),
    enabled: admin,
    staleTime: 60000,
  });
  const chapters = useQuery({
    queryKey: [...key, 'chapters', subjectId],
    queryFn: ({ signal }) => listAiOptions('chapters', subjectId, signal),
    enabled: admin && Boolean(subjectId),
    staleTime: 60000,
  });
  async function create() {
    setBusy(true);
    setError('');
    try {
      const result = await createEntity('chapters', {
        subjectId,
        name: name.trim(),
      });
      await client.invalidateQueries({
        queryKey: [...key, 'chapters', subjectId],
      });
      await client.invalidateQueries({
        queryKey: ['admin', 'chapters-options'],
      });
      onChange({ subjectId, chapterId: result.data._id });
      setCreating(false);
      setName('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={{ gap: 12 }}>
      <View
        pointerEvents={disabled ? 'none' : 'auto'}
        style={{ gap: 12, opacity: disabled ? 0.6 : 1 }}
      >
        <RelationSelectField
          label="Subject"
          value={subjectId}
          options={subjects.data || []}
          onChange={(value) => onChange({ subjectId: value, chapterId: '' })}
        />
        <RelationSelectField
          label="Chapter"
          value={chapterId}
          options={subjectId ? chapters.data || [] : []}
          onChange={(value) => onChange({ subjectId, chapterId: value })}
        />
      </View>
      {(subjects.isLoading || (subjectId && chapters.isLoading)) && (
        <Text style={styles.hint}>Loading subjects / chapters…</Text>
      )}
      {(subjects.error || chapters.error) && (
        <>
          <Message error>
            {errorMessage(subjects.error || chapters.error)}
          </Message>
          <SecondaryButton
            label="Retry options"
            onPress={() => {
              subjects.refetch();
              if (subjectId) chapters.refetch();
            }}
          />
        </>
      )}
      <SecondaryButton
        label="+ Create chapter"
        disabled={disabled || !subjectId}
        onPress={() => {
          setCreating(true);
          setError('');
        }}
      />
      <Modal
        visible={creating}
        animationType="slide"
        onRequestClose={() => {
          if (!busy) setCreating(false);
        }}
      >
        <SafeAreaView style={styles.modal}>
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.heading}>Create chapter</Text>
              <Text style={styles.text}>
                Subject: {subjects.data?.find((s) => s._id === subjectId)?.name}
              </Text>
              <AppInput
                label="Chapter name"
                value={name}
                onChangeText={setName}
                maxLength={160}
                editable={!busy}
              />
              <Message error>{error}</Message>
              <AppButton
                label="Create and select"
                loading={busy}
                disabled={name.trim().length < 2}
                onPress={create}
              />
              <SecondaryButton
                label="Cancel"
                disabled={busy}
                onPress={() => setCreating(false)}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
