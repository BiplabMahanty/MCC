const User = require('../../models/User');
const AppError = require('../../utils/AppError');
const { ROLES } = require('../../constants/roles');

async function get(instituteId, id) {
  const teacher = await User.findOne({
    _id: id,
    instituteId,
    role: ROLES.TEACHER,
    isDeleted: false,
  }).select('permissions');
  if (!teacher) throw new AppError('Teacher not found.', 404, 'NOT_FOUND');
  return { teacherId: teacher._id, permissions: teacher.permissions || [] };
}

async function update(instituteId, id, permissions) {
  const teacher = await User.findOneAndUpdate(
    { _id: id, instituteId, role: ROLES.TEACHER, isDeleted: false },
    { $set: { permissions } },
    { new: true, runValidators: true },
  ).select('permissions');
  if (!teacher) throw new AppError('Teacher not found.', 404, 'NOT_FOUND');
  return { teacherId: teacher._id, permissions: teacher.permissions || [] };
}

module.exports = { get, update };
