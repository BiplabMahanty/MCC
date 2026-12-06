const express = require('express');
const controller = require('../../controllers/portal/teacherQuestionSets.controller');
const requirePermission = require('../../middleware/requirePermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router();
router.get('/', ...controller.list);
router.post('/', requirePermission(PERMISSIONS.QUESTION_SET_CREATE), ...controller.create);
router.get('/:id', ...controller.get);
router.patch('/:id', requirePermission(PERMISSIONS.QUESTION_SET_UPDATE), ...controller.update);
router.delete('/:id', requirePermission(PERMISSIONS.QUESTION_SET_DELETE), ...controller.remove);
module.exports = router;
