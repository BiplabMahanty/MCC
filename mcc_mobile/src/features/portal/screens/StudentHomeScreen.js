import NotificationBell from '../../notifications/NotificationBell';
import { useQuery } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import {
  Linking,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import useAuth from '../../../hooks/useAuth';
import { apiRequest } from '../../../services/apiClient';
import colors from '../../../theme/colors';
import StudentSidebar from '../components/StudentSidebar';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function formatDue(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function isPastDue(dateStr) {
  return dateStr && new Date(dateStr) < new Date();
}

// ── Compact stat chip ────────────────────────────────────────────────────────
function StatChip({ label, value, iconBg, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      style={({ pressed, hovered }) => [
        styles.chip,
        { borderTopColor: iconBg },
        hovered && styles.cardHovered,
        pressed && styles.cardPressed,
      ]}
      onPress={onPress}
    >
      <View style={[styles.chipMarker, { backgroundColor: iconBg }]} />
      <Text style={styles.chipValue} numberOfLines={1}>
        {value ?? ' '}
      </Text>
      <Text style={styles.chipLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

// ── Assignment slide card ────────────────────────────────────────────────────
function AssignmentCard({ item, width }) {
  const submitted = !!item.submission;
  const overdue = !submitted && isPastDue(item.dueAt);
  return (
    <View style={[styles.slideCard, { width }]}>
      <View style={styles.slideCardTop}>
        <View
          style={[
            styles.slideIconCircle,
            { backgroundColor: colors.iconBgOrange },
          ]}
        >
          <Text style={{ fontSize: 18 }}>📝</Text>
        </View>
        <View style={styles.slideCardMeta}>
          <Text style={styles.slideCardTitle} numberOfLines={2}>
            {item.title}
          </Text>
          {item.description ? (
            <Text style={styles.slideCardDesc} numberOfLines={1}>
              {item.description}
            </Text>
          ) : null}
        </View>
        <View
          style={[
            styles.statusBadge,
            submitted
              ? styles.badgeDone
              : overdue
                ? styles.badgeOverdue
                : styles.badgePending,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              submitted
                ? styles.statusDone
                : overdue
                  ? styles.statusOverdue
                  : styles.statusPending,
            ]}
          >
            {submitted ? 'Submitted' : overdue ? 'Overdue' : 'Pending'}
          </Text>
        </View>
      </View>
      <View style={styles.slideCardFooter}>
        <Text style={styles.dueText}>📅 Due: {formatDue(item.dueAt)}</Text>
      </View>
      {item.attachments?.length > 0 && (
        <View style={styles.assignmentAttachments}>
          {item.attachments.map((attachment) => (
            <Pressable
              key={attachment.storageKey || attachment.url}
              style={styles.assignmentAttachment}
              onPress={() => attachment.url && Linking.openURL(attachment.url)}
            >
              {attachment.mimeType?.startsWith('image/') ? (
                <Image
                  source={{ uri: attachment.url }}
                  style={styles.assignmentAttachmentImage}
                  resizeMode="cover"
                />
              ) : (
                <Text style={styles.assignmentAttachmentIcon}>📄</Text>
              )}
              <Text style={styles.assignmentAttachmentName} numberOfLines={1}>
                {attachment.name || 'Attachment'}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

// ── Material slide card ──────────────────────────────────────────────────────
function MaterialCard({ item }) {
  const mime = item.file?.mimeType ?? '';
  const icon = mime.includes('pdf')
    ? '📄'
    : mime.includes('image')
      ? '🖼️'
      : mime.includes('video')
        ? '🎬'
        : '📁';
  return (
    <Pressable
      style={({ pressed, hovered }) => [
        styles.matCard,
        hovered && styles.cardHovered,
        pressed && styles.cardPressed,
      ]}
      onPress={() => item.file?.url && Linking.openURL(item.file.url)}
    >
      <Text style={styles.matType}>
        {mime.includes('pdf')
          ? 'PDF'
          : mime.includes('image')
            ? 'IMAGE'
            : mime.includes('video')
              ? 'VIDEO'
              : 'FILE'}
      </Text>
      <View
        style={[styles.matIconCircle, { backgroundColor: colors.iconBgBlue }]}
      >
        <Text style={{ fontSize: 20 }}>{icon}</Text>
      </View>
      <Text style={styles.matTitle} numberOfLines={2}>
        {item.title}
      </Text>
      {item.description ? (
        <Text style={styles.matDesc} numberOfLines={1}>
          {item.description}
        </Text>
      ) : null}
      <Text style={styles.matOpen}>Open →</Text>
    </Pressable>
  );
}

// ── Quick action button ──────────────────────────────────────────────────────
function QuickAction({ label, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed, hovered }) => [
        styles.qaCard,
        hovered && styles.cardHovered,
        pressed && styles.cardPressed,
      ]}
      onPress={onPress}
    >
      <Text style={styles.qaLabel}>{label}</Text>
    </Pressable>
  );
}

// ── Dot indicators ───────────────────────────────────────────────────────────
function Dots({ count, active }) {
  if (count <= 1) return null;
  return (
    <View style={styles.dotsRow}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={[styles.dot, i === active && styles.dotActive]} />
      ))}
    </View>
  );
}

// ── Section header ───────────────────────────────────────────────────────────
function SectionHeader({ title, onViewAll }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionMarker} />
      <Text style={styles.sectionTitle}>{title}</Text>
      {onViewAll && (
        <Pressable onPress={onViewAll}>
          <Text style={styles.viewAll}>View All →</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function StudentHomeScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { width: screenWidth } = useWindowDimensions();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  // The slider is rendered inside the padded dashboard section. Account for
  // both the screen padding and the section padding so cards stay in bounds.
  const sliderWidth = Math.max(screenWidth - 64, 248);

  const dashQuery = useQuery({
    queryKey: ['portal', 'student', 'dashboard'],
    queryFn: ({ signal }) =>
      apiRequest('/student/dashboard', { auth: true, signal }),
    staleTime: 30_000,
  });

  const learningQuery = useQuery({
    queryKey: ['portal', 'student', 'learning'],
    queryFn: ({ signal }) =>
      apiRequest('/student/learning', { auth: true, signal }),
    staleTime: 30_000,
  });

  const dash = dashQuery.data?.data;
  const assignments = learningQuery.data?.data?.assignments ?? [];
  const materials = learningQuery.data?.data?.materials ?? [];

  const isRefreshing = dashQuery.isRefetching || learningQuery.isRefetching;

  function onRefresh() {
    dashQuery.refetch();
    learningQuery.refetch();
  }

  // Slider dot tracking
  const [assignIdx, setAssignIdx] = useState(0);
  const assignRef = useRef(null);

  const STAT_CHIPS = [
    {
      key: 'batch',
      icon: '📅',
      label: 'My Batch',
      value: dash?.batch?.name ?? 'None',
      iconBg: colors.iconBgOrange,
      route: 'StudentBatch',
    },
    {
      key: 'subjects',
      icon: '📚',
      label: 'Subjects',
      value: dash?.subjects ?? 0,
      iconBg: colors.iconBgPurple,
      route: 'StudentSubjects',
    },
      {
      key: 'exams',
      icon: '📋',
      label: 'Exams',
      value: 'View Exams',
      iconBg: colors.iconBgGreen,
      route: 'StudentExamList',
    },
    {
      key: 'teachers',
      icon: '👨',
      label: 'Teachers',
      value: dash?.teachers ?? 0,
      iconBg: colors.iconBgBlue,
      route: 'StudentTeachers',
    },
  
  ];

  return (
    <View style={styles.root}>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <NotificationBell navigation={navigation} />

      <StudentSidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        onLogout={logout}
        navigation={navigation}
        user={user}
        currentRoute="StudentHome"
      />

      {/* ── HEADER ── */}
      <View style={styles.header}>
        <SafeAreaView edges={['top']} style={styles.headerSafe}>
          <View style={styles.headerTop}>
            <Pressable
              accessibilityLabel="Open navigation menu"
              onPress={() => setSidebarVisible(true)}
              style={({ pressed, hovered }) => [
                styles.menuButton,
                hovered && styles.menuButtonHovered,
                pressed && styles.menuButtonPressed,
              ]}
            >
              <Text style={styles.menuIcon}>☰</Text>
            </Pressable>
            <View style={styles.headerBrand}>
              {/* <View style={styles.brandIconCircle}>
                <Text style={{ fontSize: 22 }}>🎓</Text>
              </View> */}
              <View>
                <Text style={styles.brandName} numberOfLines={1}>
                  {user?.instituteName ?? 'Coaching'}
                </Text>
                <Text style={styles.brandSub}>Student Portal</Text>
              </View>
            </View>
          </View>
          <Text style={styles.greeting}>
            {getGreeting()}, {user?.name?.split(' ')[0] ?? 'Student'} 👋
          </Text>
          <Text style={styles.greetingSub}>
            Here's your learning overview today.
          </Text>
        </SafeAreaView>
        <View style={styles.waveBump} />
      </View>

      {/* ── SCROLL BODY ── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[colors.dashGreen]}
          />
        }
      >
        {/* ── Stat chips horizontal scroll ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {STAT_CHIPS.map((chip) => (
            <StatChip
              key={chip.key}
              icon={chip.icon}
              label={chip.label}
              value={chip.value}
              iconBg={chip.iconBg}
              onPress={() => navigation.navigate(chip.route)}
            />
          ))}
        </ScrollView>

        {/* ── Active Assignments slider ── */}
        <View style={styles.section}>
          <SectionHeader icon="📝" title="Active Assignments" />
          {learningQuery.isPending ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Loading…</Text>
            </View>
          ) : assignments.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No active assignments</Text>
            </View>
          ) : (
            <>
              <ScrollView
                ref={assignRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={(e) => {
                  const idx = Math.round(
                    e.nativeEvent.contentOffset.x / sliderWidth,
                  );
                  setAssignIdx(idx);
                }}
                scrollEventThrottle={16}
              >
                {assignments.map((item) => (
                  <AssignmentCard
                    key={item._id}
                    item={item}
                    width={sliderWidth}
                  />
                ))}
              </ScrollView>
              <Dots count={assignments.length} active={assignIdx} />
            </>
          )}
        </View>

        {/* ── Study Materials horizontal scroll ── */}
        <View style={styles.section}>
          <SectionHeader icon="📂" title="Study Materials" />
          {learningQuery.isPending ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Loading…</Text>
            </View>
          ) : materials.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No materials uploaded yet</Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.matRow}
            >
              {materials.map((item) => (
                <MaterialCard key={item._id} item={item} />
              ))}
            </ScrollView>
          )}
        </View>

        {/* ── My Batch info card ── */}
        {dash?.batch ? (
          <View style={styles.section}>
            <SectionHeader icon="🏫" title="My Batch" />
            <View style={styles.batchCard}>
              <View
                style={[
                  styles.batchIconCircle,
                  { backgroundColor: colors.iconBgGreen },
                ]}
              >
                <Text style={{ fontSize: 20 }}>📅</Text>
              </View>
              <View style={styles.batchInfo}>
                <Text style={styles.batchName}>{dash.batch.name}</Text>
                <Text style={styles.batchCode}>{dash.batch.code}</Text>
              </View>
              <Pressable
                style={({ pressed }) => [
                  styles.batchBtn,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() => navigation.navigate('StudentBatch')}
              >
                <Text style={styles.batchBtnText}>Details →</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* ── Quick Actions ── */}
        <View style={styles.section}>
          <SectionHeader icon="⚡" title="Quick Actions" />
          <View style={styles.qaRow}>
            <QuickAction
              label="My Batch"
              onPress={() => navigation.navigate('StudentBatch')}
            />
            <QuickAction
              label="Subjects"
              onPress={() => navigation.navigate('StudentSubjects')}
            />
            <QuickAction
              icon="📊"
              label="Results"
              onPress={() => navigation.navigate('StudentResults')}
            />
            <QuickAction
              label="Exam Analysis"
              onPress={() => navigation.navigate('StudentExamAnalysis')}
            />
            <QuickAction
              icon="📅"
              label="Schedule"
              onPress={() => navigation.navigate('StudentSchedule')}
            />
            <QuickAction
              icon="📋"
              label="Attendance"
              onPress={() => navigation.navigate('StudentAttendance')}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.dashBg },

  // Header
  header: { backgroundColor: colors.dashGreen, paddingBottom: 20 },
  headerSafe: { paddingHorizontal: 18 },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 10,
  },
  menuButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  menuButtonHovered: { backgroundColor: 'rgba(255,255,255,0.14)' },
  menuButtonPressed: {
    backgroundColor: 'rgba(255,255,255,0.24)',
    transform: [{ scale: 0.95 }],
  },
  menuIcon: { fontSize: 21, color: '#fff' },
  headerBrand: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  brandIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { color: '#fff', fontSize: 16, fontWeight: '800' },
  brandSub: { color: 'rgba(255,255,255,0.75)', fontSize: 11 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  greeting: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.3,
    marginTop: 16,
  },
  greetingSub: { color: 'rgba(255,255,255,0.78)', fontSize: 13, marginTop: 4 },
  waveBump: {
    position: 'absolute',
    bottom: -18,
    right: -28,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 18, paddingBottom: 40 },

  // Stat chips
  chipsRow: { gap: 10, paddingRight: 4 },
  chip: {
    backgroundColor: colors.dashCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.dashBorder,
    borderTopWidth: 3,
    padding: 12,
    width: 124,
    alignItems: 'center',
    gap: 4,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  chipValue: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.dashText,
    textAlign: 'center',
  },
  chipLabel: {
    fontSize: 10,
    color: colors.dashSubText,
    fontWeight: '500',
    textAlign: 'center',
  },
  chipMarker: { width: 8, height: 8, borderRadius: 4, marginBottom: 2 },

  // Section
  section: {
    backgroundColor: colors.dashCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.dashBorder,
    padding: 16,
    gap: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionMarker: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: colors.dashGreenAccent,
  },
  sectionIcon: { fontSize: 16 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.dashText,
    flex: 1,
  },
  viewAll: { fontSize: 11, fontWeight: '700', color: colors.dashGreenAccent },

  // Empty
  emptyCard: {
    backgroundColor: colors.dashBg,
    borderRadius: 10,
    paddingVertical: 26,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.dashBorder,
  },
  emptyText: { fontSize: 13, color: colors.dashSubText },

  // Assignment slide card
  slideCard: {
    backgroundColor: colors.dashBg,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.dashBorder,
  },
  slideCardTop: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    minWidth: 0,
  },
  slideIconCircle: { display: 'none' },
  slideCardMeta: { flex: 1, minWidth: 0, gap: 2 },
  slideCardTitle: { fontSize: 15, fontWeight: '900', color: colors.dashText },
  slideCardDesc: { fontSize: 12, color: colors.dashSubText },
  statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeDone: { backgroundColor: '#DCFCE7' },
  badgePending: { backgroundColor: '#FEF3C7' },
  badgeOverdue: { backgroundColor: '#FEE2E2' },
  statusText: { fontSize: 10, fontWeight: '700' },
  statusDone: { color: colors.dashUp },
  statusPending: { color: '#D97706' },
  statusOverdue: { color: '#DC2626' },
  slideCardFooter: { flexDirection: 'row', gap: 12 },
  dueText: { fontSize: 12, color: colors.dashSubText },
  attachText: { fontSize: 12, color: colors.dashSubText },
  assignmentAttachments: { gap: 8 },
  assignmentAttachment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dashCard,
    borderRadius: 8,
    padding: 6,
  },
  assignmentAttachmentImage: { width: 42, height: 42, borderRadius: 6 },
  assignmentAttachmentIcon: { fontSize: 24, width: 42, textAlign: 'center' },
  assignmentAttachmentName: {
    flex: 1,
    fontSize: 11,
    color: colors.dashGreenAccent,
    fontWeight: '700',
  },

  // Dots
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.dashBorder,
  },
  dotActive: { backgroundColor: colors.dashGreen, width: 18 },

  // Material cards
  matRow: { gap: 10, paddingRight: 4 },
  matCard: {
    backgroundColor: colors.dashBg,
    borderRadius: 14,
    padding: 14,
    width: 148,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.dashBorder,
    minHeight: 128,
  },
  matIconCircle: { display: 'none' },
  matType: {
    color: colors.dashGreenAccent,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  matTitle: { fontSize: 12, fontWeight: '800', color: colors.dashText },
  matDesc: { fontSize: 11, color: colors.dashSubText },
  matOpen: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.dashGreenAccent,
    marginTop: 'auto',
  },

  // Batch card
  batchCard: {
    backgroundColor: colors.dashGreenLight,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  batchIconCircle: { display: 'none' },
  batchInfo: { flex: 1, gap: 2 },
  batchName: { fontSize: 14, fontWeight: '800', color: colors.dashText },
  batchCode: { fontSize: 12, color: colors.dashSubText },
  batchBtn: {
    backgroundColor: colors.dashGreen,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    minHeight: 36,
    justifyContent: 'center',
  },
  batchBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },

  // Quick actions
  qaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  qaCard: {
    flexGrow: 1,
    flexBasis: 96,
    minWidth: 96,
    backgroundColor: colors.dashBg,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.dashBorder,
    minHeight: 56,
  },
  qaLabel: { fontSize: 11, fontWeight: '700', color: colors.dashText },
  cardHovered: {
    borderColor: colors.dashGreenAccent,
    backgroundColor: colors.dashGreenLight,
  },
  cardPressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
});
