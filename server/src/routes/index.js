import { Router } from 'express';
import authRoutes from './authRoutes.js';
import { authenticate } from '../middleware/auth.js';
import { roleGuard } from '../middleware/roleGuard.js';

// Import controllers
import * as adminCtrl from '../controllers/adminController.js';
import * as patientCtrl from '../controllers/patientController.js';
import * as bedCtrl from '../controllers/bedController.js';
import * as staffCtrl from '../controllers/staffController.js';
import * as billingCtrl from '../controllers/billingController.js';
import * as nurseCallCtrl from '../controllers/nurseCallController.js';
import * as appointmentCtrl from '../controllers/appointmentController.js';

const router = Router();

// Public / Health check
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth Routes
router.use('/auth', authRoutes);

// Protected routes (All require authentication)
router.use(authenticate);

// Admin Dashboard Routes
router.get('/admin/stats', roleGuard('ADMIN'), adminCtrl.getStats);
router.get('/admin/alerts', roleGuard('ADMIN'), adminCtrl.getAlerts);
router.get('/admin/recent-activity', roleGuard('ADMIN'), adminCtrl.getRecentActivity);

// Patient Routes
router.get('/patients', roleGuard('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), patientCtrl.getAllPatients);
router.get('/patients/:id', patientCtrl.getPatientById);
router.post('/patients', roleGuard('ADMIN', 'RECEPTIONIST'), patientCtrl.createPatient);
router.put('/patients/:id', roleGuard('ADMIN', 'DOCTOR', 'RECEPTIONIST'), patientCtrl.updatePatient);

// Bed Routes
router.get('/beds', bedCtrl.getAllBeds);
router.post('/beds', roleGuard('ADMIN'), bedCtrl.createBed);
router.put('/beds/:id/assign', roleGuard('ADMIN', 'RECEPTIONIST'), bedCtrl.assignBed);
router.put('/beds/:id/release', roleGuard('ADMIN', 'NURSE', 'RECEPTIONIST'), bedCtrl.releaseBed);
router.put('/beds/:id/status', roleGuard('ADMIN', 'NURSE'), bedCtrl.updateBedStatus);

// Staff Routes
router.get('/staff', roleGuard('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT'), staffCtrl.getAllStaff);
router.post('/staff', roleGuard('ADMIN'), staffCtrl.createStaff);
router.put('/staff/:id', roleGuard('ADMIN'), staffCtrl.updateStaff);
router.put('/staff/:id/toggle-duty', staffCtrl.toggleDuty);

// Billing Routes
router.get('/billing', billingCtrl.getAllBills);
router.get('/billing/:id/pdf', billingCtrl.downloadBillPdf);
router.post('/billing', roleGuard('ADMIN', 'RECEPTIONIST'), billingCtrl.createBill);
router.put('/billing/:id', roleGuard('ADMIN', 'RECEPTIONIST'), billingCtrl.updateBillStatus);

// Nurse Call Routes
router.get('/nurse-calls', roleGuard('ADMIN', 'NURSE'), nurseCallCtrl.getAllCalls);
router.post('/nurse-calls', roleGuard('PATIENT'), nurseCallCtrl.createCall);
router.put('/nurse-calls/:id', roleGuard('ADMIN', 'NURSE'), nurseCallCtrl.updateCallStatus);

// Appointment Routes
router.get('/appointments', appointmentCtrl.getAllAppointments);
router.get('/appointments/:id/pdf', appointmentCtrl.downloadReportPdf);
router.post('/appointments', roleGuard('ADMIN', 'RECEPTIONIST', 'PATIENT'), appointmentCtrl.createAppointment);
router.put('/appointments/:id', roleGuard('ADMIN', 'DOCTOR', 'RECEPTIONIST'), appointmentCtrl.updateAppointment);

export default router;
