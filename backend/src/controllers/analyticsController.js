const Issue = require('../models/Issue');
const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/responseHelper');

// @desc    Get dashboard statistics
// @route   GET /api/v1/analytics/dashboard
// @access  Private (Authority/Admin)
exports.getDashboardStats = async (req, res, next) => {
    try {
        const filter = {};

        // Authority: see issues assigned to their department OR unassigned (no department set)
        // Admin: see all issues
        if (req.user.role === 'authority' && req.user.department) {
            filter.$or = [
                { department: req.user.department },
                { department: null },
                { department: { $exists: false } },
            ];
        }

        const totalIssues = await Issue.countDocuments(filter);
        const pending = await Issue.countDocuments({ ...filter, status: 'pending' });
        const verified = await Issue.countDocuments({ ...filter, status: 'verified' });
        const pendingApproval = await Issue.countDocuments({ ...filter, status: 'pending_approval' });
        const inProgress = await Issue.countDocuments({ ...filter, status: 'in-progress' });
        const resolved = await Issue.countDocuments({ ...filter, status: 'resolved' });
        const rejected = await Issue.countDocuments({ ...filter, status: 'rejected' });
        const escalated = await Issue.countDocuments({ ...filter, status: 'escalated' });

        // Route type distribution
        const adminPathCount = await Issue.countDocuments({ ...filter, routeType: 'ADMIN_PATH' });
        const directPathCount = await Issue.countDocuments({ ...filter, routeType: 'DIRECT_PATH' });
        const routeTypeCount = await Issue.countDocuments({ ...filter, routeType: { $exists: true, $ne: null } });
        const byRouteType = [
            { _id: 'ADMIN_PATH', count: adminPathCount },
            { _id: 'DIRECT_PATH', count: directPathCount },
        ].filter((r) => r.count > 0);

        // Monthly counts
        const now = new Date();
        const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        const issuesThisMonth = await Issue.countDocuments({
            ...filter,
            createdAt: { $gte: thisMonthStart },
        });
        const issuesLastMonth = await Issue.countDocuments({
            ...filter,
            createdAt: { $gte: lastMonthStart, $lte: lastMonthEnd },
        });

        // Average resolution time (days)
        const resolvedWithTime = await Issue.find({
            ...filter,
            status: 'resolved',
            resolvedAt: { $exists: true },
            createdAt: { $exists: true },
        }).select('createdAt resolvedAt').lean();
        const averageResolutionTime = calculateAverageResolutionTime(resolvedWithTime);

        // Issues by category
        const issuesByCategory = await Issue.aggregate([
            { $match: filter },
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]);

        // Issues by priority
        const issuesByPriority = await Issue.aggregate([
            { $match: filter },
            { $group: { _id: '$priority', count: { $sum: 1 } } },
        ]);

        // Recent issues (last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const recentIssues = await Issue.countDocuments({
            ...filter,
            createdAt: { $gte: sevenDaysAgo },
        });

        const stats = {
            total: totalIssues,
            totalIssues,
            pending,
            pendingIssues: pending,
            verified,
            pendingApproval,
            inProgress,
            inProgressIssues: inProgress,
            resolved,
            resolvedIssues: resolved,
            rejected,
            escalated,
            byRouteType,
            adminPathCount,
            directPathCount,
            averageResolutionTime,
            issuesThisMonth,
            issuesLastMonth,
            byCategory: issuesByCategory,
            byPriority: issuesByPriority,
            recentIssues,
        };

        successResponse(res, 200, 'Dashboard statistics retrieved successfully', stats);
    } catch (error) {
        next(error);
    }
};

// @desc    Get issue trends over time
// @route   GET /api/v1/analytics/trends
// @access  Private (Authority/Admin)
// Returns [{ date, issues }] for chart compatibility
exports.getIssueTrends = async (req, res, next) => {
    try {
        const { period = 'month' } = req.query; // day, week, month, year

        let groupByFormat;
        const matchFilter = {};
        if (period === 'week') {
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            matchFilter.createdAt = { $gte: weekAgo };
            groupByFormat = '%Y-%m-%d';
        } else {
            switch (period) {
                case 'day':
                    groupByFormat = '%Y-%m-%d';
                    break;
                case 'year':
                    groupByFormat = '%Y';
                    break;
                default:
                    groupByFormat = '%Y-%m';
            }
        }

        const pipeline = [];
        if (Object.keys(matchFilter).length > 0) {
            pipeline.push({ $match: matchFilter });
        }
        pipeline.push(
            {
                $group: {
                    _id: { $dateToString: { format: groupByFormat, date: '$createdAt' } },
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } }
        );

        const raw = await Issue.aggregate(pipeline);

        const trends = raw.map((r) => ({ date: r._id, issues: r.count }));

        successResponse(res, 200, 'Issue trends retrieved successfully', trends);
    } catch (error) {
        next(error);
    }
};

// @desc    Get location heatmap data
// @route   GET /api/v1/analytics/heatmap
// @access  Private (Authority/Admin)
exports.getHeatmapData = async (req, res, next) => {
    try {
        const issues = await Issue.find(
            { 'location.coordinates': { $exists: true } },
            'location.coordinates category status'
        ).lean();

        const heatmapData = issues.map(issue => ({
            lat: issue.location.coordinates.lat,
            lng: issue.location.coordinates.lng,
            category: issue.category,
            status: issue.status,
        }));

        successResponse(res, 200, 'Heatmap data retrieved successfully', heatmapData);
    } catch (error) {
        next(error);
    }
};

// @desc    Generate report
// @route   GET /api/v1/analytics/reports
// @access  Private (Authority/Admin)
exports.generateReport = async (req, res, next) => {
    try {
        const { startDate, endDate, category, status } = req.query;

        const filter = {};
        if (req.user.role === 'authority' && req.user.department) {
            filter.$or = [
                { department: req.user.department },
                { department: null },
                { department: { $exists: false } },
            ];
        }
        if (startDate && endDate) {
            filter.createdAt = {
                $gte: new Date(startDate),
                $lte: new Date(endDate),
            };
        }
        if (category) filter.category = category;
        if (status) filter.status = status;

        const issues = await Issue.find(filter)
            .populate('reportedBy', 'name email')
            .populate('department', 'name')
            .populate('assignedTo', 'name')
            .sort({ createdAt: -1 });

        const summary = {
            totalIssues: issues.length,
            resolved: issues.filter(i => i.status === 'resolved').length,
            pending: issues.filter(i => i.status === 'pending').length,
            inProgress: issues.filter(i => i.status === 'in-progress').length,
            averageResolutionTime: calculateAverageResolutionTime(issues),
        };

        successResponse(res, 200, 'Report generated successfully', {
            summary,
            issues,
        });
    } catch (error) {
        next(error);
    }
};

// Helper function to calculate average resolution time (issues already filtered for resolved + resolvedAt)
function calculateAverageResolutionTime(issues) {
    if (!issues || issues.length === 0) return 0;

    const totalTime = issues.reduce((sum, issue) => {
        const start = new Date(issue.createdAt).getTime();
        const end = new Date(issue.resolvedAt).getTime();
        return sum + (end - start);
    }, 0);

    const avgTimeMs = totalTime / issues.length;
    const avgTimeDays = avgTimeMs / (1000 * 60 * 60 * 24);

    return Math.round(avgTimeDays * 10) / 10; // Round to 1 decimal
}
