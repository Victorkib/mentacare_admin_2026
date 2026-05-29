import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { migrationFlags } from './config/migrationFlags.js';
import { getDualWriteMetrics } from './services/dualWriteMetrics.js';

// Import Routes
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import therapistRoutes from './routes/therapistRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js'; // Backward compatible, uses appointments
import appointmentRoutes from './routes/appointmentRoutes.js';
import articleRoutes from './routes/articleRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import conversationRoutes from './routes/conversationRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS configuration
const corsOptions = {
  origin: [process.env.CLIENT_URL, 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookie parser middleware
app.use(cookieParser());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admins', adminRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/therapists', therapistRoutes);
app.use('/api/sessions', sessionRoutes); // Backward compatible
app.use('/api/appointments', appointmentRoutes); // New appointments routes
app.use('/api/articles', articleRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/payments', paymentRoutes);

// Health check route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'MentaCare Admin Backend API is running',
    version: '2.0.0',
    database: 'Firebase Firestore',
    migration: {
      readSource: migrationFlags.readSource,
      writeMode: migrationFlags.writeMode,
      dualWriteCollections: migrationFlags.dualWriteCollections,
      parityLogEnabled: migrationFlags.parityLogEnabled,
      metrics: getDualWriteMetrics(),
    },
    endpoints: {
      auth: '/api/auth',
      admins: '/api/admins',
      patients: '/api/patients',
      therapists: '/api/therapists',
      appointments: '/api/appointments',
      articles: '/api/articles',
      notifications: '/api/notifications',
      analytics: '/api/analytics',
      conversations: '/api/conversations (read-only)',
      payments: '/api/payments',
    },
  });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`\n🔥 MentaCare Admin Server running on port ${PORT}`);
  console.log(`📊 Database: Firebase Firestore (mentacare-kenya)`);
  console.log(`🌐 API: http://localhost:${PORT}\n`);
});
