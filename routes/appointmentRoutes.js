// Session routes have been migrated to use the Firestore appointments collection.
// This file now wraps the appointment controller for backward compatibility.
import express from 'express';
import {
  getAppointments,
  getAppointmentById,
  updateAppointment,
  cancelAppointment,
  confirmAppointment,
  completeAppointment,
  deleteAppointment,
  getAppointmentsSummary,
  getAppointmentsByProfessional,
  getAppointmentsByPatient,
  bookAppointment,
} from '../controllers/appointmentController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { mobileAuth } from '../middleware/mobileAuthMiddleware.js';

const router = express.Router();

// Summary
router.get('/summary', protect, authorize('admin', 'super_admin'), getAppointmentsSummary);

// By professional/patient
router.get('/professional/:professionalId', protect, authorize('admin', 'super_admin'), getAppointmentsByProfessional);
router.get('/patient/:patientId', protect, authorize('admin', 'super_admin', 'therapist'), getAppointmentsByPatient);

// Mobile — patient books appointment + STK push fires atomically
router.post('/', mobileAuth, bookAppointment);

// Main routes
router.route('/')
  .get(protect, authorize('admin', 'super_admin', 'therapist'), getAppointments);

router.route('/:id')
  .get(protect, authorize('admin', 'super_admin', 'therapist'), getAppointmentById)
  .put(protect, authorize('admin', 'super_admin', 'therapist'), updateAppointment)
  .delete(protect, authorize('admin', 'super_admin'), deleteAppointment);

// Status actions
router.put('/:id/cancel', protect, authorize('admin', 'super_admin'), cancelAppointment);
router.put('/:id/confirm', protect, authorize('admin', 'super_admin'), confirmAppointment);
router.put('/:id/complete', protect, authorize('admin', 'super_admin', 'therapist'), completeAppointment);

// Deprecated endpoints - return helpful messages
router.put('/:id/notes-attachments', protect, authorize('admin', 'super_admin', 'therapist'), (req, res) => {
  res.status(405).json({ success: false, message: 'Use updateAppointment to update notes field' });
});
router.put('/:id/mark-attendance', protect, authorize('admin', 'super_admin', 'therapist'), (req, res) => {
  res.status(405).json({ success: false, message: 'Use PUT /:id/complete to mark attendance' });
});
router.put('/:id/status', protect, authorize('admin', 'super_admin', 'therapist'), (req, res) => {
  res.status(405).json({ success: false, message: 'Use specific endpoints: /cancel, /confirm, /complete' });
});

export default router;
