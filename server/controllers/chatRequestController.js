const ChatRequest = require('../models/ChatRequest')
const User = require('../models/User')
const Message = require('../models/Message')
const sendNotification = require('../utils/sendNotification')

// Send chat request
const sendRequest = async (req, res) => {
  try {
    const { receiverId } = req.body

    if (!receiverId || receiverId.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Invalid receiver' })
    }

    const [me, target] = await Promise.all([
      User.findById(req.user._id).select('blockedUsers'),
      User.findById(receiverId).select('blockedUsers')
    ])
    if (!target) {
      return res.status(404).json({ message: 'User not found' })
    }
    const isBlocked =
      me?.blockedUsers?.some(id => id.toString() === receiverId.toString()) ||
      target.blockedUsers?.some(id => id.toString() === req.user._id.toString())
    if (isBlocked) {
      return res.status(403).json({ message: 'Cannot send request to this user' })
    }

    // Check if request already exists
    const existing = await ChatRequest.findOne({
      sender: req.user._id,
      receiver: receiverId
    })

    if (existing) {
      return res.status(400).json({ message: 'Request already sent' })
    }

    // Check if reverse request exists
    const reverse = await ChatRequest.findOne({
      sender: receiverId,
      receiver: req.user._id
    })

    if (reverse) {
      return res.status(400).json({ message: 'This user already sent you a request' })
    }

    const request = await ChatRequest.create({
      sender: req.user._id,
      receiver: receiverId
    })

    const populated = await ChatRequest.findById(request._id)
      .populate('sender', 'username')
      .populate('receiver', 'username')

    await sendNotification({
      recipientId: receiverId,
      senderId: req.user._id,
      type: 'chat_request',
      message: `${req.user.username} sent you a chat request 💬`,
      link: '/chat'
    })

    res.status(201).json({ success: true, request: populated })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Accept chat request
const acceptRequest = async (req, res) => {
  try {
    const request = await ChatRequest.findById(req.params.id)

    if (!request) {
      return res.status(404).json({ message: 'Request not found' })
    }

    if (request.receiver.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' })
    }

    request.status = 'accepted'
    await request.save()

    await sendNotification({
      recipientId: request.sender,
      senderId: req.user._id,
      type: 'chat_accepted',
      message: `${req.user.username} accepted your chat request! 🤝`,
      link: '/chat'
    })

    res.json({ success: true, message: 'Request accepted!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Reject chat request
const rejectRequest = async (req, res) => {
  try {
    const request = await ChatRequest.findById(req.params.id)

    if (!request) {
      return res.status(404).json({ message: 'Request not found' })
    }

    if (request.receiver.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' })
    }

    request.status = 'rejected'
    await request.save()

    res.json({ success: true, message: 'Request rejected!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Get incoming requests
const getIncomingRequests = async (req, res) => {
  try {
    const requests = await ChatRequest.find({
      receiver: req.user._id,
      status: 'pending'
    }).populate('sender', 'username avatar')

    res.json({ success: true, requests })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Get accepted chats with unread counts
const getAcceptedChats = async (req, res) => {
  try {
    const requests = await ChatRequest.find({
      status: 'accepted',
      $or: [
        { sender: req.user._id },
        { receiver: req.user._id }
      ]
    })
      .populate('sender', 'username avatar isOnline')
      .populate('receiver', 'username avatar isOnline')

    const chats = await Promise.all(requests.map(async (r) => {
      const otherUser = r.sender._id.toString() === req.user._id.toString()
        ? r.receiver
        : r.sender
      const unreadCount = await Message.countDocuments({
        messageType: 'direct',
        sender: otherUser._id,
        receiver: req.user._id,
        isRead: false
      })
      return { ...otherUser.toObject(), unreadCount }
    }))

    res.json({ success: true, chats })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Get all users not yet requested (and not blocked)
const getDiscoverUsers = async (req, res) => {
  try {
    const [requests, me, blockedByOthers] = await Promise.all([
      ChatRequest.find({
        $or: [
          { sender: req.user._id },
          { receiver: req.user._id }
        ]
      }),
      User.findById(req.user._id).select('blockedUsers'),
      User.find({ blockedUsers: req.user._id }).select('_id')
    ])

    const involvedIds = requests.map(r =>
      r.sender.toString() === req.user._id.toString()
        ? r.receiver.toString()
        : r.sender.toString()
    )

    involvedIds.push(req.user._id.toString())
    for (const id of me?.blockedUsers || []) involvedIds.push(id.toString())
    for (const u of blockedByOthers) involvedIds.push(u._id.toString())

    const users = await User.find({
      _id: { $nin: involvedIds }
    }).select('username avatar isOnline')

    res.json({ success: true, users })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

module.exports = {
  sendRequest,
  acceptRequest,
  rejectRequest,
  getIncomingRequests,
  getAcceptedChats,
  getDiscoverUsers
}