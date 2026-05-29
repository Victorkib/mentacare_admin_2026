import asyncHandler from "../middleware/asyncHandler.js"
import { conversationRepository } from "../repositories/conversationRepository.js"
import { userRepository } from "../repositories/userRepository.js"

// Cache for conversation data
const cache = new Map()
const CACHE_TTL = 3 * 60 * 1000 // 3 minutes

// Helper functions
const getCachedData = (key) => {
  const cached = cache.get(key)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data
  }
  return null
}

const setCachedData = (key, data) => {
  cache.set(key, { data, timestamp: Date.now() })
}

// Helper to transform conversation doc
const transformConversation = (doc) => {
  const data = doc.data()
  return {
    id: doc.id,
    name: data.name || "",
    isGroup: data.isGroup || false,
    members: data.members || [],
    memberCount: data.members ? data.members.length : 0,
    createdAt: data.createdAt,
    lastMessageAt: data.lastMessageAt,
    lastMessage: data.lastMessage || null,
    unreadCount: data.unreadCount || {},
  }
}

// @desc    Get all conversations (read-only for monitoring)
// @route   GET /api/conversations
// @access  Private/Admin
const getConversations = asyncHandler(async (req, res) => {
  const { pageSize = 20, lastDocId = null, keyword = "", isActive = "" } = req.query

  const cacheKey = `conversations_${JSON.stringify(req.query)}`
  const cachedResult = getCachedData(cacheKey)

  if (cachedResult && !lastDocId) {
    return res.json({ success: true, data: cachedResult })
  }

  try {
    const result = await conversationRepository.list({
      pageSize,
      lastDocId,
      keyword,
      isActive,
    })

    if (!lastDocId) setCachedData(cacheKey, result)

    res.json({ success: true, data: result })
  } catch (error) {
    console.error("Error fetching conversations:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch conversations",
      error: error.message,
    })
  }
})

// @desc    Get conversation by ID (read-only)
// @route   GET /api/conversations/:id
// @access  Private/Admin
const getConversationById = asyncHandler(async (req, res) => {
  const { id } = req.params

  try {
    const conversation = await conversationRepository.getById(id)
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      })
    }

    // Fetch member details
    const memberDetails = []
    for (const memberId of conversation.members) {
      const preview = await userRepository.getConversationMemberPreview(memberId)
      if (preview) memberDetails.push(preview)
    }

    conversation.membersDetails = memberDetails

    res.json({ success: true, data: conversation })
  } catch (error) {
    console.error("Error fetching conversation:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch conversation",
      error: error.message,
    })
  }
})

// @desc    Get messages for a conversation (read-only, paginated)
// @route   GET /api/conversations/:id/messages
// @access  Private/Admin
const getConversationMessages = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { pageSize = 50, lastDocId = null } = req.query

  try {
    const messageResult = await conversationRepository.getMessages({
      conversationId: id,
      pageSize,
      lastDocId,
    })
    if (!messageResult) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      })
    }

    res.json({
      success: true,
      data: messageResult,
    })
  } catch (error) {
    console.error("Error fetching messages:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch messages",
      error: error.message,
    })
  }
})

// @desc    Get conversations summary for dashboard
// @route   GET /api/conversations/summary
// @access  Private/Admin
const getConversationsSummary = asyncHandler(async (req, res) => {
  const cacheKey = "conversations_summary"
  const cachedResult = getCachedData(cacheKey)

  if (cachedResult) {
    return res.json({ success: true, data: cachedResult })
  }

  try {
    const result = await conversationRepository.summary()

    setCachedData(cacheKey, result)
    res.json({ success: true, data: result })
  } catch (error) {
    console.error("Error fetching conversations summary:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch conversations summary",
      error: error.message,
    })
  }
})

// @desc    Get conversations by user
// @route   GET /api/conversations/user/:userId
// @access  Private/Admin
const getConversationsByUser = asyncHandler(async (req, res) => {
  const { userId } = req.params

  try {
    const conversations = await conversationRepository.byUser(userId)

    res.json({
      success: true,
      data: { conversations, total: conversations.length },
    })
  } catch (error) {
    console.error("Error fetching user conversations:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch user conversations",
      error: error.message,
    })
  }
})

export {
  getConversations,
  getConversationById,
  getConversationMessages,
  getConversationsSummary,
  getConversationsByUser,
}
