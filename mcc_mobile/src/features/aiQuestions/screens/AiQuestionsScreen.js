import { useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import AppButton from '../../../components/common/AppButton';
import AppInput from '../../../components/common/AppInput';
import Screen from '../../../components/common/Screen';
import AdminHeader from '../../admin/components/AdminHeader';
import AiAssignmentFields from '../components/AiAssignmentFields';
import AiPhotoPicker from '../components/AiPhotoPicker';
import { Message, SecondaryButton, styles } from '../components/AiUi';
import { useAiScope, useAiUsage, useRefreshAi } from '../hooks/useAiQuestions';
import { createAiJob } from '../services/aiQuestionsApi';
import { errorMessage, newRequestId, setupError } from '../utils';

export default function AiQuestionsScreen({ navigation, route }) {
  const { admin } = useAiScope();
  const usage = useAiUsage();
  const refresh = useRefreshAi();
  const defaults = route.params?.defaults || {};
  const [mode, setMode] = useState(route.params?.mode || 'scan');
  const [settings, setSettings] = useState({
    subjectId: '',
    chapterId: '',
    topic: '',
    difficulty: 'medium',
    language: 'English',
    guidance: '',
    count: '10',
    ...defaults,
  });
  const [sources, setSources] = useState([]);
  const [sourceRole, setSourceRole] = useState('page');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const requestRef = useRef(null);
  const lock = useRef(false);
  const busy = submitting || uploading;
  usePreventRemove(busy, () =>
    Alert.alert(
      'Please wait',
      'Wait for the current upload or request to finish.',
    ),
  );
  function patch(fields) {
    setSettings((current) => ({ ...current, ...fields }));
  }
  async function start() {
    if (lock.current) return;
    const validation = setupError(
      settings,
      mode,
      mode === 'scan' ? sources : [],
    );
    if (validation) {
      setError(validation);
      return;
    }
    lock.current = true;
    setSubmitting(true);
    setError('');
    const body = {
      ...settings,
      topic: settings.topic.trim(),
      count: Number(settings.count),
      mode,
      sources:
        mode === 'scan'
          ? sources.map(({ storageKey, mimeType, role }) => ({
              storageKey,
              mimeType,
              role,
            }))
          : [],
    };
    const signature = JSON.stringify(body);
    if (requestRef.current?.signature !== signature)
      requestRef.current = { signature, id: newRequestId() };
    try {
      const job = await createAiJob({
        ...body,
        requestId: requestRef.current.id,
      });
      requestRef.current = null;
      setSources([]);
      void refresh();
      navigation.navigate('AiQuestionReview', { jobId: job._id });
    } catch (err) {
      setError(
        `${errorMessage(err)}\nIf the connection dropped after starting, check AI history before creating another job.`,
      );
    } finally {
      lock.current = false;
      setSubmitting(false);
    }
  }
  if (!admin)
    return (
      <Screen>
        <Message error>
          AI questions are available to administrators only.
        </Message>
      </Screen>
    );
  return (
    <Screen>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <AdminHeader
            title="AI Questions"
            subtitle="Scan printed pages or generate new practice questions."
            onBack={navigation.goBack}
            actionLabel="History"
            onAction={
              busy ? undefined : () => navigation.navigate('AiQuestionHistory')
            }
          />
          <View style={styles.card}>
            <Text style={styles.text}>
              {usage.data?.model || 'Gemini'} · This month: $
              {Number(usage.data?.spentUsd || 0).toFixed(4)} / $
              {usage.data?.budgetUsd ?? '—'}
            </Text>
            <Text style={styles.hint}>
              Estimated API usage. Reserved: $
              {Number(usage.data?.reservedUsd || 0).toFixed(4)}.
            </Text>
          </View>
          {usage.error && <Message error>{errorMessage(usage.error)}</Message>}
          {usage.data?.configured === false && (
            <Message error>
              The backend Gemini key is missing. Configure it on the server and
              restart the backend.
            </Message>
          )}
          <View style={styles.row}>
            <SecondaryButton
              label="Scan pages"
              selected={mode === 'scan'}
              disabled={busy}
              onPress={() => setMode('scan')}
            />
            <SecondaryButton
              label="Generate"
              selected={mode === 'generate'}
              disabled={busy}
              onPress={() => setMode('generate')}
            />
          </View>
          <View style={styles.card} pointerEvents={busy ? 'none' : 'auto'}>
            <AiAssignmentFields
              subjectId={settings.subjectId}
              chapterId={settings.chapterId}
              onChange={patch}
              disabled={busy}
            />
            <AppInput
              label="Topic"
              maxLength={120}
              value={settings.topic}
              onChangeText={(topic) => patch({ topic })}
            />
            <Text style={styles.text}>
              {mode === 'scan' ? 'Default difficulty' : 'Difficulty'}
            </Text>
            <View style={styles.row}>
              {['easy', 'medium', 'hard'].map((level) => (
                <SecondaryButton
                  key={level}
                  label={level}
                  selected={settings.difficulty === level}
                  onPress={() => patch({ difficulty: level })}
                />
              ))}
            </View>
            {mode === 'generate' && (
              <>
                <AppInput
                  label="Number of questions (1–50)"
                  keyboardType="number-pad"
                  value={String(settings.count)}
                  onChangeText={(count) => patch({ count })}
                  maxLength={2}
                />
                <AppInput
                  label="Language"
                  value={settings.language}
                  onChangeText={(language) => patch({ language })}
                  maxLength={60}
                />
                <AppInput
                  label="Class, exam, or syllabus guidance"
                  multiline
                  style={{ minHeight: 100, textAlignVertical: 'top' }}
                  value={settings.guidance}
                  onChangeText={(guidance) => patch({ guidance })}
                  maxLength={2000}
                  placeholder="Example: Class 10 board exam; include word problems."
                />
              </>
            )}
          </View>
          {mode === 'scan' && (
            <View style={styles.card}>
              <Text style={styles.heading}>Question pages</Text>
              <Text style={styles.hint}>
                No 80-question limit. Add up to 10 images per job. For dense
                pages, use clear column/section photos. Add separate answer-key
                photos when needed.
              </Text>
              <View style={styles.row}>
                <SecondaryButton
                  label="Question page"
                  selected={sourceRole === 'page'}
                  disabled={busy}
                  onPress={() => setSourceRole('page')}
                />
                <SecondaryButton
                  label="Answer key"
                  selected={sourceRole === 'answerKey'}
                  disabled={busy}
                  onPress={() => setSourceRole('answerKey')}
                />
              </View>
              <AiPhotoPicker
                disabled={
                  submitting ||
                  sources.length >= 10 ||
                  (sourceRole === 'answerKey' &&
                    sources.filter((s) => s.role === 'answerKey').length >= 2)
                }
                onBusyChange={setUploading}
                onUploaded={(image) =>
                  setSources((previous) => [
                    ...previous,
                    { ...image, role: sourceRole },
                  ])
                }
              />
              <Text style={styles.hint}>
                {sources.length}/10 images ·{' '}
                {sources.filter((s) => s.role === 'answerKey').length}/2 answer
                keys
              </Text>
              {sources.map((source, index) => (
                <View key={`${source.storageKey}-${index}`} style={{ gap: 8 }}>
                  <Image
                    accessibilityLabel={`Uploaded source ${index + 1}`}
                    source={{ uri: source.url }}
                    style={styles.thumbnail}
                    resizeMode="contain"
                  />
                  <Text style={styles.text}>
                    {index + 1}.{' '}
                    {source.role === 'answerKey'
                      ? 'Answer key'
                      : 'Question page'}
                  </Text>
                  <SecondaryButton
                    label="Remove image"
                    disabled={busy}
                    onPress={() =>
                      setSources((current) =>
                        current.filter((_, i) => i !== index),
                      )
                    }
                  />
                </View>
              ))}
            </View>
          )}
          <Message error>{error}</Message>
          <AppButton
            label={
              mode === 'scan'
                ? 'Extract questions'
                : `Generate ${settings.count || '…'} questions`
            }
            disabled={uploading || usage.data?.configured === false}
            loading={submitting}
            onPress={start}
          />
          <Text style={styles.hint}>
            AI results stay as drafts until you review and save them. Processing
            and spending limits apply.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
