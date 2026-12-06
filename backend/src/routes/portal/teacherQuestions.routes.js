const express = require('express');

const questionsController = require('../../controllers/questions.controller');
const validate = require('../../middleware/validate');
const asyncHandler = require('../../utils/asyncHandler');
const { idParamsSchema } = require('../../validators/admin/common.validators');
const {
  questionCreateSchema,
  questionBulkCreateSchema,
  questionListQuerySchema,
  questionUpdateSchema,
} = require('../../validators/questions.validators');
const requirePermission = require('../../middleware/requirePermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router();

router.get(
  '/',
  validate(questionListQuerySchema, 'query'),
  asyncHandler(questionsController.listTeacher),
);
router.post('/', requirePermission(PERMISSIONS.QUESTION_CREATE), validate(questionCreateSchema), asyncHandler(questionsController.createTeacher));
router.post('/bulk', requirePermission(PERMISSIONS.QUESTION_BULK_CREATE), validate(questionBulkCreateSchema), asyncHandler(questionsController.createBulkTeacher));
router.get(
  '/:id',
  validate(idParamsSchema, 'params'),
  asyncHandler(questionsController.getTeacher),
);
router.patch('/:id', requirePermission(PERMISSIONS.QUESTION_UPDATE), validate(idParamsSchema, 'params'), validate(questionUpdateSchema), asyncHandler(questionsController.updateTeacher));
router.delete('/:id', requirePermission(PERMISSIONS.QUESTION_DELETE), validate(idParamsSchema, 'params'), asyncHandler(questionsController.removeTeacher));

module.exports = router;
