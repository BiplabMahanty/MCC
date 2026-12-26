const express = require('express');
const router = express.Router();
const omrController = require('../controllers/omr.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

// All OMR routes require student authentication
router.use(authenticate);
router.use(authorize('student'));

/**
 * GET /api/student/omr/:examId/upload-signature
 * Get Cloudinary upload signature for OMR image
 */
router.get('/:examId/upload-signature', omrController.getOMRUploadSignature);

/**
 * POST /api/student/omr/:examId/submit
 * Submit OMR sheet image for processing
 */
router.post('/:examId/submit', omrController.submitOMRSheet);

/**
 * GET /api/student/omr/:examId/attempt
 * Get OMR attempt details
 */
router.get('/:examId/attempt', omrController.getOMRAttempt);

module.exports = router;
