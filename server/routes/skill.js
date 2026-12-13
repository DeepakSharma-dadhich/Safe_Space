const express = require('express')
const router = express.Router()
const {
  createSkill,
  getAllSkills,
  getMySkills,
  requestSkill,
  acceptRequest,
  rejectRequest,
  deleteSkill
} = require('../controllers/skillController')
const { protect } = require('../middleware/authMiddleware')
const { requireUnmuted } = require('../middleware/adminMiddleware')

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

router.post('/', protect, requireUnmuted, asyncHandler(createSkill))
router.get('/', protect, asyncHandler(getAllSkills))
router.get('/my', protect, asyncHandler(getMySkills))
router.post('/:id/request', protect, requireUnmuted, asyncHandler(requestSkill))
router.post('/accept', protect, asyncHandler(acceptRequest))
router.post('/reject', protect, asyncHandler(rejectRequest))
router.delete('/:id', protect, asyncHandler(deleteSkill))

module.exports = router