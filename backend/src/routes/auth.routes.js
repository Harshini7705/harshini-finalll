const express = require('express');
const {
    register,
    login,
    getMe,
    requestPasswordReset,
    verifyOTP,
    resetPassword,
    impersonate,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/forgot-password', requestPasswordReset);
router.post('/verify-otp', verifyOTP);
router.post('/reset-password', resetPassword);
router.post('/impersonate', protect, authorize('admin'), impersonate);

module.exports = router;

