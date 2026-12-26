import { useMemo, useState } from 'react';
import { FlashList } from '@shopify/flash-list';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import EmptyState from '../../../components/common/EmptyState';
import ErrorState from '../../../components/common/ErrorState';
import Loader from '../../../components/common/Loader';
import Screen from '../../../components/common/Screen';
import colors from '../../../theme/colors';
import AdminHeader from '../../admin/components/AdminHeader';
import StudentPageHeader from '../../portal/components/StudentPageHeader';
import {
  useDeleteExam,
  useExams,
  usePublishExam,
  useUnpublishExam,
  useDuplicateExam,
} from '../hooks/useExams';
import ExamReplicaModal from '../components/ExamReplicaModal';
import { saveExamPaper, shareExamPaper } from '../services/examPaperActions';
import useAuth from '../../../hooks/useAuth';

const STATUS_FILTERS = [
  { label: 'All', value: undefined },
  { label: 'Draft', value: 'draft' },
  { label: 'Published', value: 'published' },
];

function statusColor(status) {
  if (status === 'published') return colors.dashUp;
  if (status === 'cancelled') return '#DC2626';
  return colors.dashSubText;
}

function statusBg(status) {
  if (status === 'published') return '#DCFCE7';
  if (status === 'cancelled') return '#FEE2E2';
  return '#F3F4F6';
}

function subjectSummary(item) {
  const names = item.questionSetIds?.map((set) => set.subjectId?.name).filter(Boolean) ?? [];
  return [...new Set(names)].join(', ') || item.subjectId?.name || 'Multiple subjects';
}

// ── Student exam card ────────────────────────────────────────────────────────
function StudentExamCard({ item, onPress }) {
  const start = item.startTime
    ? new Date(item.startTime).toLocaleString('en-IN')
    : '—';
  const sc = statusColor(item.status);
  const sb = statusBg(item.status);

  const submitted =
    item.attemptStatus === 'submitted' ||
    item.attemptStatus === 'auto_submitted';
  const inProgress = item.attemptStatus === 'in_progress';

  return (
    <Pressable
      style={({ pressed }) => [styles.sCard, pressed && { opacity: 0.7 }]}
      onPress={onPress}
    >
      <View style={styles.sCardTop}>
        <View
          style={[
            styles.sCardIconCircle,
            { backgroundColor: colors.iconBgPurple },
          ]}
        >
          <Text style={{ fontSize: 20 }}>📋</Text>
        </View>
        <View style={styles.sCardBody}>
          <Text style={styles.sCardName} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={styles.sCardMeta}>
            {item.batchId?.name} · {subjectSummary(item)}
          </Text>
        </View>
        <View style={styles.sBadgeCol}>
          <View style={[styles.sBadge, { backgroundColor: sb }]}>
            <Text style={[styles.sBadgeText, { color: sc }]}>
              {item.status?.toUpperCase()}
            </Text>
          </View>
          {item.mode === 'offline' && (
            <View style={[styles.sBadge, { backgroundColor: '#FEF3C7' }]}>
              <Text style={[styles.sBadgeText, { color: '#B45309' }]}>
                📄 OFFLINE
              </Text>
            </View>
          )}
          {item.mode === 'online' && (
            <View style={[styles.sBadge, { backgroundColor: '#DCFCE7' }]}>
              <Text style={[styles.sBadgeText, { color: '#15803D' }]}>
                🟢 ONLINE
              </Text>
            </View>
          )}
          {submitted && (
            <View style={[styles.sBadge, { backgroundColor: '#DCFCE7' }]}>
              <Text style={[styles.sBadgeText, { color: colors.dashUp }]}>
                ✓ SUBMITTED
              </Text>
            </View>
          )}
          {inProgress && (
            <View style={[styles.sBadge, { backgroundColor: '#FEF3C7' }]}>
              <Text style={[styles.sBadgeText, { color: '#D97706' }]}>
                IN PROGRESS
              </Text>
            </View>
          )}
        </View>
      </View>
      <View style={styles.sCardFooter}>
        <Text style={styles.sCardFooterText}>📅 {start}</Text>
        <Text style={styles.sCardFooterText}>
          ⏱ {item.durationMinutes} min · {item.totalMarks} marks
        </Text>
      </View>
    </Pressable>
  );
}

