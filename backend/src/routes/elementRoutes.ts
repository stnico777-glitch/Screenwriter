import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { verifyProjectAccess } from '../middleware/projectMiddleware';
import {
  getElements,
  getElement,
  createElement,
  updateElement,
  deleteElement,
  replaceSceneElements,
} from '../controllers/elementController';

const router = express.Router({ mergeParams: true });

router.use(authenticateToken);
router.use(verifyProjectAccess);

router.get('/', getElements);
router.put('/', replaceSceneElements);
router.get('/:id', getElement);
router.post('/', createElement);
router.put('/:id', updateElement);
router.delete('/:id', deleteElement);

export default router;

