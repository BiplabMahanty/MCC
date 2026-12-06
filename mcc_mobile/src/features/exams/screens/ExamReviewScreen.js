import { ScrollView, StyleSheet, Text, View, TouchableOpacity, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useState, useEffect } from 'react';

import ErrorState from '../../../components/common/ErrorState';
import Loader from '../../../components/common/Loader';
import Screen from '../../../components/common/Screen';
import colors from '../../../theme/colors';
import { ContentRenderer } from '../../questions/components/QuestionRenderer';
import StudentPageHeader from '../../portal/components/StudentPageHeader';
import { useAttemptReview, useTeacherStudentAnswerReview } from '../hooks/useExamAttempt';

const VERDICT_CONFIG = {
  correct: {
    bg: colors.successSurface,
    border: colors.success,
    label: '✓ Correct',
    labelColor: colors.success,
  },
  wrong: {
    bg: colors.errorSurface,
    border: colors.error,
    label: '✗ Wrong',
    labelColor: colors.error,
  },
  unanswered: {
    bg: colors.warningSurface,
    border: colors.warning,
    label: '— Skipped',
    labelColor: colors.warning,
  },
};

function OptionRow({ option, index, isSelected, isCorrect }) {
  const bg = isCorrect
    ? colors.successSurface
    : isSelected
      ? colors.errorSurface
      : colors.white;
  const border = isCorrect
    ? colors.success
    : isSelected
      ? colors.error
      : colors.border;
  const labelColor = isCorrect
    ? colors.success
    : isSelected
      ? colors.error
      : colors.mutedText;

  return (
    <View style={[styles.option, { backgroundColor: bg, borderColor: border }]}>
      <Text style={[styles.optionLabel, { color: labelColor }]}>
        {String.fromCharCode(65 + index)}
        {isCorrect ? ' ✓' : isSelected ? ' ✗' : ''}
      </Text>
      <View style={styles.optionContent}>
        <ContentRenderer blocks={option?.content} />
      </View>
    </View>
  );
}

function QuestionCard({ item, number }) {
  const cfg = VERDICT_CONFIG[item.verdict];
  return (
    <View style={[styles.card, { borderColor: cfg.border }]}>
      {/* Header row */}
      <View style={styles.cardHeader}>
        <View style={styles.qNumCircle}>
          <Text style={styles.qNum}>{number}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>{item.topic}</Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.metaText}>{item.difficulty}</Text>
        </View>
        <View
          style={[
            styles.verdictBadge,
            { backgroundColor: cfg.bg, borderColor: cfg.border },
          ]}
        >
          <Text style={[styles.verdictText, { color: cfg.labelColor }]}>
            {cfg.label}
          </Text>
        </View>
      </View>

      {/* Question content */}
      <View style={styles.questionContent}>
        <ContentRenderer blocks={item.content} />
      </View>

      {/* Options */}
      <View style={styles.options}>
        {(item.options ?? []).map((opt, i) => (
          <OptionRow
            key={opt?._id ?? i}
            option={opt}
            index={i}
            isCorrect={i === item.correctOptionIndex}
            isSelected={
              i === item.selectedOptionIndex && i !== item.correctOptionIndex
            }
          />
        ))}
      </View>

      {/* Legend when wrong */}
      {item.verdict === 'wrong' && (
        <View style={styles.legend}>
          <Text style={styles.legendText}>
            Your answer:{' '}
            <Text style={{ color: colors.error, fontWeight: '700' }}>
              {String.fromCharCode(65 + item.selectedOptionIndex)}
            </Text>
            {'   '}Correct answer:{' '}
            <Text style={{ color: colors.success, fontWeight: '700' }}>
              {String.fromCharCode(65 + item.correctOptionIndex)}
            </Text>
          </Text>
        </View>
      )}
    </View>
  );
}

