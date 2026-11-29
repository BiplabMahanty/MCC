import { useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import EmptyState from '../../../components/common/EmptyState';
import ErrorState from '../../../components/common/ErrorState';
import Loader from '../../../components/common/Loader';
import colors from '../../../theme/colors';
import StudentPageHeader from '../../portal/components/StudentPageHeader';
import { useStudentExamAnalysis } from '../hooks/useExams';

function examLabel(exam) {
  return [exam.name, exam.examType, exam.academicSession]
    .filter(Boolean)
    .join(' · ');
}

function rankLabel(rank) {
  return rank ? `#${rank}` : '—';
}

function LeaderboardRow({ item, isMe }) {
  return (
    <View style={[styles.row, isMe && styles.myRow]}>
      <View style={[styles.rankBadge, isMe && styles.myRankBadge]}>
        <Text style={[styles.rankText, isMe && styles.myRankText]}>
          {rankLabel(item.rank)}
        </Text>
      </View>
      <View style={styles.studentCopy}>
        <Text style={styles.studentName} numberOfLines={1}>
          {item.studentId?.name ?? 'Student'}
          {isMe ? '  (You)' : ''}
        </Text>
        <Text style={styles.studentCode}>
          {item.studentId?.studentProfile?.studentCode ?? 'Student'}
        </Text>
      </View>
      <View style={styles.scoreCopy}>
        <Text style={styles.score}>
          {item.obtainedMarks}/{item.totalMarks}
        </Text>
        <Text style={styles.percentage}>{item.percentage}%</Text>
      </View>
    </View>
  );
}

export default function StudentExamAnalysisScreen({ navigation }) {
  const [examId, setExamId] = useState();
  const query = useStudentExamAnalysis(examId);
  const data = query.data;
  const me = data?.me;

  return (
    <View style={styles.root}>
      <StudentPageHeader
        title="Exam Analysis"
        subtitle="See your position among all students"
        onBack={navigation.goBack}
      />
      <View style={styles.body}>
        {query.isPending ? <Loader message="Loading exam analysis…" /> : null}
        {query.error ? (
          <ErrorState
            message={query.error.message}
            onRetry={query.refetch}
            retrying={query.isFetching}
          />
        ) : null}
        {data && data.exams.length === 0 ? (
          <EmptyState
            title="No analysis yet"
            message="Published exam results will appear here."
          />
        ) : null}
        {data?.exam ? (
          <FlatList
            data={data.leaderboard}
            keyExtractor={(item) => String(item._id)}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={query.isFetching}
                onRefresh={query.refetch}
              />
            }
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <View>
                <Text style={styles.sectionLabel}>SELECT EXAM</Text>
                <FlatList
                  horizontal
                  data={data.exams}
                  keyExtractor={(item) => String(item._id)}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.examChoices}
                  renderItem={({ item }) => {
                    const active = String(item._id) === String(data.exam._id);
                    return (
                      <Pressable
                        onPress={() => setExamId(String(item._id))}
                        style={[
                          styles.examChoice,
                          active && styles.examChoiceActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.examChoiceText,
                            active && styles.examChoiceTextActive,
                          ]}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                      </Pressable>
                    );
                  }}
                />
                <View style={styles.summaryCard}>
                  <View style={styles.summaryMain}>
                    <Text style={styles.summaryEyebrow}>
                      YOUR CURRENT POSITION
                    </Text>
                    <Text style={styles.summaryRank}>
                      {rankLabel(me?.rank)}
                    </Text>
                    <Text style={styles.summaryOf}>
                      of {data.totalStudents} students
                    </Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryStat}>
                    <Text style={styles.summaryStatValue}>
                      {me?.percentage ?? 0}%
                    </Text>
                    <Text style={styles.summaryStatLabel}>Score</Text>
                    <Text style={styles.summaryMarks}>
                      {me ? `${me.obtainedMarks}/${me.totalMarks}` : '—'}
                    </Text>
                  </View>
                </View>
                <View style={styles.listHeader}>
                  <Text style={styles.listTitle}>Student ranking</Text>
                  <Text style={styles.examName}>{examLabel(data.exam)}</Text>
                </View>
              </View>
            }
            ListEmptyComponent={
              <Text style={styles.emptyText}>No published rankings found.</Text>
            }
            renderItem={({ item }) => (
              <LeaderboardRow
                item={item}
                isMe={
                  String(item.studentId?._id) === String(me?.studentId?._id)
                }
              />
            )}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.dashBg },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 16 },
  listContent: { paddingBottom: 36 },
  sectionLabel: {
    color: colors.dashSubText,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 8,
  },
  examChoices: { gap: 8, paddingBottom: 14 },
  examChoice: {
    backgroundColor: colors.dashCard,
    borderColor: colors.dashBorder,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    maxWidth: 220,
  },
  examChoiceActive: {
    backgroundColor: colors.dashGreen,
    borderColor: colors.dashGreen,
  },
  examChoiceText: { color: colors.dashText, fontSize: 12, fontWeight: '700' },
  examChoiceTextActive: { color: '#fff' },
  summaryCard: {
    backgroundColor: colors.dashGreen,
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  summaryMain: { flex: 1 },
  summaryEyebrow: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  summaryRank: {
    color: '#fff',
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '900',
    marginTop: 3,
  },
  summaryOf: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    fontWeight: '600',
  },
  summaryDivider: {
    width: 1,
    height: 58,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginHorizontal: 16,
  },
  summaryStat: { alignItems: 'flex-end' },
  summaryStatValue: { color: '#fff', fontSize: 24, fontWeight: '900' },
  summaryStatLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 11 },
  summaryMarks: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 5,
  },
  listHeader: { marginBottom: 9 },
  listTitle: { color: colors.dashText, fontSize: 17, fontWeight: '900' },
  examName: { color: colors.dashSubText, fontSize: 11, marginTop: 3 },
  row: {
    backgroundColor: colors.dashCard,
    borderWidth: 1,
    borderColor: colors.dashBorder,
    borderRadius: 13,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 10,
  },
  myRow: {
    backgroundColor: colors.dashGreenLight,
    borderColor: colors.dashGreenAccent,
    borderWidth: 2,
  },
  rankBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.dashBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  myRankBadge: { backgroundColor: colors.dashGreen },
  rankText: { color: colors.dashText, fontSize: 13, fontWeight: '900' },
  myRankText: { color: '#fff' },
  studentCopy: { flex: 1 },
  studentName: { color: colors.dashText, fontSize: 14, fontWeight: '800' },
  studentCode: { color: colors.dashSubText, fontSize: 11, marginTop: 3 },
  scoreCopy: { alignItems: 'flex-end' },
  score: { color: colors.dashText, fontSize: 14, fontWeight: '900' },
  percentage: { color: colors.dashSubText, fontSize: 11, marginTop: 2 },
  emptyText: { color: colors.dashSubText, textAlign: 'center', padding: 24 },
});
