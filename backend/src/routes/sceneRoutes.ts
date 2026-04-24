import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { verifyProjectAccess } from '../middleware/projectMiddleware';
import {
  getScenes,
  getScene,
  createScene,
  updateScene,
  deleteScene,
} from '../controllers/sceneController';

const router = express.Router({ mergeParams: true });

router.use(authenticateToken);
router.use(verifyProjectAccess);

router.get('/', getScenes);
router.get('/:id', getScene);
router.post('/', createScene);
router.put('/:id', updateScene);
router.delete('/:id', deleteScene);

export default router;

