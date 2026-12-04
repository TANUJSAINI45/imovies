import express from 'express';
import { getWatchlist, toggleWatchlist } from '../controllers/userController.js';
import verifyToken from '../middleware/verifyToken.js';

const router = express.Router();

router.get('/watchlist', verifyToken, getWatchlist);
router.post('/watchlist/:movieId', verifyToken, toggleWatchlist);

export default router;
