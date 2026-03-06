const Issue = require('../models/Issue');
const Department = require('../models/Department');
const { successResponse, errorResponse } = require('../utils/responseHelper');
const { createNotification, notifyAdmins, notifyAuthority, notifyDepartment } = require('../utils/notificationService');
const { emit: socketEmit } = require('../utils/socketEmitter');
const { log: auditLog } = require('../utils/auditLogger');
const { routeIssue, ROUTE_TYPES } = require('../modules/routing/routingEngine');

// Map issue category (lowercase) to department category (PascalCase) for auto-assignment
const CATEGORY_TO_DEPARTMENT = {
    electricity: 'Electricity',
    water: 'Water',
    roads: 'Roads',
    sanitation: 'Sanitation',
    parks: 'Parks',
    streetlights: 'Streetlights',
    drainage: 'Drainage',
    traffic: 'Traffic',
    environment: 'Environment',
    'animal control': 'Animal Control',
    other: 'Other',
};

// Map department category (PascalCase) to issue category (lowercase) for matching unassigned issues
const DEPARTMENT_TO_ISSUE_CATEGORY = {
    Electricity: 'electricity',
    Water: 'water',
    Roads: 'roads',
    Sanitation: 'sanitation',
    Parks: 'parks',
    Streetlights: 'streetlights',
    Drainage: 'drainage',
    Traffic: 'traffic',
    Environment: 'environment',
    'Animal Control': 'animal control',
    Other: 'other',
};

async function findDepartmentByCategory(issueCategory) {
    const deptCategory = CATEGORY_TO_DEPARTMENT[(issueCategory || '').toLowerCase()];
    if (!deptCategory) return null;
    const dept = await Department.findOne({ category: deptCategory }).select('_id head');
    return dept;
}

// @desc    Get all issues (with optional pagination)
// @route   GET /api/v1/issues
// @access  Private
exports.getIssues = async (req, res, next) => {
    try {
        const { category, status, priority, budget, search, friendlyId, issueId, approvalStatus, page, limit, routeType, department } = req.query;

        // Build filter object
        const filter = {};
        if (category) filter.category = category;
        if (status) filter.status = status;
        if (routeType) filter.routeType = routeType;
        if (priority) filter.priority = priority;
        if (budget) filter.budget = budget;
        if (approvalStatus) filter.approvalStatus = approvalStatus;
        if (department) filter.department = department;
        // Search by display ID (e.g. ISS-0001) - stored as issueId in the database
        const displayId = (friendlyId || issueId || '').toString().trim();
        if (displayId) {
            filter.issueId = { $regex: displayId, $options: 'i' };
        }
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { issueId: { $regex: search, $options: 'i' } },
            ];
        }

        // Role-based filtering
        if (req.user.role === 'citizen') {
            filter.reportedBy = req.user._id;
        }
        if (req.user.role === 'authority') {
            const deptId = req.user.department?._id || req.user.department;
            const deptCategory = req.user.department?.category;
            if (deptId) {
                const issueCategory = deptCategory ? DEPARTMENT_TO_ISSUE_CATEGORY[deptCategory] : null;
                const authOr = [
                    { department: deptId },
                    ...(issueCategory ? [{ department: null, category: issueCategory }] : []),
                ];
                delete filter.department;
                filter.$and = filter.$and || [];
                filter.$and.push({ $or: authOr });
            }
        }

        const usePagination = limit != null && limit !== '';
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = usePagination ? Math.min(500, Math.max(1, parseInt(limit, 10) || 20)) : 0;
        const skip = usePagination ? (pageNum - 1) * limitNum : 0;

        const query = Issue.find(filter)
            .populate('reportedBy', 'name email')
            .populate('department', 'name')
            .populate('assignedTo', 'name')
            .populate('approvedBy', 'name')
            .populate('rejectedBy', 'name')
            .sort({ createdAt: -1 });

        if (usePagination) {
            const [issues, total] = await Promise.all([
                query.skip(skip).limit(limitNum).lean(),
                Issue.countDocuments(filter),
            ]);
            successResponse(res, 200, 'Issues retrieved successfully', {
                issues,
                total,
                page: pageNum,
                limit: limitNum,
            });
        } else {
            const issues = await query;
            successResponse(res, 200, 'Issues retrieved successfully', issues);
        }
    } catch (error) {
        next(error);
    }
};

// @desc    Get recent issues (public - for homepage)
// @route   GET /api/v1/issues/recent
// @access  Public
exports.getRecentIssues = async (req, res, next) => {
    try {
        const issues = await Issue.find({})
            .select('title category location status priority upvotes images issueId createdAt')
            .populate('reportedBy', 'name')
            .sort({ createdAt: -1 })
            .limit(10)
            .lean();

        successResponse(res, 200, 'Recent issues retrieved', issues);
    } catch (error) {
        next(error);
    }
};

