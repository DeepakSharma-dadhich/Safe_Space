const User = require('../models/User');
const PrivateIdentity = require('../models/PrivateIdentity');
const bcrypt = require('bcryptjs');
const generateToken = require('../utils/generateToken');

const formatUser = (user) => ({
  id: user._id,
  _id: user._id,
  username: user.username,
  avatar: user.avatar,
  bio: user.bio,
  interests: user.interests,
  credits: user.credits,
  isPremium: user.isPremium,
  isAdmin: Boolean(user.isAdmin),
  isBanned: Boolean(user.isBanned),
  mutedUntil: user.mutedUntil || null
});

const getAdminEmail = () => (process.env.ADMIN_EMAIL || 'admin@gmail.com').trim().toLowerCase();

// Build a valid unique 3-20 char username from a gmail prefix
const makeUniqueUsername = async (email) => {
  let base = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') || 'user';
  if (base.length < 3) base = `${base}_user`;
  base = base.slice(0, 15);

  let candidate = base;
  let attempts = 0;
  while (await User.findOne({ username: candidate })) {
    attempts += 1;
    const suffix = Math.floor(100 + Math.random() * 900);
    candidate = `${base.slice(0, 16)}${suffix}`;
    if (attempts > 10) {
      candidate = `user_${Date.now().toString().slice(-6)}`;
      break;
    }
  }
  return candidate;
};

const registerUser = async (req, res) => {
  try {
    const username = req.body.username?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const emailExists = await PrivateIdentity.findOne({ email });
    if (emailExists) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const usernameExists = await User.findOne({ username });
    if (usernameExists) {
      return res.status(400).json({ message: 'Username already taken' });
    }

    const user = await User.create({
      username,
      isAdmin: email === getAdminEmail()
    });

    try {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      await PrivateIdentity.create({
        user: user._id,
        email,
        password: hashedPassword
      });
    } catch (identityErr) {
      await User.findByIdAndDelete(user._id);
      throw identityErr;
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: formatUser(user)
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const loginUser = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const isGmailDemo = email.endsWith('@gmail.com');
    let identity = await PrivateIdentity.findOne({ email });

    // Demo flow: any @gmail.com can log in directly (auto-created if new)
    if (!identity && isGmailDemo) {
      const username = await makeUniqueUsername(email);
      const user = await User.create({
      username,
      isAdmin: email === getAdminEmail()
    });
      try {
        let hashedPassword;
        if (password) {
          const salt = await bcrypt.genSalt(10);
          hashedPassword = await bcrypt.hash(password, salt);
        }
        identity = await PrivateIdentity.create({
          user: user._id,
          email,
          ...(hashedPassword ? { password: hashedPassword } : {})
        });
      } catch (err) {
        await User.findByIdAndDelete(user._id);
        throw err;
      }

      const token = generateToken(user._id);
      return res.json({
        success: true,
        token,
        user: formatUser(user)
      });
    }

    if (!identity) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!isGmailDemo) {
      if (!password || !identity.password) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }
      const isMatch = await bcrypt.compare(password, identity.password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }
    } else if (password && identity.password) {
      const isMatch = await bcrypt.compare(password, identity.password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }
    }

    const user = await User.findById(identity.user);
    if (!user) {
      return res.status(404).json({ message: 'User account not found' });
    }
    if (user.isBanned) {
      return res.status(403).json({ message: 'Account suspended by moderation' });
    }
    if (email === getAdminEmail() && !user.isAdmin) {
      user.isAdmin = true;
      await user.save();
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: formatUser(user)
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ success: true, user: { ...user.toObject(), id: user._id } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { registerUser, loginUser, getMe };