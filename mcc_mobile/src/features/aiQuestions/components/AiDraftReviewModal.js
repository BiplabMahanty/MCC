import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppButton from '../../../components/common/AppButton';
import QuestionEditor from '../../questions/components/QuestionEditor';
import AiAssignmentFields from './AiAssignmentFields';
import AiPhotoPicker from './AiPhotoPicker';
import { Message, SecondaryButton, styles } from './AiUi';
import { saveAiDraft } from '../services/aiQuestionsApi';
import { errorMessage } from '../utils';

export default function AiDraftReviewModal({ draft, job, onClose, onSaved }) {
  const [current, setCurrent] = useState(draft);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showDiagram, setShowDiagram] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = saving || uploading;
  const saved = Boolean(current.savedQuestionId);
  const source = job.sources.filter((s) => s.role === 'page')[
    draft.sourceIndex
  ];
  function change(question) {
    setCurrent((value) => ({ ...value, question, reviewed: false }));
    setDirty(true);
    setNotice('');
  }
  function close() {
    if (busy) return;
    if (!dirty) {
      onClose();
      return;
    }
    Alert.alert(
      'Unsaved edits',
      'Save this draft before closing, or discard the local edits.',
      [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard edits', style: 'destructive', onPress: onClose },
      ],
    );
  }
  async function save() {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const result = await saveAiDraft(job._id, current);
      setCurrent(result);
      setDirty(false);
      onSaved(result);
      setNotice(
        result.errors?.length
          ? 'Draft saved. Fix the validation issues before saving to the question bank.'
          : 'Review draft saved. Close this editor to select and save it to the question bank.',
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }
  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaView style={styles.modal}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.row}>
              <SecondaryButton
                label={dirty ? 'Close (unsaved edits)' : 'Close review'}
                disabled={busy}
                onPress={close}
              />
              <Text style={styles.heading}>
                Question {current.originalNumber || ''}
              </Text>
            </View>
            {source && (
              <>
                <Text style={styles.hint}>
                  Source page — compare the text, options, and printed answer.
                </Text>
                <Image
                  source={{ uri: source.url }}
                  style={{ width: '100%', height: 300 }}
                  resizeMode="contain"
                />
              </>
            )}
            {!!current.warnings.length && (
              <Message>{current.warnings.join('\n')}</Message>
            )}
            {!!current.errors?.length && (
              <Message error>{current.errors.join('\n')}</Message>
            )}
            <View
              pointerEvents={busy || saved ? 'none' : 'auto'}
              style={{ opacity: busy || saved ? 0.65 : 1 }}
            >
              <QuestionEditor
                question={current.question}
                onChange={change}
                errors={{}}
                subjects={[]}
                chapters={[]}
                allowUnanswered
                role="admin"
                assignmentFields={
                  <AiAssignmentFields
                    subjectId={current.question.subjectId}
                    chapterId={current.question.chapterId}
                    disabled={busy || saved}
                    onChange={(fields) =>
                      change({ ...current.question, ...fields })
                    }
                  />
                }
              />
              <SecondaryButton
                label="Clear correct answer"
                disabled={busy || saved}
                onPress={() =>
                  change({ ...current.question, correctOptionIndex: null })
                }
              />
              {current.question.correctOptionIndex === null && (
                <Message>
                  Select the correct answer after checking the page. Missing
                  answers are not guessed.
                </Message>
              )}
            </View>
            {!saved && (
              <>
                <SecondaryButton
                  label={
                    showDiagram
                      ? 'Hide diagram upload'
                      : 'Attach diagram from camera / gallery'
                  }
                  disabled={busy}
                  onPress={() => setShowDiagram(!showDiagram)}
                />
                {showDiagram && (
                  <AiPhotoPicker
                    disabled={saving}
                    onBusyChange={setUploading}
                    onUploaded={(image) =>
                      change({
                        ...current.question,
                        content: [...current.question.content, image],
                      })
                    }
                  />
                )}
                <View style={styles.row}>
                  <Switch
                    value={current.reviewed}
                    disabled={busy}
                    onValueChange={(reviewed) => {
                      setCurrent((value) => ({ ...value, reviewed }));
                      setDirty(true);
                    }}
                  />
                  <Text style={[styles.text, { flex: 1 }]}>
                    I checked the question, answer, chapter, and all warnings.
                  </Text>
                </View>
                <AppButton
                  label="Save review draft"
                  loading={saving}
                  disabled={uploading}
                  onPress={save}
                />
              </>
            )}
            {saved && (
              <Message>
                This question is saved. Use the question bank to edit the saved
                question.
              </Message>
            )}
            <Message error>{error}</Message>
            <Message>{notice}</Message>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
