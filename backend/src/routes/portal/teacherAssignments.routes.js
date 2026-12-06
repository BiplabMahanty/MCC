const express = require('express');
const { z } = require('zod');

const controller = require('../../controllers/portal/teacherAssignments.controller');
const validate = require('../../middleware/validate');
const asyncHandler = require('../../utils/asyncHandler');
const uploadsService = require('../../services/uploads.service');

const router = express.Router();

const assignmentSchema = z.object({
  title: z.string().min(1).max(180),
  description: z.string().max(4000).optional(),
  batchId: z.string().regex(/^[a-f\d]{24}$/i),
  subjectId: z.string().regex(/^[a-f\d]{24}$/i),
  dueAt: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
  attachments: z.array(z.object({
    name: z.string().trim().min(1).max(180),
    url: z.string().url().max(2048),
    storageKey: z.string().trim().min(1).max(500),
    mimeType: z.enum(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']),
    size: z.number().int().nonnegative().max(25 * 1024 * 1024),
  })).max(10).optional(),
});

const uploadSchema = z.object({
  fileName: z.string().trim().min(1).max(180),
  mimeType: z.enum(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']),
  size: z.number().int().nonnegative().max(25 * 1024 * 1024),
}).strict();

const idSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i),
});

router.get('/', asyncHandler(controller.listAssignments));
router.post('/upload', validate(uploadSchema), asyncHandler(async (req, res) => {
  const data = await uploadsService.createAssignmentFileUpload(
    req.user.instituteId,
    req.body,
  );
  res.status(201).json({ data });
}));
router.post('/', validate(assignmentSchema), asyncHandler(controller.createAssignment));
router.get('/:id', validate(idSchema, 'params'), asyncHandler(controller.getAssignment));
router.patch('/:id', validate(idSchema, 'params'), validate(assignmentSchema.partial()), asyncHandler(controller.updateAssignment));
router.delete('/:id', validate(idSchema, 'params'), asyncHandler(controller.deleteAssignment));

module.exports = router;
