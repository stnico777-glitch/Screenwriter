import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { verifyProjectAccess } from '../middleware/projectMiddleware';
import {
  getIndexCards,
  createIndexCard,
  updateIndexCard,
  deleteIndexCard,
} from '../controllers/indexCardController';

const router = express.Router({ mergeParams: true });

router.use(authenticateToken);
router.use(verifyProjectAccess);

router.get('/', getIndexCards);
router.post('/', createIndexCard);
router.put('/:id', updateIndexCard);
router.delete('/:id', deleteIndexCard);

export default router;

