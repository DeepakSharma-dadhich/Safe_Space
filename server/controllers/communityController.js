const Community = require('../models/Community')
const User = require('../models/User')
const Message = require('../models/Message')
const sendNotification = require('../utils/sendNotification')

// Create community
const createCommunity = async (req, res) => {
  try {
    const { name, description, category, isPrivate, rules, icon } = req.body

    const exists = await Community.findOne({ name })
    if (exists) {
      return res.status(400).json({ message: 'Community name already taken' })
    }

    const community = await Community.create({
      name,
      description,
      category,
      isPrivate,
      rules,
      icon,
      creator: req.user._id,
      moderators: [req.user._id],
      members: [req.user._id],
      memberCount: 1
    })

    await User.findByIdAndUpdate(req.user._id, {
      $push: { communities: community._id }
    })

    res.status(201).json({ success: true, community })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Get all communities
const getAllCommunities = async (req, res) => {
  try {
    const { category } = req.query
    const filter = { isPrivate: false }
    if (category && category !== 'all') filter.category = category

    const communities = await Community.find(filter)
      .populate('creator', 'username')
      .sort({ memberCount: -1 })

    res.json({ success: true, communities })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Get single community
const getCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id)
      .populate('creator', 'username avatar')
      .populate('moderators', 'username avatar')
      .populate('members', 'username avatar isOnline')

    if (!community) {
      return res.status(404).json({ message: 'Community not found' })
    }

    const isMember = community.members.some(
      m => m._id.toString() === req.user._id.toString()
    )
    if (community.isPrivate && !isMember) {
      return res.status(403).json({ message: 'This community is private' })
    }

    const messages = await Message.find({
      community: req.params.id,
      messageType: 'community'
    })
      .populate('sender', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(50)

    const announcements = await Message.find({
      community: req.params.id,
      messageType: 'announcement'
    })
      .populate('sender', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(20)

    const media = await Message.find({
      community: req.params.id,
      messageType: 'media'
    })
      .populate('sender', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(20)

    res.json({
      success: true,
      community,
      messages: messages.reverse(),
      announcements: announcements.reverse(),
      media: media.reverse()
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Join community
const joinCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id)
    if (!community) {
      return res.status(404).json({ message: 'Community not found' })
    }

    const alreadyMember = community.members.some(
      m => m.toString() === req.user._id.toString()
    )
    if (alreadyMember) {
      return res.status(400).json({ message: 'Already a member' })
    }
    if (community.isPrivate) {
      return res.status(403).json({ message: 'This community is private' })
    }

    community.members.push(req.user._id)
    community.memberCount = community.members.length
    await community.save()

    await User.findByIdAndUpdate(req.user._id, {
      $push: { communities: community._id }
    })

    // Notify creator
    await sendNotification({
      recipientId: community.creator,
      senderId: req.user._id,
      type: 'chat_request',
      message: `${req.user.username} joined your community "${community.name}"!`,
      link: `/community/${community._id}`
    })

    res.json({ success: true, message: 'Joined community!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Leave community
const leaveCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id)
    if (!community) {
      return res.status(404).json({ message: 'Community not found' })
    }

    if (community.creator.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Creator cannot leave. Delete the community instead.' })
    }

    community.members = community.members.filter(
      m => m.toString() !== req.user._id.toString()
    )
    community.moderators = community.moderators.filter(
      m => m.toString() !== req.user._id.toString()
    )
    community.memberCount = community.members.length
    await community.save()

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { communities: community._id }
    })

    res.json({ success: true, message: 'Left community!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Get my communities
const getMyCommunities = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('communities')
    res.json({ success: true, communities: user.communities })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Add moderator
const addModerator = async (req, res) => {
  try {
    const { userId } = req.body
    const community = await Community.findById(req.params.id)

    if (!community) {
      return res.status(404).json({ message: 'Community not found' })
    }

    if (community.creator.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Only creator can add moderators' })
    }

    if (!community.moderators.includes(userId)) {
      community.moderators.push(userId)
      await community.save()
    }

    await sendNotification({
      recipientId: userId,
      senderId: req.user._id,
      type: 'chat_accepted',
      message: `You are now a moderator of "${community.name}"! 🛡️`,
      link: `/community/${community._id}`
    })

    res.json({ success: true, message: 'Moderator added!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Remove moderator
const removeModerator = async (req, res) => {
  try {
    const { userId } = req.body
    const community = await Community.findById(req.params.id)

    if (!community) {
      return res.status(404).json({ message: 'Community not found' })
    }

    if (community.creator.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Only creator can remove moderators' })
    }

    community.moderators = community.moderators.filter(
      m => m.toString() !== userId
    )
    await community.save()

    res.json({ success: true, message: 'Moderator removed!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Kick member
const kickMember = async (req, res) => {
  try {
    const { userId } = req.body
    const community = await Community.findById(req.params.id)

    if (!community) {
      return res.status(404).json({ message: 'Community not found' })
    }

    const isMod = community.moderators.some(
      m => m.toString() === req.user._id.toString()
    )
    const isCreator = community.creator.toString() === req.user._id.toString()

    if (!isMod && !isCreator) {
      return res.status(401).json({ message: 'Not authorized' })
    }

    if (community.creator.toString() === userId) {
      return res.status(400).json({ message: 'Cannot kick the creator' })
    }

    community.members = community.members.filter(
      m => m.toString() !== userId
    )
    community.moderators = community.moderators.filter(
      m => m.toString() !== userId
    )
    community.memberCount = community.members.length
    await community.save()

    await User.findByIdAndUpdate(userId, {
      $pull: { communities: community._id }
    })

    res.json({ success: true, message: 'Member kicked!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Update community
const updateCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id)

    if (!community) {
      return res.status(404).json({ message: 'Community not found' })
    }

    if (community.creator.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Only creator can edit community' })
    }

    const { description, rules, icon } = req.body

    if (description !== undefined) community.description = description
    if (rules !== undefined) community.rules = rules
    if (icon !== undefined) community.icon = icon
    await community.save()

    res.json({ success: true, community })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Delete community
const deleteCommunity = async (req, res) => {
  try {
    const community = await Community.findById(req.params.id)

    if (!community) {
      return res.status(404).json({ message: 'Community not found' })
    }

    if (community.creator.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Only creator can delete community' })
    }

    await Community.findByIdAndDelete(req.params.id)
    await Message.deleteMany({ community: req.params.id })

    await User.updateMany(
      { communities: req.params.id },
      { $pull: { communities: req.params.id } }
    )

    res.json({ success: true, message: 'Community deleted!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

module.exports = {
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
}