export default function ExamReviewScreen({ navigation, route }) {
  const { examId, studentId, studentName } = route.params;
  const isTeacherView = !!studentId;
  const [selectedFilter, setSelectedFilter] = useState('all');

  const studentReview = useAttemptReview(examId);
  const teacherReview = useTeacherStudentAnswerReview(examId, studentId);

  const { data, isPending, error, refetch, isFetching } = isTeacherView
    ? teacherReview
    : studentReview;

  useEffect(() => {
    if (error) {
      const title = error.code === 'RESULTS_NOT_PUBLISHED' ? 'Results Not Published' : 'Error';
      const message = error.code === 'RESULTS_NOT_PUBLISHED' 
        ? 'Results have not been published yet. Please check back later.'
        : error.message || 'Failed to load review';
      
      Alert.alert(title, message, [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    }
  }, [error, navigation]);

  if (isPending)
    return (
      <Screen>
        <Loader message="Loading review…" />
      </Screen>
    );

  if (error) return null;

  const filteredQuestions = data?.questions?.filter((q) => {
    if (selectedFilter === 'all') return true;
    return q.verdict === selectedFilter;
  }) ?? [];

  return (
    <Screen fullBleed>
      <StatusBar style="dark" />
      <StudentPageHeader
        title="Answer Review"
        subtitle={data.examName}
        onBack={navigation.goBack}
      />
      {isTeacherView && studentName && (
        <View style={styles.studentInfo}>
          <Text style={styles.studentLabel}>Student:</Text>
          <Text style={styles.studentName}>{studentName}</Text>
        </View>
      )}
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Summary strip */}
        <View style={styles.summaryRow}>
          <View
            style={[
              styles.summaryChip,
              { backgroundColor: colors.successSurface },
            ]}
          >
            <Text style={[styles.summaryVal, { color: colors.success }]}>
              {data.correct}
            </Text>
            <Text style={[styles.summaryLbl, { color: colors.success }]}>
              Correct
            </Text>
          </View>
          <View
            style={[
              styles.summaryChip,
              { backgroundColor: colors.errorSurface },
            ]}
          >
            <Text style={[styles.summaryVal, { color: colors.error }]}>
              {data.wrong}
            </Text>
            <Text style={[styles.summaryLbl, { color: colors.error }]}>
              Wrong
            </Text>
          </View>
          <View
            style={[
              styles.summaryChip,
              { backgroundColor: colors.warningSurface },
            ]}
          >
            <Text style={[styles.summaryVal, { color: colors.warning }]}>
              {data.unanswered}
            </Text>
            <Text style={[styles.summaryLbl, { color: colors.warning }]}>
              Skipped
            </Text>
          </View>
          <View
            style={[styles.summaryChip, { backgroundColor: colors.dashBg }]}
          >
            <Text style={styles.summaryVal}>
              {data.obtainedMarks}/{data.totalMarks}
            </Text>
            <Text style={styles.summaryLbl}>Marks</Text>
          </View>
        </View>

        {/* Filter buttons */}
        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[
              styles.filterBtn,
              selectedFilter === 'all' && styles.filterBtnActive,
            ]}
            onPress={() => setSelectedFilter('all')}
          >
            <Text
              style={[
                styles.filterBtnText,
                selectedFilter === 'all' && styles.filterBtnTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterBtn,
              selectedFilter === 'correct' && styles.filterBtnActive,
            ]}
            onPress={() => setSelectedFilter('correct')}
          >
            <Text
              style={[
                styles.filterBtnText,
                selectedFilter === 'correct' && styles.filterBtnTextActive,
              ]}
            >
              Correct
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterBtn,
              selectedFilter === 'wrong' && styles.filterBtnActive,
            ]}
            onPress={() => setSelectedFilter('wrong')}
          >
            <Text
              style={[
                styles.filterBtnText,
                selectedFilter === 'wrong' && styles.filterBtnTextActive,
              ]}
            >
              Wrong
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterBtn,
              selectedFilter === 'unanswered' && styles.filterBtnActive,
            ]}
            onPress={() => setSelectedFilter('unanswered')}
          >
            <Text
              style={[
                styles.filterBtnText,
                selectedFilter === 'unanswered' && styles.filterBtnTextActive,
              ]}
            >
              Skipped
            </Text>
          </TouchableOpacity>
        </View>

        {/* Question cards */}
        {filteredQuestions.map((q) => (
          <QuestionCard key={q.index} item={q} number={q.index + 1} />
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, padding: 16, paddingBottom: 40 },

  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
  },
  filterBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.mutedText,
  },
  filterBtnTextActive: {
    color: colors.white,
  },

  studentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.dashBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  studentLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.mutedText,
  },
  studentName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.black,
  },

  summaryRow: { flexDirection: 'row', gap: 8 },
  summaryChip: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 12,
    paddingVertical: 10,
    gap: 2,
  },
  summaryVal: { fontSize: 18, fontWeight: '900', color: colors.dashText },
  summaryLbl: { fontSize: 10, fontWeight: '600', color: colors.mutedText },

  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 16,
    gap: 14,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qNumCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.dashBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qNum: { fontSize: 13, fontWeight: '900', color: colors.dashText },
  metaRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: {
    fontSize: 11,
    color: colors.mutedText,
    textTransform: 'capitalize',
  },
  metaDot: { fontSize: 11, color: colors.mutedText },
  verdictBadge: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  verdictText: { fontSize: 11, fontWeight: '800' },

  questionContent: { paddingBottom: 4 },

  options: { gap: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 10,
    borderWidth: 1.5,
    padding: 10,
    gap: 10,
  },
  optionLabel: { fontSize: 14, fontWeight: '900', minWidth: 24 },
  optionContent: { flex: 1 },

  legend: {
    backgroundColor: colors.dashBg,
    borderRadius: 8,
    padding: 10,
  },
  legendText: { fontSize: 13, color: colors.dashText },
});
