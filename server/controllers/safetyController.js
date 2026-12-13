const User = require('../models/User');
const Report = require('../models/Report');
const Post = require('../models/Post');
const ChatRequest = require('../models/ChatRequest');

const toggleBlockUser = async (req, res) => {
  try {
    const targetId = req.params.userId;
    if (targetId === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot block yourself' });
    }

    const me = await User.findById(req.user._id);
    const alreadyBlocked = me.blockedUsers.some(id => id.toString() === targetId);

    if (alreadyBlocked) {
      me.blockedUsers = me.blockedUsers.filter(id => id.toString() !== targetId);
      await me.save();
      return res.json({ success: true, blocked: false, message: 'User unblocked' });
    }

    me.blockedUsers.push(targetId);
    await me.save();

    await ChatRequest.deleteMany({
      $or: [
        { sender: req.user._id, receiver: targetId },
        { sender: targetId, receiver: req.user._id }
      ]
    });

    res.json({ success: true, blocked: true, message: 'User blocked' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getBlockedUsers = async (req, res) => {
  try {
    const me = await User.findById(req.user._id).populate('blockedUsers', 'username avatar');
    res.json({ success: true, blockedUsers: me.blockedUsers || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createReport = async (req, res) => {
  try {
    const { targetType, targetId, reason } = req.body;
    if (!targetType || !targetId || !reason?.trim()) {
      return res.status(400).json({ message: 'Target and reason are required' });
    }

    const existing = await Report.findOne({
      reporter: req.user._id,
      targetType,
      targetId,
      status: 'open'
    });
    if (existing) {
      return res.json({ success: true, message: 'You already reported this. Our team is reviewing it.', report: existing });
    }

    let reportedUserId = null;
    if (targetType === 'post') {
      const post = await Post.findById(targetId).select('author');
      if (post) reportedUserId = post.author;
    } else if (targetType === 'user') {
      reportedUserId = targetId;
    }

    if (reportedUserId && reportedUserId.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot report your own account or post' });
    }

    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      targetId,
      reportedUser: reportedUserId,
      reason: reason.trim()
    });

    let autoHidden = false;
    let autoMuted = false;

    // Auto-hide a post once 2 unique open reports are filed
    if (targetType === 'post') {
      const postReports = await Report.countDocuments({
        targetType: 'post',
        targetId,
        status: 'open'
      });
      if (postReports >= 2) {
        await Post.findByIdAndUpdate(targetId, { isHidden: true });
        autoHidden = true;
      }
    }

    // Auto-cooldown a user for 24h once 3 unique open reports land in 24h
    if (reportedUserId) {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const userReports = await Report.countDocuments({
        reportedUser: reportedUserId,
        status: 'open',
        createdAt: { $gte: since }
      });
      if (userReports >= 3) {
        await User.findByIdAndUpdate(reportedUserId, {
          mutedUntil: new Date(Date.now() + 24 * 60 * 60 * 1000)
        });
        autoMuted = true;
      }
    }

    res.status(201).json({
      success: true,
      message: 'Report submitted and hidden from your view.',
      autoHidden,
      autoMuted,
      report
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { toggleBlockUser, getBlockedUsers, createReport };
