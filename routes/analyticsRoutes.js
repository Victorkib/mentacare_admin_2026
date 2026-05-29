import express from 'express'
import {
  getDashboardOverview,
  getUserAnalytics,
  getAppointmentAnalytics,
  getArticleAnalytics,
  getProfessionalWorkload,
  getRevenueMetrics,
} from '../controllers/analyticsController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/overview', protect, authorize('admin', 'super_admin'), getDashboardOverview)
router.get('/users', protect, authorize('admin', 'super_admin'), getUserAnalytics)
router.get('/appointments', protect, authorize('admin', 'super_admin'), getAppointmentAnalytics)
router.get('/articles', protect, authorize('admin', 'super_admin'), getArticleAnalytics)
router.get('/professionals/workload', protect, authorize('admin', 'super_admin'), getProfessionalWorkload)
router.get('/revenue', protect, authorize('admin', 'super_admin'), getRevenueMetrics)

export default router
