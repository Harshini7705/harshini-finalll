const AuditLog = require('../models/AuditLog');
const { successResponse, errorResponse } = require('../utils/responseHelper');

// @desc    Get audit logs
// @route   GET /api/v1/audit-logs
// @access  Private (Admin only)
exports.getAuditLogs = async (req, res, next) => {
    try {
        const { action, page = 1, limit = 50 } = req.query;
        const filter = {};
        if (action) filter.action = action;

        const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(100, Math.max(1, parseInt(limit, 10) || 50));

        const [logs, total] = await Promise.all([
            AuditLog.find(filter)
                .populate('performedBy', 'name email role')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(Math.min(100, Math.max(1, parseInt(limit, 10) || 50)))
                .lean(),
            AuditLog.countDocuments(filter),
        ]);

        successResponse(res, 200, 'Audit logs retrieved', { logs, total, page: parseInt(page, 10) || 1, limit: Math.min(100, Math.max(1, parseInt(limit, 10) || 50)) });
    } catch (error) {
        next(error);
    }
};
