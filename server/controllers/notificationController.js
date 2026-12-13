const Notification = require('../models/Notification')
const PushSubscription = require('../models/PushSubscription')

// Get all notifications
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      recipient: req.user._id
    })
      .populate('sender', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(20)

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false
    })

    res.json({ success: true, notifications, unreadCount })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Mark all as read
const markAllRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    )
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Save push subscription
const savePushSubscription = async (req, res) => {
  try {
    const { subscription } = req.body

    await PushSubscription.findOneAndUpdate(
      { user: req.user._id },
      { subscription },
      { upsert: true, new: true }
    )

    res.json({ success: true, message: 'Push subscription saved!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Delete push subscription
const deletePushSubscription = async (req, res) => {
  try {
    await PushSubscription.findOneAndDelete({ user: req.user._id })
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

module.exports = {
  getNotifications,
  markAllRead,
  savePushSubscription,
  deletePushSubscription
}