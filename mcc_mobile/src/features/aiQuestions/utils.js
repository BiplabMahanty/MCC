// Request identifiers prevent accidental double submission; they are not auth tokens.
export function newRequestId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(
    /[xy]/g,
    (character) => {
      const value = Math.floor(Math.random() * 16);
      return (character === 'x' ? value : (value & 3) | 8).toString(16);
    },
  );
}

export function errorMessage(error) {
  return (
    error?.details
      ?.map((item) => item.message)
      .filter(Boolean)
      .join('\n') ||
    error?.message ||
    'Request failed. Please try again.'
  );
}
export function draftTitle(draft) {
  return draft.question.content
    .map((block) => block.value || block.alt || '[Table]')
    .join(' ')
    .slice(0, 200);
}
export function readyToSave(draft) {
  return Boolean(
    draft.reviewed &&
    !draft.discarded &&
    !draft.savedQuestionId &&
    !draft.errors?.length,
  );
}
export function draftStatus(draft) {
  if (draft.savedQuestionId) return 'Saved';
  if (draft.discarded) return 'Skipped';
  return readyToSave(draft) ? 'Ready to save' : 'Needs review';
}
export function batches(items, size = 100) {
  const result = [];
  for (let index = 0; index < items.length; index += size)
    result.push(items.slice(index, index + size));
  return result;
}
export function setupError(settings, mode, sources) {
  if (!settings.subjectId || !settings.chapterId)
    return 'Select a subject and chapter first.';
  if (!settings.topic.trim()) return 'Enter a topic.';
  if (
    mode === 'generate' &&
    (!Number.isInteger(Number(settings.count)) ||
      Number(settings.count) < 1 ||
      Number(settings.count) > 50)
  )
    return 'Choose between 1 and 50 questions.';
  if (mode === 'generate' && !settings.language.trim())
    return 'Enter the question language.';
  if (mode === 'scan' && !sources.some((source) => source.role === 'page'))
    return 'Upload at least one question page.';
  if (sources.length > 10) return 'Use up to 10 images per job.';
  if (sources.filter((source) => source.role === 'answerKey').length > 2)
    return 'Use up to two answer-key images.';
  return '';
}
