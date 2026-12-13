const express = require('express')
const router = express.Router()
const {
  sendMessage,
  getChatHistory,
  clearHistory,
  upgradeToPremium
} = require('../controllers/aiController')
const { protect } = require('../middleware/authMiddleware')

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

router.post('/message', protect, asyncHandler(sendMessage))
router.get('/history', protect, asyncHandler(getChatHistory))
router.delete('/history', protect, asyncHandler(clearHistory))
router.post('/upgrade', protect, asyncHandler(upgradeToPremium))

module.exports = router