const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const sendNotification = require('./utils/sendNotification');

const app = express();
const server = http.createServer(app);
const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';

const io = new Server(server, {
  cors: {
    origin: allowedOrigin,
    methods: ['GET', 'POST']
  }
});

sendNotification.setIO(io);
connectDB();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(morgan('dev'));
app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: '6mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { message: 'Too many auth requests, please try again later.' }
});

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { message: 'Too many AI requests, please slow down.' }
});

// Routes
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/community', require('./routes/community'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/request', require('./routes/chatRequest'));
app.use('/api/posts', require('./routes/post'));
app.use('/api/users', require('./routes/user'));
app.use('/api/ai', aiLimiter, require('./routes/ai'));
app.use('/api/skills', require('./routes/skill'));
app.use('/api/notifications', require('./routes/notification'));
app.use('/api/safety', require('./routes/safety'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/admin', require('./routes/admin'));

app.get('/', (req, res) => {
  res.json({ message: 'Safe Space API running' });
});

app.use((err, req, res, next) => {
  console.error('SERVER ERROR:', err.message);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

// Socket.io
const socketHandler = require('./socket/index');
socketHandler(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});