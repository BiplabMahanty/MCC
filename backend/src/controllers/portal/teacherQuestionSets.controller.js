const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const service = require('../../services/admin/questionSets.service');
const { idParamsSchema } = require('../../validators/admin/common.validators');
const { questionSetCreateSchema, questionSetListQuerySchema, questionSetUpdateSchema } = require('../../validators/questionSet.validators');

const list = [validate(questionSetListQuerySchema, 'query'), asyncHandler(async (req, res) => res.json(await service.listForTeacher(req.user.instituteId, req.user._id, req.query)))];
const get = [validate(idParamsSchema, 'params'), asyncHandler(async (req, res) => res.json({ data: await service.getForTeacher(req.user.instituteId, req.user._id, req.params.id) }))];
const create = [validate(questionSetCreateSchema), asyncHandler(async (req, res) => res.status(201).json({ data: await service.createForTeacher(req.user.instituteId, req.user._id, req.body) }))];
const update = [validate(idParamsSchema, 'params'), validate(questionSetUpdateSchema), asyncHandler(async (req, res) => res.json({ data: await service.updateForTeacher(req.user.instituteId, req.user._id, req.params.id, req.body) }))];
const remove = [validate(idParamsSchema, 'params'), asyncHandler(async (req, res) => { await service.removeForTeacher(req.user.instituteId, req.user._id, req.params.id); res.status(204).send(); })];

module.exports = { list, get, create, update, remove };
