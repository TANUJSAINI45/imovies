import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import env from './config/env.js';
import connectDB from './config/db.js';
import errorHandler from './middleware/errorHandler.js';
import initSeatSocket from './sockets/seatSocket.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import movieRoutes from './routes/movieRoutes.js';
import showRoutes from './routes/showRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';

const app = express();
const server = http.createServer(app);

const allowedOrigins = Array.from(
  new Set([
    ...env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean),
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ])
);

const isOriginAllowed = (origin, callback) => {
  if (!origin || allowedOrigins.includes(origin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
    return callback(null, true);
  }
  return callback(new Error(`CORS policy blocked origin: ${origin}`));
};

const io = new SocketIOServer(server, {
  cors: {
    origin: isOriginAllowed,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
  },
});

app.set('io', io);

// Global Middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: isOriginAllowed,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check (works even before DB is configured on serverless)
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'iMovies API',
    status: 'healthy',
    dbConnected: mongoose.connection.readyState === 1,
    mongoConfigured: Boolean(process.env.MONGO_URI) || !process.env.VERCEL,
    timestamp: new Date().toISOString(),
  });
});

// Ensure MongoDB connection for serverless API requests
app.use('/api', async (_req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    res.status(503).json({
      success: false,
      message: error.message || 'Database connection unavailable.',
    });
  }
});

// REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api/shows', showRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// Centralized Error Handler
app.use(errorHandler);

// Start standalone HTTP + Socket.io server when not running in Vercel Serverless
const startServer = async () => {
  await connectDB();
  initSeatSocket(io);

  server.listen(env.PORT, () => {
    console.log(`[iMovies Server] Listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });
};

if (!process.env.VERCEL) {
  startServer();
}

export default app;
