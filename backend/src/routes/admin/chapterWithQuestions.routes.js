const express = require('express');

const chapterWithQuestionsController = require('../../controllers/chapterWithQuestions.controller');
const validate = require('../../middleware/validate');
const asyncHandler = require('../../utils/asyncHandler');
const { chapterWithQuestionsSchema } = require('../../validators/chapterWithQuestions.validators');

const router = express.Router();

router
  .route('/')
  .post(
    validate(chapterWithQuestionsSchema),
    asyncHandler(chapterWithQuestionsController.createChapterWithQuestions),
  );

module.exports = router;
