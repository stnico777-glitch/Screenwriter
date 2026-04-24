import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { verifyProjectAccess } from '../middleware/projectMiddleware';
import {
  getNotes,
  createNote,
  updateNote,
  deleteNote,
} from '../controllers/noteController';

const router = express.Router({ mergeParams: true });

router.use(authenticateToken);
router.use(verifyProjectAccess);

router.get('/', getNotes);
router.post('/', createNote);
router.put('/:id', updateNote);
router.delete('/:id', deleteNote);

export default router;

