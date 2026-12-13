const express = require('express')
const router = express.Router()
const {
  createPost,
  getAllPosts,
  likePost,
  addComment,
  getComments,
  deletePost
} = require('../controllers/postController')
const { protect } = require('../middleware/authMiddleware')
const { requireUnmuted } = require('../middleware/adminMiddleware')

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

router.post('/', protect, requireUnmuted, asyncHandler(createPost))
router.get('/', protect, asyncHandler(getAllPosts))
router.put('/:id/like', protect, asyncHandler(likePost))
router.post('/:id/comment', protect, requireUnmuted, asyncHandler(addComment))
router.get('/:id/comments', protect, asyncHandler(getComments))
router.delete('/:id', protect, asyncHandler(deletePost))

module.exports = router