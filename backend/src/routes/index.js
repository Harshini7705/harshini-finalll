const express = require('express');
const authRoutes = require('./auth.routes');
const issueRoutes = require('./issue.routes');
const departmentRoutes = require('./department.routes');
const commentRoutes = require('./comment.routes');
const notificationRoutes = require('./notification.routes');
const analyticsRoutes = require('./analytics.routes');
const userRoutes = require('./user.routes');
const auditRoutes = require('./audit.routes');

const router = express.Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/audit-logs', auditRoutes);
router.use('/issues', issueRoutes);
router.use('/departments', departmentRoutes);
router.use('/notifications', notificationRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/users', userRoutes);

// Nested comment routes
router.use('/issues/:issueId/comments', commentRoutes);
router.use('/comments', commentRoutes);

module.exports = router;
