import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { verifyProjectAccess } from '../middleware/projectMiddleware';
import {
  getCharacterBreakdown,
  getLocationBreakdown,
  getOtherBreakdown,
} from '../controllers/breakdownController';

const router = express.Router({ mergeParams: true });

router.use(authenticateToken);
router.use(verifyProjectAccess);

router.get('/characters', getCharacterBreakdown);
router.get('/locations', getLocationBreakdown);
router.get('/other', getOtherBreakdown);

export default router;

