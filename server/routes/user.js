const express = require('express')
const router = express.Router()
const {
  getMyProfile,
  updateProfile,
  getMyPosts,
  getUserProfile
} = require('../controllers/userController')
const { protect } = require('../middleware/authMiddleware')

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

router.get('/me', protect, asyncHandler(getMyProfile))
router.put('/me', protect, asyncHandler(updateProfile))
router.get('/me/posts', protect, asyncHandler(getMyPosts))
router.get('/:id', protect, asyncHandler(getUserProfile))

module.exports = router