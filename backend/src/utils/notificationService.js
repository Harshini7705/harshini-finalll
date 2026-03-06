const Notification = require('../models/Notification');
const User = require('../models/User');

// Create a notification for a single user
const createNotification = async ({ user, issue, title, message, type }) => {
    try {
        await Notification.create({
            user,
            issue,
            title,
            message,
            type,
        });
    } catch (error) {
        const logger = require('./logger');
        logger.error('Error creating notification:', error);
    }
};

// Create notifications for all admin users (e.g. approval requests)
const notifyAdmins = async ({ issue, title, message, type }) => {
    try {
        const admins = await User.find({ role: 'admin' }).select('_id');
        const notifications = admins.map((admin) => ({
            user: admin._id,
            issue,
            title,
            message,
            type,
        }));
        if (notifications.length > 0) {
            await Notification.insertMany(notifications);
        }
    } catch (error) {
        const logger = require('./logger');
        logger.error('Error notifying admins:', error);
    }
};

// Notify authority (e.g. on rejection - they requested approval)
const notifyAuthority = async ({ userId, issue, title, message, type }) => {
    if (!userId) return;
    try {
        await createNotification({ user: userId, issue, title, message, type });
    } catch (error) {
        const logger = require('./logger');
        logger.error('Error notifying authority:', error);
    }
};

// Notify all authority users in a department
const notifyDepartment = async ({ departmentId, issue, title, message, type }) => {
    if (!departmentId) return;
    try {
        const authorities = await User.find({ role: 'authority', department: departmentId }).select('_id');
        const notifications = authorities.map((u) => ({ user: u._id, issue, title, message, type }));
        if (notifications.length > 0) {
            await Notification.insertMany(notifications);
        }
    } catch (error) {
        const logger = require('./logger');
        logger.error('Error notifying department:', error);
    }
};

module.exports = { createNotification, notifyAdmins, notifyAuthority, notifyDepartment };
