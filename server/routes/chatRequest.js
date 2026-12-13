const express = require('express')
const router = express.Router()
const {
  sendRequest,
  acceptRequest,
  rejectRequest,
  getIncomingRequests,
  getAcceptedChats,
  getDiscoverUsers
} = require('../controllers/chatRequestController')
const { protect } = require('../middleware/authMiddleware')
const { requireUnmuted } = require('../middleware/adminMiddleware')

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

router.post('/send', protect, requireUnmuted, asyncHandler(sendRequest))
router.put('/accept/:id', protect, asyncHandler(acceptRequest))
router.put('/reject/:id', protect, asyncHandler(rejectRequest))
router.get('/incoming', protect, asyncHandler(getIncomingRequests))
router.get('/accepted', protect, asyncHandler(getAcceptedChats))
router.get('/discover', protect, asyncHandler(getDiscoverUsers))

module.exports = router