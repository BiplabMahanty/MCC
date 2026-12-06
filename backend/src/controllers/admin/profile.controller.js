const adminService = require('../../services/admin/profile.service');

async function updateProfileImage(req, res) {
  const data = await adminService.updateProfileImage(
    req.user._id,
    req.user.instituteId,
    req.body,
  );
  res.status(200).json({ data });
}

module.exports = {
  updateProfileImage,
};
