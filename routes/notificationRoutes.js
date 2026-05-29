import express from 'express';
import {
  getNotifications,
  getNotificationById,
  createNotification,
  updateNotification,
  deleteNotification,
  markAsRead,
  markAsUnread,
  sendPlatformAnnouncement,
  sendTargetedNotification,
  getNotificationsSummary,
  batchMarkAsRead,
} from '../controllers/notificationController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Summary and batch operations
router.get('/summary', protect, authorize('admin', 'super_admin'), getNotificationsSummary);
router.post('/announce', protect, authorize('admin', 'super_admin'), sendPlatformAnnouncement);
router.post('/target', protect, authorize('admin', 'super_admin'), sendTargetedNotification);
router.put('/batch-read', protect, authorize('admin', 'super_admin'), batchMarkAsRead);

// Main routes
router.route('/')
  .get(protect, authorize('admin', 'super_admin'), getNotifications)
  .post(protect, authorize('admin', 'super_admin'), createNotification);

router.route('/:id')
  .get(protect, authorize('admin', 'super_admin'), getNotificationById)
  .put(protect, authorize('admin', 'super_admin'), updateNotification)
  .delete(protect, authorize('admin', 'super_admin'), deleteNotification);

// Status actions
router.put('/:id/read', protect, authorize('admin', 'super_admin'), markAsRead);
router.put('/:id/unread', protect, authorize('admin', 'super_admin'), markAsUnread);

export default router;
