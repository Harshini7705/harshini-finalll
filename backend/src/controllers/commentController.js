const Comment = require('../models/Comment');
const Issue = require('../models/Issue');
const { successResponse, errorResponse } = require('../utils/responseHelper');
const { createNotification } = require('../utils/notificationService');

// @desc    Get all comments for an issue
// @route   GET /api/v1/issues/:issueId/comments
// @access  Private
exports.getComments = async (req, res, next) => {
    try {
        const comments = await Comment.find({ issue: req.params.issueId })
            .populate('user', 'name role')
            .sort({ createdAt: 1 })
            .lean();

        successResponse(res, 200, 'Comments retrieved successfully', comments);
    } catch (error) {
        next(error);
    }
};

// @desc    Add comment to issue
// @route   POST /api/v1/issues/:issueId/comments
// @access  Private
exports.addComment = async (req, res, next) => {
    try {
        const { content, type, parentId } = req.body;

        // Check if issue exists
        const issue = await Issue.findById(req.params.issueId);
        if (!issue) {
            return errorResponse(res, 404, 'Issue not found');
        }

        let parentComment = null;
        if (parentId) {
            parentComment = await Comment.findOne({ _id: parentId, issue: req.params.issueId })
                .populate('user', '_id name');
            if (!parentComment) {
                return errorResponse(res, 400, 'Parent comment not found');
            }
        }

        const comment = await Comment.create({
            issue: req.params.issueId,
            user: req.user._id,
            content,
            type: type || 'comment',
            parent: parentId || null,
        });

        await comment.populate('user', 'name role');

        // Notify issue reporter for top-level comments (if not same user)
        if (!parentId && issue.reportedBy.toString() !== req.user._id.toString()) {
            await createNotification({
                user: issue.reportedBy,
                issue: issue._id,
                title: 'New Comment on Your Issue',
                message: `${req.user.name} commented on your issue`,
                type: 'comment',
            });
        }

        // Notify parent comment author on reply (if not same user)
        if (parentComment && parentComment.user._id.toString() !== req.user._id.toString()) {
            await createNotification({
                user: parentComment.user._id,
                issue: issue._id,
                title: 'Reply to Your Comment',
                message: `${req.user.name} replied to your comment`,
                type: 'comment',
            });
        }

        successResponse(res, 201, 'Comment added successfully', comment);
    } catch (error) {
        next(error);
    }
};

// @desc    Update comment
// @route   PUT /api/v1/comments/:id
// @access  Private
exports.updateComment = async (req, res, next) => {
    try {
        let comment = await Comment.findById(req.params.id);

        if (!comment) {
            return errorResponse(res, 404, 'Comment not found');
        }

        // Check ownership
        if (comment.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return errorResponse(res, 403, 'Not authorized to update this comment');
        }

        comment = await Comment.findByIdAndUpdate(
            req.params.id,
            { content: req.body.content },
            { new: true, runValidators: true }
        ).populate('user', 'name role');

        successResponse(res, 200, 'Comment updated successfully', comment);
    } catch (error) {
        next(error);
    }
};

// @desc    Delete comment
// @route   DELETE /api/v1/comments/:id
// @access  Private
exports.deleteComment = async (req, res, next) => {
    try {
        const comment = await Comment.findById(req.params.id);

        if (!comment) {
            return errorResponse(res, 404, 'Comment not found');
        }

        // Check ownership or admin
        if (comment.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return errorResponse(res, 403, 'Not authorized to delete this comment');
        }

        await comment.deleteOne();

        successResponse(res, 200, 'Comment deleted successfully', null);
    } catch (error) {
        next(error);
    }
};
