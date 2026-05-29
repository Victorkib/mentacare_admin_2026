import express from 'express';
import {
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
} from '../controllers/articleController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Summary and categories
router.get('/summary', protect, authorize('admin', 'super_admin'), getArticlesSummary);
router.get('/categories', protect, authorize('admin', 'super_admin'), getArticleCategories);

// Batch operations
router.put('/batch-update', protect, authorize('admin', 'super_admin'), batchUpdateArticles);

// Main routes
router.route('/')
  .get(protect, authorize('admin', 'super_admin'), getArticles)
  .post(protect, authorize('admin', 'super_admin'), createArticle);

router.route('/:id')
  .get(protect, authorize('admin', 'super_admin'), getArticleById)
  .put(protect, authorize('admin', 'super_admin'), updateArticle)
  .delete(protect, authorize('admin', 'super_admin'), deleteArticle);

// Status actions
router.put('/:id/publish', protect, authorize('admin', 'super_admin'), publishArticle);
router.put('/:id/unpublish', protect, authorize('admin', 'super_admin'), unpublishArticle);
router.put('/:id/featured', protect, authorize('admin', 'super_admin'), toggleFeatured);

export default router;
