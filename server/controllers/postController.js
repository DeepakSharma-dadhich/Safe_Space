const Post = require('../models/Post')
const Comment = require('../models/Comment')
const User = require('../models/User')
const Report = require('../models/Report')
const sendNotification = require('../utils/sendNotification')
const { hasHarmfulContent } = require('../utils/moderation')

// Create post
const createPost = async (req, res) => {
  try {
    const { content, postType, feeling, image } = req.body

    if (!content?.trim() && !image?.trim()) {
      return res.status(400).json({ message: 'Post content or image is required' })
    }
    if (hasHarmfulContent(content)) {
      return res.status(400).json({ message: 'Post violates Safe Space community guidelines.' })
    }

    const post = await Post.create({
      author: req.user._id,
      content: content || '',
      postType: postType || 'text',
      feeling: feeling || null,
      image: image || null
    })

    const populated = await Post.findById(post._id)
      .populate('author', 'username avatar')

    res.status(201).json({ success: true, post: populated })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Get all posts
const getAllPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1
    const limit = 10
    const skip = (page - 1) * limit

    const [me, blockedByOthers, reportedPosts] = await Promise.all([
      User.findById(req.user._id).select('blockedUsers'),
      User.find({ blockedUsers: req.user._id }).select('_id'),
      Report.find({ reporter: req.user._id, targetType: 'post' }).select('targetId')
    ])

    const hiddenAuthors = [
      ...(me?.blockedUsers || []),
      ...blockedByOthers.map(u => u._id)
    ]
    const reportedPostIds = reportedPosts.map(r => r.targetId)

    const filter = {
      isHidden: { $ne: true },
      ...(hiddenAuthors.length > 0 ? { author: { $nin: hiddenAuthors } } : {}),
      ...(reportedPostIds.length > 0 ? { _id: { $nin: reportedPostIds } } : {})
    }

    const posts = await Post.find(filter)
      .populate('author', 'username avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)

    const total = await Post.countDocuments(filter)
    res.json({ success: true, posts, hasMore: skip + posts.length < total })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Like / Unlike post
const likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)

    if (!post) {
      return res.status(404).json({ message: 'Post not found' })
    }

    const alreadyLiked = post.likes.some(
      id => id.toString() === req.user._id.toString()
    )

    if (alreadyLiked) {
      post.likes = post.likes.filter(
        id => id.toString() !== req.user._id.toString()
      )
      post.likesCount = post.likes.length
    } else {
      post.likes.push(req.user._id)
      post.likesCount = post.likes.length

      if (post.author.toString() !== req.user._id.toString()) {
        await sendNotification({
          recipientId: post.author,
          senderId: req.user._id,
          type: 'post_like',
          message: `${req.user.username} liked your post ❤️`,
          link: '/home'
        })
      }
    }

    await post.save()

    res.json({
      success: true,
      liked: !alreadyLiked,
      likesCount: post.likesCount
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Add comment
const addComment = async (req, res) => {
  try {
    const { content } = req.body
    if (!content?.trim()) {
      return res.status(400).json({ message: 'Comment cannot be empty' })
    }
    if (hasHarmfulContent(content)) {
      return res.status(400).json({ message: 'Comment violates Safe Space community guidelines.' })
    }

    const post = await Post.findById(req.params.id)
    if (!post) {
      return res.status(404).json({ message: 'Post not found' })
    }

    const comment = await Comment.create({
      post: req.params.id,
      author: req.user._id,
      content: content.trim()
    })

    post.commentsCount += 1
    await post.save()

    const populated = await Comment.findById(comment._id)
      .populate('author', 'username avatar')

    res.status(201).json({ success: true, comment: populated })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Get comments
const getComments = async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .populate('author', 'username avatar')
      .sort({ createdAt: 1 })

    res.json({ success: true, comments })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Delete post
const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)

    if (!post) {
      return res.status(404).json({ message: 'Post not found' })
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' })
    }

    await Post.findByIdAndDelete(req.params.id)
    await Comment.deleteMany({ post: req.params.id })

    res.json({ success: true, message: 'Post deleted' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

module.exports = {
  createPost,
  getAllPosts,
  likePost,
  addComment,
  getComments,
  deletePost
}