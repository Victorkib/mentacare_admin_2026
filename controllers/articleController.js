import asyncHandler from "../middleware/asyncHandler.js"
import { db } from "../config/firebase.js"
import { FieldValue } from "firebase-admin/firestore"
import { articleRepository } from "../repositories/articleRepository.js"

// Cache for frequently accessed data
const cache = new Map()
const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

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

const clearCache = (pattern) => {
  for (const key of cache.keys()) {
    if (key.includes(pattern)) {
      cache.delete(key)
    }
  }
}

// Helper to transform article doc
const transformArticle = (doc) => {
  const data = doc.data()
  return {
    id: doc.id,
    title: data.title || "",
    content: data.content || "",
    excerpt: data.excerpt || "",
    imageUrl: data.imageUrl || "",
    category: data.category || "General",
    author: data.author || "Mentacare",
    tags: data.tags || [],
    isPublished: data.isPublished ?? false,
    featured: data.featured ?? false,
    views: data.views || 0,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    publishedAt: data.publishedAt || null,
  }
}

// @desc    Get all articles with filtering and pagination
// @route   GET /api/articles
// @access  Private/Admin
const getArticles = asyncHandler(async (req, res) => {
  const {
    pageSize = 15,
    lastDocId = null,
    keyword = "",
    category = "",
    isPublished = "",
  } = req.query

  const cacheKey = `articles_${JSON.stringify(req.query)}`
  const cachedResult = getCachedData(cacheKey)

  if (cachedResult && !lastDocId) {
    return res.json({ success: true, data: cachedResult })
  }

  try {
    const result = await articleRepository.list({
      pageSize,
      lastDocId,
      keyword,
      category,
      isPublished,
    })

    if (!lastDocId) setCachedData(cacheKey, result)

    res.json({ success: true, data: result })
  } catch (error) {
    console.error("Error fetching articles:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch articles",
      error: error.message,
    })
  }
})

// @desc    Get article by ID
// @route   GET /api/articles/:id
// @access  Private/Admin
const getArticleById = asyncHandler(async (req, res) => {
  const { id } = req.params

  try {
    const article = await articleRepository.getById(id)
    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      })
    }

    // Increment view count
    const articleDoc = await db.collection("articles").doc(id).get()
    if (articleDoc.exists) {
      await articleDoc.ref.update({
        views: FieldValue.increment(1),
        updatedAt: new Date().toISOString(),
      })
    }

    const updated = await articleRepository.getById(id)
    const payload = updated || article
    res.json({ success: true, data: payload })
  } catch (error) {
    console.error("Error fetching article:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch article",
      error: error.message,
    })
  }
})

// @desc    Create article
// @route   POST /api/articles
// @access  Private/Admin
const createArticle = asyncHandler(async (req, res) => {
  const { title, content, excerpt, imageUrl, category, author, tags, isPublished } = req.body

  if (!title || !content) {
    return res.status(400).json({
      success: false,
      message: "Title and content are required",
    })
  }

  try {
    const now = new Date().toISOString()
    const articleData = {
      title,
      content,
      excerpt: excerpt || "",
      imageUrl: imageUrl || "",
      category: category || "General",
      author: author || "Mentacare",
      tags: tags || [],
      isPublished: isPublished || false,
      featured: false,
      views: 0,
      createdAt: now,
      updatedAt: now,
      publishedAt: isPublished ? now : null,
    }

    const docRef = await db.collection("articles").add(articleData)
    const createdArticle = await docRef.get()

    clearCache("articles")
    clearCache("article_categories")
    clearCache("article_summary")

    res.status(201).json({
      success: true,
      message: "Article created successfully",
      data: transformArticle(createdArticle),
    })
  } catch (error) {
    console.error("Error creating article:", error)
    res.status(500).json({
      success: false,
      message: "Failed to create article",
      error: error.message,
    })
  }
})

// @desc    Update article
// @route   PUT /api/articles/:id
// @access  Private/Admin
const updateArticle = asyncHandler(async (req, res) => {
  const { id } = req.params
  const updateData = { ...req.body }

  try {
    const articleRef = db.collection("articles").doc(id)
    const articleDoc = await articleRef.get()

    if (!articleDoc.exists) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      })
    }

    // If publishing for the first time, set publishedAt
    const currentData = articleDoc.data()
    if (!currentData.isPublished && updateData.isPublished === true) {
      updateData.publishedAt = new Date().toISOString()
    }

    // Remove undefined values and add timestamp
    Object.keys(updateData).forEach((key) => {
      if (updateData[key] === undefined) delete updateData[key]
    })
    updateData.updatedAt = new Date().toISOString()

    await articleRef.update(updateData)

    const updatedDoc = await articleRef.get()

    clearCache("articles")
    clearCache(`article_${id}`)
    clearCache("article_categories")
    clearCache("article_summary")

    res.json({
      success: true,
      message: "Article updated successfully",
      data: transformArticle(updatedDoc),
    })
  } catch (error) {
    console.error("Error updating article:", error)
    res.status(500).json({
      success: false,
      message: "Failed to update article",
      error: error.message,
    })
  }
})

// @desc    Delete article
// @route   DELETE /api/articles/:id
// @access  Private/Admin
const deleteArticle = asyncHandler(async (req, res) => {
  const { id } = req.params

  try {
    const articleRef = db.collection("articles").doc(id)
    const articleDoc = await articleRef.get()

    if (!articleDoc.exists) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      })
    }

    await articleRef.delete()

    clearCache("articles")
    clearCache("article_summary")

    res.json({
      success: true,
      message: "Article deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting article:", error)
    res.status(500).json({
      success: false,
      message: "Failed to delete article",
      error: error.message,
    })
  }
})

