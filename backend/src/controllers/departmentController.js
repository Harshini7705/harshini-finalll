const Department = require('../models/Department');
const Issue = require('../models/Issue');
const { successResponse, errorResponse } = require('../utils/responseHelper');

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

// @desc    Get all departments
// @route   GET /api/v1/departments
// @access  Public
exports.getDepartments = async (req, res, next) => {
    try {
        const departments = await Department.find().populate('head', 'name email');

        successResponse(res, 200, 'Departments retrieved successfully', departments);
    } catch (error) {
        next(error);
    }
};

// @desc    Get single department
// @route   GET /api/v1/departments/:id
// @access  Public
exports.getDepartment = async (req, res, next) => {
    try {
        const department = await Department.findById(req.params.id).populate('head', 'name email phone');

        if (!department) {
            return errorResponse(res, 404, 'Department not found');
        }

        successResponse(res, 200, 'Department retrieved successfully', department);
    } catch (error) {
        next(error);
    }
};

// @desc    Get department issues (assigned + unassigned with matching category)
// @route   GET /api/v1/departments/:id/issues
// @access  Private
exports.getDepartmentIssues = async (req, res, next) => {
    try {
        const deptId = req.params.id;
        const department = await Department.findById(deptId).select('category');
        if (!department) {
            return errorResponse(res, 404, 'Department not found');
        }
        const issueCategory = DEPARTMENT_TO_ISSUE_CATEGORY[department.category];
        // Include: (1) issues assigned to this department, OR (2) unassigned issues with matching category
        const filter = {
            $or: [
                { department: deptId },
                ...(issueCategory ? [{ department: null, category: issueCategory }] : []),
            ],
        };
        const issues = await Issue.find(filter)
            .populate('reportedBy', 'name email')
            .populate('department', 'name')
            .populate('assignedTo', 'name')
            .sort({ createdAt: -1 });

        successResponse(res, 200, 'Department issues retrieved successfully', issues);
    } catch (error) {
        next(error);
    }
};

// @desc    Create new department
// @route   POST /api/v1/departments
// @access  Private (Admin only)
exports.createDepartment = async (req, res, next) => {
    try {
        const department = await Department.create(req.body);

        successResponse(res, 201, 'Department created successfully', department);
    } catch (error) {
        next(error);
    }
};

// @desc    Update department
// @route   PUT /api/v1/departments/:id
// @access  Private (Admin only)
exports.updateDepartment = async (req, res, next) => {
    try {
        const department = await Department.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!department) {
            return errorResponse(res, 404, 'Department not found');
        }

        successResponse(res, 200, 'Department updated successfully', department);
    } catch (error) {
        next(error);
    }
};

// @desc    Delete department
// @route   DELETE /api/v1/departments/:id
// @access  Private (Admin only)
exports.deleteDepartment = async (req, res, next) => {
    try {
        const department = await Department.findById(req.params.id);

        if (!department) {
            return errorResponse(res, 404, 'Department not found');
        }

        await department.deleteOne();

        successResponse(res, 200, 'Department deleted successfully', null);
    } catch (error) {
        next(error);
    }
};
