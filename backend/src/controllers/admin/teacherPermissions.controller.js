const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const service = require('../../services/admin/teacherPermissions.service');
const { idParamsSchema } = require('../../validators/admin/common.validators');
const { permissionsUpdateSchema } = require('../../validators/admin/permissions.validators');

const get = [
  validate(idParamsSchema, 'params'),
  asyncHandler(async (req, res) => res.json({ data: await service.get(req.user.instituteId, req.params.id) })),
];

const update = [
  validate(idParamsSchema, 'params'),
  validate(permissionsUpdateSchema),
  asyncHandler(async (req, res) => res.json({ data: await service.update(req.user.instituteId, req.params.id, req.body.permissions) })),
];

module.exports = { get, update };
