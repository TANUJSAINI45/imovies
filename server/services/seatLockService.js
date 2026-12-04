import Seat from '../models/Seat.js';
import { AppError } from '../middleware/errorHandler.js';

export const LOCK_DURATION_MS = 5 * 60 * 1000; // 5 minutes

const ROW_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/**
 * Generates Seat documents for a newly scheduled show.
 * Layout: 10 seats per row (default 80 seats -> rows A-H).
 * Rows A-C: regular, Rows D-F: premium (+25%), Rows G+: vip (+60%).
 */
export const generateSeatsForShow = async (show) => {
  const totalSeats = show.totalSeats || 80;
  const seatsPerRow = 10;
  const totalRows = Math.ceil(totalSeats / seatsPerRow);
  const seats = [];

  for (let r = 0; r < totalRows; r += 1) {
    const row = ROW_LETTERS[r];
    let type = 'regular';
    let price = show.ticketPrice;

    if (r >= 3 && r < 6) {
      type = 'premium';
      price = Math.round(show.ticketPrice * 1.25);
    } else if (r >= 6) {
      type = 'vip';
      price = Math.round(show.ticketPrice * 1.6);
    }

    for (let num = 1; num <= seatsPerRow; num += 1) {
      if (seats.length >= totalSeats) break;
      seats.push({
        showId: show._id,
        row,
        number: num,
        seatLabel: `${row}${num}`,
        type,
        price,
        status: 'available',
        lockedBy: null,
        lockExpiresAt: null,
      });
    }
  }

  return Seat.insertMany(seats);
};

/**
 * Releases expired seat locks for a specific show (if provided) or across all shows.
 */
export const releaseExpiredLocksForShow = async (showId) => {
  const now = new Date();
  const filter = {
    status: 'locked',
    lockExpiresAt: { $lt: now },
  };
  if (showId) {
    filter.showId = showId;
  }
  await Seat.updateMany(filter, {
    $set: { status: 'available', lockedBy: null, lockExpiresAt: null },
  });
};

/**
 * Fetches ordered seat list for a show after cleaning up expired locks.
 */
export const getSeatsForShow = async (showId) => {
  await releaseExpiredLocksForShow(showId);
  return Seat.find({ showId }).sort({ row: 1, number: 1 });
};

/**
 * Atomically locks requested seatLabels for userId for 5 minutes.
 * Throws 409 if any seat is booked or locked by another user.
 */
export const lockSeats = async ({ showId, seatLabels, userId }) => {
  if (!Array.isArray(seatLabels) || seatLabels.length === 0) {
    throw new AppError('Select at least one seat to lock.', 400);
  }

  const normalizedLabels = [...new Set(seatLabels.map((s) => String(s).trim().toUpperCase()))];
  await releaseExpiredLocksForShow(showId);

  const existingSeats = await Seat.find({
    showId,
    seatLabel: { $in: normalizedLabels },
  });

  if (existingSeats.length !== normalizedLabels.length) {
    throw new AppError('One or more selected seats do not exist for this show.', 404);
  }

  const now = new Date();
  const unavailable = existingSeats.filter(
    (seat) =>
      seat.status === 'booked' ||
      (seat.status === 'locked' &&
        seat.lockedBy &&
        seat.lockedBy.toString() !== userId.toString() &&
        seat.lockExpiresAt &&
        seat.lockExpiresAt > now)
  );

  if (unavailable.length > 0) {
    const labels = unavailable.map((s) => s.seatLabel).join(', ');
    throw new AppError(`Seats ${labels} are no longer available.`, 409);
  }

  const lockExpiresAt = new Date(now.getTime() + LOCK_DURATION_MS);

  // Track which seats were previously available so we can roll back cleanly on a race condition
  const previouslyAvailableLabels = existingSeats
    .filter((s) => s.status === 'available')
    .map((s) => s.seatLabel);

  const updateResult = await Seat.updateMany(
    {
      showId,
      seatLabel: { $in: normalizedLabels },
      $or: [
        { status: 'available' },
        { status: 'locked', lockedBy: userId },
        { status: 'locked', lockExpiresAt: { $lt: now } },
      ],
    },
    {
      $set: {
        status: 'locked',
        lockedBy: userId,
        lockExpiresAt,
      },
    }
  );

  if (updateResult.matchedCount !== normalizedLabels.length) {
    if (previouslyAvailableLabels.length > 0) {
      await Seat.updateMany(
        {
          showId,
          seatLabel: { $in: previouslyAvailableLabels },
          lockedBy: userId,
        },
        {
          $set: { status: 'available', lockedBy: null, lockExpiresAt: null },
        }
      );
    }
    throw new AppError('Selected seats were just taken by another user.', 409);
  }

  const seats = await Seat.find({ showId }).sort({ row: 1, number: 1 });
  return { seats, lockExpiresAt, lockedLabels: normalizedLabels };
};

/**
 * Unlocks seats currently held by userId.
 */
export const unlockSeats = async ({ showId, seatLabels, userId }) => {
  if (!Array.isArray(seatLabels) || seatLabels.length === 0) {
    const seats = await getSeatsForShow(showId);
    return { seats, unlockedLabels: [] };
  }

  const normalizedLabels = [...new Set(seatLabels.map((s) => String(s).trim().toUpperCase()))];

  await Seat.updateMany(
    {
      showId,
      seatLabel: { $in: normalizedLabels },
      status: 'locked',
      lockedBy: userId,
    },
    {
      $set: {
        status: 'available',
        lockedBy: null,
        lockExpiresAt: null,
      },
    }
  );

  const seats = await getSeatsForShow(showId);
  return { seats, unlockedLabels: normalizedLabels };
};

/**
 * Background cleanup job (every 15 seconds) that releases expired locks
 * and broadcasts `seat_updated` to affected Socket.io show rooms.
 */
export const startLockCleanupJob = (io) => {
  const INTERVAL_MS = 15 * 1000;

  return setInterval(async () => {
    try {
      const now = new Date();
      const expiredSeats = await Seat.find({
        status: 'locked',
        lockExpiresAt: { $lt: now },
      }).select('showId seatLabel');

      if (expiredSeats.length === 0) return;

      const affectedShowIds = [...new Set(expiredSeats.map((s) => s.showId.toString()))];

      await Seat.updateMany(
        {
          status: 'locked',
          lockExpiresAt: { $lt: now },
        },
        {
          $set: {
            status: 'available',
            lockedBy: null,
            lockExpiresAt: null,
          },
        }
      );

      for (const showId of affectedShowIds) {
        const updatedSeats = await Seat.find({ showId }).sort({ row: 1, number: 1 });
        io.to(`show_${showId}`).emit('seat_updated', {
          showId,
          seats: updatedSeats,
          reason: 'lock_expired',
        });
      }

      console.log(
        `[SeatLockCleanup] Released ${expiredSeats.length} expired seat lock(s) across ${affectedShowIds.length} show(s).`
      );
    } catch (error) {
      console.error('[SeatLockCleanup] Error releasing expired locks:', error.message);
    }
  }, INTERVAL_MS);
};
