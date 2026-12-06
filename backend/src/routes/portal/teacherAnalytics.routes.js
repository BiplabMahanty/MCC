const express = require('express');
const controller = require('../../controllers/portal/teacherAnalytics.controller');
const requirePermission = require('../../middleware/requirePermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router({ mergeParams: true });

router.get('/monitor', controller.getMonitor);
router.get('/results', controller.listResults);
router.get('/results/:studentId/review', controller.getStudentAnswerReview);
router.get('/analytics', controller.getAnalytics);
router.post('/results/publish', requirePermission(PERMISSIONS.RESULT_PUBLISH), controller.publishResults);
router.post('/results/unpublish', requirePermission(PERMISSIONS.RESULT_UNPUBLISH), controller.unpublishResults);

module.exports = router;
