const AuditLog = require('../models/AuditLog');

const log = async ({ action, performedBy, targetType, targetId, details, req }) => {
    try {
        await AuditLog.create({
            action,
            performedBy,
            targetType,
            targetId,
            details,
            ipAddress: req?.ip || req?.connection?.remoteAddress,
            userAgent: req?.get?.('user-agent'),
        });
    } catch (err) {
        console.error('Audit log error:', err.message);
    }
};

module.exports = { log };
