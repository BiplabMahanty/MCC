import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import AppButton from '../../../components/common/AppButton';
import ErrorState from '../../../components/common/ErrorState';
import Loader from '../../../components/common/Loader';
import Screen from '../../../components/common/Screen';
import colors from '../../../theme/colors';
import AdminHeader from '../../admin/components/AdminHeader';
import { useExam, usePublishExam, useUnpublishExam } from '../hooks/useExams';

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      {typeof value === 'string' ? (
        <Text style={styles.rowValue}>{value ?? '—'}</Text>
      ) : (
        value
      )}
    </View>
  );
}

function subjectNames(exam) {
  const names = exam.questionSetIds?.map((set) => set.subjectId?.name).filter(Boolean) ?? [];
  return [...new Set(names)].join(', ') || exam.subjectId?.name || 'Multiple / not specified';
}

export default function ExamDetailScreen({ navigation, route }) {
  const { role, id } = route.params;
  const {
    data: exam,
    isPending,
    error,
    refetch,
    isFetching,
  } = useExam(role, id);
  const publishMutation = usePublishExam(role);
  const unpublishMutation = useUnpublishExam(role);

  if (isPending)
    return (
      <Screen>
        <Loader message="Loading exam…" />
      </Screen>
    );
  if (error)
    return (
      <Screen>
        <ErrorState
          message={error.message}
          onRetry={refetch}
          retrying={isFetching}
        />
      </Screen>
    );

  const isAdmin = role === 'admin';
  const canManage = isAdmin || role === 'teacher';
  const isStudent = role === 'student';

  async function handlePublish() {
    try {
      await publishMutation.mutateAsync(id);
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  async function handleUnpublish() {
    try {
      await unpublishMutation.mutateAsync(id);
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  }

  return (
    <Screen>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminHeader
          onBack={navigation.goBack}
          subtitle={subjectNames(exam)}
          title={exam.name}
        />

        <View style={styles.card}>
          <Row label="Type" value={exam.examType?.replace('_', ' ')} />
          <Row
            label="Mode"
            value={
              <View style={[styles.modeBadge, exam.mode === 'offline' ? styles.offlineBadge : styles.onlineBadge]}>
                <Text style={[styles.modeBadgeText, exam.mode === 'offline' ? styles.offlineBadgeText : styles.onlineBadgeText]}>
                  {exam.mode === 'offline' ? '📄 OFFLINE' : '🟢 ONLINE'}
                </Text>
              </View>
            }
          />
          <Row label="Session" value={exam.academicSession} />
          <Row label="Batch" value={exam.batchId?.name} />
          <Row label="Subjects" value={subjectNames(exam)} />
          <Row
            label="Question sets"
            value={exam.questionSetIds?.length ?? (exam.questionSetId ? 1 : 0)}
          />
          <Row
            label="Start"
            value={
              exam.startTime ? new Date(exam.startTime).toLocaleString() : '—'
            }
          />
          <Row
            label="End"
            value={exam.endTime ? new Date(exam.endTime).toLocaleString() : '—'}
          />
          <Row label="Duration" value={`${exam.durationMinutes} minutes`} />
          <Row label="Total marks" value={exam.totalMarks} />
          <Row label="Marks / question" value={exam.marksPerQuestion} />
          <Row
            label="Negative marking"
            value={
              exam.negativeMarking ? `−${exam.negativeMarks} per wrong` : 'No'
            }
          />
          <Row
            label="Questions"
            value={exam.questions?.length ?? exam.questionIds?.length ?? 0}
          />
          <Row label="Status" value={exam.status?.toUpperCase()} />
        </View>

        {exam.instructions ? (
          <View style={styles.instructions}>
            <Text style={styles.instructionsTitle}>Instructions</Text>
            <Text style={styles.instructionsText}>{exam.instructions}</Text>
          </View>
        ) : null}

        {canManage && exam.status === 'draft' && (
          <AppButton
            disabled={publishMutation.isPending}
            label={publishMutation.isPending ? 'Publishing…' : 'Publish exam'}
            onPress={handlePublish}
          />
        )}

        {canManage && exam.status === 'published' && (
          <AppButton
            disabled={unpublishMutation.isPending}
            label={
              unpublishMutation.isPending ? 'Unpublishing…' : 'Unpublish exam'
            }
            onPress={handleUnpublish}
          />
        )}

        {canManage && exam.status === 'draft' && (
          <AppButton
            label="Edit exam"
            onPress={() =>
              navigation.navigate('ExamForm', {
                role,
                id,
                prefill: {
                  name: exam.name,
                  examType: exam.examType,
                  academicSession: exam.academicSession,
                  batchId: exam.batchId?._id,
                  subjectId: exam.subjectId?._id,
                  durationMinutes: exam.durationMinutes,
                  startTime: exam.startTime,
                  endTime: exam.endTime,
                  totalMarks: exam.totalMarks,
                  marksPerQuestion: exam.marksPerQuestion,
                  negativeMarks: exam.negativeMarks,
                  instructions: exam.instructions,
                  questionSetIds: exam.questionSetIds?.map((set) => set._id ?? set) ?? (exam.questionSetId ? [exam.questionSetId] : []),
                  questionIds: exam.questionIds ?? [],
                },
              })
            }
          />
        )}

        {isStudent && exam.status === 'published' && !exam.attemptStatus && exam.mode === 'online' && (
          <AppButton
            label="Start exam"
            onPress={() => navigation.navigate('ExamInstructions', { id })}
          />
        )}

        {isStudent && exam.status === 'published' && !exam.attemptStatus && exam.mode === 'offline' && (
          <AppButton
            label="Submit OMR Sheet"
            onPress={() => navigation.navigate('OMRCamera', { examId: id, examName: exam.name })}
          />
        )}

        {isStudent && exam.attemptStatus === 'in_progress' && (
          <AppButton
            label="Continue exam"
            onPress={() => navigation.navigate('ExamEngine', { examId: id })}
          />
        )}

        {isStudent && exam.attemptStatus === 'omr_submitted' && (
          <AppButton
            label="View Result"
            onPress={() => navigation.navigate('StudentExamResult', { examId: id })}
          />
        )}

        {isStudent &&
          (exam.attemptStatus === 'submitted' || exam.attemptStatus === 'auto_submitted') && (
            <>
              <AppButton
                label="View Result"
                onPress={() => navigation.navigate('StudentExamResult', { examId: id })}
              />
              <AppButton
                label="Review Answers"
                onPress={() => navigation.navigate('ExamReview', { examId: id })}
              />
            </>
          )}

        {!isAdmin && !isStudent && (
          <AppButton
            label="Open analytics"
            onPress={() =>
              navigation.navigate('TeacherExamAnalytics', {
                examId: id,
                examName: exam.name,
              })
            }
          />
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, paddingBottom: 32 },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 2,
    padding: 16,
  },
  modeBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  onlineBadge: {
    backgroundColor: '#DCFCE7',
  },
  offlineBadge: {
    backgroundColor: '#FEF3C7',
  },
  modeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  onlineBadgeText: {
    color: '#15803D',
  },
  offlineBadgeText: {
    color: '#B45309',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  rowLabel: { color: colors.mutedText, fontSize: 14 },
  rowValue: {
    color: colors.black,
    fontSize: 14,
    fontWeight: '700',
    maxWidth: '60%',
    textAlign: 'right',
  },
  instructions: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  instructionsTitle: { color: colors.black, fontSize: 16, fontWeight: '800' },
  instructionsText: { color: colors.darkNeutral, fontSize: 14, lineHeight: 22 },
});
