const express = require('express');
const router = express.Router();
const { toggleBlockUser, getBlockedUsers, createReport } = require('../controllers/safetyController');
const { protect } = require('../middleware/authMiddleware');

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

router.post('/block/:userId', protect, asyncHandler(toggleBlockUser));
router.get('/blocked', protect, asyncHandler(getBlockedUsers));
router.post('/report', protect, asyncHandler(createReport));

module.exports = router;
