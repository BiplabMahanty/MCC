const express = require('express');

const analyticsController = require('../../controllers/admin/analytics.controller');
const dashboardController = require('../../controllers/admin/dashboard.controller');
const { ROLES } = require('../../constants/roles');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const asyncHandler = require('../../utils/asyncHandler');
const validate = require('../../middleware/validate');
const {
  analyticsQuerySchema,
} = require('../../validators/admin/analytics.validators');
const batchesRoutes = require('./batches.routes');
const coursesRoutes = require('./courses.routes');
const examsRoutes = require('./exams.routes');
const resultsRoutes = require('./results.routes');
const questionsRoutes = require('./questions.routes');
const questionSetsRoutes = require('./questionSets.routes');
const studentsRoutes = require('./students.routes');
const subjectsRoutes = require('./subjects.routes');
const chaptersRoutes = require('./chapters.routes');
const chapterWithQuestionsRoutes = require('./chapterWithQuestions.routes');
const teachersRoutes = require('./teachers.routes');
const uploadsRoutes = require('./uploads.routes');
const attendanceRoutes = require('../attendance.routes');
const feesRoutes = require('./fees.routes');
const schedulesRoutes = require('./schedules.routes');
const profileRoutes = require('./profile.routes');

const router = express.Router();

router.use(authenticate, authorize(ROLES.ADMIN));
router.use('/ai/questions', require('./aiQuestions.routes'));
router.get('/dashboard', asyncHandler(dashboardController.getDashboard));
router.get('/dashboard-home', asyncHandler(dashboardController.getDashboardHome));
router.get(
  '/analytics',
  validate(analyticsQuerySchema, 'query'),
  asyncHandler(analyticsController.getAnalytics),
);
router.use('/profile', profileRoutes);
router.use('/students', studentsRoutes);
router.use('/teachers', teachersRoutes);
router.use('/courses', coursesRoutes);
router.use('/batches', batchesRoutes);
router.use('/subjects', subjectsRoutes);
router.use('/chapters', chaptersRoutes);
router.use('/chapters-with-questions', chapterWithQuestionsRoutes);
router.use('/exams', examsRoutes);
router.use('/exams/:id/results', resultsRoutes);
router.use('/questions', questionsRoutes);
router.use('/question-sets', questionSetsRoutes);
router.use('/uploads', uploadsRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/fees', feesRoutes);
router.use('/schedules', schedulesRoutes);

module.exports = router;
