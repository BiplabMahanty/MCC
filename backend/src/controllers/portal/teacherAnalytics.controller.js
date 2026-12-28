const asyncHandler = require('../../utils/asyncHandler');
const analyticsService = require('../../services/exam/analytics.service');
const resultService = require('../../services/exam/result.service');
const examPortalService = require('../../services/portal/examPortal.service');
const validate = require('../../middleware/validate');
const { idParamsSchema } = require('../../validators/admin/common.validators');
const { z } = require('zod');

const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const studentReviewParamsSchema = z.object({
  id: z.string().min(1),
  studentId: z.string().min(1),
});

const getMonitor = [
  validate(idParamsSchema, 'params'),
  asyncHandler(async (req, res) => {
    const data = await analyticsService.getExamMonitor(
      req.user._id,
      req.user.instituteId,
      req.params.id,
    );
    res.json({ data });
  }),
];

const getAnalytics = [
  validate(idParamsSchema, 'params'),
  asyncHandler(async (req, res) => {
    const data = await analyticsService.getExamAnalytics(
      req.user._id,
      req.user.instituteId,
      req.params.id,
    );
    res.json({ data });
  }),
];

const listResults = [
  validate(idParamsSchema, 'params'),
  validate(pageQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const data = await resultService.listTeacherExamResults(
      req.params.id,
      req.user.instituteId,
      req.query,
    );
    res.json(data);
  }),
];

const getStudentAnswerReview = [
  validate(studentReviewParamsSchema, 'params'),
  asyncHandler(async (req, res) => {
    const data = await resultService.getTeacherStudentAnswerReview(
      req.user._id,
      req.user.instituteId,
      req.params.id,
      req.params.studentId,
    );
    res.json({ data });
  }),
];

const publishResults = [
  validate(idParamsSchema, 'params'),
  asyncHandler(async (req, res) => {
    await examPortalService.getManageExam(req.user._id, req.user.instituteId, req.params.id);
    const data = await resultService.publishResults(req.params.id, req.user.instituteId, req.user._id, req.body?.notifyStudents !== false);
    res.json({ data });
  }),
];

const unpublishResults = [
  validate(idParamsSchema, 'params'),
  asyncHandler(async (req, res) => {
    await examPortalService.getManageExam(req.user._id, req.user.instituteId, req.params.id);
    await resultService.unpublishResults(req.params.id, req.user.instituteId);
    res.json({ success: true });
  }),
];

module.exports = { getAnalytics, getMonitor, listResults, getStudentAnswerReview, publishResults, unpublishResults };
