const express = require('express')
const router = express.Router()
const {
  getCommunityMessages,
  getDirectMessages,
  getAllUsers
} = require('../controllers/chatController')
const { protect } = require('../middleware/authMiddleware')

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

router.get('/community/:roomId', protect, asyncHandler(getCommunityMessages))
router.get('/direct/:userId', protect, asyncHandler(getDirectMessages))
router.get('/users', protect, asyncHandler(getAllUsers))

module.exports = router