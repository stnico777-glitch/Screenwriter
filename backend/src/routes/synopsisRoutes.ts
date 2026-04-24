import express from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { verifyProjectAccess } from '../middleware/projectMiddleware';
import {
  getSynopsis,
  createOrUpdateSynopsis,
} from '../controllers/synopsisController';

const router = express.Router({ mergeParams: true });

router.use(authenticateToken);
router.use(verifyProjectAccess);

router.get('/', getSynopsis);
router.post('/', createOrUpdateSynopsis);
router.put('/', createOrUpdateSynopsis);

export default router;

