import crypto from 'crypto';
import Booking from '../models/Booking.js';
import Show from '../models/Show.js';
import Seat from '../models/Seat.js';
import Movie from '../models/Movie.js';
import Payment from '../models/Payment.js';
import { AppError } from '../middleware/errorHandler.js';
import { releaseExpiredLocksForShow } from '../services/seatLockService.js';

const generateBookingCode = () => {
  const num = crypto.randomInt(10000, 99999);
  return `IMV-${num}`;
};

export const createBooking = async (req, res, next) => {
  try {
    const { showId, seats } = req.body;

    if (!showId || !Array.isArray(seats) || seats.length === 0) {
      throw new AppError('Show ID and selected seats are required.', 400);
    }

    const show = await Show.findById(showId).populate('movieId');
    if (!show) {
      throw new AppError('Show not found.', 404);
    }

    const normalizedSeats = [...new Set(seats.map((s) => String(s).trim().toUpperCase()))];
    await releaseExpiredLocksForShow(showId);

    const seatDocs = await Seat.find({
      showId,
      seatLabel: { $in: normalizedSeats },
    });

    if (seatDocs.length !== normalizedSeats.length) {
      throw new AppError('One or more selected seats do not exist.', 404);
    }

    const now = new Date();
    const invalidSeats = seatDocs.filter(
      (s) =>
        s.status !== 'locked' ||
        !s.lockedBy ||
        s.lockedBy.toString() !== req.user._id.toString() ||
        !s.lockExpiresAt ||
        s.lockExpiresAt <= now
    );

    if (invalidSeats.length > 0) {
      throw new AppError(
        `Seats ${invalidSeats
          .map((s) => s.seatLabel)
          .join(', ')} are not actively locked by your session. Please re-select your seats.`,
        409
      );
    }

    const totalAmount = seatDocs.reduce((sum, s) => sum + s.price, 0);

    let bookingCode = generateBookingCode();
    while (await Booking.exists({ bookingCode })) {
      bookingCode = generateBookingCode();
    }

    const booking = await Booking.create({
      bookingCode,
      userId: req.user._id,
      showId,
      seats: normalizedSeats,
      totalAmount,
      status: 'pending',
    });

    await booking.populate({
      path: 'showId',
      populate: { path: 'movieId' },
    });

    res.status(201).json({
      success: true,
      booking,
      lockExpiresAt: seatDocs[0].lockExpiresAt,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id })
      .populate({
        path: 'showId',
        populate: { path: 'movieId' },
      })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      bookings,
    });
  } catch (error) {
    next(error);
  }
};

export const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate({
      path: 'showId',
      populate: { path: 'movieId' },
    });

    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }

    if (booking.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      throw new AppError('Not authorized to view this booking.', 403);
    }

    const [payment, lockedSeats] = await Promise.all([
      Payment.findOne({ bookingId: booking._id }).sort({ createdAt: -1 }),
      Seat.find({
        showId: booking.showId?._id,
        seatLabel: { $in: booking.seats },
      }).select('seatLabel lockExpiresAt status'),
    ]);

    const lockExpiresAt =
      lockedSeats.find((s) => s.status === 'locked' && s.lockExpiresAt)?.lockExpiresAt || null;

    res.json({
      success: true,
      booking,
      payment,
      lockExpiresAt,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }

    if (booking.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      throw new AppError('Not authorized to cancel this booking.', 403);
    }

    if (booking.status === 'cancelled') {
      throw new AppError('Booking is already cancelled.', 400);
    }

    booking.status = 'cancelled';
    await booking.save();

    await Seat.updateMany(
      {
        showId: booking.showId,
        seatLabel: { $in: booking.seats },
      },
      {
        $set: {
          status: 'available',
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
        reason: 'booking_cancelled',
      });
    }

    await booking.populate({
      path: 'showId',
      populate: { path: 'movieId' },
    });

    res.json({
      success: true,
      message: 'Booking cancelled and seats released.',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminStats = async (_req, res, next) => {
  try {
    const [
      totalMovies,
      totalShows,
      confirmedBookings,
      cancelledBookings,
      revenueAgg,
      recentBookings,
    ] = await Promise.all([
      Movie.countDocuments(),
      Show.countDocuments(),
      Booking.countDocuments({ status: 'confirmed' }),
      Booking.countDocuments({ status: 'cancelled' }),
      Booking.aggregate([
        { $match: { status: 'confirmed' } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' }, ticketsSold: { $sum: { $size: '$seats' } } } },
      ]),
      Booking.find()
        .populate('userId', 'name email')
        .populate({
          path: 'showId',
          populate: { path: 'movieId', select: 'title' },
        })
        .sort({ createdAt: -1 })
        .limit(15),
    ]);

    const revenueStats = revenueAgg[0] || { totalRevenue: 0, ticketsSold: 0 };

    res.json({
      success: true,
      stats: {
        totalMovies,
        totalShows,
        confirmedBookings,
        cancelledBookings,
        totalRevenue: revenueStats.totalRevenue,
        ticketsSold: revenueStats.ticketsSold,
      },
      recentBookings,
    });
  } catch (error) {
    next(error);
  }
};
