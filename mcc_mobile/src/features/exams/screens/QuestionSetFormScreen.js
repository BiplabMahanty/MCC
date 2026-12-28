import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';

import AdminHeader from '../../admin/components/AdminHeader';
import RelationSelectField from '../../admin/components/RelationSelectField';
import AppButton from '../../../components/common/AppButton';
import Loader from '../../../components/common/Loader';
import Screen from '../../../components/common/Screen';
import colors from '../../../theme/colors';
import { apiRequest } from '../../../services/apiClient';
import {
  useQuestionSet,
  useCreateQuestionSet,
  useUpdateQuestionSet,
} from '../hooks/useQuestionSetsList';

function useSubjects(role = 'admin') {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest(`/${role}/subjects?isActive=true&limit=100`, {
      auth: true,
    })
      .then((res) => {
        setSubjects(res.data || []);
      })
      .catch((err) => {
        console.error('Failed to fetch subjects:', err);
        setSubjects([]);
      })
      .finally(() => setLoading(false));
  }, [role]);

  return { subjects, loading };
}

function useQuestions(subjectId, chapterId, role = 'admin') {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    if (!subjectId) {
      setQuestions([]);
      setLoading(false);
      return () => controller.abort();
    }

    async function loadQuestions() {
      setLoading(true);
      setQuestions([]);
      try {
        const allQuestions = [];
        let page = 1;
        let totalPages = 1;
        while (page <= totalPages) {
          const res = await apiRequest(
            `/${role}/questions?subjectId=${subjectId}&${chapterId ? `chapterId=${chapterId}&` : ''}isActive=true&limit=100&page=${page}`,
            { auth: true, signal: controller.signal },
          );
          allQuestions.push(...(res.data || []));
          totalPages = res.pagination?.totalPages ?? page;
          page += 1;
        }
        if (!controller.signal.aborted) setQuestions(allQuestions);
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error('Failed to fetch questions:', err);
          setQuestions([]);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadQuestions();
    return () => controller.abort();
  }, [subjectId, chapterId, role]);

  return { questions, loading };
}

