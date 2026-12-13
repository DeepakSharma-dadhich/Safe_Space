const express = require('express');
const router = express.Router();
const {
  getModerationOverview,
  handleReportAction,
  getAllUsersForAdmin,
  handleUserAction
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

router.get('/overview', protect, adminOnly, asyncHandler(getModerationOverview));
router.post('/reports/:id/action', protect, adminOnly, asyncHandler(handleReportAction));
router.get('/users', protect, adminOnly, asyncHandler(getAllUsersForAdmin));
router.post('/users/:id/action', protect, adminOnly, asyncHandler(handleUserAction));

module.exports = router;
