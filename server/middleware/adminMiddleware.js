const adminOnly = (req, res, next) => {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

const requireUnmuted = (req, res, next) => {
  if (req.user?.mutedUntil && new Date(req.user.mutedUntil) > new Date()) {
    return res.status(403).json({
      message: 'Posting is temporarily paused while reports are under review.'
    });
  }
  next();
};

module.exports = { adminOnly, requireUnmuted };
