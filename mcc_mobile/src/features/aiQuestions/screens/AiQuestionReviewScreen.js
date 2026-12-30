import { useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePreventRemove } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import Screen from '../../../components/common/Screen';
import Loader from '../../../components/common/Loader';
import AppButton from '../../../components/common/AppButton';
import AdminHeader from '../../admin/components/AdminHeader';
import AiAssignmentFields from '../components/AiAssignmentFields';
import AiDraftReviewModal from '../components/AiDraftReviewModal';
import QuestionRenderer from '../../questions/components/QuestionRenderer';
import { Message, SecondaryButton, styles } from '../components/AiUi';
import { useAiJob, useAiScope, useRefreshAi } from '../hooks/useAiQuestions';
import {
  commitAiDrafts,
  retryAiJob,
  saveAiDraft,
} from '../services/aiQuestionsApi';
import { batches, draftStatus, draftTitle, errorMessage } from '../utils';

export default function AiQuestionReviewScreen({ navigation, route }) {
  const jobId = route.params?.jobId;
  const { admin } = useAiScope();
  const query = useAiJob(jobId);
  const refresh = useRefreshAi();
  const [selection, setSelection] = useState([]);
  const [editing, setEditing] = useState(null);
  const [assigning, setAssigning] = useState(false);
  const [assignment, setAssignment] = useState({
    subjectId: '',
    chapterId: '',
  });
  const [showSources, setShowSources] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const job = query.data;
  const processing = ['queued', 'processing'].includes(job?.status);
  const drafts = job?.drafts || [];
  const selected = drafts.filter(
    (d) => selection.includes(d._id) && !d.savedQuestionId && !d.discarded,
  );
  const selectable = drafts.filter((d) => !d.savedQuestionId && !d.discarded);
  usePreventRemove(busy || Boolean(editing), () =>
    Alert.alert(
      'Finish the current action',
      editing
        ? 'Close the question editor before leaving this screen.'
        : 'Wait for the current save to finish.',
    ),
  );

  async function action(work) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await work();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      await refresh();
      lock.current = false;
      setBusy(false);
    }
  }
  function saveSelected() {
    void action(async () => {
      let count = 0;
      const failures = [];
      try {
        for (const batch of batches(selected.map((d) => d._id))) {
          const result = await commitAiDrafts(jobId, batch);
          count += result.filter((item) => item.questionId).length;
          failures.push(...result.filter((item) => item.error));
          setNotice(`Saved ${count} of ${selected.length} selected questions…`);
        }
        setSelection(failures.map((item) => item.draftId));
        setNotice(
          `Saved ${count} questions to the bank.${failures.length ? ` ${failures.length} still need attention.` : ''}`,
        );
        if (failures.length)
          setError(
            failures
              .slice(0, 5)
              .map((item) => item.error)
              .join('\n'),
          );
      } catch (err) {
        setNotice(
          `${count} questions confirmed saved. Retry safely after reconnecting; saved drafts will not be duplicated.`,
        );
        throw err;
      }
    });
  }
  function skip(draft) {
    void action(async () => {
      await saveAiDraft(jobId, {
        ...draft,
        reviewed: false,
        discarded: !draft.discarded,
      });
      setSelection((current) => current.filter((id) => id !== draft._id));
    });
  }
  function assign() {
    void action(async () => {
      let count = 0;
      for (const draft of selected) {
        await saveAiDraft(jobId, {
          ...draft,
          reviewed: false,
          question: { ...draft.question, ...assignment },
        });
        count += 1;
        setNotice(`Assigned ${count} of ${selected.length} drafts.`);
      }
      setAssigning(false);
      setNotice(
        `Assigned ${count} drafts. They can now be selected and saved.`,
      );
    });
  }
  if (!admin)
    return (
      <Screen>
        <Message error>
          AI questions are available to administrators only.
        </Message>
      </Screen>
    );
  if (!jobId)
    return (
      <Screen>
        <Message error>No AI job selected.</Message>
        <SecondaryButton label="Back" onPress={navigation.goBack} />
      </Screen>
    );
  if (query.isPending)
    return (
      <Screen>
        <Loader message="Loading questions…" />
      </Screen>
    );
  if (!job)
    return (
      <Screen>
        <Message error>{errorMessage(query.error)}</Message>
        <SecondaryButton label="Retry" onPress={query.refetch} />
        <SecondaryButton label="Back" onPress={navigation.goBack} />
      </Screen>
    );
  return (
    <Screen>
      <StatusBar style="dark" />
      <FlatList
        data={drafts}
        keyExtractor={(draft) => draft._id}
        contentContainerStyle={styles.content}
        extraData={{ selection, busy, processing }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={query.isFetching && !processing}
            onRefresh={query.refetch}
          />
        }
        ListHeaderComponent={
          <View style={styles.content}>
            <AdminHeader
              title="Review AI questions"
              subtitle={`${job.settings.subjectName} → ${job.settings.chapterName}`}
              onBack={navigation.goBack}
              actionLabel="History"
              onAction={
                busy
                  ? undefined
                  : () => navigation.navigate('AiQuestionHistory')
              }
            />
            <View style={styles.card}>
              <Text style={styles.heading}>{job.settings.topic}</Text>
              <Text style={styles.text}>
                {job.status} · {drafts.length} drafts · {job.batches} batches
                completed
              </Text>
              {processing && (
                <Text accessibilityLiveRegion="polite" style={styles.hint}>
                  Processing on the server. You can leave and return from AI
                  history.
                </Text>
              )}
              {job.error && <Message error>{job.error}</Message>}
              {job.status === 'failed' && job.retryable && (
                <AppButton
                  label="Retry remaining work"
                  loading={busy}
                  onPress={() => action(() => retryAiJob(jobId))}
                />
              )}
              {job.warnings?.length > 0 && (
                <Message>{job.warnings.join('\n')}</Message>
              )}
              {job.sources.length > 0 && (
                <SecondaryButton
                  label="View original pages / answer keys"
                  onPress={() => setShowSources(true)}
                />
              )}
            </View>
            {query.error && (
              <Message error>{errorMessage(query.error)}</Message>
            )}
            {drafts.length > 0 && (
              <View style={styles.card}>
                <View style={styles.row}>
                  <SecondaryButton
                    label={`Select all (${selectable.length})`}
                    disabled={busy || processing}
                    onPress={() => setSelection(selectable.map((d) => d._id))}
                  />
                  <SecondaryButton
                    label="Clear selection"
                    disabled={busy}
                    onPress={() => setSelection([])}
                  />
                </View>
                <AppButton
                  label={`Save selected (${selected.length})`}
                  loading={busy}
                  disabled={processing || !selected.length}
                  onPress={saveSelected}
                />
                <SecondaryButton
                  label="Change selected drafts’ chapter"
                  disabled={busy || processing || !selected.length}
                  onPress={() => {
                    setAssignment({
                      subjectId: job.settings.subjectId,
                      chapterId: job.settings.chapterId,
                    });
                    setAssigning(true);
                  }}
                />
                <Text style={styles.hint}>
                  Questions are ready to save without individual approval. Edit
                  or skip any question if needed. Saved questions are active.
                  Questions with validation issues need correction before
                  saving.
                </Text>
              </View>
            )}
            <Message error>{error}</Message>
            <Message>{notice}</Message>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.hint}>
            {processing
              ? 'Questions will appear as batches finish.'
              : 'No drafts extracted. Check the job message and source photos.'}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.heading}>
              Question {item.originalNumber || '—'}
            </Text>
            <QuestionRenderer question={item.question} showAnswer />
            <Text style={styles.text}>
              {Number.isInteger(item.question.correctOptionIndex) &&
              item.question.options?.[item.question.correctOptionIndex]
                ? `Correct answer: ${String.fromCharCode(65 + item.question.correctOptionIndex)}`
                : 'Correct answer: missing — edit to select an answer.'}
            </Text>
            <Text style={styles.hint}>
              {draftStatus(item)} · {item.warnings.length} warnings ·{' '}
              {item.errors.length} validation issues
            </Text>
            <View style={styles.row}>
              {!item.savedQuestionId && !item.discarded && (
                <SecondaryButton
                  label={selection.includes(item._id) ? 'Selected' : 'Select'}
                  selected={selection.includes(item._id)}
                  disabled={busy || processing}
                  onPress={() =>
                    setSelection((current) =>
                      current.includes(item._id)
                        ? current.filter((id) => id !== item._id)
                        : [...current, item._id],
                    )
                  }
                />
              )}
              <SecondaryButton
                label={item.savedQuestionId ? 'View saved draft' : 'Edit'}
                disabled={busy || processing || item.discarded}
                onPress={() => setEditing(item)}
              />
              {!item.savedQuestionId && (
                <SecondaryButton
                  label={item.discarded ? 'Restore' : 'Skip'}
                  disabled={busy || processing}
                  onPress={() => skip(item)}
                />
              )}
            </View>
            {job.mode === 'generate' &&
              !item.savedQuestionId &&
              !item.discarded && (
                <SecondaryButton
                  label="Generate an alternative"
                  disabled={busy || processing}
                  onPress={() =>
                    navigation.push('AiQuestions', {
                      mode: 'generate',
                      defaults: {
                        subjectId: item.question.subjectId,
                        chapterId: item.question.chapterId,
                        topic: item.question.topic,
                        difficulty: item.question.difficulty,
                        language: job.settings.language,
                        count: '1',
                        guidance:
                          `Create a different question. Avoid: ${draftTitle(item)}. ${job.settings.guidance}`.slice(
                            0,
                            2000,
                          ),
                      },
                    })
                  }
                />
              )}
          </View>
        )}
      />
      {editing && (
        <AiDraftReviewModal
          key={editing._id}
          draft={editing}
          job={job}
          onClose={() => setEditing(null)}
          onSaved={() => {
            void refresh();
          }}
        />
      )}
      <Modal
        visible={assigning}
        animationType="slide"
        onRequestClose={() => {
          if (!busy) setAssigning(false);
        }}
      >
        <SafeAreaView style={styles.modal}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.heading}>
              Assign {selected.length} selected drafts
            </Text>
            <AiAssignmentFields
              {...assignment}
              onChange={setAssignment}
              disabled={busy}
            />
            <Message error>{error}</Message>
            <AppButton
              label="Apply subject and chapter"
              loading={busy}
              disabled={!assignment.subjectId || !assignment.chapterId}
              onPress={assign}
            />
            <SecondaryButton
              label="Cancel"
              disabled={busy}
              onPress={() => setAssigning(false)}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <Modal
        visible={showSources}
        animationType="slide"
        onRequestClose={() => setShowSources(false)}
      >
        <SafeAreaView style={styles.modal}>
          <ScrollView contentContainerStyle={styles.content}>
            <SecondaryButton
              label="Close source images"
              onPress={() => setShowSources(false)}
            />
            {job.sources.map((source, index) => (
              <View style={styles.card} key={`${source.storageKey}-${index}`}>
                <Text style={styles.text}>
                  {index + 1}.{' '}
                  {source.role === 'answerKey' ? 'Answer key' : 'Question page'}
                </Text>
                <Image
                  accessibilityLabel={`Source ${index + 1}`}
                  source={{ uri: source.url }}
                  style={{ width: '100%', height: 400 }}
                  resizeMode="contain"
                />
                <SecondaryButton
                  label="Open full-size image"
                  onPress={() =>
                    Linking.openURL(source.url).catch(() =>
                      Alert.alert(
                        'Could not open image',
                        'Check your connection and try again.',
                      ),
                    )
                  }
                />
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </Screen>
  );
}
