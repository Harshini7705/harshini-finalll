const express = require('express');
const {
    getComments,
    addComment,
    updateComment,
    deleteComment,
} = require('../controllers/commentController');
const { protect } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });

// Routes for /api/v1/issues/:issueId/comments
router
    .route('/')
    .get(protect, getComments)
    .post(protect, addComment);

// Routes for /api/v1/comments/:id
router
    .route('/:id')
    .put(protect, updateComment)
    .delete(protect, deleteComment);

module.exports = router;
