const express = require('express');
const { z } = require('zod');
const validate = require('../../middleware/validate');
const asyncHandler = require('../../utils/asyncHandler');
const { objectId } = require('../../validators/admin/common.validators');
const {
  createJobSchema,
  editDraftSchema,
  commitSchema,
} = require('../../validators/aiQuestions.validators');
const service = require('../../services/aiQuestions.service');
const budget = require('../../services/aiBudget.service');
const Job = require('../../models/AiQuestionJob');

const router = express.Router();
const params = z.object({ id: objectId });
router.get(
  '/usage',
  asyncHandler(async (req, res) =>
    res.json({ data: await budget.summary(req.user.instituteId) }),
  ),
);
router.get(
  '/jobs',
  asyncHandler(async (req, res) =>
    res.json({
      data: await Job.find({ instituteId: req.user.instituteId })
        .sort({ createdAt: -1 })
        .limit(30)
        .select('-sources')
        .lean(),
    }),
  ),
);
router.post(
  '/jobs',
  validate(createJobSchema),
  asyncHandler(async (req, res) =>
    res
      .status(202)
      .json({
        data: await service.create(
          req.user.instituteId,
          req.user._id,
          req.body,
        ),
      }),
  ),
);
router.get(
  '/jobs/:id',
  validate(params, 'params'),
  asyncHandler(async (req, res) =>
    res.json({
      data: await service.detail(req.user.instituteId, req.params.id),
    }),
  ),
);
router.patch(
  '/jobs/:id/drafts/:draftId',
  validate(z.object({ id: objectId, draftId: objectId }), 'params'),
  validate(editDraftSchema),
  asyncHandler(async (req, res) =>
    res.json({
      data: await service.edit(
        req.user.instituteId,
        req.params.id,
        req.params.draftId,
        req.body,
      ),
    }),
  ),
);
router.post(
  '/jobs/:id/commit',
  validate(params, 'params'),
  validate(commitSchema),
  asyncHandler(async (req, res) =>
    res.json({
      data: await service.commit(
        req.user.instituteId,
        req.user._id,
        req.params.id,
        req.body.draftIds,
      ),
    }),
  ),
);
router.post(
  '/jobs/:id/retry',
  validate(params, 'params'),
  asyncHandler(async (req, res) =>
    res
      .status(202)
      .json({ data: await service.retry(req.user.instituteId, req.params.id) }),
  ),
);
module.exports = router;
