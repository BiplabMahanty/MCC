const { z } = require('zod');
const { PERMISSION_VALUES } = require('../../constants/permissions');
const { objectId } = require('./common.validators');

const permissionsUpdateSchema = z.object({
  permissions: z.array(z.enum(PERMISSION_VALUES)).max(PERMISSION_VALUES.length),
}).strict();

module.exports = { permissionsUpdateSchema, permissionParamsSchema: z.object({ id: objectId }) };
