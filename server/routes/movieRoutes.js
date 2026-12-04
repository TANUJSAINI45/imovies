import express from 'express';
import {
  getMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie,
  lookupExternalMovie,
} from '../controllers/movieController.js';
import verifyToken from '../middleware/verifyToken.js';
import isAdmin from '../middleware/isAdmin.js';

const router = express.Router();

router.get('/', getMovies);
router.get('/external/search', verifyToken, isAdmin, lookupExternalMovie);
router.get('/:id', getMovieById);
router.post('/', verifyToken, isAdmin, createMovie);
router.put('/:id', verifyToken, isAdmin, updateMovie);
router.delete('/:id', verifyToken, isAdmin, deleteMovie);

export default router;
