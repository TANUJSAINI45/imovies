import crypto from 'crypto';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import Seat from '../models/Seat.js';
import Show from '../models/Show.js';
import User from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { releaseExpiredLocksForShow } from '../services/seatLockService.js';
import { sendBookingConfirmation } from '../services/notificationService.js';

const createTxnId = (gateway) => {
  const prefix = gateway === 'Razorpay' ? 'RZP' : gateway === 'Stripe' ? 'STR' : 'MCK';
  return `${prefix}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
};

export const initiatePayment = async (req, res, next) => {
  try {
    const { bookingId, gateway = 'MockPay' } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }

    if (booking.userId.toString() !== req.user._id.toString()) {
      throw new AppError('Not authorized to initiate payment for this booking.', 403);
    }

    if (booking.status !== 'pending') {
      throw new AppError(`Cannot pay for a booking with status "${booking.status}".`, 400);
    }

    const payment = await Payment.create({
      bookingId: booking._id,
      userId: req.user._id,
      amount: booking.totalAmount,
      gateway,
      transactionId: createTxnId(gateway),
      status: 'initiated',
    });

    res.status(201).json({
      success: true,
      payment,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const { bookingId, gateway = 'Razorpay', paymentId, simulateFailure = false } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }

    if (booking.userId.toString() !== req.user._id.toString()) {
      throw new AppError('Not authorized to verify payment for this booking.', 403);
    }

    if (booking.status === 'confirmed') {
      const existingPayment = await Payment.findOne({ bookingId: booking._id, status: 'success' });
      await booking.populate({ path: 'showId', populate: { path: 'movieId' } });
      return res.json({
        success: true,
        booking,
        payment: existingPayment,
        message: 'Booking already confirmed.',
      });
    }

    if (booking.status === 'cancelled') {
      throw new AppError('This booking has been cancelled.', 400);
    }

    await releaseExpiredLocksForShow(booking.showId);

    const seatDocs = await Seat.find({
      showId: booking.showId,
      seatLabel: { $in: booking.seats },
    });

    const now = new Date();
    const lockInvalid = seatDocs.some(
      (s) =>
        s.status !== 'locked' ||
        !s.lockedBy ||
        s.lockedBy.toString() !== req.user._id.toString() ||
        !s.lockExpiresAt ||
        s.lockExpiresAt <= now
    );

    if (lockInvalid) {
      throw new AppError(
        'Your 5-minute seat lock has expired. Please select your seats again.',
        409
      );
    }

    let payment = paymentId ? await Payment.findById(paymentId) : null;
    if (!payment) {
      payment = new Payment({
        bookingId: booking._id,
        userId: req.user._id,
        amount: booking.totalAmount,
        gateway,
        transactionId: createTxnId(gateway),
        status: 'initiated',
      });
    }

    if (simulateFailure) {
      payment.status = 'failed';
      await payment.save();
      throw new AppError('Payment declined by gateway. Please retry.', 402);
    }

    payment.gateway = gateway;
    payment.status = 'success';
    await payment.save();

    booking.status = 'confirmed';
    await booking.save();

    await Seat.updateMany(
      {
        showId: booking.showId,
        seatLabel: { $in: booking.seats },
        status: 'locked',
        lockedBy: req.user._id,
      },
      {
        $set: {
          status: 'booked',
          lockedBy: null,
          lockExpiresAt: null,
        },
      }
    );

    const io = req.app.get('io');
    if (io) {
      const updatedSeats = await Seat.find({ showId: booking.showId }).sort({ row: 1, number: 1 });
      io.to(`show_${booking.showId}`).emit('seat_updated', {
        showId: booking.showId.toString(),
        seats: updatedSeats,
        reason: 'booking_confirmed',
      });
    }

    const [show, user] = await Promise.all([
      Show.findById(booking.showId).populate('movieId'),
      User.findById(req.user._id),
    ]);

    if (show && show.movieId && user) {
      sendBookingConfirmation({
        user,
        booking,
        show,
        movie: show.movieId,
        payment,
      }).catch((err) => console.error('[PaymentVerify] Notification error:', err.message));
    }

    await booking.populate({
      path: 'showId',
      populate: { path: 'movieId' },
    });

    res.json({
      success: true,
      booking,
      payment,
      message: 'Payment verified and tickets confirmed!',
    });
  } catch (error) {
    next(error);
  }
};
