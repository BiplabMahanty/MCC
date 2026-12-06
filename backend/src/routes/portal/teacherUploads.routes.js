const express = require('express');
const controller = require('../../controllers/uploads.controller');
const validate = require('../../middleware/validate');
const asyncHandler = require('../../utils/asyncHandler');
const { uploadRequestSchema } = require('../../validators/questions.validators');
const requirePermission = require('../../middleware/requirePermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router();
router.post('/question-image', requirePermission(PERMISSIONS.QUESTION_CREATE), validate(uploadRequestSchema), asyncHandler(controller.createQuestionImageUpload));
module.exports = router;
