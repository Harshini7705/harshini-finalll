const Notification = require('../models/Notification');
const { successResponse, errorResponse } = require('../utils/responseHelper');

// @desc    Get user notifications
// @route   GET /api/v1/notifications
// @access  Private
exports.getNotifications = async (req, res, next) => {
    try {
        const { isRead } = req.query;

        const filter = { user: req.user._id };
        if (isRead !== undefined) {
            filter.isRead = isRead === 'true';
        }

        const notifications = await Notification.find(filter)
            .populate('issue', 'title')
            .sort({ createdAt: -1 })
            .limit(50);

        successResponse(res, 200, 'Notifications retrieved successfully', notifications);
    } catch (error) {
        next(error);
    }
};

// @desc    Mark notification as read
// @route   PUT /api/v1/notifications/:id/read
// @access  Private
exports.markAsRead = async (req, res, next) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return errorResponse(res, 404, 'Notification not found');
        }

        successResponse(res, 200, 'Notification marked as read', notification);
    } catch (error) {
        next(error);
    }
};

// @desc    Mark all notifications as read
// @route   PUT /api/v1/notifications/read-all
// @access  Private
exports.markAllAsRead = async (req, res, next) => {
    try {
        await Notification.updateMany(
            { user: req.user._id, isRead: false },
            { isRead: true }
        );

        successResponse(res, 200, 'All notifications marked as read', null);
    } catch (error) {
        next(error);
    }
};
