import asyncHandler from '../middleware/asyncHandler.js';
import { db } from '../config/firebase.js';
import { notificationRepository } from '../repositories/notificationRepository.js';

// Cache for frequently accessed data (in production, use Redis)
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Helper function to get cached data or fetch from Firestore
const getCachedData = async (key, fetchFunction, ttl = CACHE_TTL) => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < ttl) {
    return cached.data;
  }

  const data = await fetchFunction();
  cache.set(key, { data, timestamp: Date.now() });
  return data;
};

// Helper function to clear cache
const clearCache = (pattern) => {
  for (const key of cache.keys()) {
    if (key.includes(pattern)) {
      cache.delete(key);
    }
  }
};

// @desc    Get all notifications with pagination and filters
// @route   GET /api/notifications
// @access  Private/Admin
const getNotifications = asyncHandler(async (req, res) => {
  const pageSize = Number(req.query.pageSize) || 10;
  const lastDocId = req.query.lastDocId;
  const userId = req.query.userId;
  const type = req.query.type;
  const isRead = req.query.isRead;

  const cacheKey = `notifications_${pageSize}_${lastDocId || 'start'}_${
    userId || ''
  }_${type || ''}_${isRead || ''}`;

  const fetchNotifications = async () => {
    return notificationRepository.list({
      pageSize,
      lastDocId,
      userId,
      type,
      isRead,
    });
  };

  const result = await getCachedData(cacheKey, fetchNotifications);
  res.json(result);
});

// @desc    Get notification by ID
// @route   GET /api/notifications/:id
// @access  Private/Admin
const getNotificationById = asyncHandler(async (req, res) => {
  const cacheKey = `notification_${req.params.id}`;

  const fetchNotification = async () => {
    const notification = await notificationRepository.getById(req.params.id);
    if (!notification) {
      res.status(404);
      throw new Error('Notification not found');
    }
    return notification;
  };

  try {
    const notification = await getCachedData(cacheKey, fetchNotification);
    res.json(notification);
  } catch (error) {
    res.status(404);
    throw new Error(error.message);
  }
});

// @desc    Create a new notification
// @route   POST /api/notifications
// @access  Private/Admin
const createNotification = asyncHandler(async (req, res) => {
  const { userId, title, body, type, data } = req.body;

  if (!userId || !title || !body || !type) {
    res.status(400);
    throw new Error('userId, title, body, and type are required');
  }

  const notificationData = {
    userId,
    title,
    body,
    type,
    read: false,
    data: data || null,
    createdAt: new Date().toISOString(),
    sentAt: null,
  };

  const docRef = await db.collection('notifications').add(notificationData);
  const createdNotification = await docRef.get();

  // Clear cache
  clearCache('notification');

  res.status(201).json({
    id: createdNotification.id,
    ...createdNotification.data(),
  });
});

// @desc    Update a notification
// @route   PUT /api/notifications/:id
// @access  Private/Admin
const updateNotification = asyncHandler(async (req, res) => {
  const { title, body, type, data } = req.body;

  const notificationRef = db
    .collection('notifications')
    .doc(req.params.id);
  const notificationDoc = await notificationRef.get();

  if (!notificationDoc.exists) {
    res.status(404);
    throw new Error('Notification not found');
  }

  const updateData = { updatedAt: new Date().toISOString() };

  if (title !== undefined) updateData.title = title;
  if (body !== undefined) updateData.body = body;
  if (type !== undefined) updateData.type = type;
  if (data !== undefined) updateData.data = data;

  await notificationRef.update(updateData);

  const updatedDoc = await notificationRef.get();

  // Clear cache
  clearCache('notification');

  res.json({ id: updatedDoc.id, ...updatedDoc.data() });
});

// @desc    Delete a notification
// @route   DELETE /api/notifications/:id
// @access  Private/Admin
const deleteNotification = asyncHandler(async (req, res) => {
  const notificationRef = db
    .collection('notifications')
    .doc(req.params.id);
  const notificationDoc = await notificationRef.get();

  if (!notificationDoc.exists) {
    res.status(404);
    throw new Error('Notification not found');
  }

  await notificationRef.delete();

  // Clear cache
  clearCache('notification');

  res.json({ message: 'Notification removed' });
});

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private/Admin
const markAsRead = asyncHandler(async (req, res) => {
  const notificationRef = db
    .collection('notifications')
    .doc(req.params.id);
  const notificationDoc = await notificationRef.get();

  if (!notificationDoc.exists) {
    res.status(404);
    throw new Error('Notification not found');
  }

  await notificationRef.update({ read: true });

  const updatedDoc = await notificationRef.get();

  // Clear cache
  clearCache('notification');

  res.json({ id: updatedDoc.id, ...updatedDoc.data() });
});

