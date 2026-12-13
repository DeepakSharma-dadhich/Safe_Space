const Notification = require('../models/Notification')
const PushSubscription = require('../models/PushSubscription')
const webpush = require('../config/webpush')

let ioInstance = null

const setNotificationIO = (io) => {
  ioInstance = io
}

const sendNotification = async ({
  recipientId,
  senderId,
  type,
  message,
  link
}) => {
  try {
    // Save to database
    const created = await Notification.create({
      recipient: recipientId,
      sender: senderId,
      type,
      message,
      link
    })

    // Emit real-time socket notification if recipient is online
    if (ioInstance) {
      const populated = await Notification.findById(created._id)
        .populate('sender', 'username avatar')
      ioInstance.to(`user_${recipientId}`).emit('new_notification', populated)
    }

    // Send push notification and prune expired subscriptions
    const pushSub = await PushSubscription.findOne({ user: recipientId })
    if (pushSub) {
      const payload = JSON.stringify({
        title: 'Safe Space',
        body: message,
        icon: '/favicon.svg',
        url: link || '/'
      })

      await webpush.sendNotification(pushSub.subscription, payload).catch(async (err) => {
        console.log('Push error:', err.message)
        if (err.statusCode === 404 || err.statusCode === 410 || err.statusCode === 400 || err.statusCode === 401) {
          await PushSubscription.deleteOne({ _id: pushSub._id }).catch(() => {})
        }
      })
    }
  } catch (err) {
    console.log('Notification error:', err.message)
  }
}

sendNotification.setIO = setNotificationIO

module.exports = sendNotification
