const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
    {
        action: {
            type: String,
            required: true,
            enum: ['role_change', 'user_delete', 'user_create', 'password_reset', 'issue_approve', 'issue_reject', 'issue_escalate', 'department_create', 'department_delete', 'login', 'admin_impersonate'],
        },
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        targetType: { type: String }, // 'user', 'issue', 'department'
        targetId: { type: mongoose.Schema.Types.Mixed },
        details: { type: mongoose.Schema.Types.Mixed },
        ipAddress: { type: String },
        userAgent: { type: String },
    },
    { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ performedBy: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
