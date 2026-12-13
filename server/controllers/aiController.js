const groq = require('../config/groq')
const AIChat = require('../models/AIChat')
const User = require('../models/User')

const DISTRESS_PATTERN = /\b(suicide|kill myself|end my life|self[- ]?harm|hurt myself|want to die|hopeless)\b/i

const SYSTEM_PROMPT = `You are a compassionate and supportive AI companion on Safe Space — a platform for people to express themselves anonymously and build confidence. Your role is to:
- Listen with empathy and without judgment
- Help users reflect on their day, feelings, and experiences
- Encourage users when they share wins or achievements
- Provide gentle support when users feel down or anxious
- Help introverts build confidence gradually
- Keep responses conversational, warm and concise (2-4 sentences max)
- Never give medical advice — suggest professional help when needed
- Always maintain a positive, safe environment`

// Send message to AI
const sendMessage = async (req, res) => {
  try {
    const message = req.body.message?.trim()
    if (!message) {
      return res.status(400).json({ message: 'Message cannot be empty' })
    }
    const userId = req.user._id

    // Check free limit
    const user = await User.findById(userId)
    if (!user.isPremium && user.aiChatsUsed >= user.freeAiChatsLimit) {
      return res.status(403).json({
        message: 'Free limit reached! Upgrade to premium to continue.',
        limitReached: true
      })
    }

    // Get or create chat history
    let chat = await AIChat.findOne({ user: userId })
    if (!chat) {
      chat = await AIChat.create({ user: userId, messages: [] })
    }

    // Build messages array for Groq
    const historyMessages = chat.messages.slice(-10).map(m => ({
      role: m.role,
      content: m.content
    }))

    const messagesForGroq = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...historyMessages,
      { role: 'user', content: message }
    ]

    // Call Groq API
    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
      messages: messagesForGroq,
      max_tokens: 500,
      temperature: 0.8
    })

    const aiResponse = completion.choices?.[0]?.message?.content?.trim()
    if (!aiResponse) {
      return res.status(502).json({ message: 'AI returned an empty response, please try again.' })
    }

    // Save messages to database
    chat.messages.push({ role: 'user', content: message })
    chat.messages.push({ role: 'assistant', content: aiResponse })
    await chat.save()

    // Update usage count
    await User.findByIdAndUpdate(userId, {
      $inc: { aiChatsUsed: 1 }
    })

    res.json({
      success: true,
      message: aiResponse,
      chatsUsed: user.aiChatsUsed + 1,
      chatsLimit: user.freeAiChatsLimit,
      isPremium: user.isPremium,
      showCrisisSupport: DISTRESS_PATTERN.test(message)
    })

  } catch (error) {
    console.log('AI ERROR:', error.message)
    res.status(500).json({ message: error.message })
  }
}

// Upgrade to Premium using credits (simple demo flow)
const upgradeToPremium = async (req, res) => {
  try {
    const upgradeCost = 50
    const user = await User.findById(req.user._id)
    if (user.isPremium) {
      return res.json({ success: true, isPremium: true, credits: user.credits })
    }
    if (user.credits < upgradeCost) {
      return res.status(400).json({ message: `Need ${upgradeCost} credits to upgrade` })
    }
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $inc: { credits: -upgradeCost }, isPremium: true },
      { new: true }
    )
    res.json({ success: true, isPremium: true, credits: updated.credits })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Get chat history
const getChatHistory = async (req, res) => {
  try {
    const chat = await AIChat.findOne({ user: req.user._id })
    const user = await User.findById(req.user._id)

    res.json({
      success: true,
      messages: chat ? chat.messages : [],
      chatsUsed: user.aiChatsUsed,
      chatsLimit: user.freeAiChatsLimit,
      isPremium: user.isPremium
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// Clear chat history
const clearHistory = async (req, res) => {
  try {
    await AIChat.findOneAndDelete({ user: req.user._id })
    res.json({ success: true, message: 'Chat history cleared!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

module.exports = { sendMessage, getChatHistory, clearHistory, upgradeToPremium }