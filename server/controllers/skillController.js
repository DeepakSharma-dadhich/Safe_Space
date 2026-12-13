const Skill = require('../models/Skill')
const User = require('../models/User')
const sendNotification = require('../utils/sendNotification')
const ChatRequest = require('../models/ChatRequest')

const createSkill = async (req, res) => {
  try {
    const { title, description, category, creditCost } = req.body

    const skill = await Skill.create({
      owner: req.user._id,
      title,
      description,
      category,
      creditCost: creditCost || 10
    })

    await User.findByIdAndUpdate(req.user._id, {
      $push: { skills: skill._id }
    })

    const populated = await Skill.findById(skill._id)
      .populate('owner', 'username avatar')

    res.status(201).json({ success: true, skill: populated })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const getAllSkills = async (req, res) => {
  try {
    const { category } = req.query
    const filter = { isAvailable: true }
    if (category && category !== 'all') filter.category = category

    const skills = await Skill.find(filter)
      .populate('owner', 'username avatar')
      .sort({ createdAt: -1 })

    res.json({ success: true, skills })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const getMySkills = async (req, res) => {
  try {
    const skills = await Skill.find({ owner: req.user._id })
      .populate('requests.user', 'username')
      .sort({ createdAt: -1 })

    res.json({ success: true, skills })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const requestSkill = async (req, res) => {
  try {
    const skill = await Skill.findById(req.params.id)

    if (!skill) {
      return res.status(404).json({ message: 'Skill not found' })
    }

    if (skill.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot request your own skill' })
    }

    const alreadyRequested = skill.requests.find(
      r => r.user.toString() === req.user._id.toString()
    )

    if (alreadyRequested) {
      return res.status(400).json({ message: 'Already requested this skill' })
    }

    const user = await User.findById(req.user._id)
    if (user.credits < skill.creditCost) {
      return res.status(400).json({ message: `Not enough credits! Need ${skill.creditCost} credits` })
    }

    skill.requests.push({ user: req.user._id, status: 'pending' })
    await skill.save()

    await sendNotification({
      recipientId: skill.owner,
      senderId: req.user._id,
      type: 'skill_request',
      message: `${req.user.username} requested your skill: ${skill.title}`,
      link: '/skills'
    })

    res.json({ success: true, message: 'Request sent!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const acceptRequest = async (req, res) => {
  try {
    const { skillId, userId } = req.body

    const skill = await Skill.findById(skillId)
    if (!skill) return res.status(404).json({ message: 'Skill not found' })

    if (skill.owner.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' })
    }

    const request = skill.requests.find(
      r => r.user.toString() === userId
    )

    if (!request) return res.status(404).json({ message: 'Request not found' })
    if (request.status !== 'pending') {
      return res.status(400).json({ message: `Request already ${request.status}` })
    }

    // Atomically deduct credits from requester only if they have enough
    const debitedUser = await User.findOneAndUpdate(
      { _id: userId, credits: { $gte: skill.creditCost } },
      { $inc: { credits: -skill.creditCost } },
      { new: true }
    )
    if (!debitedUser) {
      return res.status(400).json({ message: 'Requester does not have enough credits' })
    }

    request.status = 'accepted'
    await skill.save()

    // Add credits to skill owner
    const updatedOwner = await User.findByIdAndUpdate(
      req.user._id,
      { $inc: { credits: skill.creditCost } },
      { new: true }
    )

    // Auto create chat between both users
    const existingChat = await ChatRequest.findOne({
      $or: [
        { sender: req.user._id, receiver: userId },
        { sender: userId, receiver: req.user._id }
      ]
    })

    if (!existingChat) {
      await ChatRequest.create({
        sender: req.user._id,
        receiver: userId,
        status: 'accepted'
      })
    } else if (existingChat.status !== 'accepted') {
      existingChat.status = 'accepted'
      await existingChat.save()
    }

    // Notify requester
    await sendNotification({
      recipientId: userId,
      senderId: req.user._id,
      type: 'skill_accepted',
      message: `Your skill request for "${skill.title}" was accepted! You can now chat 💬`,
      link: '/chat'
    })

    res.json({
      success: true,
      message: 'Request accepted! Chat opened!',
      credits: updatedOwner.credits
    })
  } catch (error) {
    console.log('ACCEPT ERROR:', error.message)
    res.status(500).json({ message: error.message })
  }
}

const rejectRequest = async (req, res) => {
  try {
    const { skillId, userId } = req.body

    const skill = await Skill.findById(skillId)
    if (!skill) return res.status(404).json({ message: 'Skill not found' })

    if (skill.owner.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' })
    }

    const request = skill.requests.find(
      r => r.user.toString() === userId
    )
    if (!request) return res.status(404).json({ message: 'Request not found' })

    request.status = 'rejected'
    await skill.save()

    await sendNotification({
      recipientId: userId,
      senderId: req.user._id,
      type: 'skill_rejected',
      message: `Your skill request for "${skill.title}" was rejected.`,
      link: '/skills'
    })

    res.json({ success: true, message: 'Request rejected.' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

const deleteSkill = async (req, res) => {
  try {
    const skill = await Skill.findById(req.params.id)
    if (!skill) return res.status(404).json({ message: 'Skill not found' })

    if (skill.owner.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized' })
    }

    await Skill.findByIdAndDelete(req.params.id)
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { skills: req.params.id }
    })

    res.json({ success: true, message: 'Skill deleted!' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

module.exports = {
  createSkill,
  getAllSkills,
  getMySkills,
  requestSkill,
  acceptRequest,
  rejectRequest,
  deleteSkill
}