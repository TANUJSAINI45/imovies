import express from 'express';
import {
  getShows,
  getShowById,
  createShow,
  deleteShow,
  lockShowSeats,
  unlockShowSeats,
} from '../controllers/showController.js';
import verifyToken from '../middleware/verifyToken.js';
import isAdmin from '../middleware/isAdmin.js';

const router = express.Router();

router.get('/', getShows);
router.get('/:id', getShowById);
router.post('/', verifyToken, isAdmin, createShow);
router.delete('/:id', verifyToken, isAdmin, deleteShow);
router.post('/:id/lock', verifyToken, lockShowSeats);
router.post('/:id/unlock', verifyToken, unlockShowSeats);

export default router;
