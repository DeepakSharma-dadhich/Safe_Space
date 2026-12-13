const User = require('../models/User')
const Post = require('../models/Post')

// Get my profile
const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('communities', 'name category memberCount description')

    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    res.json({ success: true, user })
  } catch (error) {
    console.log('GET PROFILE ERROR:', error.message)
    res.status(500).json({ message: error.message })
  }
}

// Update profile
const updateProfile = async (req, res) => {
  try {
    const { bio, interests, avatar } = req.body

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { bio, interests, avatar },
      { new: true }
    )

    res.json({ success: true, user })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Get my posts
const getMyPosts = async (req, res) => {
  try {
    const posts = await Post.find({ author: req.user._id })
      .populate('author', 'username avatar')
      .sort({ createdAt: -1 })

    res.json({ success: true, posts })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Get user profile by id
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('username bio avatar interests credits communities isPremium isOnline createdAt')
      .populate('communities', 'name category')

    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    const posts = await Post.find({ author: req.params.id, isHidden: { $ne: true } })
      .populate('author', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(20)

    const me = await User.findById(req.user._id)
    const isBlocked = me.blockedUsers?.some(id => id.toString() === req.params.id) || false

    res.json({ success: true, user, posts, isBlocked })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

module.exports = {
  getMyProfile,
  updateProfile,
  getMyPosts,
  getUserProfile
}