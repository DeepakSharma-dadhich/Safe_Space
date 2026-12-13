const jwt = require('jsonwebtoken')
const User = require('../models/User')
const Message = require('../models/Message')
const Community = require('../models/Community')
const ChatRequest = require('../models/ChatRequest')
const { hasHarmfulContent, isUserMuted } = require('../utils/moderation')

module.exports = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token
      if (!token) return next(new Error('No token'))
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      const user = await User.findById(decoded.id)
      if (!user || user.isBanned) return next(new Error('Auth rejected'))
      socket.user = user
      next()
    } catch (err) {
      next(new Error('Auth failed'))
    }
  })

  io.on('connection', (socket) => {
    console.log(`${socket.user.username} connected`)
    User.findByIdAndUpdate(socket.user._id, { isOnline: true }).exec()

    socket.on('join_room', async (roomId) => {
      try {
        const community = await Community.findById(roomId)
        if (!community) return
        if (community.isPrivate) {
          const isMember = community.members.some(
            m => m.toString() === socket.user._id.toString()
          )
          if (!isMember) return
        }
        socket.join(roomId)
      } catch (err) {
        console.log('Join room error:', err.message)
      }
    })

    socket.on('leave_room', (roomId) => {
      socket.leave(roomId)
    })

    socket.on('join_personal_room', () => {
      socket.join(`user_${socket.user._id}`)
    })

    // Community chat message
    socket.on('send_message', async (data) => {
      try {
        const { roomId, content, messageType } = data
        if (!content?.trim() || hasHarmfulContent(content)) return

        const freshUser = await User.findById(socket.user._id).select('isBanned mutedUntil')
        if (!freshUser || freshUser.isBanned || isUserMuted(freshUser)) return

        // Check if user is member
        const community = await Community.findById(roomId)
        if (!community) return

        const isMember = community.members.some(
          m => m.toString() === socket.user._id.toString()
        )
        if (!isMember) return

        // Check announcement permission
        if (messageType === 'announcement') {
          const isMod = community.moderators.some(
            m => m.toString() === socket.user._id.toString()
          )
          const isCreator = community.creator.toString() === socket.user._id.toString()
          if (!isMod && !isCreator) return
        }

        const message = await Message.create({
          sender: socket.user._id,
          community: roomId,
          content: content.trim(),
          messageType: messageType || 'community'
        })

        const populated = await Message.findById(message._id)
          .populate('sender', 'username avatar')

        io.to(roomId).emit('receive_message', populated)
      } catch (err) {
        console.log('Message error:', err.message)
      }
    })

    // Community media message
    socket.on('send_media', async (data) => {
      try {
        const { roomId, content, image } = data
        if (!image?.trim() || hasHarmfulContent(content)) return

        const freshUser = await User.findById(socket.user._id).select('isBanned mutedUntil')
        if (!freshUser || freshUser.isBanned || isUserMuted(freshUser)) return

        const community = await Community.findById(roomId)
        if (!community) return

        const isMember = community.members.some(
          m => m.toString() === socket.user._id.toString()
        )
        if (!isMember) return

        const message = await Message.create({
          sender: socket.user._id,
          community: roomId,
          content: content || '',
          image: image.trim(),
          messageType: 'media'
        })

        const populated = await Message.findById(message._id)
          .populate('sender', 'username avatar')

        io.to(roomId).emit('receive_media', populated)
      } catch (err) {
        console.log('Media error:', err.message)
      }
    })

    // Direct message
    socket.on('send_direct_message', async (data) => {
      try {
        const { receiverId, content } = data
        if (!receiverId || !content?.trim() || hasHarmfulContent(content)) return

        const [allowed, senderUser, receiverUser] = await Promise.all([
          ChatRequest.findOne({
            status: 'accepted',
            $or: [
              { sender: socket.user._id, receiver: receiverId },
              { sender: receiverId, receiver: socket.user._id }
            ]
          }),
          User.findById(socket.user._id).select('blockedUsers isBanned mutedUntil'),
          User.findById(receiverId).select('blockedUsers')
        ])
        if (!allowed || !senderUser || !receiverUser) return
        if (senderUser.isBanned || isUserMuted(senderUser)) return

        const isBlocked =
          senderUser?.blockedUsers?.some(id => id.toString() === receiverId.toString()) ||
          receiverUser.blockedUsers?.some(id => id.toString() === socket.user._id.toString())
        if (isBlocked) return

        const message = await Message.create({
          sender: socket.user._id,
          receiver: receiverId,
          content: content.trim(),
          messageType: 'direct'
        })

        const populated = await Message.findById(message._id)
          .populate('sender', 'username avatar')

        io.to(`user_${receiverId}`).emit('receive_direct_message', populated)
        socket.emit('receive_direct_message', populated)
      } catch (err) {
        console.log('Direct message error:', err.message)
      }
    })

    socket.on('typing', (data) => {
      socket.to(data.roomId).emit('user_typing', {
        senderId: socket.user._id.toString(),
        username: socket.user.username
      })
    })

    socket.on('stop_typing', (data) => {
      socket.to(data.roomId).emit('user_stop_typing', {
        senderId: socket.user._id.toString(),
        username: socket.user.username
      })
    })

    socket.on('disconnect', () => {
      console.log(`${socket.user.username} disconnected`)
      User.findByIdAndUpdate(socket.user._id, { isOnline: false }).exec()
    })
  })
}