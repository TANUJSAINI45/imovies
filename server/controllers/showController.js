import Show from '../models/Show.js';
import Movie from '../models/Movie.js';
import Seat from '../models/Seat.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  generateSeatsForShow,
  getSeatsForShow,
  lockSeats,
  unlockSeats,
} from '../services/seatLockService.js';

export const getShows = async (req, res, next) => {
  try {
    const { movieId, city, date } = req.query;
    const query = {};

    if (movieId) query.movieId = movieId;
    if (city && city !== 'All') {
      query.city = new RegExp(`^${city.trim()}$`, 'i');
    }
    if (date) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T23:59:59.999Z`);
      if (!Number.isNaN(start.getTime())) {
        query.showDate = { $gte: start, $lte: end };
      }
    }

    const shows = await Show.find(query)
      .populate('movieId', 'title posterUrl duration language genre rating')
      .sort({ showDate: 1, showTime: 1 });

    res.json({
      success: true,
      count: shows.length,
      shows,
    });
  } catch (error) {
    next(error);
  }
};

export const getShowById = async (req, res, next) => {
  try {
    const show = await Show.findById(req.params.id).populate('movieId');
    if (!show) {
      throw new AppError('Show not found.', 404);
    }

    const seats = await getSeatsForShow(show._id);

    res.json({
      success: true,
      show,
      seats,
    });
  } catch (error) {
    next(error);
  }
};

export const createShow = async (req, res, next) => {
  try {
    const { movieId, theaterName, city, screenName, showDate, showTime, ticketPrice, totalSeats } =
      req.body;

    const movie = await Movie.findById(movieId);
    if (!movie) {
      throw new AppError('Referenced movie does not exist.', 404);
    }

    const show = await Show.create({
      movieId,
      theaterName,
      city,
      screenName,
      showDate,
      showTime,
      ticketPrice: Number(ticketPrice),
      totalSeats: Number(totalSeats) || 80,
    });

    const seats = await generateSeatsForShow(show);
    await show.populate('movieId', 'title posterUrl duration language');

    res.status(201).json({
      success: true,
      show,
      generatedSeats: seats.length,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteShow = async (req, res, next) => {
  try {
    const show = await Show.findById(req.params.id);
    if (!show) {
      throw new AppError('Show not found.', 404);
    }

    await Seat.deleteMany({ showId: show._id });
    await show.deleteOne();

    res.json({
      success: true,
      message: 'Show and associated seats deleted.',
    });
  } catch (error) {
    next(error);
  }
};

export const lockShowSeats = async (req, res, next) => {
  try {
    const { seats: seatLabels } = req.body;
    const showId = req.params.id;

    const result = await lockSeats({
      showId,
      seatLabels,
      userId: req.user._id,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`show_${showId}`).emit('seat_updated', {
        showId,
        seats: result.seats,
        reason: 'seat_locked',
      });
    }

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const unlockShowSeats = async (req, res, next) => {
  try {
    const { seats: seatLabels } = req.body;
    const showId = req.params.id;

    const result = await unlockSeats({
      showId,
      seatLabels,
      userId: req.user._id,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`show_${showId}`).emit('seat_updated', {
        showId,
        seats: result.seats,
        reason: 'seat_unlocked',
      });
    }

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