// @desc    Publish article
// @route   PUT /api/articles/:id/publish
// @access  Private/Admin
const publishArticle = asyncHandler(async (req, res) => {
  const { id } = req.params

  try {
    const articleRef = db.collection("articles").doc(id)
    const articleDoc = await articleRef.get()

    if (!articleDoc.exists) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      })
    }

    await articleRef.update({
      isPublished: true,
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })

    const updatedDoc = await articleRef.get()

    clearCache("articles")
    clearCache(`article_${id}`)
    clearCache("article_summary")

    res.json({
      success: true,
      message: "Article published successfully",
      data: transformArticle(updatedDoc),
    })
  } catch (error) {
    console.error("Error publishing article:", error)
    res.status(500).json({
      success: false,
      message: "Failed to publish article",
      error: error.message,
    })
  }
})

// @desc    Unpublish article
// @route   PUT /api/articles/:id/unpublish
// @access  Private/Admin
const unpublishArticle = asyncHandler(async (req, res) => {
  const { id } = req.params

  try {
    const articleRef = db.collection("articles").doc(id)
    const articleDoc = await articleRef.get()

    if (!articleDoc.exists) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      })
    }

    await articleRef.update({
      isPublished: false,
      updatedAt: new Date().toISOString(),
    })

    const updatedDoc = await articleRef.get()

    clearCache("articles")
    clearCache(`article_${id}`)
    clearCache("article_summary")

    res.json({
      success: true,
      message: "Article unpublished successfully",
      data: transformArticle(updatedDoc),
    })
  } catch (error) {
    console.error("Error unpublishing article:", error)
    res.status(500).json({
      success: false,
      message: "Failed to unpublish article",
      error: error.message,
    })
  }
})

// @desc    Toggle featured status
// @route   PUT /api/articles/:id/featured
// @access  Private/Admin
const toggleFeatured = asyncHandler(async (req, res) => {
  const { id } = req.params

  try {
    const articleRef = db.collection("articles").doc(id)
    const articleDoc = await articleRef.get()

    if (!articleDoc.exists) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      })
    }

    const currentFeatured = articleDoc.data().featured || false

    await articleRef.update({
      featured: !currentFeatured,
      updatedAt: new Date().toISOString(),
    })

    const updatedDoc = await articleRef.get()

    clearCache("articles")
    clearCache(`article_${id}`)

    res.json({
      success: true,
      message: `Article ${!currentFeatured ? "featured" : "unfeatured"} successfully`,
      data: transformArticle(updatedDoc),
    })
  } catch (error) {
    console.error("Error toggling featured:", error)
    res.status(500).json({
      success: false,
      message: "Failed to toggle featured status",
      error: error.message,
    })
  }
})

// @desc    Get article categories
// @route   GET /api/articles/categories
// @access  Private/Admin
const getArticleCategories = asyncHandler(async (req, res) => {
  const cacheKey = "article_categories"
  const cachedResult = getCachedData(cacheKey)

  if (cachedResult) {
    return res.json({ success: true, data: cachedResult })
  }

  try {
    const result = await articleRepository.categories()
    setCachedData(cacheKey, result)

    res.json({ success: true, data: result })
  } catch (error) {
    console.error("Error fetching categories:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
      error: error.message,
    })
  }
})

// @desc    Get articles summary
// @route   GET /api/articles/summary
// @access  Private/Admin
const getArticlesSummary = asyncHandler(async (req, res) => {
  const cacheKey = "article_summary"
  const cachedResult = getCachedData(cacheKey)

  if (cachedResult) {
    return res.json({ success: true, data: cachedResult })
  }

  try {
    const result = await articleRepository.summary()

    setCachedData(cacheKey, result)
    res.json({ success: true, data: result })
  } catch (error) {
    console.error("Error fetching article summary:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch article summary",
      error: error.message,
    })
  }
})

// @desc    Batch update articles
// @route   PUT /api/articles/batch-update
// @access  Private/Admin
const batchUpdateArticles = asyncHandler(async (req, res) => {
  const { articleIds, updateData } = req.body

  if (!articleIds || !Array.isArray(articleIds) || articleIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid article IDs provided",
    })
  }

  try {
    const batch = db.batch()

    Object.keys(updateData).forEach((key) => {
      if (updateData[key] === undefined) delete updateData[key]
    })
    updateData.updatedAt = new Date().toISOString()

    articleIds.forEach((articleId) => {
      const articleRef = db.collection("articles").doc(articleId)
      batch.update(articleRef, updateData)
    })

    await batch.commit()

    clearCache("articles")
    clearCache("article_summary")

    res.json({
      success: true,
      message: `Successfully updated ${articleIds.length} articles`,
    })
  } catch (error) {
    console.error("Error batch updating articles:", error)
    res.status(500).json({
      success: false,
      message: "Failed to update articles",
      error: error.message,
    })
  }
})

export {
  getArticles,
  getArticleById,
  createArticle,
  updateArticle,
  deleteArticle,
  publishArticle,
  unpublishArticle,
  toggleFeatured,
  getArticleCategories,
  getArticlesSummary,
  batchUpdateArticles,
}
