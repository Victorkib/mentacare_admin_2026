import express from 'express';
import {
  getConversations,
  getConversationById,
  getConversationMessages,
  getConversationsSummary,
  getConversationsByUser,
} from '../controllers/conversationController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Summary
router.get('/summary', protect, authorize('admin', 'super_admin'), getConversationsSummary);

// By user
router.get('/user/:userId', protect, authorize('admin', 'super_admin'), getConversationsByUser);

// Main routes (read-only)
router.route('/')
  .get(protect, authorize('admin', 'super_admin'), getConversations);

router.route('/:id')
  .get(protect, authorize('admin', 'super_admin'), getConversationById);

router.get('/:id/messages', protect, authorize('admin', 'super_admin'), getConversationMessages);

export default router;
