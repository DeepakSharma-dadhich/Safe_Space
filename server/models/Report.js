const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  targetType: {
    type: String,
    enum: ['post', 'user', 'message'],
    required: true
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  reportedUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  reason: {
    type: String,
    required: true,
    maxlength: 300
  },
  status: {
    type: String,
    enum: ['open', 'reviewed'],
    default: 'open'
  },
  resolution: {
    type: String,
    default: ''
  }
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
