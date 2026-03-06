const express = require('express');
const {
    getDepartments,
    getDepartment,
    getDepartmentIssues,
    createDepartment,
    updateDepartment,
    deleteDepartment,
} = require('../controllers/departmentController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

router
    .route('/')
    .get(getDepartments)
    .post(protect, authorize('admin'), createDepartment);

router
    .route('/:id')
    .get(getDepartment)
    .put(protect, authorize('admin'), updateDepartment)
    .delete(protect, authorize('admin'), deleteDepartment);

router.get('/:id/issues', protect, getDepartmentIssues);

module.exports = router;
