const express = require('express')
const router = express.Router()
const {
  createCommunity,
  getAllCommunities,
  getCommunity,
  joinCommunity,
  leaveCommunity,
  getMyCommunities,
  addModerator,
  removeModerator,
  kickMember,
  updateCommunity,
  deleteCommunity
} = require('../controllers/communityController')
const { protect } = require('../middleware/authMiddleware')
const { requireUnmuted } = require('../middleware/adminMiddleware')

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

router.post('/', protect, requireUnmuted, asyncHandler(createCommunity))
router.get('/', protect, asyncHandler(getAllCommunities))
router.get('/my', protect, asyncHandler(getMyCommunities))
router.get('/:id', protect, asyncHandler(getCommunity))
router.post('/:id/join', protect, asyncHandler(joinCommunity))
router.post('/:id/leave', protect, asyncHandler(leaveCommunity))
router.post('/:id/moderator/add', protect, asyncHandler(addModerator))
router.post('/:id/moderator/remove', protect, asyncHandler(removeModerator))
router.post('/:id/kick', protect, asyncHandler(kickMember))
router.put('/:id', protect, asyncHandler(updateCommunity))
router.delete('/:id', protect, asyncHandler(deleteCommunity))

module.exports = router