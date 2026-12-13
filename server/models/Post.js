const mongoose = require('mongoose')

const postSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    maxlength: 500,
    default: ''
  },
  image: {
    type: String,
    default: null
  },
  postType: {
    type: String,
    enum: ['text', 'image', 'dailywin', 'feeling'],
    default: 'text'
  },
  feeling: {
    type: String,
    default: null
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  likesCount: {
    type: Number,
    default: 0
  },
  commentsCount: {
    type: Number,
    default: 0
  },
  isHidden: {
    type: Boolean,
    default: false
  }
}, { timestamps: true })

module.exports = mongoose.model('Post', postSchema)