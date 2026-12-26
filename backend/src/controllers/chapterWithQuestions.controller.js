const chapterWithQuestionsService = require('../services/chapterWithQuestions.service');

async function createChapterWithQuestions(req, res) {
  const data = await chapterWithQuestionsService.createChapterWithQuestions(
    req.user.instituteId,
    req.user._id,
    req.body,
  );
  res.status(201).json({ data });
}

module.exports = {
  createChapterWithQuestions,
};
