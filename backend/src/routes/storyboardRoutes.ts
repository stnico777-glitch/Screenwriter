import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { verifyProjectAccess } from '../middleware/projectMiddleware';
import {
  getStoryboards,
  getStoryboard,
  createStoryboard,
  updateStoryboard,
  deleteStoryboard,
  generateImage,
} from '../controllers/storyboardController';

const router = express.Router({ mergeParams: true });

router.use(authenticateToken);
router.use(verifyProjectAccess);

router.get('/', getStoryboards);
router.get('/:id', getStoryboard);
router.post('/', createStoryboard);
router.post('/generate-image', generateImage);
router.put('/:id', updateStoryboard);
router.delete('/:id', deleteStoryboard);

export default router;