// @desc    Get single issue
// @route   GET /api/v1/issues/:id
// @access  Private
exports.getIssue = async (req, res, next) => {
    try {
        const issue = await Issue.findById(req.params.id)
            .populate('reportedBy', 'name email phone')
            .populate('department', 'name email phone')
            .populate('assignedTo', 'name email')
            .populate('approvedBy', 'name')
            .populate('rejectedBy', 'name');

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        successResponse(res, 200, 'Issue retrieved successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Create new issue
// @route   POST /api/v1/issues
// @access  Private
exports.createIssue = async (req, res, next) => {
    try {
        // Parse location from FormData (supports location[address], location[coordinates][lat], location[coordinates][lng])
        let location = req.body.location;
        if (!location || typeof location !== 'object') {
            const addr = req.body['location[address]'] || req.body.address;
            const lat = req.body['location[coordinates][lat]'] || req.body['location[coordinates].lat'];
            const lng = req.body['location[coordinates][lng]'] || req.body['location[coordinates].lng'];
            location = {
                address: addr || '',
                coordinates: (lat != null && lng != null) ? { lat: parseFloat(lat), lng: parseFloat(lng) } : undefined,
            };
        }
        if (location.coordinates && (isNaN(location.coordinates.lat) || isNaN(location.coordinates.lng))) {
            location.coordinates = undefined;
        }

        const title = req.body.title;
        const description = req.body.description;
        const category = (req.body.category || '').toLowerCase().trim();
        const finalCategory = !category || category === 'other' ? 'environment' : category;
        const budget = (req.body.budget || 'medium').toLowerCase();
        const priority = (req.body.priority || 'medium').toLowerCase();
        const estimatedCostRaw = req.body.estimatedCost ?? req.body['estimatedCost'];
        const estimatedCost = estimatedCostRaw != null && estimatedCostRaw !== '' ? parseFloat(estimatedCostRaw) : null;

        // Routing Engine: determine ADMIN_PATH vs DIRECT_PATH
        const route = routeIssue({
            budget,
            priority,
            category: finalCategory,
            location,
            estimatedCost: !isNaN(estimatedCost) ? estimatedCost : null,
        });
        const isAdminPath = route.routeType === ROUTE_TYPES.ADMIN_PATH;

        const initialStatus = isAdminPath ? 'pending_approval' : 'pending';
        const approvalStatus = isAdminPath ? 'pending' : 'not_required';
        let statusNote = isAdminPath
            ? 'Routed to admin approval queue (high budget/critical)'
            : 'Routed directly to authority - no admin approval required';

        // Auto-assign to department by category (DIRECT_PATH only; admin path assigns on approval)
        let departmentId = null;
        let assignedToId = null;
        let finalStatus = initialStatus;
        if (!isAdminPath) {
            const dept = await findDepartmentByCategory(finalCategory);
            if (dept) {
                departmentId = dept._id;
                assignedToId = dept.head || undefined;
                finalStatus = 'assigned';
                statusNote = 'Auto-assigned to department by category';
            }
        }

        // Handle Cloudinary file uploads
        const images = req.files ? req.files.map(file => file.path) : [];

        const issue = await Issue.create({
            title,
            description,
            category: finalCategory,
            location,
            images,
            reportedBy: req.user._id,
            department: departmentId,
            assignedTo: assignedToId,
            assignedAt: departmentId ? new Date() : undefined,
            firstResponseAt: departmentId ? new Date() : undefined,
            budget: ['low', 'medium', 'high'].includes(budget) ? budget : 'medium',
            priority: ['low', 'medium', 'high'].includes(priority) ? priority : 'medium',
            estimatedCost: estimatedCost != null && !isNaN(estimatedCost) ? estimatedCost : undefined,
            routeType: route.routeType,
            routeReason: route.routeReason,
            slaResponseHours: route.slaHours,
            status: finalStatus,
            approvalStatus,
            statusHistory: [{
                status: finalStatus,
                changedAt: new Date(),
                changedBy: req.user._id,
                note: statusNote,
            }],
        });

        if (isAdminPath) {
            await notifyAdmins({
                issue: issue._id,
                title: 'New Issue - Admin Approval Required',
                message: `"${issue.title}" (${issue.issueId}) requires your approval. Route: ${route.routeReason}`,
                type: 'approval_request',
            });
        } else if (departmentId) {
            await notifyDepartment({
                departmentId,
                issue: issue._id,
                title: 'New Issue Assigned',
                message: `New issue "${issue.title}" (${issue.issueId}) has been assigned to your department.`,
                type: 'assignment',
            });
            await createNotification({
                user: req.user._id,
                issue: issue._id,
                title: 'Issue Assigned',
                message: `Your issue has been assigned to a department for resolution.`,
                type: 'assignment',
            });
        }

        await issue.populate('reportedBy', 'name email');
        if (departmentId) await issue.populate('department assignedTo');

        socketEmit('issue:created', { issue: issue.toObject ? issue.toObject() : issue });

        successResponse(res, 201, 'Issue created successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Update issue
// @route   PUT /api/v1/issues/:id
// @access  Private (Authority/Admin)
exports.updateIssue = async (req, res, next) => {
    try {
        const issueBefore = await Issue.findById(req.params.id);

        if (!issueBefore) {
            return errorResponse(res, 404, 'Issue not found');
        }

        const issue = await Issue.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true,
        }).populate('reportedBy department assignedTo');

        // When status is updated via general PUT, notify the reporter (citizen)
        if (req.body.status && String(req.body.status) !== String(issueBefore.status)) {
            await createNotification({
                user: issue.reportedBy?._id || issue.reportedBy,
                issue: issue._id,
                title: 'Issue Status Updated',
                message: `Your issue "${issue.title}" status has been updated to ${req.body.status}`,
                type: 'issue_update',
            });
        }

        successResponse(res, 200, 'Issue updated successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Update issue status
// @route   PUT /api/v1/issues/:id/status
// @access  Private (Authority/Admin)
exports.updateStatus = async (req, res, next) => {
    try {
        const { status, estimatedResolutionDays, actionTakenNotes } = req.body;

        const issue = await Issue.findById(req.params.id);

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        // Budget workflow: HIGH budget requires admin approval before in-progress
        if (status === 'in-progress' && issue.budget === 'high') {
            if (issue.approvalStatus !== 'approved') {
                return errorResponse(res, 400, 'High-budget issues require admin approval before proceeding. Request approval first.');
            }
        }

        // Cannot move rejected issue to in-progress
        if (status === 'in-progress' && issue.status === 'rejected') {
            return errorResponse(res, 400, 'Rejected issues cannot be moved to in-progress.');
        }

        const prevStatus = issue.status;
        issue.status = status;
        if (status === 'resolved') {
            issue.resolvedAt = new Date();
            // Clear red alert / high priority when resolved - no longer needs urgent attention
            issue.isHighPriority = false;
            issue.redAlertAt = null;
            issue.redAlertBy = null;
        }
        if (!issue.firstResponseAt && status !== 'pending') {
            issue.firstResponseAt = new Date();
        }
        if (estimatedResolutionDays != null) issue.estimatedResolutionDays = estimatedResolutionDays;
        if (actionTakenNotes != null) issue.actionTakenNotes = actionTakenNotes;
        issue.statusHistory = issue.statusHistory || [];
        let note = `Status changed from ${prevStatus} to ${status}`;
        if (estimatedResolutionDays != null) note += `. Est. resolution: ${estimatedResolutionDays} days`;
        if (actionTakenNotes) note += `. Action: ${actionTakenNotes}`;
        issue.statusHistory.push({
            status,
            changedAt: new Date(),
            changedBy: req.user._id,
            note,
        });
        await issue.save();

        // Create notification for reporter
        await createNotification({
            user: issue.reportedBy,
            issue: issue._id,
            title: 'Issue Status Updated',
            message: `Your issue "${issue.title}" status has been updated to ${status}${estimatedResolutionDays != null ? `. Expected resolution: ${estimatedResolutionDays} days` : ''}`,
            type: 'issue_update',
        });

        socketEmit('issue:status', { id: issue._id, status: issue.status });

        successResponse(res, 200, 'Status updated successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Assign issue to department
// @route   PUT /api/v1/issues/:id/assign
// @access  Private (Admin or Authority without department)
exports.assignIssue = async (req, res, next) => {
    try {
        // Department users cannot assign issues to other departments (admin-level action)
        if (req.user.role === 'authority' && req.user.department) {
            return errorResponse(res, 403, 'Department users cannot assign issues. Use Admin or supervisor account.');
        }

        const { department, assignedTo } = req.body;

        const issueDoc = await Issue.findById(req.params.id);
        if (!issueDoc) {
            return errorResponse(res, 404, 'Issue not found');
        }

        const newStatus = issueDoc.status === 'pending' ? 'assigned' : issueDoc.status;
        const updateOps = {
            department,
            assignedTo,
            assignedAt: new Date(),
            status: newStatus,
        };
        if (!issueDoc.firstResponseAt) {
            updateOps.firstResponseAt = new Date();
        }

        const updatePayload = newStatus === 'assigned'
            ? {
                $set: updateOps,
                $push: {
                    statusHistory: {
                        status: 'assigned',
                        changedAt: new Date(),
                        changedBy: req.user._id,
                        note: 'Assigned to department',
                    },
                },
            }
            : { $set: updateOps };

        const issue = await Issue.findByIdAndUpdate(
            req.params.id,
            updatePayload,
            { new: true, runValidators: true }
        ).populate('department assignedTo');

        // Create notification
        await createNotification({
            user: issue.reportedBy,
            issue: issue._id,
            title: 'Issue Assigned',
            message: `Your issue has been assigned to ${issue.department?.name || 'a department'}`,
            type: 'assignment',
        });

        successResponse(res, 200, 'Issue assigned successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Mark issue as high priority (Admin only)
// @route   PUT /api/v1/issues/:id/high-priority
// @access  Private (Admin)
exports.markHighPriority = async (req, res, next) => {
    try {
        let issue = await Issue.findById(req.params.id)
            .populate('reportedBy department assignedTo');

        if (!issue) return errorResponse(res, 404, 'Issue not found');

        // Auto-assign to department by category if not already assigned (so department can see it)
        if (!issue.department) {
            const dept = await findDepartmentByCategory(issue.category);
            if (dept) {
                issue.department = dept._id;
                issue.assignedTo = dept.head || undefined;
                issue.assignedAt = new Date();
                if (!issue.firstResponseAt) issue.firstResponseAt = new Date();
            }
        }

        issue.isHighPriority = true;
        issue.statusHistory = issue.statusHistory || [];
        issue.statusHistory.push({
            status: issue.status,
            changedAt: new Date(),
            changedBy: req.user._id,
            note: 'Marked as High Priority by Admin',
        });
        await issue.save();

        const deptId = issue.department?._id || issue.department;
        if (deptId) {
            await notifyDepartment({
                departmentId: deptId,
                issue: issue._id,
                title: 'High Priority',
                message: `Issue "${issue.title}" (${issue.issueId}) has been marked High Priority by Admin. Immediate action required.`,
                type: 'high_priority',
            });
        }
        await createNotification({
            user: issue.reportedBy,
            issue: issue._id,
            title: 'High Priority',
            message: `Your issue "${issue.title}" has been marked High Priority by Admin.`,
            type: 'high_priority',
        });

        socketEmit('issue:status', { id: issue._id, isHighPriority: true });
        successResponse(res, 200, 'Issue marked as high priority', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Send Red Alert / Emergency Escalation (Admin only)
// @route   POST /api/v1/issues/:id/red-alert
// @access  Private (Admin)
exports.sendRedAlert = async (req, res, next) => {
    try {
        const issue = await Issue.findById(req.params.id)
            .populate('reportedBy department assignedTo');

        if (!issue) return errorResponse(res, 404, 'Issue not found');

        // Auto-assign to department by category if not already assigned (so department can see it)
        if (!issue.department) {
            const dept = await findDepartmentByCategory(issue.category);
            if (dept) {
                issue.department = dept._id;
                issue.assignedTo = dept.head || undefined;
                issue.assignedAt = new Date();
                if (!issue.firstResponseAt) issue.firstResponseAt = new Date();
                issue.statusHistory = issue.statusHistory || [];
                issue.statusHistory.push({
                    status: issue.status,
                    changedAt: new Date(),
                    changedBy: req.user._id,
                    note: 'Auto-assigned on Red Alert - department notified',
                });
            }
        }

        issue.isHighPriority = true;
        issue.status = issue.status === 'rejected' ? issue.status : 'escalated';
        issue.redAlertAt = new Date();
        issue.redAlertBy = req.user._id;
        issue.escalatedAt = new Date();
        issue.escalationReason = 'Red Alert issued by Admin - Emergency escalation';
        issue.statusHistory = issue.statusHistory || [];
        issue.statusHistory.push({
            status: 'escalated',
            changedAt: new Date(),
            changedBy: req.user._id,
            note: 'Red Alert issued by Admin. Escalated to department head.',
        });
        await issue.save();

        const deptIdForAlert = issue.department?._id || issue.department;
        if (deptIdForAlert) {
            await notifyDepartment({
                departmentId: deptIdForAlert,
                issue: issue._id,
                title: 'Red Alert',
                message: `Issue "${issue.title}" (${issue.issueId}) - RED ALERT issued by Admin. Immediate action required.`,
                type: 'red_alert',
            });
        }
        await createNotification({
            user: issue.reportedBy,
            issue: issue._id,
            title: 'Red Alert',
            message: `Red Alert issued by Admin for your issue "${issue.title}". Issue escalated to department head.`,
            type: 'red_alert',
        });
        await notifyAdmins({
            issue: issue._id,
            title: 'Red Alert Issued',
            message: `Admin issued Red Alert for issue "${issue.title}" (${issue.issueId})`,
            type: 'red_alert',
        });

        socketEmit('issue:status', { id: issue._id, status: issue.status, redAlert: true });
        successResponse(res, 200, 'Red Alert sent successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Reassign issue to another department (Admin only)
// @route   PUT /api/v1/issues/:id/reassign
// @access  Private (Admin)
exports.reassignIssue = async (req, res, next) => {
    try {
        const { department, assignedTo } = req.body;

        const issue = await Issue.findById(req.params.id)
            .populate('reportedBy department assignedTo');

        if (!issue) return errorResponse(res, 404, 'Issue not found');

        const oldDeptId = issue.department?._id || issue.department;

        issue.department = department;
        issue.assignedTo = assignedTo;
        issue.assignedAt = new Date();
        issue.statusHistory = issue.statusHistory || [];
        issue.statusHistory.push({
            status: issue.status,
            changedAt: new Date(),
            changedBy: req.user._id,
            note: `Reassigned to new department by Admin`,
        });
        await issue.save();
        await issue.populate('department assignedTo');

        if (department) {
            await notifyDepartment({
                departmentId: department,
                issue: issue._id,
                title: 'Issue Reassigned',
                message: `Issue "${issue.title}" (${issue.issueId}) has been reassigned to your department.`,
                type: 'reassignment',
            });
        }
        await createNotification({
            user: issue.reportedBy,
            issue: issue._id,
            title: 'Issue Reassigned',
            message: `Your issue "${issue.title}" has been reassigned to another department by Admin.`,
            type: 'reassignment',
        });

        socketEmit('issue:status', { id: issue._id });
        successResponse(res, 200, 'Issue reassigned successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Add disciplinary warning (Admin only)
// @route   POST /api/v1/issues/:id/disciplinary-warning
// @access  Private (Admin)
exports.addDisciplinaryWarning = async (req, res, next) => {
    try {
        const { note } = req.body;

        const issue = await Issue.findById(req.params.id)
            .populate('reportedBy department assignedTo');

        if (!issue) return errorResponse(res, 404, 'Issue not found');

        issue.disciplinaryWarnings = issue.disciplinaryWarnings || [];
        issue.disciplinaryWarnings.push({
            note: note || 'Disciplinary warning recorded by Admin',
            warnedAt: new Date(),
            warnedBy: req.user._id,
        });
        await issue.save();

        if (issue.department) {
            await notifyDepartment({
                departmentId: issue.department._id,
                issue: issue._id,
                title: 'Disciplinary Warning',
                message: `Issue "${issue.title}" (${issue.issueId}) - Disciplinary warning recorded: ${note || 'See Admin notes'}`,
                type: 'disciplinary_warning',
            });
        }

        socketEmit('issue:status', { id: issue._id });
        successResponse(res, 200, 'Disciplinary warning recorded', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Set strict deadline (Admin only)
// @route   PUT /api/v1/issues/:id/strict-deadline
// @access  Private (Admin)
exports.setStrictDeadline = async (req, res, next) => {
    try {
        const { deadline } = req.body; // ISO date string

        const issue = await Issue.findById(req.params.id)
            .populate('reportedBy department assignedTo');

        if (!issue) return errorResponse(res, 404, 'Issue not found');

        issue.strictDeadline = deadline ? new Date(deadline) : null;
        issue.statusHistory = issue.statusHistory || [];
        issue.statusHistory.push({
            status: issue.status,
            changedAt: new Date(),
            changedBy: req.user._id,
            note: `Strict deadline set by Admin: ${issue.strictDeadline ? issue.strictDeadline.toLocaleDateString() : 'cleared'}`,
        });
        await issue.save();

        if (issue.department && issue.strictDeadline) {
            await notifyDepartment({
                departmentId: issue.department._id,
                issue: issue._id,
                title: 'Strict Deadline',
                message: `Issue "${issue.title}" (${issue.issueId}) - Admin set strict deadline: ${issue.strictDeadline.toLocaleDateString()}`,
                type: 'high_priority',
            });
        }

        socketEmit('issue:status', { id: issue._id });
        successResponse(res, 200, 'Strict deadline updated', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Set issue priority
// @route   PUT /api/v1/issues/:id/priority
// @access  Private (Admin or Authority without department)
exports.setPriority = async (req, res, next) => {
    try {
        // Department users cannot set priority (admin-level action)
        if (req.user.role === 'authority' && req.user.department) {
            return errorResponse(res, 403, 'Department users cannot set priority. Use Admin or supervisor account.');
        }

        const { priority } = req.body;

        const issue = await Issue.findByIdAndUpdate(
            req.params.id,
            { priority },
            { new: true, runValidators: true }
        );

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        successResponse(res, 200, 'Priority updated successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Set issue budget (Low/Medium/High)
// @route   PUT /api/v1/issues/:id/budget
// @access  Private (Admin or Authority without department)
exports.setBudget = async (req, res, next) => {
    try {
        // Department users cannot set budget (admin-level action)
        if (req.user.role === 'authority' && req.user.department) {
            return errorResponse(res, 403, 'Department users cannot set budget. Use Admin or supervisor account.');
        }

        const { budget } = req.body;

        const issue = await Issue.findByIdAndUpdate(
            req.params.id,
            { budget: budget || 'medium' },
            { new: true, runValidators: true }
        ).populate('reportedBy department assignedTo');

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        successResponse(res, 200, 'Budget updated successfully', issue);
    } catch (error) {
        next(error);
    }
};

// Threshold above which department must request special admin approval (3 crores = 30,000,000)
const SPECIAL_APPROVAL_THRESHOLD = Number(process.env.SPECIAL_APPROVAL_THRESHOLD) || 30000000;

// @desc    Estimate budget (Department only) - analyzes issue and sets estimate; auto-requests approval if high
// @route   POST /api/v1/issues/:id/estimate-budget
// @access  Private (Authority with department)
exports.estimateBudget = async (req, res, next) => {
    try {
        const { estimatedBudgetAmount, budget } = req.body;
        const amount = estimatedBudgetAmount != null ? Number(estimatedBudgetAmount) : null;

        const issue = await Issue.findById(req.params.id).populate('reportedBy department');

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        // Only department users (authority with department) can estimate - must be their department's issue
        const deptId = req.user.department?._id || req.user.department;
        const issueDeptId = issue.department?._id || issue.department;
        const isAssignedToDept = issueDeptId && deptId && issueDeptId.toString() === deptId.toString();
        const deptCategory = req.user.department?.category;
        const issueCategory = (issue.category || '').toLowerCase();
        const categoryMatches = deptCategory && DEPARTMENT_TO_ISSUE_CATEGORY[deptCategory] === issueCategory;
        const canEstimate = isAssignedToDept || (!issueDeptId && categoryMatches);
        if (!deptId || !canEstimate) {
            return errorResponse(res, 403, 'Only the assigned department can estimate budget for this issue.');
        }

        if (amount == null || isNaN(amount) || amount < 0) {
            return errorResponse(res, 400, 'Valid estimated budget amount (in rupees) is required.');
        }

        // Derive budget level: <1L=low, 1-2L=medium, >2L=high; >3cr = special approval
        let budgetLevel = budget;
        if (!budgetLevel || !['low', 'medium', 'high'].includes(budgetLevel)) {
            if (amount < 100000) budgetLevel = 'low';
            else if (amount <= 200000) budgetLevel = 'medium';
            else budgetLevel = 'high';
        }

        issue.estimatedBudgetAmount = amount;
        issue.budget = budgetLevel;
        issue.estimatedCost = amount;
        issue.departmentEstimatedAt = new Date();
        issue.departmentEstimatedBy = req.user._id;

        // Auto-assign to department if not yet assigned
        if (!issue.department) {
            issue.department = deptId;
            issue.assignedAt = new Date();
            if (!issue.firstResponseAt) issue.firstResponseAt = new Date();
        }

        const needsSpecialApproval = amount >= SPECIAL_APPROVAL_THRESHOLD;

        if (needsSpecialApproval && issue.approvalStatus !== 'pending' && issue.approvalStatus !== 'approved') {
            issue.status = 'pending_approval';
            issue.approvalStatus = 'pending';
            issue.requestedApprovalAt = new Date();
            issue.requestedBy = req.user._id;
            issue.statusHistory = issue.statusHistory || [];
            issue.statusHistory.push({
                status: 'pending_approval',
                changedAt: new Date(),
                changedBy: req.user._id,
                note: `Budget estimated at ₹${amount.toLocaleString('en-IN')} - special admin approval requested`,
            });

            await notifyAdmins({
                issue: issue._id,
                title: 'Special Approval Request',
                message: `High-budget issue "${issue.title}" (${issue.issueId}) - estimated ₹${amount.toLocaleString('en-IN')} - requires your approval.`,
                type: 'approval_request',
            });

            await createNotification({
                user: issue.reportedBy,
                issue: issue._id,
                title: 'Issue Under Review',
                message: `Your issue "${issue.title}" is under review. We will update you with an estimated resolution timeline shortly.`,
                type: 'approval_request',
            });
        } else if (!needsSpecialApproval) {
            issue.status = issue.status === 'pending' || issue.status === 'assigned' ? 'in-progress' : issue.status;
            issue.approvalStatus = 'not_required';
            issue.statusHistory = issue.statusHistory || [];
            issue.statusHistory.push({
                status: issue.status,
                changedAt: new Date(),
                changedBy: req.user._id,
                note: `Budget estimated at ₹${amount.toLocaleString('en-IN')} - within normal range, proceeding`,
            });
            const msg = `Your issue "${issue.title}" has been analyzed. Resolution work will proceed.`;
            await createNotification({
                user: issue.reportedBy,
                issue: issue._id,
                title: 'Issue Under Review',
                message: msg,
                type: 'approval_granted',
            });
        }

        await issue.save();

        successResponse(res, 200, needsSpecialApproval ? 'Budget estimated. Special approval requested.' : 'Budget estimated. Proceeding with resolution.', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Set resolution timeline (Department only) - user-facing message after admin decision
// @route   PUT /api/v1/issues/:id/resolution-timeline
// @access  Private (Authority with department)
exports.setResolutionTimeline = async (req, res, next) => {
    try {
        const { resolutionTimelineMessage, estimatedResolutionDays, expectedResolutionDate } = req.body;

        const issue = await Issue.findById(req.params.id).populate('reportedBy department');

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        const deptId = req.user.department?._id || req.user.department;
        if (!deptId || (issue.department && issue.department._id && issue.department._id.toString() !== deptId.toString())) {
            return errorResponse(res, 403, 'Only the assigned department can set resolution timeline.');
        }

        if (resolutionTimelineMessage != null && typeof resolutionTimelineMessage === 'string') {
            issue.resolutionTimelineMessage = resolutionTimelineMessage.trim() || null;
        }
        if (estimatedResolutionDays != null && !isNaN(Number(estimatedResolutionDays))) {
            issue.estimatedResolutionDays = Math.max(0, Math.floor(Number(estimatedResolutionDays)));
        }
        if (expectedResolutionDate != null) {
            const d = new Date(expectedResolutionDate);
            issue.expectedResolutionDate = isNaN(d.getTime()) ? null : d;
        }

        await issue.save();

        // Notify citizen with simple, professional message (no internal budget/approval details)
        let userMessage;
        if (issue.expectedResolutionDate) {
            const dateStr = new Date(issue.expectedResolutionDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
            userMessage = `Your issue "${issue.title}" is expected to be resolved by ${dateStr}.`;
        } else if (issue.resolutionTimelineMessage) {
            userMessage = `Your issue "${issue.title}" will be resolved ${issue.resolutionTimelineMessage}.`;
        } else {
            userMessage = `Your issue "${issue.title}" is under review and will be resolved within the specified timeframe.`;
        }

        await createNotification({
            user: issue.reportedBy,
            issue: issue._id,
            title: 'Resolution Timeline Updated',
            message: userMessage,
            type: 'approval_granted',
        });

        successResponse(res, 200, 'Resolution timeline updated. Citizen notified.', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Send citizen-facing update (Department only) - simple message and/or expected date
// @route   PUT /api/v1/issues/:id/citizen-update
// @access  Private (Authority with department)
exports.sendCitizenUpdate = async (req, res, next) => {
    try {
        const { message, expectedResolutionDate } = req.body;

        const issue = await Issue.findById(req.params.id).populate('reportedBy department');

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        const deptId = req.user.department?._id || req.user.department;
        if (!deptId || (issue.department && issue.department._id && issue.department._id.toString() !== deptId.toString())) {
            return errorResponse(res, 403, 'Only the assigned department can send citizen updates.');
        }

        if (message != null && typeof message === 'string') {
            issue.citizenUpdateMessage = message.trim() || null;
        }
        if (expectedResolutionDate != null) {
            const d = new Date(expectedResolutionDate);
            issue.expectedResolutionDate = isNaN(d.getTime()) ? null : d;
        }

        await issue.save();

        // Notify citizen with simple, professional message (no internal details)
        let notifyMsg;
        if (issue.citizenUpdateMessage && issue.expectedResolutionDate) {
            notifyMsg = `Your issue "${issue.title}": ${issue.citizenUpdateMessage} Expected resolution by ${new Date(issue.expectedResolutionDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}.`;
        } else if (issue.citizenUpdateMessage) {
            notifyMsg = `Your issue "${issue.title}": ${issue.citizenUpdateMessage}`;
        } else if (issue.expectedResolutionDate) {
            notifyMsg = `Your issue "${issue.title}" is expected to be resolved by ${new Date(issue.expectedResolutionDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}.`;
        } else {
            notifyMsg = `Your issue "${issue.title}" has been updated.`;
        }

        await createNotification({
            user: issue.reportedBy,
            issue: issue._id,
            title: 'Issue Update',
            message: notifyMsg,
            type: 'issue_update',
        });

        successResponse(res, 200, 'Citizen update sent. No internal details shared.', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Request admin approval (Authority only, for HIGH budget issues)
// @route   POST /api/v1/issues/:id/request-approval
// @access  Private (Authority/Admin)
exports.requestApproval = async (req, res, next) => {
    try {
        const issue = await Issue.findById(req.params.id);

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        if (issue.budget !== 'high') {
            return errorResponse(res, 400, 'Only high-budget issues require admin approval.');
        }

        if (issue.approvalStatus === 'pending') {
            return errorResponse(res, 400, 'Approval has already been requested for this issue.');
        }

        if (issue.approvalStatus === 'approved') {
            return errorResponse(res, 400, 'This issue has already been approved.');
        }

        if (issue.approvalStatus === 'rejected') {
            return errorResponse(res, 400, 'This issue was rejected. Cannot request approval again.');
        }

        issue.status = 'pending_approval';
        issue.approvalStatus = 'pending';
        issue.requestedApprovalAt = new Date();
        issue.requestedBy = req.user._id;
        issue.statusHistory = issue.statusHistory || [];
        issue.statusHistory.push({
            status: 'pending_approval',
            changedAt: new Date(),
            changedBy: req.user._id,
            note: 'Admin approval requested for high budget',
        });
        await issue.save();

        // Notify all admins
        await notifyAdmins({
            issue: issue._id,
            title: 'Approval Request',
            message: `High-budget issue "${issue.title}" (${issue.issueId}) requires your approval.`,
            type: 'approval_request',
        });

        // Notify citizen
        await createNotification({
            user: issue.reportedBy,
            issue: issue._id,
            title: 'Approval Requested',
            message: `Your issue "${issue.title}" has been sent for admin approval due to high budget.`,
            type: 'approval_request',
        });

        successResponse(res, 200, 'Approval requested successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Approve issue (Admin only) - can specify conditions (internal) for department
// @route   PUT /api/v1/issues/:id/approve
// @access  Private (Admin)
exports.approveIssue = async (req, res, next) => {
    try {
        const { conditions, timelineMonths, budgetAvailableAfter } = req.body;

        const issue = await Issue.findById(req.params.id)
            .populate('reportedBy', 'name email')
            .populate('department');

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        if (issue.approvalStatus !== 'pending') {
            return errorResponse(res, 400, 'This issue is not pending approval.');
        }

        // Store admin conditions (internal - not shared with citizen)
        if (conditions != null && typeof conditions === 'string') {
            issue.adminConditions = conditions.trim() || null;
        }
        if (timelineMonths != null && !isNaN(Number(timelineMonths))) {
            issue.adminApprovalTimelineMonths = Math.max(0, Number(timelineMonths));
        }
        if (budgetAvailableAfter) {
            const d = new Date(budgetAvailableAfter);
            issue.adminBudgetAvailableAfter = isNaN(d.getTime()) ? null : d;
        }

        // Auto-assign to department by category if not already assigned
        if (!issue.department) {
            const dept = await findDepartmentByCategory(issue.category);
            if (dept) {
                issue.department = dept._id;
                issue.assignedTo = dept.head || undefined;
                issue.assignedAt = new Date();
                if (!issue.firstResponseAt) issue.firstResponseAt = new Date();
                await notifyDepartment({
                    departmentId: dept._id,
                    issue: issue._id,
                    title: 'New Issue Assigned (Admin Approved)',
                    message: `Issue "${issue.title}" (${issue.issueId}) has been approved and assigned to your department.`,
                    type: 'assignment',
                });
            }
        }

        issue.status = 'in-progress';
        issue.approvalStatus = 'approved';
        issue.approvedAt = new Date();
        issue.approvedBy = req.user._id;
        issue.statusHistory = issue.statusHistory || [];
        const note = issue.adminConditions || issue.adminApprovalTimelineMonths || issue.adminBudgetAvailableAfter
            ? 'Admin approved with conditions - department to update timeline'
            : (issue.department ? 'Admin approved - assigned to department' : 'Admin approved - proceeding with resolution');
        issue.statusHistory.push({
            status: 'in-progress',
            changedAt: new Date(),
            changedBy: req.user._id,
            note,
        });
        await issue.save();

        // Notify department with admin conditions (internal)
        const deptId = issue.department?._id || issue.department;
        if (deptId && (issue.adminConditions || issue.adminApprovalTimelineMonths || issue.adminBudgetAvailableAfter)) {
            let deptMsg = `Issue "${issue.title}" (${issue.issueId}) has been approved.`;
            if (issue.adminConditions) deptMsg += ` Admin conditions: ${issue.adminConditions}`;
            if (issue.adminApprovalTimelineMonths) deptMsg += ` Required timeline: ${issue.adminApprovalTimelineMonths} month(s).`;
            if (issue.adminBudgetAvailableAfter) deptMsg += ` Budget available after: ${issue.adminBudgetAvailableAfter.toLocaleDateString('en-IN')}.`;
            deptMsg += ' Please update the resolution timeline and notify the citizen.';
            await notifyDepartment({
                departmentId: deptId,
                issue: issue._id,
                title: 'Approved with Conditions',
                message: deptMsg,
                type: 'assignment',
            });
        } else if (deptId) {
            await notifyDepartment({
                departmentId: deptId,
                issue: issue._id,
                title: 'New Issue Assigned (Admin Approved)',
                message: `Issue "${issue.title}" (${issue.issueId}) has been approved and assigned to your department.`,
                type: 'assignment',
            });
        }

        // Notify citizen - simple, professional (no internal budget/conditions)
        const citizenMsg = `Your issue "${issue.title}" has been approved. Work will now proceed. The department will provide an estimated resolution timeline shortly.`;
        await createNotification({
            user: issue.reportedBy,
            issue: issue._id,
            title: 'Issue Approved',
            message: citizenMsg,
            type: 'approval_granted',
        });

        await auditLog({
            action: 'issue_approve',
            performedBy: req.user._id,
            targetType: 'issue',
            targetId: issue._id,
            details: { issueId: issue.issueId, title: issue.title },
            req,
        });

        successResponse(res, 200, 'Issue approved successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Reject issue (Admin only)
// @route   PUT /api/v1/issues/:id/reject
// @access  Private (Admin)
exports.rejectIssue = async (req, res, next) => {
    try {
        const { reason } = req.body;

        const issue = await Issue.findById(req.params.id)
            .populate('reportedBy', 'name email');

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        if (issue.approvalStatus !== 'pending') {
            return errorResponse(res, 400, 'This issue is not pending approval.');
        }

        issue.status = 'rejected';
        issue.approvalStatus = 'rejected';
        issue.rejectedAt = new Date();
        issue.rejectedBy = req.user._id;
        issue.rejectionReason = reason || 'No reason provided';
        await issue.save();

        // Notify citizen - generic message (no internal details; department will send proper update)
        await createNotification({
            user: issue.reportedBy,
            issue: issue._id,
            title: 'Issue Update',
            message: `Your issue "${issue.title}" is under review. The department will send you an update with the expected resolution timeline.`,
            type: 'approval_rejected',
        });

        // Notify authority who requested approval
        if (issue.requestedBy) {
            await notifyAuthority({
                userId: issue.requestedBy,
                issue: issue._id,
                title: 'Approval Rejected',
                message: `Issue "${issue.title}" (${issue.issueId}) was rejected. Reason: ${issue.rejectionReason}`,
                type: 'approval_rejected',
            });
        }

        // Add to status history
        issue.statusHistory = issue.statusHistory || [];
        issue.statusHistory.push({
            status: 'rejected',
            changedAt: new Date(),
            changedBy: req.user._id,
            note: issue.rejectionReason,
        });
        await issue.save();

        await auditLog({
            action: 'issue_reject',
            performedBy: req.user._id,
            targetType: 'issue',
            targetId: issue._id,
            details: { issueId: issue.issueId, title: issue.title, reason: issue.rejectionReason },
            req,
        });

        successResponse(res, 200, 'Issue rejected successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Upvote issue (one per user)
// @route   POST /api/v1/issues/:id/upvote
// @access  Private
exports.upvoteIssue = async (req, res, next) => {
    try {
        const issue = await Issue.findById(req.params.id);

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        const userId = req.user._id.toString();
        const upvotedBy = issue.upvotedBy || [];
        const hasUpvoted = upvotedBy.some((id) => id.toString() === userId);

        if (hasUpvoted) {
            // Remove upvote (toggle off)
            issue.upvotedBy = upvotedBy.filter((id) => id.toString() !== userId);
            issue.upvotes = Math.max(0, issue.upvotes - 1);
        } else {
            issue.upvotedBy = [...upvotedBy, req.user._id];
            issue.upvotes += 1;
        }
        await issue.save();

        successResponse(res, 200, hasUpvoted ? 'Upvote removed' : 'Issue upvoted successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Get issue status history (lifecycle timeline)
// @route   GET /api/v1/issues/:id/status-history
// @access  Private
exports.getStatusHistory = async (req, res, next) => {
    try {
        const issue = await Issue.findById(req.params.id)
            .select('statusHistory issueId title')
            .populate('statusHistory.changedBy', 'name');

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        const history = (issue.statusHistory || []).map((h) => ({
            status: h.status,
            changedAt: h.changedAt,
            changedBy: h.changedBy,
            note: h.note,
        }));

        successResponse(res, 200, 'Status history retrieved', { issueId: issue.issueId, history });
    } catch (error) {
        next(error);
    }
};

// @desc    Re-submit rejected issue (citizen can revise and resubmit)
// @route   PUT /api/v1/issues/:id/resubmit
// @access  Private (reporter only)
exports.resubmitIssue = async (req, res, next) => {
    try {
        const issue = await Issue.findById(req.params.id);

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        if (issue.reportedBy.toString() !== req.user._id.toString()) {
            return errorResponse(res, 403, 'Only the reporter can re-submit this issue');
        }

        if (issue.status !== 'rejected') {
            return errorResponse(res, 400, 'Only rejected issues can be re-submitted');
        }

        issue.status = 'pending';
        issue.approvalStatus = 'none';
        issue.rejectedAt = undefined;
        issue.rejectedBy = undefined;
        issue.rejectionReason = undefined;
        issue.requestedBy = undefined;
        issue.statusHistory = issue.statusHistory || [];
        issue.statusHistory.push({
            status: 'pending',
            changedAt: new Date(),
            changedBy: req.user._id,
            note: 'Re-submitted after rejection',
        });
        await issue.save();

        successResponse(res, 200, 'Issue re-submitted successfully', issue);
    } catch (error) {
        next(error);
    }
};

// @desc    Check SLA and escalate overdue issues (Admin only)
// Uses per-issue slaResponseHours (24/48/72 based on budget)
// @route   POST /api/v1/issues/check-escalation
// @access  Private (Admin)
exports.checkEscalation = async (req, res, next) => {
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

        let escalated = 0;
        for (const issueDoc of overdue) {
            const issue = await Issue.findById(issueDoc._id);
            if (!issue) continue;
            const slaHours = issue.slaResponseHours || 72;
            issue.status = 'escalated';
            issue.escalatedAt = new Date();
            issue.escalationReason = `SLA breach: no response within ${slaHours} hours (budget: ${issue.budget || 'medium'})`;
            issue.statusHistory = issue.statusHistory || [];
            issue.statusHistory.push({
                status: 'escalated',
                changedAt: new Date(),
                changedBy: req.user._id,
                note: issue.escalationReason,
            });
            await issue.save();
            escalated++;
            socketEmit('issue:status', { id: issue._id, status: 'escalated' });
        }

        if (escalated > 0) {
            await notifyAdmins({
                issue: overdue[0]._id,
                title: 'SLA Escalation',
                message: `${escalated} issue(s) escalated due to SLA breach (no response within ${slaHours} hours).`,
                type: 'escalation',
            });
            await auditLog({
                action: 'issue_escalate',
                performedBy: req.user._id,
                targetType: 'issue',
                targetId: overdue[0]._id,
                details: { count: escalated, issueIds: overdue.map((i) => i.issueId) },
                req,
            });
        }

        successResponse(res, 200, `Escalation check complete. ${escalated} issues escalated.`, { escalated });
    } catch (error) {
        next(error);
    }
};

// @desc    Auto-assign unassigned issues to departments by category (Admin only)
// @route   POST /api/v1/issues/auto-assign-unassigned
// @access  Private (Admin only)
exports.autoAssignUnassignedIssues = async (req, res, next) => {
    try {
        const unassigned = await Issue.find({ $or: [{ department: null }, { department: { $exists: false } }] });
        let assigned = 0;
        for (const issue of unassigned) {
            const cat = (issue.category || '').toLowerCase();
            const deptCategory = CATEGORY_TO_DEPARTMENT[cat];
            if (!deptCategory) continue;
            const dept = await Department.findOne({ category: deptCategory }).select('_id head');
            if (!dept) continue;
            issue.department = dept._id;
            issue.assignedTo = dept.head || undefined;
            issue.assignedAt = new Date();
            issue.firstResponseAt = new Date();
            issue.status = issue.status === 'pending' ? 'assigned' : issue.status;
            issue.statusHistory = issue.statusHistory || [];
            issue.statusHistory.push({
                status: issue.status,
                changedAt: new Date(),
                changedBy: req.user._id,
                note: 'Auto-assigned to department by category',
            });
            await issue.save();
            assigned++;
        }
        successResponse(res, 200, `Assigned ${assigned} unassigned issue(s) to departments.`, { assigned });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete issue
// @route   DELETE /api/v1/issues/:id
// @access  Private (Admin only)
exports.deleteIssue = async (req, res, next) => {
    try {
        const issue = await Issue.findById(req.params.id);

        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        await issue.deleteOne();

        successResponse(res, 200, 'Issue deleted successfully', null);
    } catch (error) {
        next(error);
    }
};
