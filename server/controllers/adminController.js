const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Community = require('../models/Community');
const Report = require('../models/Report');

// Privacy-preserving overview: NEVER queries PrivateIdentity or emails
const getModerationOverview = async (req, res) => {
  try {
    const statusFilter = req.query.status === 'reviewed' ? 'reviewed' : 'open';

    const [usersCount, postsCount, communitiesCount, openReportsCount, reports] = await Promise.all([
      User.countDocuments(),
      Post.countDocuments(),
      Community.countDocuments(),
      Report.countDocuments({ status: 'open' }),
      Report.find({ status: statusFilter })
        .populate('reporter', 'username')
        .populate('reportedUser', 'username isBanned mutedUntil')
        .sort({ createdAt: -1 })
        .limit(50)
    ]);

    const postIds = reports
      .filter(r => r.targetType === 'post')
      .map(r => r.targetId);

    const posts = await Post.find({ _id: { $in: postIds } })
      .select('content image postType feeling isHidden author')
      .populate('author', 'username');
    const postMap = new Map(posts.map(p => [p._id.toString(), p]));

    const enrichedReports = reports.map(r => ({
      ...r.toObject(),
      post: r.targetType === 'post' ? (postMap.get(r.targetId.toString()) || null) : null
    }));

    res.json({
      success: true,
      stats: { usersCount, postsCount, communitiesCount, openReportsCount },
      reports: enrichedReports
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const handleReportAction = async (req, res) => {
  try {
    const { action } = req.body;
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    if (action === 'dismiss') {
      if (report.targetType === 'post') {
        await Post.findByIdAndUpdate(report.targetId, { isHidden: false });
      }
      report.status = 'reviewed';
      report.resolution = 'dismissed';
      await report.save();
      return res.json({ success: true, message: 'Report dismissed' });
    }

    if (action === 'delete_post') {
      if (report.targetType === 'post') {
        await Post.findByIdAndDelete(report.targetId);
        await Comment.deleteMany({ post: report.targetId });
        await Report.updateMany(
          { targetType: 'post', targetId: report.targetId, status: 'open' },
          { status: 'reviewed', resolution: 'deleted_post' }
        );
      }
      report.status = 'reviewed';
      report.resolution = 'deleted_post';
      await report.save();
      return res.json({ success: true, message: 'Reported post deleted' });
    }

    if (action === 'mute_24h') {
      if (report.reportedUser) {
        await User.findByIdAndUpdate(report.reportedUser, {
          mutedUntil: new Date(Date.now() + 24 * 60 * 60 * 1000)
        });
      }
      report.status = 'reviewed';
      report.resolution = 'muted_24h';
      await report.save();
      return res.json({ success: true, message: 'User muted for 24 hours' });
    }

    if (action === 'unmute') {
      if (report.reportedUser) {
        await User.findByIdAndUpdate(report.reportedUser, { mutedUntil: null });
      }
      return res.json({ success: true, message: 'User unmuted' });
    }

    if (action === 'ban') {
      if (report.reportedUser) {
        if (report.reportedUser.toString() === req.user._id.toString()) {
          return res.status(400).json({ message: 'Cannot ban yourself' });
        }
        await User.findByIdAndUpdate(report.reportedUser, { isBanned: true });
      }
      report.status = 'reviewed';
      report.resolution = 'banned';
      await report.save();
      return res.json({ success: true, message: 'User suspended' });
    }

    if (action === 'unban') {
      if (report.reportedUser) {
        await User.findByIdAndUpdate(report.reportedUser, { isBanned: false });
      }
      return res.json({ success: true, message: 'User unsuspended' });
    }

    return res.status(400).json({ message: 'Unknown moderation action' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Privacy-preserving user list for moderation (no emails)
const getAllUsersForAdmin = async (req, res) => {
  try {
    const q = req.query.q?.trim();
    const filter = q ? { username: { $regex: q, $options: 'i' } } : {};

    const users = await User.find(filter)
      .select('username avatar credits isOnline isAdmin isBanned mutedUntil createdAt')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const handleUserAction = async (req, res) => {
  try {
    const { action } = req.body;
    const targetId = req.params.id;
    const user = await User.findById(targetId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (targetId === req.user._id.toString() && ['ban', 'mute_24h', 'remove_admin'].includes(action)) {
      return res.status(400).json({ message: 'Cannot apply this action to your own account' });
    }

    if (action === 'mute_24h') {
      user.mutedUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await user.save();
      return res.json({ success: true, message: `@${user.username} muted for 24h` });
    }
    if (action === 'unmute') {
      user.mutedUntil = null;
      await user.save();
      return res.json({ success: true, message: `@${user.username} unmuted` });
    }
    if (action === 'ban') {
      user.isBanned = true;
      await user.save();
      return res.json({ success: true, message: `@${user.username} suspended` });
    }
    if (action === 'unban') {
      user.isBanned = false;
      await user.save();
      return res.json({ success: true, message: `@${user.username} restored` });
    }
    if (action === 'make_admin') {
      user.isAdmin = true;
      await user.save();
      return res.json({ success: true, message: `@${user.username} promoted to admin` });
    }
    if (action === 'remove_admin') {
      user.isAdmin = false;
      await user.save();
      return res.json({ success: true, message: `@${user.username} admin removed` });
    }

    return res.status(400).json({ message: 'Unknown user action' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getModerationOverview, handleReportAction, getAllUsersForAdmin, handleUserAction };
