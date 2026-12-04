import User from '../models/User.js';
import Movie from '../models/Movie.js';
import { AppError } from '../middleware/errorHandler.js';

export const getWatchlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('favorites');
    res.json({
      success: true,
      favorites: user?.favorites || [],
    });
  } catch (error) {
    next(error);
  }
};

export const toggleWatchlist = async (req, res, next) => {
  try {
    const { movieId } = req.params;

    const movie = await Movie.findById(movieId);
    if (!movie) {
      throw new AppError('Movie not found.', 404);
    }

    const user = await User.findById(req.user._id);
    const exists = user.favorites.some((id) => id.toString() === movieId);

    if (exists) {
      user.favorites = user.favorites.filter((id) => id.toString() !== movieId);
    } else {
      user.favorites.push(movieId);
    }

    await user.save();
    await user.populate('favorites');

    res.json({
      success: true,
      added: !exists,
      favorites: user.favorites,
    });
  } catch (error) {
    next(error);
  }
};