// ── Admin/Teacher exam card ──────────────────────────────────────────────────────
function AdminExamItem({
  item,
  role,
  onPress,
  onPublish,
  onUnpublish,
  onDelete,
  onReplica,
  onDownload,
  onShare,
  busyAction,
  publishPending,
  unpublishPending,
  canPublish,
  canUnpublish,
}) {
  const start = item.startTime
    ? new Date(item.startTime).toLocaleString()
    : '—';
  const published = item.status === 'published';
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={styles.cardName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={[styles.badge, { color: statusColor(item.status) }]}>
          {item.status?.toUpperCase()}
        </Text>
      </View>
      <Text style={styles.cardMeta}>
        {item.batchId?.name} · {subjectSummary(item)}
      </Text>
      <Text style={styles.cardMeta}>{start}</Text>
      <Text style={styles.cardMeta}>
        {item.durationMinutes} min · {item.totalMarks} marks
      </Text>
      {(role === 'admin' || canPublish || canUnpublish) && (
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={onReplica}>
            <Text style={styles.actionReplica}>Replica</Text>
          </Pressable>
          {item.status === 'draft' && canPublish && (
            <Pressable
              accessibilityRole="button"
              disabled={publishPending}
              onPress={onPublish}
            >
              <Text style={styles.actionPublish}>
                {publishPending ? 'Publishing…' : 'Publish'}
              </Text>
            </Pressable>
          )}
          {item.status === 'published' && canUnpublish && (
            <Pressable
              accessibilityRole="button"
              disabled={unpublishPending}
              onPress={onUnpublish}
            >
              <Text style={styles.actionUnpublish}>
                {unpublishPending ? 'Unpublishing…' : 'Unpublish'}
              </Text>
            </Pressable>
          )}
          {item.status === 'draft' && (
            <Pressable accessibilityRole="button" onPress={onDelete}>
              <Text style={styles.actionDelete}>Delete</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            disabled={!!busyAction}
            onPress={(event) => {
              event.stopPropagation();
              onDownload();
            }}
          >
            <Text
              style={[
                styles.actionDownload,
                !published && styles.actionDisabled,
              ]}
            >
              {busyAction === 'download' ? 'Downloading…' : 'Download'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={!!busyAction}
            onPress={(event) => {
              event.stopPropagation();
              onShare();
            }}
          >
            <Text
              style={[styles.actionShare, !published && styles.actionDisabled]}
            >
              {busyAction === 'share' ? 'Preparing…' : 'Share'}
            </Text>
          </Pressable>
        </View>
      )}
    </Pressable>
  );
}

export default function ExamListScreen({ navigation, route }) {
  const { user, can } = useAuth();
  const role =
    route.params?.role ??
    (route.name === 'StudentExamList'
      ? 'student'
      : route.name === 'TeacherExamList'
        ? 'teacher'
        : route.name === 'AdminExamList'
          ? 'admin'
          : undefined);
  const admin = role === 'admin';
  const canPublish = admin || can('exam.publish');
  const canUnpublish = admin || can('exam.unpublish');
  const isStudent = role === 'student';
  const [status, setStatus] = useState(undefined);
  const [replicatingExam, setReplicatingExam] = useState(null);
  const [paperAction, setPaperAction] = useState(null);
  const [publishingExamId, setPublishingExamId] = useState(null);
  const [unpublishingExamId, setUnpublishingExamId] = useState(null);
  // Fetch exams in predictable pages. The next page is appended when the list
  // reaches the end, so the user sees 1-25, then 26-50, and so on.
  const query = useExams(role, { status, limit: 25 });
  const publishMutation = usePublishExam(role);
  const unpublishMutation = useUnpublishExam(role);
  const deleteMutation = useDeleteExam(role);
  const duplicateMutation = useDuplicateExam();

  const items = useMemo(
    () => query.data?.pages.flatMap((p) => p.data) ?? [],
    [query.data],
  );

  function confirmDelete(id) {
    Alert.alert('Delete exam?', 'Draft exams only.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteMutation.mutateAsync(id);
          } catch (e) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);
  }

  async function handlePublish(id) {
    setPublishingExamId(id);
    try {
      await publishMutation.mutateAsync(id);
    } catch (e) {
      Alert.alert('Publish failed', e.message);
    } finally {
      setPublishingExamId(null);
    }
  }

  async function handleUnpublish(id) {
    setUnpublishingExamId(id);
    try {
      await unpublishMutation.mutateAsync(id);
    } catch (e) {
      Alert.alert('Unpublish failed', e.message);
    } finally {
      setUnpublishingExamId(null);
    }
  }

  async function handleDuplicate(payload) {
    try {
      await duplicateMutation.mutateAsync({
        id: replicatingExam._id,
        body: payload,
      });
      setReplicatingExam(null);
      Alert.alert('Success', 'Exam duplicated successfully');
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to duplicate exam');
    }
  }

  async function handlePaperAction(exam, action) {
    if (paperAction) return;
    setPaperAction({ id: exam._id, action });
    try {
      const result =
        action === 'download'
          ? await saveExamPaper(exam._id, user?.instituteName)
          : await shareExamPaper(exam._id, user?.instituteName);
      if (action === 'download' && !result.cancelled) {
        Alert.alert(
          'Download complete',
          `${result.filename} was saved successfully.`,
        );
      }
    } catch (e) {
      if (e.code === 'EXAM_NOT_PUBLISHED') {
        Alert.alert('Exam not published', e.message);
      } else {
        Alert.alert(
          action === 'download' ? 'Download failed' : 'Share failed',
          e.message || 'Could not prepare the exam paper.',
        );
      }
    } finally {
      setPaperAction(null);
    }
  }

  // ── Student layout ──────────────────────────────────────────────────────
  if (isStudent) {
    return (
      <View style={styles.root}>
        <StudentPageHeader
          title="Exams"
          subtitle="Your assigned exams"
          onBack={navigation.goBack}
        />
        <View style={styles.body}>
          {query.isPending ? <Loader message="Loading exams…" /> : null}
          {query.error ? (
            <ErrorState
              message={query.error.message}
              onRetry={query.refetch}
              retrying={query.isFetching}
            />
          ) : null}
          {!query.isPending && !query.error ? (
            <FlashList
              data={items}
              estimatedItemSize={120}
              keyExtractor={(item) => item._id}
              ListEmptyComponent={
                <EmptyState
                  title="No exams"
                  message="No exams available yet."
                />
              }
              ListFooterComponent={
                query.isFetchingNextPage ? (
                  <ActivityIndicator
                    color={colors.dashGreen}
                    style={{ paddingVertical: 20 }}
                  />
                ) : null
              }
              onEndReached={() => {
                if (query.hasNextPage && !query.isFetchingNextPage)
                  query.fetchNextPage();
              }}
              onEndReachedThreshold={0.1}
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={query.isRefetching}
                  onRefresh={query.refetch}
                  colors={[colors.dashGreen]}
                />
              }
              renderItem={({ item }) => (
                <StudentExamCard
                  item={item}
                  onPress={() =>
                    navigation.navigate('ExamDetail', { role, id: item._id })
                  }
                />
              )}
            />
          ) : null}
        </View>
      </View>
    );
  }

  // ── Admin / Teacher layout ──────────────────────────────────────────────
  if (query.isPending)
    return (
      <Screen>
        <Loader message="Loading exams…" />
      </Screen>
    );
  if (query.error)
    return (
      <Screen>
        <ErrorState
          message={query.error.message}
          onRetry={query.refetch}
          retrying={query.isFetching}
        />
      </Screen>
    );

  return (
    <Screen>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <AdminHeader
          actionLabel={admin || can('exam.create') ? 'Create exam' : undefined}
          onAction={
            admin || can('exam.create') ? () => navigation.navigate('ExamForm', { role }) : undefined
          }
          onBack={navigation.goBack}
          subtitle={
            admin
              ? 'Create, publish and manage exams.'
              : 'View and manage your assigned exams.'
          }
          title="Exams"
        />
        {admin && (
          <View style={styles.filters}>
            {STATUS_FILTERS.map((f) => {
              const sel = status === f.value;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  key={f.label}
                  onPress={() => setStatus(f.value)}
                  style={[styles.filter, sel && styles.filterSel]}
                >
                  <Text style={[styles.filterTxt, sel && styles.filterTxtSel]}>
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
        <FlashList
          data={items}
          estimatedItemSize={140}
          keyExtractor={(item) => item._id}
          ListEmptyComponent={
            <EmptyState
              message={
                admin
                  ? 'Create the first exam to get started.'
                  : 'No exams available yet.'
              }
              title="No exams"
            />
          }
          ListFooterComponent={
            query.isFetchingNextPage ? (
              <ActivityIndicator color={colors.primary} style={styles.footer} />
            ) : null
          }
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage)
              query.fetchNextPage();
          }}
          onEndReachedThreshold={0.1}
          renderItem={({ item }) => (
            <AdminExamItem
              item={item}
              role={role}
              onDelete={() => confirmDelete(item._id)}
              onPress={() =>
                navigation.navigate('ExamDetail', { role, id: item._id })
              }
              onPublish={() => handlePublish(item._id)}
              onUnpublish={() => handleUnpublish(item._id)}
              onReplica={() => setReplicatingExam(item)}
              onDownload={() => handlePaperAction(item, 'download')}
              onShare={() => handlePaperAction(item, 'share')}
              busyAction={
                paperAction?.id === item._id ? paperAction.action : null
              }
              publishPending={publishingExamId === item._id}
              unpublishPending={unpublishingExamId === item._id}
              canPublish={canPublish}
              canUnpublish={canUnpublish}
            />
          )}
        />
      </View>

      <ExamReplicaModal
        visible={!!replicatingExam}
        exam={replicatingExam}
        onClose={() => setReplicatingExam(null)}
        onSubmit={handleDuplicate}
        loading={duplicateMutation.isPending}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Student layout
  root: { flex: 1, backgroundColor: colors.dashBg },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 16 },
  listContent: { paddingBottom: 36 },

  sCard: {
    backgroundColor: colors.dashCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.dashBorder,
    padding: 14,
    marginBottom: 10,
    gap: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  sCardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  sCardIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sCardBody: { flex: 1, gap: 3 },
  sCardName: { fontSize: 14, fontWeight: '800', color: colors.dashText },
  sCardMeta: { fontSize: 12, color: colors.dashSubText },
  sBadgeCol: { gap: 4, alignItems: 'flex-end' },
  sBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  sBadgeText: { fontSize: 10, fontWeight: '700' },
  sCardFooter: { flexDirection: 'row', gap: 16 },
  sCardFooterText: { fontSize: 12, color: colors.dashSubText },

  // Admin/Teacher layout
  container: { flex: 1, gap: 16 },
  filters: { flexDirection: 'row', gap: 8 },
  filter: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterSel: { backgroundColor: colors.black, borderColor: colors.black },
  filterTxt: { color: colors.mutedText, fontSize: 12, fontWeight: '700' },
  filterTxtSel: { color: colors.white },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
    marginBottom: 12,
    padding: 16,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardName: { color: colors.black, flex: 1, fontSize: 16, fontWeight: '800' },
  badge: { fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  cardMeta: { color: colors.mutedText, fontSize: 13 },
  actions: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 20,
    paddingTop: 10,
    marginTop: 4,
  },
  actionReplica: { color: colors.primary, fontSize: 13, fontWeight: '800' },
  actionPublish: { color: colors.primary, fontSize: 13, fontWeight: '800' },
  actionUnpublish: { color: colors.warning, fontSize: 13, fontWeight: '800' },
  actionDelete: { color: colors.error, fontSize: 13, fontWeight: '800' },
  actionDownload: { color: colors.primary, fontSize: 13, fontWeight: '800' },
  actionShare: { color: colors.black, fontSize: 13, fontWeight: '800' },
  actionDisabled: { color: colors.mutedText },
  footer: { paddingVertical: 20 },
});
