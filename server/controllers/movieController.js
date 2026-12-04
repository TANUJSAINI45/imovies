import Movie from '../models/Movie.js';
import Show from '../models/Show.js';
import Seat from '../models/Seat.js';
import { AppError } from '../middleware/errorHandler.js';
import { searchExternalMovie } from '../services/externalMovieApi.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getMovies = async (req, res, next) => {
  try {
    const { search, genre, language, city } = req.query;
    const query = {};

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ title: regex }, { description: regex }, { genre: regex }];
    }

    if (genre && genre !== 'All') {
      query.genre = { $in: [new RegExp(`^${escapeRegex(genre.trim())}$`, 'i')] };
    }

    if (language && language !== 'All') {
      query.language = new RegExp(`^${escapeRegex(language.trim())}$`, 'i');
    }

    if (city && city !== 'All') {
      const movieIdsInCity = await Show.distinct('movieId', {
        city: new RegExp(`^${escapeRegex(city.trim())}$`, 'i'),
      });
      query._id = { $in: movieIdsInCity };
    }

    const [movies, allGenres, allLanguages, allCities] = await Promise.all([
      Movie.find(query).sort({ featured: -1, releaseDate: -1 }),
      Movie.distinct('genre'),
      Movie.distinct('language'),
      Show.distinct('city'),
    ]);

    res.json({
      success: true,
      count: movies.length,
      movies,
      filters: {
        genres: allGenres.sort(),
        languages: allLanguages.sort(),
        cities: allCities.sort(),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMovieById = async (req, res, next) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      throw new AppError('Movie not found.', 404);
    }

    res.json({
      success: true,
      movie,
    });
  } catch (error) {
    next(error);
  }
};

export const createMovie = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    if (typeof payload.genre === 'string') {
      payload.genre = payload.genre
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);
    }
    if (typeof payload.cast === 'string') {
      payload.cast = payload.cast
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
    }

    const movie = await Movie.create(payload);
    res.status(201).json({
      success: true,
      movie,
    });
  } catch (error) {
    next(error);
  }
};

export const updateMovie = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    if (typeof payload.genre === 'string') {
      payload.genre = payload.genre
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);
    }

    const movie = await Movie.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });

    if (!movie) {
      throw new AppError('Movie not found.', 404);
    }

    res.json({
      success: true,
      movie,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      throw new AppError('Movie not found.', 404);
    }

    const shows = await Show.find({ movieId: movie._id }).select('_id');
    const showIds = shows.map((s) => s._id);
    if (showIds.length > 0) {
      await Seat.deleteMany({ showId: { $in: showIds } });
      await Show.deleteMany({ _id: { $in: showIds } });
    }

    await movie.deleteOne();

    res.json({
      success: true,
      message: 'Movie and associated shows deleted.',
    });
  } catch (error) {
    next(error);
  }
};

export const lookupExternalMovie = async (req, res, next) => {
  try {
    const { query } = req.query;
    const result = await searchExternalMovie(query);

    res.json({
      success: true,
      result,
      message: result
        ? `Fetched metadata from ${result.source.toUpperCase()}.`
        : 'No external API key configured or no match found; enter details manually.',
    });
  } catch (error) {
    next(error);
  }
};
