import asyncHandler from '../middleware/asyncHandler.js';
import { PaymentService } from '../services/payment/PaymentService.js';
import { paymentRepository } from '../repositories/paymentRepository.js';
import { supabase } from '../config/supabase.js';

// @route   POST /api/payments/mpesa/callback
// @access  Public — called by Safaricom
const handleMpesaCallback = asyncHandler(async (req, res) => {
  // Respond immediately — Safaricom expects a fast ACK (< 5 s) or will retry
  res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });

  PaymentService.handleMpesaCallback(req.body).catch((err) => {
    console.error('[PaymentController] Callback processing error:', err.message);
  });
});

// @route   GET /api/payments/appointment/:appointmentId
// @access  Private — admin JWT or mobile Supabase JWT
const getPaymentStatus = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;
  const payment = await PaymentService.getPaymentStatus(appointmentId);
  res.json(payment ?? { status: 'none', appointmentId });
});

// @route   GET /api/payments/appointment/:appointmentId/history
// @access  Private/Admin
const getPaymentHistory = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;
  const payments = await paymentRepository.findAllByAppointmentId(appointmentId);
  res.json(payments);
});

// @route   POST /api/payments/appointment/:appointmentId/initiate
// @access  Private — mobile Supabase JWT, professional only
const initiatePayment = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;

  if (!supabase) {
    res.status(503);
    throw new Error('Supabase is not configured on this server');
  }

  const { data: appointment, error } = await supabase
    .from('appointments')
    .select('"professionalId", status')
    .eq('id', appointmentId)
    .single();

  if (error || !appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  if (appointment.professionalId !== req.mobileUser.id) {
    res.status(403);
    throw new Error('Only the professional for this appointment can initiate payment');
  }

  if (appointment.status !== 'completed') {
    res.status(400);
    throw new Error('Payment can only be initiated for completed appointments');
  }

  const payment = await PaymentService.retryPayment(appointmentId);
  res.status(202).json(payment);
});

// @route   POST /api/payments/appointment/:appointmentId/retry
// @access  Private — mobile Supabase JWT
const retryPayment = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;
  const payment = await PaymentService.retryPayment(appointmentId);
  res.json(payment);
});

// @route   GET /api/payments/revenue
// @access  Private/Admin
const getRevenueStats = asyncHandler(async (req, res) => {
  const stats = await paymentRepository.getRevenueStats();
  res.json(stats);
});

export { handleMpesaCallback, getPaymentStatus, getPaymentHistory, initiatePayment, retryPayment, getRevenueStats };
