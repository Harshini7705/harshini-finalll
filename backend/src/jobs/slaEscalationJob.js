/**
 * Background SLA Escalation Job
 * Runs every 10 minutes to check and escalate overdue issues
 */
const Issue = require('../models/Issue');
const { notifyAdmins } = require('../utils/notificationService');
const { emit: socketEmit } = require('../utils/socketEmitter');

async function runEscalationCheck() {
    try {
        const now = new Date();
        const candidates = await Issue.find({
            status: { $in: ['pending', 'assigned', 'verified', 'pending_approval'] },
            $or: [{ firstResponseAt: { $exists: false } }, { firstResponseAt: null }],
        }).lean();

        const overdue = candidates.filter((issue) => {
            const slaHours = issue.slaResponseHours || 72;
            const deadline = new Date(issue.createdAt);
            deadline.setHours(deadline.getHours() + slaHours);
            return now > deadline;
        });

        if (overdue.length === 0) return;

        for (const issueDoc of overdue) {
            const issue = await Issue.findById(issueDoc._id);
            if (!issue) continue;
            const slaHours = issue.slaResponseHours || 72;
            issue.status = 'escalated';
            issue.escalatedAt = new Date();
            issue.escalationReason = `SLA breach: no response within ${slaHours}h (auto-escalated)`;
            issue.statusHistory = issue.statusHistory || [];
            issue.statusHistory.push({
                status: 'escalated',
                changedAt: new Date(),
                note: issue.escalationReason,
            });
            await issue.save();
            socketEmit('issue:status', { id: issue._id, status: 'escalated' });
        }

        await notifyAdmins({
            issue: overdue[0]._id,
            title: 'SLA Escalation (Auto)',
            message: `${overdue.length} issue(s) auto-escalated due to SLA breach.`,
            type: 'escalation',
        });
    } catch (err) {
        console.error('SLA escalation job error:', err.message);
    }
}

function startSlaJob() {
    const INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
    runEscalationCheck(); // Run once on startup (after a short delay to let DB connect)
    setTimeout(() => {
        setInterval(runEscalationCheck, INTERVAL_MS);
    }, 30000); // First run 30s after startup
}

module.exports = { runEscalationCheck, startSlaJob };
