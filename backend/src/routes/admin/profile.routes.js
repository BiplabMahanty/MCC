const express = require('express');
const profileController = require('../../controllers/admin/profile.controller');
const asyncHandler = require('../../utils/asyncHandler');

const router = express.Router();

router.patch('/image', asyncHandler(profileController.updateProfileImage));

module.exports = router;
