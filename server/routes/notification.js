const express = require('express')
const router = express.Router()
const {
  getNotifications,
  markAllRead,
  savePushSubscription,
  deletePushSubscription
} = require('../controllers/notificationController')
const { protect } = require('../middleware/authMiddleware')

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

router.get('/', protect, asyncHandler(getNotifications))
router.put('/read', protect, asyncHandler(markAllRead))
router.post('/push', protect, asyncHandler(savePushSubscription))
router.delete('/push', protect, asyncHandler(deletePushSubscription))

module.exports = router