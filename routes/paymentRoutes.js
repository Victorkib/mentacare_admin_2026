import express from 'express';
import {
  handleMpesaCallback,
  getPaymentStatus,
  getPaymentHistory,
  initiatePayment,
  retryPayment,
  getRevenueStats,
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { mobileAuth } from '../middleware/mobileAuthMiddleware.js';

const router = express.Router();

// ── Public ───────────────────────────────────────────────────────────────────
// M-Pesa callback — no auth, called directly by Safaricom
router.post('/mpesa/callback', handleMpesaCallback);

// ── Admin ────────────────────────────────────────────────────────────────────
router.get('/revenue', protect, authorize('admin', 'super_admin'), getRevenueStats);
router.get(
  '/appointment/:appointmentId/history',
  protect,
  authorize('admin', 'super_admin'),
  getPaymentHistory
);

// ── Shared (admin JWT or mobile Supabase JWT) ────────────────────────────────
router.get('/appointment/:appointmentId', (req, res, next) => {
  // Accept either cookie-based admin JWT or Bearer token from the mobile app
  if (req.headers.authorization?.startsWith('Bearer ')) {
    return mobileAuth(req, res, next);
  }
  return protect(req, res, next);
}, getPaymentStatus);

// ── Mobile only ───────────────────────────────────────────────────────────────
router.post('/appointment/:appointmentId/initiate', mobileAuth, initiatePayment);
router.post('/appointment/:appointmentId/retry', mobileAuth, retryPayment);

export default router;
