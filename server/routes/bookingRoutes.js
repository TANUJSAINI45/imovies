import express from 'express';
import {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getAdminStats,
} from '../controllers/bookingController.js';
import verifyToken from '../middleware/verifyToken.js';
import isAdmin from '../middleware/isAdmin.js';
import { bookingLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.get('/admin/stats', verifyToken, isAdmin, getAdminStats);
router.get('/my', verifyToken, getMyBookings);
router.post('/', verifyToken, bookingLimiter, createBooking);
router.get('/:id', verifyToken, getBookingById);
router.patch('/:id/cancel', verifyToken, cancelBooking);

export default router;
