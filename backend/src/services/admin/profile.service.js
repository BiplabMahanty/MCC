const { ROLES } = require('../../constants/roles');
const User = require('../../models/User');
const AppError = require('../../utils/AppError');

async function updateProfileImage(userId, instituteId, imageData) {
  const admin = await User.findOne({
    _id: userId,
    instituteId,
    role: ROLES.ADMIN,
    isActive: true,
    isDeleted: false,
  });

  if (!admin) {
    throw new AppError('Admin profile not found.', 404, 'NOT_FOUND');
  }

  admin.adminProfile = admin.adminProfile || {};
  admin.adminProfile.profileImage = {
    url: imageData.url,
    storageKey: imageData.storageKey,
    mimeType: imageData.mimeType,
  };

  await admin.save();
  
  const result = admin.toObject();
  delete result.passwordHash;
  delete result.passwordEncrypted;
  delete result.refreshTokens;
  return result;
}

module.exports = {
  updateProfileImage,
};
