const express = require('express');
const {
    getDashboardStats,
    getIssueTrends,
    getHeatmapData,
    generateReport,
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

const router = express.Router();

router.get('/dashboard', protect, authorize('authority', 'admin'), getDashboardStats);
router.get('/trends', protect, authorize('authority', 'admin'), getIssueTrends);
router.get('/heatmap', protect, authorize('authority', 'admin'), getHeatmapData);
router.get('/reports', protect, authorize('authority', 'admin'), generateReport);

module.exports = router;
