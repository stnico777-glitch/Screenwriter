import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { verifyProjectAccess } from '../middleware/projectMiddleware';
import {
  getBeatBoard,
  createBeatBoard,
  createBeatColumn,
  updateBeatColumn,
  deleteBeatColumn,
  createBeat,
  updateBeat,
  deleteBeat,
} from '../controllers/beatBoardController';

const router = express.Router({ mergeParams: true });

router.use(authenticateToken);
router.use(verifyProjectAccess);

router.get('/', getBeatBoard);
router.post('/', createBeatBoard);

router.post('/columns', createBeatColumn);
router.put('/columns/:id', updateBeatColumn);
router.delete('/columns/:id', deleteBeatColumn);

router.post('/beats', createBeat);
router.put('/beats/:id', updateBeat);
router.delete('/beats/:id', deleteBeat);

export default router;