function QuestionPreviewModal({ visible, question, onClose }) {
  if (!question) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalBox}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Question Preview</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </Pressable>
          </View>

          {/* Content */}
          <ScrollView
            style={styles.modalContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Question */}
            <View style={styles.questionSection}>
              <Text style={styles.questionText}>{question.preview}</Text>
            </View>

            {/* Meta */}
            <View style={styles.metaSection}>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Topic:</Text>
                <Text style={styles.metaValue}>{question.topic}</Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Difficulty:</Text>
                <Text style={[styles.metaValue, styles.difficultyBadge]}>
                  {question.difficulty}
                </Text>
              </View>
            </View>

            {/* Options */}
            {question.options && question.options.length > 0 && (
              <View style={styles.optionsSection}>
                <Text style={styles.optionsTitle}>Options:</Text>
                {question.options.map((option, index) => {
                  const isCorrect = index === question.correctOptionIndex;
                  const optionText = option.content?.[0]?.value || 'Option';
                  return (
                    <View
                      key={index}
                      style={[
                        styles.optionRow,
                        isCorrect && styles.optionRowCorrect,
                      ]}
                    >
                      <Text style={styles.optionLetter}>
                        {String.fromCharCode(65 + index)}.
                      </Text>
                      <Text style={styles.optionText} numberOfLines={2}>
                        {optionText}
                      </Text>
                      {isCorrect && (
                        <Text style={styles.correctMark}>✓</Text>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <Pressable style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export default function QuestionSetFormScreen({ navigation, route }) {
  const role = route.params?.role ?? 'admin';
  const { id } = route.params ?? {};
  const isEdit = !!id;
  const initialSubjectId = route.params?.initialSubjectId || '';
  const initialChapterId = route.params?.initialChapterId || '';
  const returnTo = route.params?.returnTo;

  const { data: existing, isLoading: loadingExisting } = useQuestionSet(isEdit ? id : null, role);
  const { subjects } = useSubjects(role);
  const [selectedSubjectId, setSelectedSubjectId] = useState(initialSubjectId);
  const [selectedChapterId, setSelectedChapterId] = useState(initialChapterId);
  const { questions, loading: loadingQuestions } = useQuestions(selectedSubjectId, selectedChapterId, role);
  const [chapters, setChapters] = useState([]);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [questionIds, setQuestionIds] = useState([]);
  const [isActive, setIsActive] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [previewQuestion, setPreviewQuestion] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  const create = useCreateQuestionSet(role);
  const update = useUpdateQuestionSet(role);

  useEffect(() => {
    if (!existing) return;
    setName(existing.name ?? '');
    setDescription(existing.description ?? '');
    setSubjectId(existing.subjectId?._id ?? existing.subjectId ?? '');
    setSelectedSubjectId(existing.subjectId?._id ?? existing.subjectId ?? '');
    setQuestionIds(
      existing.questionIds?.map((q) => (typeof q === 'string' ? q : q._id)) ?? []
    );
    setIsActive(existing.isActive ?? true);
  }, [existing]);

  useEffect(() => {
    if (!selectedSubjectId) { setChapters([]); setSelectedChapterId(''); return; }
    apiRequest(`/${role}/chapters?subjectId=${selectedSubjectId}&isActive=true&limit=100`, { auth: true })
      .then((res) => setChapters(res.data || []))
      .catch(() => setChapters([]));
  }, [selectedSubjectId, role]);

  const handleSubmit = async () => {
    if (!name.trim()) return Alert.alert('Error', 'Name is required.');
    if (!subjectId) return Alert.alert('Error', 'Subject is required.');
    if (questionIds.length === 0)
      return Alert.alert('Error', 'Select at least one question.');

    const payload = {
      name: name.trim(),
      description: description.trim(),
      subjectId,
      questionIds,
      isActive,
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await update.mutateAsync({ id, data: payload });
        Alert.alert('Success', 'Question set updated.');
      } else {
        const result = await create.mutateAsync(payload);
        const createdSet = result?.data ?? result;
        if (returnTo === 'QuestionSetSelector' && createdSet?._id) {
          navigation.popTo(
            'QuestionSetSelector',
            {
              createdSetId: createdSet._id,
              createdSetSubjectId: subjectId,
              createdSetQuestionIds: questionIds,
            },
            { merge: true },
          );
          return;
        }
        Alert.alert('Success', 'Question set created.');
      }
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', err.message || 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleQuestion = (qId) => {
    setQuestionIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  };

  const changeSubject = (nextSubjectId) => {
    if (subjectId === nextSubjectId) return;
    setSubjectId(nextSubjectId);
    setSelectedSubjectId(nextSubjectId);
    setSelectedChapterId('');
    setChapters([]);
    setQuestionIds([]);
    setSearchQuery('');
  };

  const filteredQuestions = questions.filter((q) => {
    const preview = (q.preview ?? '').toLowerCase();
    const topic = (q.topic ?? '').toLowerCase();
    const query = searchQuery.toLowerCase();
    return preview.includes(query) || topic.includes(query);
  });
  const allVisibleSelected =
    filteredQuestions.length > 0 &&
    filteredQuestions.every((question) => questionIds.includes(question._id));

  const toggleSelectAll = () => {
    const visibleIds = filteredQuestions.map((question) => question._id);
    const visibleIdSet = new Set(visibleIds);
    setQuestionIds((previous) =>
      allVisibleSelected
        ? previous.filter((id) => !visibleIdSet.has(id))
        : [...new Set([...previous, ...visibleIds])],
    );
  };

  if (isEdit && loadingExisting) {
    return (
      <Screen>
        <Loader message="Loading question set…" />
      </Screen>
    );
  }

  const headerComponent = (
    <>
      {/* Name */}
      <View style={styles.field}>
        <Text style={styles.label}>Name *</Text>
        <TextInput
          placeholder="e.g., Algebra Basics"
          value={name}
          onChangeText={setName}
          style={styles.input}
          placeholderTextColor={colors.mutedText}
        />
      </View>

      {/* Description */}
      <View style={styles.field}>
        <Text style={styles.label}>Description</Text>
        <TextInput
          placeholder="Optional description"
          value={description}
          onChangeText={setDescription}
          style={[styles.input, styles.textarea]}
          placeholderTextColor={colors.mutedText}
          multiline
          numberOfLines={3}
        />
      </View>

      <View style={styles.filtersRow}>
        <View style={styles.filterHalf}>
          <RelationSelectField
            label="Subject"
            value={subjectId}
            options={subjects}
            onChange={changeSubject}
          />
        </View>
        <View style={styles.filterHalf}>
          <RelationSelectField
            label="Chapter"
            value={selectedChapterId || 'all'}
            options={[{ _id: 'all', name: 'All chapters' }, ...chapters]}
            onChange={(value) =>
              setSelectedChapterId(value === 'all' ? '' : value)
            }
          />
        </View>
      </View>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: allVisibleSelected, disabled: !filteredQuestions.length || loadingQuestions }}
        disabled={!filteredQuestions.length || loadingQuestions}
        onPress={toggleSelectAll}
        style={styles.selectAllRow}
      >
        <Text style={styles.checkboxBox}>{allVisibleSelected ? '✓' : ''}</Text>
        <Text style={styles.checkboxLabel}>
          Select all shown ({filteredQuestions.length})
        </Text>
      </Pressable>

      {/* Questions Header */}
      <View style={styles.field}>
        <View style={styles.questionHeader}>
          <Text style={styles.label}>
            Questions ({questionIds.length})
          </Text>
          {loadingQuestions && selectedSubjectId && (
            <ActivityIndicator size="small" color={colors.primary} />
          )}
        </View>

        {selectedSubjectId && (
          <TextInput
            placeholder="Search questions…"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.input}
            placeholderTextColor={colors.mutedText}
          />
        )}

        {!selectedSubjectId && (
          <Text style={styles.emptyText}>
            Select a subject to view questions
          </Text>
        )}
      </View>
    </>
  );

  const footerComponent = (
    <View style={styles.footer}>
      <AppButton
        label={submitting ? (isEdit ? 'Saving changes...' : 'Creating set...') : isEdit ? 'Save Changes' : 'Create Set'}
        onPress={handleSubmit}
        loading={submitting}
      />
    </View>
  );

  if (!selectedSubjectId) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <StatusBar style="dark" />
        <View style={styles.container}>
          <AdminHeader
            onBack={navigation.goBack}
            title={isEdit ? 'Edit Question Set' : 'Create Question Set'}
          />
          <ScrollView style={styles.questionsList} contentContainerStyle={styles.formContainer}>
            {headerComponent}
          </ScrollView>
          {footerComponent}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <AdminHeader
          onBack={navigation.goBack}
          title={isEdit ? 'Edit Question Set' : 'Create Question Set'}
        />

        <FlashList
          style={styles.questionsList}
          data={filteredQuestions.length > 0 ? filteredQuestions : []}
          estimatedItemSize={80}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={headerComponent}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {questions.length === 0
                ? 'No questions available.'
                : 'No questions match your search.'}
            </Text>
          }
          renderItem={({ item }) => {
            const selected = questionIds.includes(item._id);
            return (
              <Pressable
                style={[
                  styles.questionItem,
                  selected && styles.questionItemSelected,
                ]}
                onPress={() => toggleQuestion(item._id)}
              >
                <View style={styles.checkbox}>
                  <Text style={styles.checkboxBox}>
                    {selected ? '✓' : ''}
                  </Text>
                </View>
                <View style={styles.questionContent}>
                  <Text
                    style={styles.questionPreview}
                    numberOfLines={2}
                  >
                    {item.preview || 'Question'}
                  </Text>
                  <View style={styles.questionMeta}>
                    <Text style={styles.questionTopic}>
                      {item.topic}
                    </Text>
                    <Text style={[styles.questionDifficulty, styles.difficultyBadge]}>
                      {item.difficulty}
                    </Text>
                    <Pressable
                      style={styles.viewBtn}
                      onPress={() => {
                        setPreviewQuestion(item);
                        setShowPreview(true);
                      }}
                    >
                      <Text style={styles.viewBtnText}>View</Text>
                    </Pressable>
                  </View>
                </View>
              </Pressable>
            );
          }}
        />

        {footerComponent}

        <QuestionPreviewModal
          visible={showPreview}
          question={previewQuestion}
          onClose={() => setShowPreview(false)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  container: { flex: 1, paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  questionsList: { flex: 1 },
  formContainer: {
    paddingBottom: 16,
    gap: 16,
  },
  field: { gap: 8 },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.black,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.black,
  },
  textarea: {
    textAlignVertical: 'top',
    paddingTop: 10,
  },
  filtersRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  filterHalf: { flex: 1, minWidth: 0 },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectAllRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 4,
    textAlign: 'center',
    lineHeight: 16,
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.black,
  },
  questionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  questionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.white,
  },
  questionItemSelected: {
    backgroundColor: '#FFF7ED',
  },
  questionContent: {
    flex: 1,
    gap: 6,
  },
  questionPreview: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.black,
  },
  questionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  questionTopic: {
    fontSize: 11,
    backgroundColor: colors.surface,
    color: colors.mutedText,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  difficultyBadge: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  questionDifficulty: {
    fontSize: 11,
    color: colors.mutedText,
  },
  viewBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
  },
  viewBtnText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 20,
    fontSize: 13,
    color: colors.mutedText,
  },
  footer: {
    paddingHorizontal: 0,
    paddingTop: 10,
    paddingBottom: 8,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalBox: {
    backgroundColor: colors.white,
    borderRadius: 16,
    maxHeight: '80%',
    width: '100%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.black,
  },
  closeBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: colors.surface,
  },
  closeBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.black,
  },
  modalContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  questionSection: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  questionText: {
    fontSize: 13,
    color: colors.black,
    lineHeight: 20,
    fontWeight: '500',
  },
  metaSection: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  metaItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  metaLabel: {
    fontSize: 11,
    color: colors.mutedText,
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 12,
    color: colors.black,
    fontWeight: '600',
  },
  optionsSection: {
    marginBottom: 8,
  },
  optionsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.black,
    marginBottom: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 6,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionRowCorrect: {
    backgroundColor: '#FEF3C7',
    borderColor: colors.primary,
  },
  optionLetter: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.black,
    minWidth: 20,
  },
  optionText: {
    fontSize: 12,
    color: colors.black,
    flex: 1,
    fontWeight: '500',
  },
  correctMark: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  closeButton: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  closeButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
