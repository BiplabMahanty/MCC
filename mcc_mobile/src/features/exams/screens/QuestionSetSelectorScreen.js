import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import AppButton from '../../../components/common/AppButton';
import EmptyState from '../../../components/common/EmptyState';
import Loader from '../../../components/common/Loader';
import Screen from '../../../components/common/Screen';
import colors from '../../../theme/colors';
import AdminHeader from '../../admin/components/AdminHeader';
import { useAdminOptions } from '../../admin/hooks/useAdminEntities';
import usePortalQuery from '../../portal/hooks/usePortalQuery';
import { useQuestions } from '../../questions/hooks/useQuestions';
import { useExamDraft } from '../context/ExamDraftContext';
import { useQuestionSets } from '../hooks/useQuestionSets';
import {
  useQuestionSet,
  useUpdateQuestionSet,
} from '../hooks/useQuestionSetsList';

export default function QuestionSetSelectorScreen({ navigation, route }) {
  const role = route.params?.role ?? 'admin';
  const { subjectId } = route.params ?? {};
  const forExam = route.params?.forExam === true;
  const { draft, setField } = useExamDraft();
  const [selectedSetId, setSelectedSetId] = useState(
    draft.questionSetId || draft.questionSetIds?.[0] || '',
  );
  const [selectedSetIds, setSelectedSetIds] = useState(
    draft.questionSetIds?.length
      ? draft.questionSetIds
      : draft.questionSetId
        ? [draft.questionSetId]
        : [],
  );
  const [activeSubjectId, setActiveSubjectId] = useState(
    forExam ? draft.subjectIds?.[0] || draft.subjectId || '' : subjectId || '',
  );
  const [includedSubjectIds, setIncludedSubjectIds] = useState(
    draft.subjectIds?.length
      ? draft.subjectIds
      : draft.subjectId
        ? [draft.subjectId]
        : [],
  );
  const [questionIds, setQuestionIds] = useState([]);
  const [selectionBySet, setSelectionBySet] = useState({});
  const [questionPoolBySet, setQuestionPoolBySet] = useState({});
  const [createdSetToSelect, setCreatedSetToSelect] = useState('');
  const [questionPoolIds, setQuestionPoolIds] = useState([]);
  const [chapterId, setChapterId] = useState('');
  const [search, setSearch] = useState('');
  const listRef = useRef(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const setsQuery = useQuestionSets(
    { subjectId: forExam ? undefined : subjectId || undefined },
    role,
  );
  const sets = useMemo(
    () => setsQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [setsQuery.data],
  );
  const chapterSetsQuery = useQuestionSets(
    {
      subjectId: activeSubjectId || undefined,
      chapterId: chapterId || undefined,
    },
    role,
    forExam && !!activeSubjectId && !!chapterId,
  );
  const chapterSets = useMemo(
    () => chapterSetsQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [chapterSetsQuery.data],
  );
  const knownSets = useMemo(() => {
    const byId = new Map(sets.map((set) => [set._id, set]));
    chapterSets.forEach((set) => byId.set(set._id, set));
    return [...byId.values()];
  }, [sets, chapterSets]);
  const subjectsQuery = useAdminOptions(
    'subjects',
    role !== 'teacher' && forExam,
  );
  const teacherSubjectsQuery = usePortalQuery(
    'teacher',
    'subjects',
    role === 'teacher' && forExam,
  );
  const subjects = useMemo(
    () =>
      (role === 'teacher' ? teacherSubjectsQuery.data : subjectsQuery.data)
        ?.data ?? [],
    [role, teacherSubjectsQuery.data, subjectsQuery.data],
  );
  const visibleSets = useMemo(
    () =>
      forExam
        ? (chapterId ? chapterSets : sets).filter(
            (set) => (set.subjectId?._id || set.subjectId) === activeSubjectId,
          )
        : sets,
    [forExam, sets, chapterSets, chapterId, activeSubjectId],
  );

  useEffect(() => {
    if (forExam && setsQuery.hasNextPage && !setsQuery.isFetchingNextPage) {
      setsQuery.fetchNextPage();
    }
  }, [
    forExam,
    setsQuery.hasNextPage,
    setsQuery.isFetchingNextPage,
    setsQuery.fetchNextPage,
  ]);
  useEffect(() => {
    if (
      forExam &&
      chapterId &&
      chapterSetsQuery.hasNextPage &&
      !chapterSetsQuery.isFetchingNextPage
    ) {
      chapterSetsQuery.fetchNextPage();
    }
  }, [
    forExam,
    chapterId,
    chapterSetsQuery.hasNextPage,
    chapterSetsQuery.isFetchingNextPage,
    chapterSetsQuery.fetchNextPage,
  ]);

  useEffect(() => {
    if (!forExam) return;
    const selectedSubjects = knownSets
      .filter((set) => selectedSetIds.includes(set._id))
      .map((set) => set.subjectId?._id || set.subjectId);
    if (selectedSubjects.length) {
      setIncludedSubjectIds((previous) => {
        const next = [...new Set([...previous, ...selectedSubjects])];
        return next.length === previous.length ? previous : next;
      });
    }
    if (!activeSubjectId) {
      setActiveSubjectId(selectedSubjects[0] || subjects[0]?._id || '');
    }
  }, [forExam, knownSets, selectedSetIds, activeSubjectId, subjects]);

  useEffect(() => {
    if (!forExam || !knownSets.length) return;
    const includedSetIds = knownSets
      .filter((set) =>
        includedSubjectIds.includes(set.subjectId?._id || set.subjectId),
      )
      .map((set) => set._id);
    setSelectedSetIds((previous) => {
      const next = [...new Set([...previous, ...includedSetIds])];
      return next.length === previous.length ? previous : next;
    });
  }, [forExam, knownSets, includedSubjectIds]);

  useEffect(() => {
    if (
      forExam &&
      !createdSetToSelect &&
      activeSubjectId &&
      !visibleSets.some((set) => set._id === selectedSetId) &&
      visibleSets.length
    ) {
      setSelectedSetId(
        visibleSets.find((set) => selectedSetIds.includes(set._id))?._id ||
          visibleSets[0]._id,
      );
    }
  }, [
    forExam,
    createdSetToSelect,
    activeSubjectId,
    selectedSetId,
    selectedSetIds,
    visibleSets,
  ]);

  useEffect(() => {
    if (
      createdSetToSelect &&
      visibleSets.some((set) => set._id === createdSetToSelect)
    ) {
      setCreatedSetToSelect('');
    }
  }, [createdSetToSelect, visibleSets]);
  const questionSubjectId = forExam ? activeSubjectId : subjectId;
  const setQuery = useQuestionSet(selectedSetId, role);
  const updateSet = useUpdateQuestionSet(role);
  const chaptersQuery = useAdminOptions(
    'chapters',
    role !== 'teacher' && !!questionSubjectId,
    { subjectId: questionSubjectId },
  );
  const teacherChaptersQuery = usePortalQuery(
    'teacher',
    'chapters',
    role === 'teacher',
  );
  const chapters =
    (role === 'teacher'
      ? teacherChaptersQuery.data?.data
      : chaptersQuery.data?.data) || [];
  const questionsQuery = useQuestions(role, {
    isActive: true,
    subjectId: questionSubjectId || undefined,
    chapterId: chapterId || undefined,
    questionSetId: forExam ? selectedSetId || undefined : undefined,
  });

  const questions = useMemo(() => {
    const seen = new Set();
    return (
      questionsQuery.data?.pages.flatMap((page) => page.data) ?? []
    ).filter((question) => {
      if (seen.has(question._id)) return false;
      seen.add(question._id);
      return true;
    });
  }, [questionsQuery.data]);
  const filteredQuestions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term
      ? questions.filter((question) =>
          `${question.preview} ${question.topic}`.toLowerCase().includes(term),
        )
      : questions;
  }, [questions, search]);
  const allSetQuestionsSelected =
    forExam &&
    questionPoolIds.length > 0 &&
    questionPoolIds.every((id) => questionIds.includes(id));

  useEffect(() => {
    const record = setQuery.data?.data ?? setQuery.data;
    if (record && record._id === selectedSetId) {
      const ids = (record.questionIds || []).map((question) =>
        typeof question === 'string' ? question : question._id,
      );
      setQuestionPoolIds(ids);
      if (forExam) {
        setQuestionPoolBySet((previous) => ({
          ...previous,
          [selectedSetId]: ids,
        }));
      }
      if (forExam) {
        setQuestionIds(
          includedSubjectIds.includes(activeSubjectId)
            ? (selectionBySet[selectedSetId] ??
                ids.filter((id) => draft.questionIds?.includes(id)))
            : [],
        );
      } else {
        setQuestionIds(ids);
      }
    }
  }, [
    forExam,
    selectedSetId,
    selectionBySet,
    setQuery.data,
    draft.questionIds,
    includedSubjectIds,
    activeSubjectId,
  ]);

  useEffect(() => {
    const createdQuestionId = route.params?.createdQuestionId;
    if (!createdQuestionId || !selectedSetId) return;

    setQuestionIds((previous) =>
      previous.includes(createdQuestionId)
        ? previous
        : [...previous, createdQuestionId],
    );
    navigation.setParams({ createdQuestionId: undefined });
  }, [navigation, route.params?.createdQuestionId, selectedSetId]);

  useEffect(() => {
    const createdSetId = route.params?.createdSetId;
    if (!createdSetId) return;
    const createdSubjectId = route.params?.createdSetSubjectId;
    const createdQuestionIds = route.params?.createdSetQuestionIds || [];
    setCreatedSetToSelect(createdSetId);
    if (createdSubjectId) {
      setActiveSubjectId(createdSubjectId);
      setIncludedSubjectIds((previous) =>
        previous.includes(createdSubjectId)
          ? previous
          : [...previous, createdSubjectId],
      );
    }
    setChapterId('');
    setSearch('');
    setSelectedSetIds((previous) =>
      previous.includes(createdSetId) ? previous : [...previous, createdSetId],
    );
    setSelectionBySet((previous) => ({
      ...previous,
      [createdSetId]: createdQuestionIds,
    }));
    setSelectedSetId(createdSetId);
    setQuestionIds(createdQuestionIds);
    setQuestionPoolIds([]);
    navigation.setParams({
      createdSetId: undefined,
      createdSetSubjectId: undefined,
      createdSetQuestionIds: undefined,
    });
  }, [
    navigation,
    route.params?.createdSetId,
    route.params?.createdSetSubjectId,
    route.params?.createdSetQuestionIds,
  ]);

  useFocusEffect(
    useCallback(() => {
      questionsQuery.refetch();
    }, [chapterId, questionSubjectId]),
  );

  function selectSet(id) {
    if (forExam) {
      if (id === selectedSetId) return;
      if (selectedSetId) {
        setSelectionBySet((previous) => ({
          ...previous,
          [selectedSetId]: questionIds,
        }));
      }
      setSelectedSetId(id);
      setQuestionIds([]);
      setQuestionPoolIds([]);
      return;
    }
    if (id === selectedSetId) return;
    setSelectedSetId(id);
    setQuestionIds([]);
    setQuestionPoolIds([]);
  }

  function selectSubject(id) {
    if (id === activeSubjectId) return;
    if (selectedSetId) {
      setSelectionBySet((previous) => ({
        ...previous,
        [selectedSetId]: questionIds,
      }));
    }
    setActiveSubjectId(id);
    setChapterId('');
    setSelectedSetId(
      sets.find((set) => (set.subjectId?._id || set.subjectId) === id)?._id ||
        '',
    );
    setQuestionIds([]);
    setQuestionPoolIds([]);
  }

  function selectChapter(id) {
    if (id === chapterId) return;
    if (selectedSetId && forExam) {
      setSelectionBySet((previous) => ({
        ...previous,
        [selectedSetId]: questionIds,
      }));
    }
    setChapterId(id);
    if (forExam) {
      setSelectedSetId('');
      setQuestionIds([]);
      setQuestionPoolIds([]);
    }
  }

  function toggleSubject(id) {
    if (includedSubjectIds.includes(id)) {
      setIncludedSubjectIds((previous) =>
        previous.filter((item) => item !== id),
      );
      const removedSetIds = knownSets
        .filter((set) => (set.subjectId?._id || set.subjectId) === id)
        .map((set) => set._id);
      setSelectedSetIds((previous) =>
        previous.filter((setId) => !removedSetIds.includes(setId)),
      );
      setSelectionBySet((previous) => {
        const next = { ...previous };
        removedSetIds.forEach((setId) => delete next[setId]);
        return next;
      });
      if (removedSetIds.includes(selectedSetId)) setQuestionIds([]);
    } else {
      setIncludedSubjectIds((previous) => [...previous, id]);
    }
  }

  function toggleQuestion(id) {
    if (
      forExam &&
      activeSubjectId &&
      !includedSubjectIds.includes(activeSubjectId)
    ) {
      setIncludedSubjectIds((previous) => [...previous, activeSubjectId]);
    }
    setQuestionIds((previous) => {
      const next = previous.includes(id)
        ? previous.filter((questionId) => questionId !== id)
        : [...previous, id];
      if (forExam && selectedSetId) {
        setSelectionBySet((selections) => ({
          ...selections,
          [selectedSetId]: next,
        }));
      }
      return next;
    });
  }

  function toggleAllSetQuestions() {
    if (!forExam || !selectedSetId || !questionPoolIds.length) return;
    if (activeSubjectId && !includedSubjectIds.includes(activeSubjectId)) {
      setIncludedSubjectIds((previous) => [...previous, activeSubjectId]);
    }
    const next = allSetQuestionsSelected
      ? questionIds.filter((id) => !questionPoolIds.includes(id))
      : [...new Set([...questionIds, ...questionPoolIds])];
    setQuestionIds(next);
    setSelectionBySet((previous) => ({ ...previous, [selectedSetId]: next }));
  }

  function runtimeSelectedIds() {
    const current = selectedSetId
      ? { ...selectionBySet, [selectedSetId]: questionIds }
      : selectionBySet;
    const knownQuestionIds = new Set(Object.values(questionPoolBySet).flat());
    const untouchedDraftIds = forExam
      ? (draft.questionIds || []).filter(
          (id) =>
            !knownQuestionIds.has(id) &&
            (!draft.questionSubjectById?.[id] ||
              includedSubjectIds.includes(draft.questionSubjectById[id])),
        )
      : [];
    return [
      ...new Set([
        ...untouchedDraftIds,
        ...selectedSetIds.flatMap((setId) => current[setId] || []),
      ]),
    ];
  }

  function selectedCountForSubject(id) {
    const selectedIds = new Set(runtimeSelectedIds());
    const uniqueIds = new Set(
      Object.entries(draft.questionSubjectById || {})
        .filter(
          ([questionId, subjectId]) =>
            subjectId === id && selectedIds.has(questionId),
        )
        .map(([questionId]) => questionId),
    );
    knownSets
      .filter(
        (set) =>
          selectedSetIds.includes(set._id) &&
          (set.subjectId?._id || set.subjectId) === id,
      )
      .forEach((set) => {
        const ids =
          set._id === selectedSetId
            ? questionIds
            : (selectionBySet[set._id] ??
              (questionPoolBySet[set._id] || []).filter((questionId) =>
                draft.questionIds?.includes(questionId),
              ));
        ids.forEach((questionId) => uniqueIds.add(questionId));
      });
    return uniqueIds.size;
  }

  async function confirm() {
    if (forExam) {
      if (!selectedSetIds.length) return;
      try {
        const selectedQuestionIds = runtimeSelectedIds();
        if (!selectedQuestionIds.length) {
          Alert.alert(
            'Select questions',
            'Select at least one question from the chosen sets.',
          );
          return;
        }
        const questionSubjectById = Object.fromEntries(
          selectedQuestionIds
            .filter((id) => draft.questionSubjectById?.[id])
            .map((id) => [id, draft.questionSubjectById[id]]),
        );
        const selectedIdSet = new Set(selectedQuestionIds);
        const setSubjects = new Map(
          knownSets.map((set) => [
            set._id,
            set.subjectId?._id || set.subjectId,
          ]),
        );
        const currentSelections = selectedSetId
          ? { ...selectionBySet, [selectedSetId]: questionIds }
          : selectionBySet;
        for (const setId of selectedSetIds) {
          const setSubjectId =
            setId === selectedSetId ? activeSubjectId : setSubjects.get(setId);
          if (!setSubjectId) continue;
          for (const id of currentSelections[setId] || []) {
            if (selectedIdSet.has(id)) {
              questionSubjectById[id] = setSubjectId;
            }
          }
        }
        setField('questionSetIds', selectedSetIds);
        setField('questionSetId', selectedSetIds[0]);
        setField('subjectIds', includedSubjectIds);
        setField('subjectId', includedSubjectIds[0] || '');
        setField('questionIds', selectedQuestionIds);
        setField('questionSubjectById', questionSubjectById);
        setField('questionCount', selectedQuestionIds.length);
        navigation.goBack();
      } catch (error) {
        Alert.alert('Could not save question set', error.message);
      }
      return;
    }
    if (!selectedSetId) return;
    try {
      await updateSet.mutateAsync({ id: selectedSetId, data: { questionIds } });
      setField('questionSetId', selectedSetId);
      navigation.goBack();
    } catch (error) {
      Alert.alert('Could not save question set', error.message);
    }
  }

  if (setsQuery.isPending) {
    return (
      <Screen>
        <Loader message="Loading question sets..." />
      </Screen>
    );
  }

  return (
    <Screen>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <FlatList
          ref={listRef}
          data={selectedSetId ? filteredQuestions : []}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.questionsListContent}
          style={styles.questionsList}
          ListHeaderComponent={
            <View
              onLayout={(event) =>
                setHeaderHeight(event.nativeEvent.layout.height)
              }
              style={styles.listHeader}
            >
              <AdminHeader
                onBack={navigation.goBack}
                subtitle={
                  forExam
                    ? `${selectedSetIds.length} set${selectedSetIds.length === 1 ? '' : 's'} · ${runtimeSelectedIds().length} questions selected`
                    : selectedSetId
                      ? `${questionIds.length} questions selected`
                      : 'Choose a question set'
                }
                title="Pick questions"
              />

              {forExam ? (
                <>
                  <Text style={styles.sectionLabel}>Subjects</Text>
                  <FlashList
                    data={subjects}
                    horizontal
                    style={styles.subjectList}
                    showsHorizontalScrollIndicator={false}
                    estimatedItemSize={116}
                    keyExtractor={(item) => item._id}
                    ListEmptyComponent={
                      <Text style={styles.noSetsText}>
                        {(role === 'teacher'
                          ? teacherSubjectsQuery
                          : subjectsQuery
                        ).isPending
                          ? 'Loading subjects...'
                          : 'No subjects found'}
                      </Text>
                    }
                    renderItem={({ item }) => {
                      const included = includedSubjectIds.includes(item._id);
                      const active = activeSubjectId === item._id;
                      const selectedCount = selectedCountForSubject(item._id);
                      return (
                        <Pressable
                          onPress={() => selectSubject(item._id)}
                          style={[
                            styles.subjectCard,
                            active && styles.subjectCardActive,
                          ]}
                        >
                          <View style={styles.subjectCardHeader}>
                            <Text style={styles.subjectName}>{item.name}</Text>
                            <Text
                              accessibilityLabel={`${selectedCount} questions selected`}
                              style={styles.subjectCount}
                            >
                              {selectedCount}
                            </Text>
                          </View>
                          <Pressable
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: included }}
                            onPress={(event) => {
                              event.stopPropagation();
                              toggleSubject(item._id);
                              selectSubject(item._id);
                            }}
                            style={[
                              styles.subjectInclude,
                              included && styles.subjectIncluded,
                            ]}
                          >
                            <Text
                              style={[
                                styles.subjectIncludeText,
                                included && styles.subjectIncludedText,
                              ]}
                            >
                              {included ? '✓ Included' : 'Include'}
                            </Text>
                          </Pressable>
                        </Pressable>
                      );
                    }}
                  />
                  <Text style={styles.sectionLabel}>Chapters</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.chapterFilterList}
                    contentContainerStyle={styles.chapterFilters}
                  >
                    <Pressable
                      onPress={() => selectChapter('')}
                      style={[styles.chip, !chapterId && styles.chipSelected]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          !chapterId && styles.chipTextSelected,
                        ]}
                      >
                        All chapters
                      </Text>
                    </Pressable>
                    {chapters
                      .filter(
                        (chapter) =>
                          (chapter.subjectId?._id || chapter.subjectId) ===
                          activeSubjectId,
                      )
                      .map((chapter) => (
                        <Pressable
                          key={chapter._id}
                          onPress={() => selectChapter(chapter._id)}
                          style={[
                            styles.chip,
                            chapterId === chapter._id && styles.chipSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              chapterId === chapter._id &&
                                styles.chipTextSelected,
                            ]}
                          >
                            {chapter.name}
                          </Text>
                        </Pressable>
                      ))}
                  </ScrollView>
                  <View style={styles.filterHeader}>
                    <Text style={styles.sectionLabel}>Question sets</Text>
                    <Pressable
                      onPress={() =>
                        navigation.navigate('QuestionSetForm', {
                          initialSubjectId: activeSubjectId,
                          initialChapterId: chapterId || undefined,
                          returnTo: 'QuestionSetSelector',
                          role,
                        })
                      }
                      disabled={!activeSubjectId}
                      style={[
                        styles.addButton,
                        !activeSubjectId && styles.addButtonDisabled,
                      ]}
                    >
                      <Text style={styles.addButtonText}>+ Add set</Text>
                    </Pressable>
                  </View>
                  <FlashList
                    data={visibleSets}
                    horizontal
                    style={styles.setChipsList}
                    showsHorizontalScrollIndicator={false}
                    estimatedItemSize={125}
                    keyExtractor={(item) => item._id}
                    ListEmptyComponent={
                      <Text style={styles.noSetsText}>
                        {(chapterId ? chapterSetsQuery : setsQuery).isFetching
                          ? 'Loading sets...'
                          : chapterId
                            ? 'No sets for this chapter'
                            : 'No sets for this subject'}
                      </Text>
                    }
                    renderItem={({ item }) => (
                      <Pressable
                        onPress={() => selectSet(item._id)}
                        style={[
                          styles.chip,
                          styles.setChip,
                          selectedSetId === item._id && styles.chipSelected,
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.chipText,
                            styles.setChipText,
                            selectedSetId === item._id &&
                              styles.chipTextSelected,
                          ]}
                        >
                          {item.name} ({item.totalQuestions})
                        </Text>
                      </Pressable>
                    )}
                  />
                </>
              ) : (
                <>
                  <Text style={styles.sectionLabel}>Question set</Text>
                  <FlashList
                    data={sets}
                    horizontal
                    style={styles.setList}
                    showsHorizontalScrollIndicator={false}
                    estimatedItemSize={170}
                    keyExtractor={(item) => item._id}
                    ListEmptyComponent={
                      <EmptyState
                        message="No question sets found for this subject."
                        title="No sets"
                      />
                    }
                    renderItem={({ item }) => (
                      <Pressable
                        onPress={() => selectSet(item._id)}
                        style={[
                          styles.setCard,
                          selectedSetId === item._id && styles.setCardSelected,
                        ]}
                      >
                        <Text numberOfLines={1} style={styles.setName}>
                          {item.name}
                        </Text>
                        <Text style={styles.setMeta}>
                          {item.totalQuestions} questions
                        </Text>
                      </Pressable>
                    )}
                  />
                </>
              )}

              <View style={styles.filterHeader}>
                <Text style={styles.sectionLabel}>Questions</Text>
                <Pressable
                  onPress={() =>
                    navigation.navigate('QuestionForm', {
                      initialSubjectId: questionSubjectId,
                      initialChapterId: chapterId || undefined,
                      returnTo: 'QuestionSetSelector',
                      role,
                    })
                  }
                  disabled={!selectedSetId}
                  style={[
                    styles.addButton,
                    !selectedSetId && styles.addButtonDisabled,
                  ]}
                >
                  <Text style={styles.addButtonText}>+ Add question</Text>
                </Pressable>
              </View>

              {selectedSetId ? (
                <>
                  {!forExam ? (
                    <View style={styles.chapterRow}>
                      <Pressable
                        onPress={() => setChapterId('')}
                        style={[styles.chip, !chapterId && styles.chipSelected]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            !chapterId && styles.chipTextSelected,
                          ]}
                        >
                          All chapters
                        </Text>
                      </Pressable>
                      {(role === 'teacher'
                        ? teacherChaptersQuery.data?.data || []
                        : chaptersQuery.data?.data || []
                      )
                        .filter(
                          (chapter) =>
                            !questionSubjectId ||
                            chapter.subjectId?._id === questionSubjectId ||
                            chapter.subjectId === questionSubjectId,
                        )
                        .map((chapter) => (
                          <Pressable
                            key={chapter._id}
                            onPress={() => setChapterId(chapter._id)}
                            style={[
                              styles.chip,
                              chapterId === chapter._id && styles.chipSelected,
                            ]}
                          >
                            <Text
                              style={[
                                styles.chipText,
                                chapterId === chapter._id &&
                                  styles.chipTextSelected,
                              ]}
                            >
                              {chapter.name}
                            </Text>
                          </Pressable>
                        ))}
                    </View>
                  ) : null}

                  <TextInput
                    placeholder="Search questions..."
                    placeholderTextColor={colors.mutedText}
                    value={search}
                    onChangeText={setSearch}
                    style={styles.searchInput}
                  />

                  {forExam ? (
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: allSetQuestionsSelected }}
                      disabled={!questionPoolIds.length}
                      onPress={toggleAllSetQuestions}
                      style={styles.selectAllRow}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          allSetQuestionsSelected && styles.checkboxSelected,
                        ]}
                      >
                        {allSetQuestionsSelected && (
                          <Text style={styles.checkMark}>✓</Text>
                        )}
                      </View>
                      <Text style={styles.selectAllText}>
                        Select all questions in this set (
                        {questionPoolIds.length})
                      </Text>
                    </Pressable>
                  ) : null}
                </>
              ) : (
                <EmptyState
                  message={
                    forExam
                      ? activeSubjectId
                        ? chapterId
                          ? 'No question sets found for this chapter.'
                          : 'No question sets found for this subject.'
                        : 'Choose a subject to view its question sets.'
                      : 'Select a question set to manage its questions.'
                  }
                  title={
                    forExam && activeSubjectId
                      ? 'No sets'
                      : forExam
                        ? 'Choose a subject'
                        : 'Choose a set'
                  }
                />
              )}
            </View>
          }
          ListEmptyComponent={
            selectedSetId ? (
              questionsQuery.isPending ? (
                <ActivityIndicator
                  color={colors.primary}
                  style={styles.footer}
                />
              ) : questionsQuery.isError ? (
                <EmptyState
                  message={
                    questionsQuery.error?.message ||
                    'Try loading the questions again.'
                  }
                  title="Could not load questions"
                />
              ) : (
                <EmptyState
                  message="No active questions match this filter."
                  title="No questions"
                />
              )
            ) : null
          }
          ListFooterComponent={
            questionsQuery.isFetchingNextPage ? (
              <ActivityIndicator color={colors.primary} style={styles.footer} />
            ) : null
          }
          onEndReached={() => {
            if (
              selectedSetId &&
              questionsQuery.hasNextPage &&
              !questionsQuery.isFetchingNextPage
            ) {
              questionsQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          onScroll={(event) => {
            setShowBackToTop(
              event.nativeEvent.contentOffset.y >= headerHeight &&
                headerHeight > 0,
            );
          }}
          scrollEventThrottle={16}
          renderItem={({ item }) => {
            const included = questionIds.includes(item._id);
            return (
              <Pressable
                onPress={() => toggleQuestion(item._id)}
                style={[
                  styles.questionCard,
                  included && styles.questionCardSelected,
                ]}
              >
                <View style={styles.questionContent}>
                  <Text style={styles.preview}>{item.preview}</Text>
                  <Text style={styles.meta}>
                    {item.chapterId?.name || 'No chapter'} · {item.topic} ·{' '}
                    {item.difficulty}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    navigation.navigate('QuestionForm', { id: item._id, role })
                  }
                  style={styles.editButton}
                >
                  <Text style={styles.editButtonText}>Edit</Text>
                </Pressable>
                <View
                  style={[styles.checkbox, included && styles.checkboxSelected]}
                >
                  {included && <Text style={styles.checkMark}>✓</Text>}
                </View>
              </Pressable>
            );
          }}
        />
        {showBackToTop ? (
          <Pressable
            accessibilityLabel="Back to top"
            accessibilityRole="button"
            onPress={() =>
              listRef.current?.scrollToOffset({ offset: 0, animated: true })
            }
            style={styles.backToTop}
          >
            <Text style={styles.backToTopText}>↑ Top</Text>
          </Pressable>
        ) : null}
        <AppButton
          disabled={
            (forExam ? !selectedSetIds.length : !selectedSetId) ||
            updateSet.isPending
          }
          label={
            updateSet.isPending
              ? 'Saving...'
              : forExam
                ? `Use ${selectedSetIds.length} set${selectedSetIds.length === 1 ? '' : 's'} (${runtimeSelectedIds().length} questions)`
                : `Save and select (${questionIds.length})`
          }
          onPress={confirm}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 12 },
  listHeader: { gap: 12, paddingBottom: 12 },
  setList: { height: 110 },
  subjectList: { height: 72 },
  subjectCard: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    height: 70,
    justifyContent: 'space-between',
    marginRight: 8,
    padding: 6,
    width: 116,
  },
  subjectCardActive: {
    backgroundColor: '#FFF7ED',
    borderColor: colors.primary,
  },
  subjectCardHeader: { alignItems: 'flex-start', flexDirection: 'row', gap: 4 },
  subjectName: {
    color: colors.black,
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 12,
  },
  subjectCount: {
    backgroundColor: colors.successSurface,
    borderRadius: 5,
    color: colors.success,
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  subjectInclude: {
    alignSelf: 'flex-start',
    borderColor: colors.primary,
    borderRadius: 7,
    borderWidth: 1,
    marginTop: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  subjectIncluded: {
    backgroundColor: colors.successSurface,
    borderColor: colors.success,
  },
  subjectIncludeText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  subjectIncludedText: { color: colors.success },
  chapterFilterList: { maxHeight: 38 },
  chapterFilters: { alignItems: 'center', gap: 8, paddingRight: 8 },
  setChipsList: { height: 44 },
  setChip: {
    marginRight: 8,
    maxWidth: 190,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  setChipText: { fontSize: 12 },
  noSetsText: { color: colors.mutedText, fontSize: 12, paddingVertical: 9 },
  sectionLabel: { color: colors.black, fontSize: 14, fontWeight: '800' },
  setCard: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 10,
    padding: 12,
    width: 170,
  },
  setCardSelected: { backgroundColor: '#FFF7ED', borderColor: colors.primary },
  setName: { color: colors.black, fontSize: 13, fontWeight: '800' },
  setMeta: { color: colors.mutedText, fontSize: 11, marginTop: 5 },
  filterHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  addButton: {
    backgroundColor: colors.primary,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  addButtonDisabled: { opacity: 0.45 },
  addButtonText: { color: colors.white, fontSize: 12, fontWeight: '800' },
  chapterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: { color: colors.mutedText, fontSize: 11, fontWeight: '700' },
  chipTextSelected: { color: colors.white },
  searchInput: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    color: colors.black,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  questionsList: { flex: 1, minHeight: 0 },
  questionsListContent: { paddingBottom: 8 },
  selectAllRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 8,
  },
  selectAllText: { color: colors.black, fontSize: 13, fontWeight: '700' },
  backToTop: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    bottom: 70,
    paddingHorizontal: 14,
    paddingVertical: 8,
    position: 'absolute',
    right: 0,
    zIndex: 1,
  },
  backToTopText: { color: colors.white, fontSize: 12, fontWeight: '800' },
  questionCard: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 9,
    marginBottom: 9,
    padding: 12,
  },
  questionCardSelected: {
    backgroundColor: '#FFF7ED',
    borderColor: colors.primary,
  },
  questionContent: { flex: 1, gap: 4 },
  preview: { color: colors.black, fontSize: 13, fontWeight: '700' },
  meta: { color: colors.mutedText, fontSize: 11 },
  editButton: {
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  editButtonText: { color: colors.primary, fontSize: 11, fontWeight: '800' },
  checkbox: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 2,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  checkboxSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkMark: { color: colors.white, fontSize: 13, fontWeight: '900' },
  footer: { paddingVertical: 18 },
});
