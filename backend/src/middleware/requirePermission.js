const AppError = require('../utils/AppError');
const { ROLES } = require('../constants/roles');

function requirePermission(...permissions) {
  return function permissionMiddleware(req, res, next) {
    if (req.user?.role === ROLES.ADMIN) return next();

    const granted = new Set(req.user?.permissions || []);
    if (permissions.some((permission) => granted.has(permission))) {
      return next();
    }

    return next(
      new AppError(
        'You do not have the required permission for this action.',
        403,
        'PERMISSION_REQUIRED',
      ),
    );
  };
}

module.exports = requirePermission;
