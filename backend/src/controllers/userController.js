const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/responseHelper');
const { log: auditLog } = require('../utils/auditLogger');

// @desc    Get all users
// @route   GET /api/v1/users
// @access  Private (Admin only)
exports.getUsers = async (req, res, next) => {
    try {
        const { role, includeInactive } = req.query;

        const filter = {};
        if (role) filter.role = role;
        if (includeInactive !== 'true') filter.isActive = { $ne: false };

        const users = await User.find(filter).populate('department', 'name');

        successResponse(res, 200, 'Users retrieved successfully', users);
    } catch (error) {
        next(error);
    }
};

// @desc    Create new user (Admin only)
// @route   POST /api/v1/users
// @access  Private (Admin only)
exports.createUser = async (req, res, next) => {
    try {
        const { name, email, password, role, department } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return errorResponse(res, 400, 'User with this email already exists');
        }

        const userData = {
            name,
            email,
            password,
            role: role || 'citizen',
        };

        if (role === 'authority' && department) {
            userData.department = department;
        }

        const user = await User.create(userData);

        await auditLog({
            action: 'user_create',
            performedBy: req.user._id,
            targetType: 'user',
            targetId: user._id,
            details: { email: user.email, role: user.role },
            req,
        });

        successResponse(res, 201, 'User created successfully', user);
    } catch (error) {
        next(error);
    }
};


// @desc    Get single user
// @route   GET /api/v1/users/:id
// @access  Private
exports.getUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).populate('department', 'name email');

        if (!user) {
            return errorResponse(res, 404, 'User not found');
        }

        successResponse(res, 200, 'User retrieved successfully', user);
    } catch (error) {
        next(error);
    }
};

// @desc    Update user
// @route   PUT /api/v1/users/:id
// @access  Private
exports.updateUser = async (req, res, next) => {
    try {
        // Don't allow password or role update through this endpoint
        const { password, role, isActive, ...updateData } = req.body;

        // Admin can set isActive (deactivate)
        if (req.user.role === 'admin' && typeof isActive === 'boolean') {
            updateData.isActive = isActive;
        }

        // Check authorization - users can only update themselves unless admin
        if (req.user._id.toString() !== req.params.id && req.user.role !== 'admin') {
            return errorResponse(res, 403, 'Not authorized to update this user');
        }

        const user = await User.findByIdAndUpdate(req.params.id, updateData, {
            new: true,
            runValidators: true,
        });

        if (!user) {
            return errorResponse(res, 404, 'User not found');
        }

        successResponse(res, 200, 'User updated successfully', user);
    } catch (error) {
        next(error);
    }
};

// @desc    Reset user password (Admin only)
// @route   PUT /api/v1/users/:id/reset-password
// @access  Private (Admin only)
exports.resetPassword = async (req, res, next) => {
    try {
        const { newPassword } = req.body;

        if (!newPassword || newPassword.length < 6) {
            return errorResponse(res, 400, 'Password must be at least 6 characters');
        }

        const user = await User.findById(req.params.id).select('+password');
        if (!user) {
            return errorResponse(res, 404, 'User not found');
        }

        user.password = newPassword;
        await user.save();

        await auditLog({
            action: 'password_reset',
            performedBy: req.user._id,
            targetType: 'user',
            targetId: user._id,
            details: { email: user.email },
            req,
        });

        successResponse(res, 200, 'Password reset successfully', null);
    } catch (error) {
        next(error);
    }
};

// @desc    Update user role
// @route   PUT /api/v1/users/:id/role
// @access  Private (Admin only)
exports.updateUserRole = async (req, res, next) => {
    try {
        const { role, department } = req.body;

        const updateData = { role };
        if (role === 'authority' && department) {
            updateData.department = department;
        }

        const user = await User.findByIdAndUpdate(req.params.id, updateData, {
            new: true,
            runValidators: true,
        });

        if (!user) {
            return errorResponse(res, 404, 'User not found');
        }

        await auditLog({
            action: 'role_change',
            performedBy: req.user._id,
            targetType: 'user',
            targetId: user._id,
            details: { email: user.email, newRole: role, department },
            req,
        });

        successResponse(res, 200, 'User role updated successfully', user);
    } catch (error) {
        next(error);
    }
};

// @desc    Delete user
// @route   DELETE /api/v1/users/:id
// @access  Private (Admin only)
exports.deleteUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);

        if (!user) {
            return errorResponse(res, 404, 'User not found');
        }

        // Prevent deleting the last admin
        if (user.role === 'admin') {
            const adminCount = await User.countDocuments({ role: 'admin' });
            if (adminCount <= 1) {
                return errorResponse(res, 400, 'Cannot delete the last admin. Create another admin first.');
            }
        }

        await auditLog({
            action: 'user_delete',
            performedBy: req.user._id,
            targetType: 'user',
            targetId: user._id,
            details: { email: user.email, role: user.role },
            req,
        });

        await user.deleteOne();

        successResponse(res, 200, 'User deleted successfully', null);
    } catch (error) {
        next(error);
    }
};
