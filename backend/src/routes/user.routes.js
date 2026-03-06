const express = require('express');
const {
    getUsers,
    createUser,
    getUser,
    updateUser,
    updateUserRole,
    deleteUser,
    resetPassword,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

router
    .route('/')
    .get(protect, authorize('admin'), getUsers)
    .post(protect, authorize('admin'), createUser);


router
    .route('/:id')
    .get(protect, getUser)
    .put(protect, updateUser)
    .delete(protect, authorize('admin'), deleteUser);

router.put('/:id/role', protect, authorize('admin'), updateUserRole);
router.put('/:id/reset-password', protect, authorize('admin'), resetPassword);

module.exports = router;
