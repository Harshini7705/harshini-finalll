const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/responseHelper');
const auditLogger = require('../utils/auditLogger');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

// @desc    Register user
// @route   POST /api/v1/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const { email, password, name, role, phone, location } = req.body;

    // Security: Admin role cannot be self-registered; only citizen and authority allowed
    const requestedRole = (role || 'citizen').toLowerCase();
    if (requestedRole === 'admin') {
      return errorResponse(res, 403, 'Admin accounts cannot be created via public registration');
    }
    const allowedRoles = ['citizen', 'authority'];
    const finalRole = allowedRoles.includes(requestedRole) ? requestedRole : 'citizen';

    // Check if user already exists
    const existingUser = await User.findOne({ email: email?.trim()?.toLowerCase() });
    if (existingUser) {
      return errorResponse(res, 400, 'User already exists with this email');
    }

    // Create user
    const user = await User.create({
      email: email?.trim()?.toLowerCase(),
      password,
      name,
      role: finalRole,
      phone,
      location,
    });

    // Generate token
    const token = generateToken(user._id);

    successResponse(res, 201, 'User registered successfully', {
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate email & password
    if (!email || !password) {
      return errorResponse(res, 400, 'Please provide email and password');
    }

    // Check for user (include password for comparison) - normalize email for lookup
    const emailNorm = (email || '').trim().toLowerCase();
    const user = await User.findOne({ email: emailNorm }).select('+password');

    if (!user) {
      return errorResponse(res, 401, 'Invalid email or password. If this is your first login, ensure your department account exists (Admin → User Management → Full Setup).');
    }

    // Check if user is active (not deactivated)
    if (user.isActive === false) {
      return errorResponse(res, 403, 'Account has been deactivated. Contact admin.');
    }

    // Check if password matches
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return errorResponse(res, 401, 'Invalid email or password. Default password for new accounts: Department123!');
    }

    // Generate token
    const token = generateToken(user._id);

    // Remove password from output
    user.password = undefined;

    successResponse(res, 200, 'Login successful', {
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged in user
// @route   GET /api/v1/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('department');

    successResponse(res, 200, 'User retrieved successfully', user);
  } catch (error) {
    next(error);
  }
};

// @desc    Request password reset (send OTP)
// @route   POST /api/v1/auth/forgot-password
// @access  Public
exports.requestPasswordReset = async (req, res, next) => {
  try {
    const emailRaw = req.body.email;
    if (!emailRaw) {
      return errorResponse(res, 400, 'Please provide an email address');
    }
    const email = emailRaw.toString().trim().toLowerCase();

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal if user exists or not for security
      return successResponse(res, 200, 'If the email exists, an OTP has been sent');
    }

    // Generate OTP
    const { generateOTP, sendOTPEmail } = require('../utils/emailService');
    const otp = generateOTP();

    // Delete any existing OTPs for this email
    const OTP = require('../models/OTP');
    await OTP.deleteMany({ email });

    // Save OTP to database
    await OTP.create({
      email,
      otp,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
    });

    // Send OTP email
    await sendOTPEmail(email, otp, user.name);

    successResponse(res, 200, 'OTP has been sent to your email');
  } catch (error) {
    console.error('Password reset error:', error);
    next(error);
  }
};

// @desc    Verify OTP
// @route   POST /api/v1/auth/verify-otp
// @access  Public
exports.verifyOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return errorResponse(res, 400, 'Please provide email and OTP');
    }

    // Find OTP record
    const OTP = require('../models/OTP');
    const otpRecord = await OTP.findOne({ email, otp, verified: false });

    if (!otpRecord) {
      return errorResponse(res, 400, 'Invalid or expired OTP');
    }

    // Check if OTP is expired
    if (new Date() > otpRecord.expiresAt) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return errorResponse(res, 400, 'OTP has expired. Please request a new one');
    }

    // Mark OTP as verified
    otpRecord.verified = true;
    await otpRecord.save();

    successResponse(res, 200, 'OTP verified successfully');
  } catch (error) {
    next(error);
  }
};

// @desc    Admin impersonate user (login as another user without credentials)
// @route   POST /api/v1/auth/impersonate
// @access  Private (Admin only)
exports.impersonate = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const adminUser = req.user;

    if (adminUser.role !== 'admin') {
      return errorResponse(res, 403, 'Only admins can impersonate users');
    }

    if (!userId) {
      return errorResponse(res, 400, 'Please provide userId');
    }

    const targetUser = await User.findById(userId).populate('department');
    if (!targetUser) {
      return errorResponse(res, 404, 'User not found');
    }

    if (targetUser.isActive === false) {
      return errorResponse(res, 403, 'Cannot impersonate deactivated account');
    }

    // Only allow impersonating authority users (department accounts)
    if (targetUser.role !== 'authority') {
      return errorResponse(res, 403, 'Can only impersonate authority (department) accounts');
    }

    // Prevent impersonating another admin
    if (targetUser.role === 'admin') {
      return errorResponse(res, 403, 'Cannot impersonate admin accounts');
    }

    const token = generateToken(targetUser._id);
    targetUser.password = undefined;

    await auditLogger.log({
      action: 'admin_impersonate',
      performedBy: adminUser._id,
      targetType: 'user',
      targetId: targetUser._id,
      details: {
        adminEmail: adminUser.email,
        impersonatedEmail: targetUser.email,
        impersonatedName: targetUser.name,
      },
      req,
    });

    successResponse(res, 200, 'Impersonation successful', {
      token,
      user: targetUser,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset password
// @route   POST /api/v1/auth/reset-password
// @access  Public
exports.resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return errorResponse(res, 400, 'Please provide email, OTP, and new password');
    }

    // Validate password length
    if (newPassword.length < 6) {
      return errorResponse(res, 400, 'Password must be at least 6 characters');
    }

    // Verify OTP is valid (no separate verify step required)
    const OTP = require('../models/OTP');
    const otpRecord = await OTP.findOne({ email: email.trim().toLowerCase(), otp });

    if (!otpRecord) {
      return errorResponse(res, 400, 'Invalid OTP');
    }

    // Check if OTP is expired
    if (new Date() > otpRecord.expiresAt) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return errorResponse(res, 400, 'OTP has expired. Please request a new one');
    }

    // Find user and update password
    const user = await User.findOne({ email });
    if (!user) {
      return errorResponse(res, 404, 'User not found');
    }

    // Update password (will be hashed by the pre-save hook)
    user.password = newPassword;
    await user.save();

    // Delete the used OTP
    await OTP.deleteOne({ _id: otpRecord._id });

    successResponse(res, 200, 'Password reset successfully');
  } catch (error) {
    next(error);
  }
};

