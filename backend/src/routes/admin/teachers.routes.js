const controller = require('../../controllers/admin/teachers.controller');
const {
  peopleListQuerySchema,
  teacherCreateSchema,
  teacherUpdateSchema,
} = require('../../validators/admin/people.validators');
const createCrudRouter = require('./createCrudRouter');
const permissionsController = require('../../controllers/admin/teacherPermissions.controller');

const router = createCrudRouter({
  controller,
  createSchema: teacherCreateSchema,
  updateSchema: teacherUpdateSchema,
  listSchema: peopleListQuerySchema,
});

router.get('/:id/permissions', ...permissionsController.get);
router.patch('/:id/permissions', ...permissionsController.update);

module.exports = router;