// @desc    Mark notification as unread
// @route   PUT /api/notifications/:id/unread
// @access  Private/Admin
const markAsUnread = asyncHandler(async (req, res) => {
  const notificationRef = db
    .collection('notifications')
    .doc(req.params.id);
  const notificationDoc = await notificationRef.get();

  if (!notificationDoc.exists) {
    res.status(404);
    throw new Error('Notification not found');
  }

  await notificationRef.update({ read: false });

  const updatedDoc = await notificationRef.get();

  // Clear cache
  clearCache('notification');

  res.json({ id: updatedDoc.id, ...updatedDoc.data() });
});

// @desc    Send platform-wide announcement (userId: "all")
// @route   POST /api/notifications/announce
// @access  Private/Admin
const sendPlatformAnnouncement = asyncHandler(async (req, res) => {
  const { title, body, data } = req.body;

  if (!title || !body) {
    res.status(400);
    throw new Error('title and body are required');
  }

  const announcementData = {
    userId: 'all',
    title,
    body,
    type: 'announcement',
    read: false,
    data: data || null,
    createdAt: new Date().toISOString(),
    sentAt: null,
  };

  const docRef = await db.collection('notifications').add(announcementData);
  const createdNotification = await docRef.get();

  // Clear cache
  clearCache('notification');

  res.status(201).json({
    id: createdNotification.id,
    ...createdNotification.data(),
  });
});

// @desc    Send targeted notifications to specific users (batch write)
// @route   POST /api/notifications/target
// @access  Private/Admin
const sendTargetedNotification = asyncHandler(async (req, res) => {
  const { userIds, title, body, type, data } = req.body;

  if (
    !userIds ||
    !Array.isArray(userIds) ||
    userIds.length === 0 ||
    !title ||
    !body ||
    !type
  ) {
    res.status(400);
    throw new Error(
      'userIds (array), title, body, and type are required'
    );
  }

  const batch = db.batch();
  const notificationIds = [];
  const timestamp = new Date().toISOString();

  for (const userId of userIds) {
    const notificationRef = db.collection('notifications').doc();
    batch.set(notificationRef, {
      userId,
      title,
      body,
      type,
      read: false,
      data: data || null,
      createdAt: timestamp,
      sentAt: null,
    });
    notificationIds.push(notificationRef.id);
  }

  await batch.commit();

  // Clear cache
  clearCache('notification');

  res.status(201).json({
    count: notificationIds.length,
    notificationIds,
  });
});

// @desc    Get notifications summary (cached for 5 minutes)
// @route   GET /api/notifications/summary
// @access  Private/Admin
const getNotificationsSummary = asyncHandler(async (req, res) => {
  const cacheKey = 'notifications_summary';

  const fetchSummary = async () => {
    return notificationRepository.summary();
  };

  const summary = await getCachedData(cacheKey, fetchSummary, CACHE_TTL);
  res.json(summary);
});

// @desc    Batch mark notifications as read
// @route   PUT /api/notifications/batch-read
// @access  Private/Admin
const batchMarkAsRead = asyncHandler(async (req, res) => {
  const { notificationIds } = req.body;

  if (
    !notificationIds ||
    !Array.isArray(notificationIds) ||
    notificationIds.length === 0
  ) {
    res.status(400);
    throw new Error('notificationIds (array) is required');
  }

  const batch = db.batch();

  for (const notificationId of notificationIds) {
    const notificationRef = db
      .collection('notifications')
      .doc(notificationId);
    batch.update(notificationRef, { read: true });
  }

  await batch.commit();

  // Clear cache
  clearCache('notification');

  res.json({
    message: `Successfully marked ${notificationIds.length} notifications as read`,
    updatedCount: notificationIds.length,
  });
});

export {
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
};
