const express = require('express');

const asyncHandler = require('../../utils/asyncHandler');
const examPortalService = require('../../services/portal/examPortal.service');
const validate = require('../../middleware/validate');
const { idParamsSchema } = require('../../validators/admin/common.validators');
const { examListQuerySchema } = require('../../validators/exam.validators');
const { examCreateSchema, examUpdateSchema } = require('../../validators/exam.validators');
const requirePermission = require('../../middleware/requirePermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router();

router.get(
  '/',
  validate(examListQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const result = await examPortalService.listTeacherManageExams(
      req.user._id,
      req.user.instituteId,
      req.query,
    );
    res.json(result);
  }),
);

router.post('/', requirePermission(PERMISSIONS.EXAM_CREATE), validate(examCreateSchema), asyncHandler(async (req, res) => {
  const data = await examPortalService.createTeacherExam(req.user._id, req.user.instituteId, req.body);
  res.status(201).json({ data });
}));

router.get(
  '/:id',
  validate(idParamsSchema, 'params'),
  asyncHandler(async (req, res) => {
    const data = await examPortalService.getTeacherExam(
      req.user._id,
      req.user.instituteId,
      req.params.id,
    );
    res.json({ data });
  }),
);

router.patch('/:id', requirePermission(PERMISSIONS.EXAM_UPDATE), validate(idParamsSchema, 'params'), validate(examUpdateSchema), asyncHandler(async (req, res) => {
  const data = await examPortalService.updateTeacherExam(req.user._id, req.user.instituteId, req.params.id, req.body);
  res.json({ data });
}));

router.post('/:id/publish', requirePermission(PERMISSIONS.EXAM_PUBLISH), validate(idParamsSchema, 'params'), asyncHandler(async (req, res) => {
  const data = await examPortalService.publishTeacherExam(req.user._id, req.user.instituteId, req.params.id, req.body?.notifyStudents !== false);
  res.json({ data });
}));

router.post('/:id/unpublish', requirePermission(PERMISSIONS.EXAM_UNPUBLISH), validate(idParamsSchema, 'params'), asyncHandler(async (req, res) => {
  const data = await examPortalService.unpublishTeacherExam(req.user._id, req.user.instituteId, req.params.id, req.body?.notifyStudents !== false);
  res.json({ data });
}));

router.delete('/:id', requirePermission(PERMISSIONS.EXAM_DELETE), validate(idParamsSchema, 'params'), asyncHandler(async (req, res) => {
  await examPortalService.removeTeacherExam(req.user._id, req.user.instituteId, req.params.id);
  res.status(204).send();
}));

module.exports = router;
