const Message = require('../models/Message')
const User = require('../models/User')
const Community = require('../models/Community')
const ChatRequest = require('../models/ChatRequest')

const getCommunityMessages = async (req, res) => {
  try {
    const community = await Community.findById(req.params.roomId)
    if (!community) {
      return res.status(404).json({ message: 'Community not found' })
    }
    const isMember = community.members.some(
      m => m.toString() === req.user._id.toString()
    )
    if (community.isPrivate && !isMember) {
      return res.status(403).json({ message: 'Not a member of this private community' })
    }

    const messages = await Message.find({
      community: req.params.roomId,
      messageType: 'community'
    })
      .populate('sender', 'username avatar')
      .sort({ createdAt: 1 })
      .limit(50)
    res.json({ success: true, messages })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const getDirectMessages = async (req, res) => {
  try {
    const allowed = await ChatRequest.findOne({
      status: 'accepted',
      $or: [
        { sender: req.user._id, receiver: req.params.userId },
        { sender: req.params.userId, receiver: req.user._id }
      ]
    })
    if (!allowed) {
      return res.status(403).json({ message: 'Chat request not accepted yet' })
    }

    const messages = await Message.find({
      messageType: 'direct',
      $or: [
        { sender: req.user._id, receiver: req.params.userId },
        { sender: req.params.userId, receiver: req.user._id }
      ]
    })
      .populate('sender', 'username avatar')
      .sort({ createdAt: 1 })
      .limit(50)

    await Message.updateMany(
      {
        messageType: 'direct',
        sender: req.params.userId,
        receiver: req.user._id,
        isRead: false
      },
      { isRead: true }
    )

    res.json({ success: true, messages })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } })
      .select('username avatar isOnline')
      .limit(20)
    res.json({ success: true, users })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

module.exports = { getCommunityMessages, getDirectMessages, getAllUsers }