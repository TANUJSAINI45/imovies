import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import {
  getSeatsForShow,
  lockSeats,
  unlockSeats,
  startLockCleanupJob,
} from '../services/seatLockService.js';

export const initSeatSocket = (io) => {
  // Attach userId from JWT if provided during Socket.io handshake
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, env.JWT_SECRET);
        socket.userId = decoded.id;
      } catch {
        socket.userId = null;
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    socket.on('join_show', async (showId) => {
      if (!showId) return;
      const room = `show_${showId}`;
      socket.join(room);
      try {
        const seats = await getSeatsForShow(showId);
        socket.emit('seats_snapshot', { showId, seats });
      } catch (error) {
        socket.emit('seat_error', { message: error.message });
      }
    });

    socket.on('leave_show', (showId) => {
      if (!showId) return;
      socket.leave(`show_${showId}`);
    });

    socket.on('lock_seats', async ({ showId, seatLabels }, callback) => {
      try {
        if (!socket.userId) {
          throw new Error('Please log in to lock seats.');
        }

        const result = await lockSeats({
          showId,
          seatLabels,
          userId: socket.userId,
        });

        io.to(`show_${showId}`).emit('seat_updated', {
          showId,
          seats: result.seats,
          reason: 'seat_locked',
        });

        if (typeof callback === 'function') {
          callback({ success: true, ...result });
        }
      } catch (error) {
        if (typeof callback === 'function') {
          callback({ success: false, message: error.message });
        }
      }
    });

    socket.on('unlock_seats', async ({ showId, seatLabels }, callback) => {
      try {
        if (!socket.userId) {
          throw new Error('Authentication required.');
        }

        const result = await unlockSeats({
          showId,
          seatLabels,
          userId: socket.userId,
        });

        io.to(`show_${showId}`).emit('seat_updated', {
          showId,
          seats: result.seats,
          reason: 'seat_unlocked',
        });

        if (typeof callback === 'function') {
          callback({ success: true, ...result });
        }
      } catch (error) {
        if (typeof callback === 'function') {
          callback({ success: false, message: error.message });
        }
      }
    });
  });

  const cleanupTimer = startLockCleanupJob(io);
  return cleanupTimer;
};

export default initSeatSocket;
