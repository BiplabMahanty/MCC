const Chapter = require('../models/Chapter');
const Question = require('../models/Question');
const Subject = require('../models/Subject');
const AppError = require('../utils/AppError');

async function validateSubject(instituteId, subjectId) {
  const subject = await Subject.exists({
    _id: subjectId,
    instituteId,
    isActive: true,
    isDeleted: false,
  });

  if (!subject) {
    throw new AppError('Active subject not found.', 400, 'INVALID_SUBJECT');
  }
}

async function createChapterWithQuestions(instituteId, userId, input) {
  const { subjectId, chapterName, chapterCode, chapterDescription, questions } = input;

  // Validate subject exists
  await validateSubject(instituteId, subjectId);

  // Create chapter
  const chapter = await Chapter.create({
    instituteId,
    subjectId,
    name: chapterName,
    code: chapterCode || '',
    description: chapterDescription || '',
    sortOrder: 0,
    isActive: true,
  });

  // Prepare questions with chapter reference
  const questionsWithChapter = questions.map((q) => ({
    ...q,
    subjectId,
    chapterId: chapter._id,
    instituteId,
    createdBy: userId,
    updatedBy: userId,
  }));

  // Create all questions
  const createdQuestions = await Question.insertMany(questionsWithChapter);

  // Populate references
  await Chapter.populate(chapter, { path: 'subjectId', select: 'name code' });
  await Question.populate(createdQuestions, { path: 'subjectId', select: 'name code' });
  await Question.populate(createdQuestions, { path: 'chapterId', select: 'name code' });

  return {
    chapter: chapter.toJSON ? chapter.toJSON() : chapter,
    questions: createdQuestions.map((q) => (q.toJSON ? q.toJSON() : q)),
    summary: {
      chapterId: chapter._id,
      chapterName: chapter.name,
      questionsCreated: createdQuestions.length,
    },
  };
}

module.exports = {
  createChapterWithQuestions,
};
