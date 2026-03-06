const express = require('express');
const {
    getIssues,
    getRecentIssues,
    getIssue,
    checkEscalation,
    autoAssignUnassignedIssues,
    createIssue,
    updateIssue,
    updateStatus,
    assignIssue,
    setPriority,
    setBudget,
    estimateBudget,
    setResolutionTimeline,
    sendCitizenUpdate,
    requestApproval,
    approveIssue,
    rejectIssue,
    upvoteIssue,
    deleteIssue,
    getStatusHistory,
    resubmitIssue,
    markHighPriority,
    sendRedAlert,
    reassignIssue,
    addDisciplinaryWarning,
    setStrictDeadline,
} = require('../controllers/issueController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const upload = require('../middleware/upload');

const router = express.Router();

router
    .route('/')
    .get(protect, getIssues)
    .post(protect, upload.array('images', 5), createIssue);

router.get('/recent', getRecentIssues);
router.post('/check-escalation', protect, authorize('admin'), checkEscalation);
router.post('/auto-assign-unassigned', protect, authorize('admin'), autoAssignUnassignedIssues);

router
    .route('/:id')
    .get(protect, getIssue)
    .put(protect, authorize('authority', 'admin'), updateIssue)
    .delete(protect, authorize('admin'), deleteIssue);

router.get('/:id/status-history', protect, getStatusHistory);
router.put('/:id/status', protect, authorize('authority', 'admin'), updateStatus);
router.put('/:id/resubmit', protect, resubmitIssue);
router.put('/:id/assign', protect, authorize('authority', 'admin'), assignIssue);
router.put('/:id/high-priority', protect, authorize('admin'), markHighPriority);
router.post('/:id/red-alert', protect, authorize('admin'), sendRedAlert);
router.put('/:id/reassign', protect, authorize('admin'), reassignIssue);
router.post('/:id/disciplinary-warning', protect, authorize('admin'), addDisciplinaryWarning);
router.put('/:id/strict-deadline', protect, authorize('admin'), setStrictDeadline);
router.put('/:id/priority', protect, authorize('authority', 'admin'), setPriority);
router.put('/:id/budget', protect, authorize('authority', 'admin'), setBudget);
router.post('/:id/estimate-budget', protect, authorize('authority'), estimateBudget);
router.put('/:id/resolution-timeline', protect, authorize('authority'), setResolutionTimeline);
router.put('/:id/citizen-update', protect, authorize('authority'), sendCitizenUpdate);
router.post('/:id/request-approval', protect, authorize('authority', 'admin'), requestApproval);
router.put('/:id/approve', protect, authorize('admin'), approveIssue);
router.put('/:id/reject', protect, authorize('admin'), rejectIssue);
router.post('/:id/upvote', protect, upvoteIssue);

module.exports = router;
